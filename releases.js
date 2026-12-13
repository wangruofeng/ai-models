// 发布历史以供应商和完整模型 ID 区分入口，沿用目录里的报价和 PK 选择。
function createReleaseHistory({data, $, t, escapeHtml: esc, brandIcon, providerName, favoriteButton,
  orderProviders, modelDetails, modelPrice, priceLabel, formatContext, pkControl}) {
  const providers = new Map(data.providers.map(p => [p.name, []]));
  for (const m of data.models) providers.get(m.p).push(m);
  const archived = new Set();
  const vendorSearch = $('release-vendor-search');
  const query = $('release-search');
  const order = $('release-order');
  const picker = $('release-picker');
  const list = $('release-providers');
  const tabs = $('release-tabs');
  const compact = matchMedia('(max-width: 960px)');
  let active, dated = true, preferredDated = true;
  const logo = id => brandIcon(catalogNav.brands[id]);
  const currentView = () => !$('releases-view').hidden;

  // 只在首次进入时读取历史记录。与当前目录重合时以当前条目为准。
  fetch('release-archive.json', {cache: 'no-cache'}).then(response => {
    if (!response.ok) throw new Error('Archive unavailable');
    return response.json();
  }).then(records => {
    for (const entry of records) {
      if (!providers.has(entry.p)) providers.set(entry.p, []);
      const models = providers.get(entry.p);
      if (models.some(m => m.id === entry.id)) continue;
      archived.add(entry);
      models.push(entry);
    }
    if (currentView()) render();
  }).catch(() => { $('release-warning').hidden = false; });

  function arrange() {
    if (picker.open) picker.dropdown.close();
    const parent = compact.matches ? picker.querySelector('.release-popup') : $('release-sidebar');
    parent.append($('release-directory'));
  }
  compact.addEventListener('change', arrange);
  arrange();
  picker.addEventListener('toggle', () => {
    if (picker.open) vendorSearch.focus({preventScroll: true});
    else if (compact.matches) {
      vendorSearch.value = '';
      filterProviders();
    }
  });

  function filterProviders() {
    const search = vendorSearch.value.trim().toLowerCase();
    let visible = 0;
    for (const link of list.children) {
      link.hidden = !link.dataset.search.includes(search);
      if (!link.hidden) visible++;
    }
    $('release-provider-empty').hidden = visible !== 0;
  }

  function renderProviders() {
    const pinned = ['openai', 'anthropic', 'google', 'deepseek', 'openrouter'];
    const ids = orderProviders([...new Set([...pinned.filter(id => providers.has(id)), ...providers.keys()])], true);
    const focused = list.contains(document.activeElement);
    const scroll = list.scrollTop;
    list.innerHTML = ids.map(id => {
      const name = providerName(id);
      const count = providers.get(id).filter(m => m.release).length;
      return `<a href="#releases/${encodeURIComponent(id)}" data-vendor="${esc(id)}"
        data-search="${esc((name + ' ' + id).toLowerCase())}" title="${esc(name + ' · ' + id)}"
        ${active === id ? 'aria-current="page"' : ''}>
        ${logo(id)}<span>${esc(name)}</span><small aria-label="${t('dated')} ${count}">${count}</small></a>`;
    }).join('');
    filterProviders();
    list.scrollTop = scroll;
    const selected = list.querySelector('[aria-current]');
    if (focused) selected?.focus({preventScroll:true});
    if (selected && !selected.hidden && list.clientHeight) {
      const offset = selected.getBoundingClientRect().top - list.getBoundingClientRect().top;
      if (offset < 0 || offset + selected.clientHeight > list.clientHeight) list.scrollTop += offset;
    }
  }

  // 月份记录不补日。搜索一个系列后，间隔按该系列相邻的发布日计算。
  function intervals(models) {
    const days = [...new Set(models.map(m => m.release?.date).filter(Boolean))].sort();
    const gaps = new Map();
    for (let i = 1; i < days.length; i++) {
      const earlier = days[i - 1], later = days[i];
      if (earlier.length === 10 && later.length === 10) {
        gaps.set(later, (Date.parse(later) - Date.parse(earlier)) / 86400000);
      }
    }
    return gaps;
  }

  function renderRows(searchChanged = false) {
    const all = providers.get(active);
    const terms = query.value.toLowerCase().trim().split(/\s+/);
    const matches = all.filter(m => terms.every(word => (m.n + ' ' + m.id).toLowerCase().includes(word)));
    const known = matches.filter(m => m.release).length;
    if (searchChanged) {
      dated = preferredDated;
      if (matches.length && query.value.trim() && (!known || known === matches.length)) dated = !!known;
    }
    for (const button of tabs.children) {
      const isDated = button.dataset.dated === 'yes';
      button.setAttribute('aria-pressed', String(dated === isDated));
      button.querySelector('small').textContent = isDated ? known : matches.length - known;
    }
    const rows = matches.filter(m => !!m.release === dated);
    const direction = order.value === 'latest' ? -1 : 1;
    if (dated) rows.sort((a, b) => direction * a.release.date.localeCompare(b.release.date));
    const gaps = intervals(rows);
    $('release-order-dropdown').hidden = !dated;
    $('release-table').classList.toggle('without-dates', !dated);
    $('release-table').hidden = !rows.length;
    $('release-empty').hidden = !!rows.length;
    $('release-empty').textContent = t('releaseEmpty');
    $('release-rows').innerHTML = rows.map((m, i) => {
      const {date, source, sourceType} = m.release || {};
      const previous = rows[i-1]?.release;
      const sameDay = dated && date === previous?.date;
      const secondary = sourceType === 'secondary';
      const gap = !sameDay && gaps.get(date);
      const label = t(secondary ? 'secondarySource' : 'releaseSource');
      const time = dated && (!sameDay || previous.source !== source)
        ? `<a href="${esc(source)}" target="_blank" rel="noopener noreferrer" title="${label}" aria-label="${label} · ${date}"><time datetime="${date}">${date}</time></a>
          ${secondary ? '<small>' + label + '</small>' : gap ? '<small>' + t('releaseDays')(gap) + '</small>' : ''}`
        : dated ? `<span class="visually-hidden">${date}</span>` : '';
      const old = archived.has(m);
      return `<tr class="release-row${sameDay ? ' same-day' : ''}${old ? ' archived' : ''}">
        <td class="release-date">${time}</td>
        <th scope="row">${modelDetails(m, source)}</th>
        <td class="release-value" data-label="${t('thContext')}">${formatContext(m.ctx)}</td>
        ${['in','out'].map(key => `<td class="release-value" data-label="${priceLabel(key === 'in' ? 'thInput' : 'thOutput')}">${modelPrice(m,key)}</td>`).join('')}
        <td class="pk-column">${old ? `<span title="${t('archiveHint')}">${t('archived')}</span>` : pkControl(m)}</td>
      </tr>`;
    }).join('');
  }

  function open(id) {
    const selected = providers.has(id) ? id : active || (providers.has('openai') ? 'openai' : providers.keys().next().value);
    if (id !== selected) history.replaceState(null, '', '#releases/' + encodeURIComponent(selected));
    if (selected !== active) {
      active = selected;
      query.value = '';
      preferredDated = dated = providers.get(active).some(m => m.release);
      vendorSearch.value = '';
    }
  }

  function render() {
    vendorSearch.placeholder = t('findProvider');
    query.placeholder = t('releaseQuery');
    const identity = logo(active) + '<span>' + esc(providerName(active)) + '</span>';
    $('release-heading').innerHTML = identity;
    picker.querySelector('.provider-summary').innerHTML = identity;
    $('release-star').innerHTML = favoriteButton(active);
    renderProviders();
    renderRows();
  }

  vendorSearch.oninput = filterProviders;
  list.onclick = event => {
    if (event.target.closest('a') && picker.open) picker.dropdown.close(true);
  };
  tabs.onclick = event => {
    const tab = event.target.closest('[data-dated]');
    if (!tab) return;
    preferredDated = dated = tab.dataset.dated === 'yes';
    renderRows();
  };
  query.oninput = () => renderRows(true);
  order.onchange = () => renderRows();
  return {open, render};
}

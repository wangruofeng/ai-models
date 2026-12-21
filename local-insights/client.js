function mountInsights(scope) {
  'use strict';
  const {signal, listen} = scope;
  if (!window.insightsTestEnabled()) return;
  const $ = id => document.getElementById(id);
  let data, lang = document.documentElement.lang === 'en' ? 'en' : 'zh-CN';
  const copy = {
    'zh-CN': { recent:'最近更新的模型',brand:'模型图鉴',profile:'当前目录构成',hide:'隐藏入口',top:'回到顶部',health:'数据健康度',tasks:'任务与覆盖率',scope:'供应商',title:'数据洞察',intro:'目录收录变化与 SOTA 模型发布间隔。',loading:'正在读取目录快照…',models:'当前模型',providers:'供应商入口',samples:'历史观测日',last:'最新快照',growth:'目录数量趋势',from:'开始日期',to:'结束日期',reset:'全部',countNote:'供应商按 provider ID 统计，地区与套餐分别计数；模型按 (provider, id) 计数。曲线连接真实观测点，未记录日期不补零。',modelTrend:'模型数量',providerTrend:'供应商入口数量',rawData:'查看观测数据',date:'日期',snapshot:'快照',cadence:'SOTA 发版节奏',developer:'研发方',cadenceNote:'使用曾被标为 SOTA 的型号的发布日期，不是核对日期。同厂商各能力方向合并统计，同日发布合并一次，跨平台入口去重；月份或未知日期不参与天数计算。记录不完整，不代表厂商全部发版历史。',events:'有记录的发布',latestGap:'最近两次间隔',medianGap:'间隔中位数',releaseModels:'发布型号与依据',gap:'距上次发布',privacyNote:'统计来自目录历史快照。',reload:'重新读取历史',days:'天',insufficient:'暂无足够记录：至少需要两次有精确日期的发布，才能计算间隔。',noData:'所选范围内没有观测记录。',invalidRange:'开始日期不能晚于结束日期。',secondary:'次级来源',first:'首次记录',current:'当前工作区',error:'快照读取失败，请重试。',coverage:c=>`读取 ${c.commits} 个历史提交。历史旗舰入口中，${c.partialDate} 条只有月份、${c.missingDate} 条没有精确日期、${c.unknownDeveloper} 条研发方未确认，均不参与精确间隔计算。`,theme:'切换明暗主题',change:'区间变化'},
    en: {recent:'Recent model updates',brand:'Model Catalog',profile:'Catalog composition',hide:'Hide insights',top:'Back to top',health:'Data health',tasks:'Tasks & coverage',scope:'Provider',title:'Data insights',intro:'Catalog history and SOTA release intervals.',loading:'Loading catalog snapshots…',models:'Current models',providers:'Provider entries',samples:'Observation days',last:'Latest snapshot',growth:'Catalog trends',from:'From',to:'To',reset:'All',countNote:'Providers are counted by provider ID, including regional and plan variants. Models use unique (provider, id) pairs. Lines connect observed snapshots; missing dates are not filled with zero.',modelTrend:'Model count',providerTrend:'Provider entry count',rawData:'View observations',date:'Date',snapshot:'Snapshot',cadence:'SOTA release cadence',developer:'Developer',cadenceNote:'Release dates of models ever labeled SOTA, not verification dates. All capability tracks are combined. Same-day releases are one event per developer; platform duplicates are merged. Month-only or unknown dates are excluded from day calculations. This is not a complete release history.',events:'Recorded releases',latestGap:'Latest interval',medianGap:'Median interval',releaseModels:'Models and sources',gap:'Since previous release',privacyNote:'Statistics are based on catalog snapshots.',reload:'Read history again',days:'days',insufficient:'Not enough records: at least two releases with exact dates are needed to calculate an interval.',noData:'No observations within this range.',invalidRange:'The start date must not be later than the end date.',secondary:'Secondary source',first:'First recorded',current:'Working tree',error:'Unable to load the snapshot. Try again.',coverage:c=>`Read ${c.commits} historical commits. Historical flagship entries excluded from exact intervals: ${c.partialDate} month-only dates, ${c.missingDate} missing exact dates, ${c.unknownDeveloper} unconfirmed developers.`,theme:'Toggle theme',change:'Range change'}
  };
  const t = key => copy[lang][key];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let number;
  const days = value => value === null ? '—' : `${number(value)} ${t('days')}`;
  function applyLanguage() {
    number = new Intl.NumberFormat(lang).format;
    document.documentElement.lang = lang;
    document.title = `${t('title')} · ${t('brand')}`;
    document.querySelectorAll('[data-copy]').forEach(el => { el.textContent = t(el.dataset.copy); });
    catalogNav.sync();
    $('lang-toggle').querySelector('span').textContent = lang === 'en' ? 'EN' : '中文';
    $('lang-toggle').setAttribute('aria-label', lang === 'en' ? 'Switch to Chinese' : 'Switch to English');
    $('theme-toggle').setAttribute('aria-label', t('theme'));
    if (data) render();
    CatalogDropdown.sync();
  }
  function chart(rows, key, title) {
    if (!rows.length) return `<p class="insight-note">${esc(t('noData'))}</p>`;
    const w=520,h=250,left=52,right=18,top=32,bottom=40,plotW=w-left-right,plotH=h-top-bottom;
    const values=rows.map(r=>r[key]);
    const low=Math.min(...values),high=Math.max(...values),pad=Math.max(1,(high-low)*.18);
    const min=Math.max(0,Math.floor(low-pad)),max=Math.ceil(high+pad);
    const first=Date.parse(rows[0].date),last=Date.parse(rows.at(-1).date);
    const x = r => last===first ? left+plotW/2 : left+(Date.parse(r.date)-first)/(last-first)*plotW;
    const y = v => top+plotH-(v-min)/(max-min)*plotH;
    const points=rows.map(r=>`${x(r)},${y(r[key])}`).join(' ');
    let svg=`<svg viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(title)}"><title>${esc(title)}</title>`;
    for(let i=0;i<4;i++) {
      const v=Math.round(min+(max-min)*i/3),yy=y(v);
      svg+=`<line class="chart-grid" x1="${left}" x2="${w-right}" y1="${yy}" y2="${yy}"/><text class="chart-label" x="${left-10}" y="${yy+4}" text-anchor="end">${number(v)}</text>`;
    }
    svg+=`<polygon class="chart-area" points="${left},${top+plotH} ${points} ${x(rows.at(-1))},${top+plotH}"/><polyline class="chart-line" points="${points}"/>`;
    for(const r of rows) {
      const xx=x(r),yy=y(r[key]),bx=Math.min(w-163,Math.max(3,xx-76)),by=Math.max(2,yy-51);
      const label=`${r.date}: ${number(r[key])}`;
      svg+=`<g><circle class="chart-point" cx="${xx}" cy="${yy}" r="3"/><circle class="chart-hit" cx="${xx}" cy="${yy}" r="8" tabindex="0" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title></circle><g class="chart-tooltip"><rect x="${bx}" y="${by}" width="160" height="38" rx="4"/><text x="${bx+10}" y="${by+16}">${r.date}</text><text x="${bx+10}" y="${by+30}">${number(r[key])}</text></g></g>`;
    }
    svg+=`<text class="chart-label" x="${left}" y="${h-10}">${rows[0].date}</text>`;
    if(rows.length>1)svg+=`<text class="chart-label" x="${w-right}" y="${h-10}" text-anchor="end">${rows.at(-1).date}</text>`;
    return svg+'</svg>';
  }
  function renderGrowth() {
    if(!data)return;
    const from=$('date-from').value,to=$('date-to').value;
    const invalid=from&&to&&from>to;
    $('range-error').textContent=invalid?t('invalidRange'):'';
    const rows=invalid?[]:data.history.filter(r=>(!from||r.date>=from)&&(!to||r.date<=to));
    for(const [key,prefix,title] of [['models','model','modelTrend'],['providers','provider','providerTrend']]) {
      $(prefix+'-chart').innerHTML=chart(rows,key,t(title));
      const change=rows.length?rows.at(-1)[key]-rows[0][key]:null;
      $(prefix+'-change').textContent=change===null?'':`${t('change')} ${change>0?'+':''}${number(change)}`;
    }
    $('history-rows').innerHTML=rows.slice().reverse().map(r=>`<tr><td>${r.date}</td><td>${number(r.models)}</td><td>${number(r.providers)}</td><td>${esc(r.revision==='working-tree'?t('current'):r.revision)}</td></tr>`).join('');
  }
  function renderCadence() {
    const vendor=data.releases.find(v=>v.name===$('developer').value);
    if(!vendor) { $('release-rows').innerHTML='';$('cadence-empty').textContent=t('insufficient');return; }
    $('release-count').textContent=number(vendor.events.length);
    $('latest-gap').textContent=days(vendor.latestGap);
    $('median-gap').textContent=days(vendor.medianGap);
    $('cadence-empty').textContent=vendor.events.length<2?t('insufficient'):'';
    $('release-rows').innerHTML=vendor.events.slice().reverse().map(event=>`<tr><td>${event.date}</td><td>${event.releases.map(release=>{
      const source=/^https:\/\//.test(release.source)?release.source:null;
      const displayName=(release.names || [release.name]).reduce((a,b)=>a.length<=b.length?a:b);
      return `<div class="release-ref">${source?`<a href="${esc(source)}" target="_blank" rel="noopener noreferrer">${esc(displayName)}</a>`:esc(displayName)}${release.secondary?`<small>${esc(t('secondary'))}</small>`:''}<details><summary>${lang==='en'?'Model names and IDs':'型号名称与 ID'}</summary><ul>${release.names.map(name => '<li>' + esc(name) + '</li>').join('')}</ul><small>ID<br>${release.ids.map(esc).join('<br>')}</small></details></div>`;
    }).join('')}</td><td>${event.gapDays===null?esc(t('first')):esc(days(event.gapDays))}</td></tr>`).join('');
  }
  let health;
  function renderRecent() {
    const en = lang === 'en';
    if (!data.recent?.added || !data.recent?.released) {
      $('recent-lists').replaceChildren();
      $('recent-note').textContent = en
        ? 'This snapshot lacks recent model data. Reload history after updating the snapshot or restarting the development server.'
        : '当前快照缺少模型更新记录。请在更新快照或重启开发服务后，点击「重新读取历史」。';
      return;
    }
    $('recent-note').textContent = en
      ? 'Up to 8 models per group, major developers first. Added dates come from catalog history, excluding the initial snapshot. Releases require an exact date. Common platform aliases are merged.'
      : '每组按日期列出最近 8 款，优先展示主流厂商。收录日取目录历史首次出现的日期，排除首份快照中的存量。上线日取精确到日的发布日期。常见平台别名已合并。';
    $('recent-lists').innerHTML = ['added', 'released'].map(field => {
      const added = field === 'added';
      const title = added ? (en ? 'New to the catalog' : '新收录') : (en ? 'New releases' : '新上线');
      const { featured = [], others = [] } = data.recent?.[field] || {};
      function rows(items) {
        return items.map(row => {
          const name = esc(row.name);
          const link = !added && /^https?:\/\//i.test(row.source)
            ? `<a href="${esc(row.source)}" target="_blank" rel="noopener noreferrer">${name} ↗</a>` : name;
          return `<li><time>${esc(row[field])}</time><span>${link}</span><small title="${esc(row.providers.join(', '))}">${esc(row.brand || row.providers[0])}</small></li>`;
        }).join('');
      }
      return `<article><h3>${title}</h3><ul>${rows(featured)}</ul>
        ${featured.length ? '' : (en ? 'No featured updates' : '暂无主流厂商更新')}
        ${others.length ? `<details class="insight-data"><summary>${en ? 'Other models' : '其他模型'} · ${others.length}</summary><ul>${rows(others)}</ul></details>` : ''}
        </article>`;
    }).join('');
  }
  function renderHealth() {
    const en = lang === 'en';
    const root = $('health-body');
    if (!health || health.score == null) {
      root.textContent = en ? 'No catalog data available for scoring.' : '暂无可评分的目录数据。';
      return;
    }
    const names = en ? {
      identity:'Entry identity', tasks:'Task annotations', price:'Billing details',
      release:'Release evidence', context:'Text context', traits:'Model attributes'
    } : {
      identity:'入口标识', tasks:'任务标注', price:'计费信息',
      release:'发布依据', context:'文本上下文', traits:'模型属性'
    };
    const rules = en ? {
      identity:'Known provider, nonempty name and ID, unique provider–ID pair.',
      tasks:'At least one task with an ID, inputs, outputs and source URL.',
      price:'Nonnegative input and output rates, variable rates or a sourced monetary quote. Excludes subscription-only entries.',
      release:'A valid month or day with a source URL.',
      context:'Positive integer context size for text or code generation entries.',
      traits:'Both origin and open-weight flags have explicit yes or no values.'
    } : {
      identity:'供应商已登记，名称与 ID 非空，供应商与模型 ID 组合唯一。',
      tasks:'至少一项任务有标识、输入、输出和来源网址。',
      price:'有非负输入输出价、明确的浮动价或附来源的金额说明。排除按订阅套餐计费的入口。',
      release:'发布日期精确到月或日，日期有效且附有来源网址。',
      context:'仅检查标注为文本或代码生成的入口，要求上下文为正整数。',
      traits:'国产和开放权重两项均明确标注是或否。'
    };
    const {score, parts} = health;
    const grade = (en ? ['Excellent','Good','Fair','Needs work'] : ['优秀','良好','一般','待改善'])
      [score >= 90 ? 0 : score >= 80 ? 1 : score >= 70 ? 2 : 3];
    const priority = [...parts].sort((a,b) => b.loss - a.loss).find(p => p.loss > 0);
    const summary = priority ? (en
      ? `Largest deduction: ${names[priority.id]} (−${priority.loss.toFixed(2)}). Review ${number(priority.issues.length)} entries.`
      : `优先检查「${names[priority.id]}」。${number(priority.issues.length)} 个入口未通过，扣 ${priority.loss.toFixed(2)} 分。`)
      : (en ? 'All applicable checks passed.' : '所有适用检查均已通过。');
    root.innerHTML = `<div class="health-grid">
      <div class="health-overview">
        <div class="health-ring">
          <svg viewBox="0 0 164 164" fill="none" stroke-width="10" aria-hidden="true">
            <circle cx="82" cy="82" r="77" stroke="var(--bg-hover)" />
            ${score > 0 ? `<circle cx="82" cy="82" r="77" stroke="var(--provider-text)" stroke-linecap="round"
              transform="rotate(-90 82 82)" pathLength="100" stroke-dasharray="${score} 100" />` : ''}
          </svg>
          <div><strong>${score.toFixed(1)}</strong><span>/ 100 · ${grade}</span></div>
        </div>
        <p>${summary}</p>
      </div>
      <div class="health-parts">${parts.map(p => {
        const pct = p.total ? 100*p.passed/p.total : 0;
        const failed = number(p.issues.length);
        return `<details><summary>
          <span>${names[p.id]} <small>${p.weight}%</small></span>
          <span class="health-meter"><i style="width:${pct}%"></i></span>
          <span>${p.total ? pct.toFixed(1)+'%' : '—'}</span>
          <b>${p.loss ? '−'+p.loss.toFixed(2) : '—'}</b>
        </summary><p>${rules[p.id]} <strong>${en ? 'Passed' : '通过'} ${number(p.passed)} / ${number(p.total)} · ${en ? 'Review' : '待检查'} ${failed}</strong></p>
        ${p.issues.length ? '<ul tabindex="0"></ul>' : ''}
        </details>`;
      }).join('')}</div></div>
      <p class="insight-note">${en
        ? 'Current catalog, all providers. Expand a row for its rules and flagged entries. Score = weighted mean of pass rates, excluding inapplicable checks. Excellent ≥90, good ≥80, fair ≥70. Measures completeness and consistency, not factual accuracy.'
        : '基于当前全站目录，展开分项可查看规则与待检查清单。总分为各项通过率的加权平均，不适用项不计入。90 分起优秀，80 分起良好，70 分起一般。评分衡量记录完整性和一致性，未逐条核验事实准确性。'}</p>`;
    // 待检查条目可能上千，展开时再生成对应的列表。
    $('health-body').querySelectorAll('details').forEach((row, index) => {
      const list = row.querySelector('ul');
      if (!list) return;
      row.addEventListener('toggle', () => {
        if (!row.open || list.childElementCount) return;
        list.innerHTML = parts[index].issues.map(m => `<li>${esc(m.p)} / ${esc(m.id)}</li>`).join('');
      });
    });
  }

  function renderScope() {
    const en = lang === 'en';
    const rows = data.profile.breakdown;
    const selected = $('scope').value;
    const subset = selected ? rows.filter(row => row.id === selected) : rows;
    const sum = key => subset.reduce((n, row) => n + row[key], 0);
    const total = sum('total');
    const counts = new Map();
    for (const row of subset) {
      for (const [task, count] of Object.entries(row.tasks)) counts.set(task, (counts.get(task) || 0) + count);
    }
    const pending = number(total - sum('classified'));
    $('scope-summary').textContent = en
      ? `${number(total)} entries · ${counts.size} tasks · ${number(sum('sota'))} SOTA · ${pending} unclassified. An entry can support several tasks.`
      : `${number(total)} 个入口，覆盖 ${counts.size} 项任务，含 ${number(sum('sota'))} 个旗舰入口，${pending} 个入口待分类。同一入口可支持多项任务。`;
    function bars(values) {
      return values.map(([name, count]) => {
        const share = total ? 100 * count / total : 0;
        return `<div class="scope-bar"><span>${esc(name)}</span><i style="--share:${share}%"></i><b>${number(count)}</b><small>${share.toFixed(1)}%</small></div>`;
      }).join('');
    }
    const tasks = [...counts].sort((a,b) => b[1] - a[1]).map(([id, n]) => [taxonomy.label(id), n]);
    const limit = 5;
    const remaining = tasks.length - limit;
    const more = en ? `Show ${remaining} more ${remaining === 1 ? 'task' : 'tasks'}` : `展开剩余 ${remaining} 项任务`;
    $('task-bars').innerHTML = `<h3>${en ? 'Entries by task' : '各任务入口数'}</h3>` +
      (tasks.length ? bars(tasks.slice(0, limit)) : '<p class="insight-note">' + (en ? 'No classified entries.' : '暂无已分类入口。') + '</p>') +
      (remaining > 0 ? `<details class="task-tail">
        <summary><span>${more}</span><span>${en ? 'Show less' : '收起'}</span></summary>
        ${bars(tasks.slice(limit))}
      </details>` : '');
    $('coverage-bars').innerHTML = `<h3>${en ? 'Data coverage' : '数据完整度'}</h3>` + bars([
      [en ? 'Task labels' : '任务标注', sum('classified')],
      [en ? 'Release date' : '发布日期', sum('dated')],
      [en ? 'Context size' : '上下文长度', sum('context')],
      [en ? 'Token rates' : '输入输出单价', sum('priced')]
    ]) + '<p class="insight-note">' + (en
      ? 'Percentages use all entries in the selected scope. Token rates require both input and output prices. Per-song and per-image prices are excluded.'
      : '占比按所选范围的全部入口计算。单价完整度只统计同时具备输入和输出 token 单价的入口，按首、按张等计费方式不计入。') + '</p>';
  }

  function renderCatalogProfile() {
    let section = $('catalog-profile');
    if (!section) {
      section = document.createElement('section');
      section.id = 'catalog-profile';
      section.className = 'insight-section';
      $('release-cadence').before(section);
    }
    const en = lang === 'en';
    const { total, largest, context: windows, weights: availability } = data.profile;
    const percent = new Intl.NumberFormat(lang, {
      style: 'percent', maximumFractionDigits: 1
    });
    const share = n => total ? percent.format(n / total) : '—';
    const context = [
      ['< 128k', windows.short], ['128k – < 1M', windows.medium],
      ['≥ 1M', windows.long], [en ? 'Unknown' : '未记录', windows.unknown]
    ];
    const weights = [
      [en ? 'Open weights' : '已公开权重', availability.open],
      [en ? 'Closed weights' : '未公开权重', availability.closed],
      [en ? 'Unconfirmed' : '待确认', availability.unknown]
    ];
    function table(title, rows) {
      return '<article><h3>' + title + '</h3><table><thead><tr><th>' +
        (en ? 'Group' : '分组') + '</th><th>' + (en ? 'Entries' : '入口数') +
        '</th><th>' + (en ? 'Share' : '占比') + '</th></tr></thead><tbody>' +
        rows.map(([label, count]) => '<tr><td class="share-label" style="--share:' + (total ? 100 * count / total : 0) + '%">' + esc(label) + '</td><td>' + number(count) +
          '</td><td>' + share(count) + '</td></tr>').join('') + '</tbody></table></article>';
    }
    const concentration = share(largest.reduce((sum, row) => sum + row[1], 0));
    section.innerHTML = '<h2>' + (en ? 'Catalog composition' : '当前目录构成') +
      '</h2><p class="insight-note">' + (en
        ? 'The five largest providers account for ' + concentration + ' of current catalog entries. All shares use provider–model pairs.'
        : '收录入口最多的五个供应商合计占 ' + concentration + '。以下占比均按当前目录中的供应商与模型 ID 组合计算。') +
      '</p><div class="profile-tables">' +
      table(en ? 'Largest providers' : '供应商收录前五', largest) +
      table(en ? 'Context window (tokens)' : '上下文窗口（tokens）', context) +
      table(en ? 'Weight availability' : '权重开放情况', weights) + '</div>';
  }
  function render() {
    const last=data.history.at(-1);
    $('stat-models').textContent=number(last.models);$('stat-providers').textContent=number(last.providers);
    $('stat-samples').textContent=number(data.history.length);$('stat-last').textContent=last.date;
    $('coverage-note').textContent=t('coverage')(data.coverage);
    renderRecent();
    renderHealth();
    const previousScope = $('scope').value;
    const rows = data.profile.breakdown || [];
    $('task-insights').hidden = !rows.length;
    if (rows.length) {
      $('scope').innerHTML = '<option value="">' + (lang === 'en' ? 'All providers' : '全部供应商') + '</option>' +
        rows.map(row => `<option value="${esc(row.id)}">${esc(row.id)} · ${number(row.total)}</option>`).join('');
      if (rows.some(row => row.id === previousScope)) $('scope').value = previousScope;
      $('scope').dropdown.sync();
      renderScope();
    }
    renderGrowth();renderCadence();renderCatalogProfile();
  }
  const refreshNote = $('refresh-note');
  async function load(refresh = false) {
    const prior = data;
    if (prior) refreshNote.textContent = lang === 'en' ? 'Checking…' : '正在检查…';
    $('insight-status').hidden=Boolean(prior);$('insight-status').textContent=t('loading');$('reload-insights').disabled=true;
    try {
      const [next, catalog] = await Promise.all([
        loadCatalogJSON('local-insights/snapshot.json', refresh),
        loadCatalogJSON('data.json', refresh).catch(() => null)
      ]);
      if (signal.aborted) return;
      if (!next.history?.length) throw new Error('No snapshots');
      const from = $('date-from').value, to = $('date-to').value;
      const previousHealth = health;
      health = catalog ? catalogHealth(catalog) : null;
      if (catalog) catalogNav.secondary(catalog, signal).catch(() => {});
      data = next;
      for(const id of ['date-from','date-to']) {$(id).min=data.history[0].date;$(id).max=data.history.at(-1).date;}
      $('date-from').value = prior && from !== prior.history[0].date ? from : data.history[0].date;
      $('date-to').value = prior && to !== prior.history.at(-1).date ? to : data.history.at(-1).date;
      const previous=$('developer').value;
      $('developer').innerHTML=data.releases.map(v=>`<option value="${esc(v.name)}">${esc(v.name)} · ${v.events.length}</option>`).join('');
      if(data.releases.some(v=>v.name===previous))$('developer').value=previous;
      else if(data.releases.some(v=>v.name==='OpenAI'))$('developer').value='OpenAI';
      $('developer').dropdown.sync();
      $('insight-content').hidden=false;$('insight-status').hidden=true;render();
      if (prior) {
        const unchanged = JSON.stringify(previousHealth) === JSON.stringify(health) && ['recent', 'history', 'profile', 'releases', 'coverage'].every(key =>
          JSON.stringify(prior[key]) === JSON.stringify(next[key]));
        const time = new Date().toLocaleTimeString(lang);
        const result = unchanged ? (lang === 'en' ? 'No changes' : '数据无变化') :
          (lang === 'en' ? 'Data updated' : '数据已更新');
        refreshNote.textContent = time + ' · ' + result;
      }
    } catch(error) {
      if (signal.aborted) return;
      if (prior) {
        data = prior;
        refreshNote.textContent = lang === 'en' ? 'Refresh failed. Try again.' : '刷新失败，请重试。';
        return;
      }
      $('insight-status').textContent=t('error');$('insight-content').hidden=true;
      const retry=document.createElement('button');retry.type='button';retry.textContent=t('reload');retry.addEventListener('click', () => load(true));$('insight-status').append(' ',retry);
    } finally {if (!signal.aborted) $('reload-insights').disabled=false;}
  }
  $('scope').addEventListener('change', renderScope);
  listen($('lang-toggle'), 'click',()=>{lang=lang==='en'?'zh-CN':'en';try{localStorage.setItem('pi-lang',lang)}catch(_){}applyLanguage()});
  listen($('theme-toggle'), 'click',()=>{const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=theme;try{localStorage.setItem('pi-theme',theme)}catch(_){}});
  for(const id of ['date-from','date-to'])$(id).addEventListener('change',renderGrowth);
  $('range-reset').addEventListener('click',()=>{$('date-from').value=data.history[0].date;$('date-to').value=data.history.at(-1).date;renderGrowth()});
  $('developer').addEventListener('change',renderCadence);$('reload-insights').addEventListener('click', () => load(true));
  $('hide-insights').onclick = () => setInsightsTest(false);
  applyLanguage();load();
}

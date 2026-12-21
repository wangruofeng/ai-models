// 在导航插入首张图片前监听，覆盖动态列表和懒加载图片。
document.addEventListener('load', event => {
  if (event.target instanceof HTMLImageElement) event.target.classList.add('image-loaded');
}, true);

// 所有静态入口共用一套导航。目录内的子视图保留筛选和对比状态。
const catalogNav = (() => {
  const paths = {
    grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    trophy: 'M6 3h12v5q0 8-6 8T6 8ZM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 16v4m-4 1h8',
    podium: 'M3 20V10h6v10m0-10V4h6v16m0-7h6v7M2 20h20',
    calendar: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7.5 3v4m9-4v4M3 10h18M7 14h2m3 0h2m-7 3.5h2',
    compare: 'M2.5 2.5 7 3.5 18 14.5 14.5 18 3.5 7ZM12 8.5l5-5 4.5-1-1 4.5-5 5M8.5 12 6 14.5M9.5 18l2.5-2.5M4.5 13l6.5 6.5M13 19.5l6.5-6.5M7.75 16.25 3 21m18 0-4.75-4.75M2 20l2 2m16 0 2-2',
    code: 'm7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
    search: 'M17.7 10.4a7.4 7.4 0 1 1-14.8 0 7.4 7.4 0 1 1 14.8 0Zm-2 5.3 5.3 5.4',
    check: 'M3 12l6 6L21 6',
    plus: 'M12 4v16M4 12h16',
    panel: 'M3 6q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM9 4v16',
    clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2',
    history: 'M3 12a9 9 0 1 0 2-6L2 9M2 4v5h5m5-2v5l3 2',
    globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-6 0a4 10 0 1 1-8 0 4 10 0 1 1 8 0ZM2 12h20',
    sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
    moon: 'M20.8 14.2a9.2 9.2 0 0 1-11-11 9.1 9.1 0 1 0 11 11Z',
    about: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.1',
    chevron: 'm9 6 6 6-6 6',
    sortDown: 'M8 4v16m-4-4 4 4 4-4m3-12h7m-7 5h5m-5 5h3',
    building: 'M2 21h20M5 21V4q0-1 1-1h8q1 0 1 1v17m0-11h5v11M8 7h3m-3 4h3m-3 4h3',
    copy: 'M9 8h10q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2V10q0-2 1-2ZM4 15q-1 0-1-2V5q0-2 2-2h9q1 0 1 2',
    cross: 'M6 6l12 12M6 18 18 6',
    menu: 'M4 6h16M4 12h16M4 18h16',
    list: 'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
    share: 'M12 14V2m-4 4 4-4 4 4M5 10H4v11h16V10h-1',
    bar: 'M4 20V10m5 10V3m6 17V7m5 13V12',
  };
  const $ = id => document.getElementById(id);
  const icon = name => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  const nav = document.querySelector('.sticky-nav');
  let page = nav.dataset.page;
  let home = page === 'catalog' ? '' : 'index.html';
  const routes = {
    catalog: [home || '#catalog', 'grid', '模型目录', 'Catalog'],
    leaderboard: ['leaderboard.html', 'podium', '评测榜单', 'Leaderboard'],
    sota: ['sota.html', 'trophy', 'SOTA 榜单', 'SOTA'],
    releases: [home + '#releases', 'calendar', '发布历史', 'Releases'],
    compare: [home + '#compare', 'compare', '模型 PK', 'Compare'],
    api: [home + '#api', 'code', 'API 地址', 'API endpoints'],
    insights: ['insights.html', 'bar', '数据洞察', 'Data insights'],
    changelog: ['changelog.html', 'history', '更新日志', 'Changelog'],
    about: ['about.html', 'about', '关于项目', 'About']
  };
  const labels = {
    brand: ['模型图鉴', 'Model Catalog'],
    workspace: ['工作台', 'Workspace'], find: ['快速查找', 'Quick search'],
    saved: ['收藏的供应商', 'Saved providers'], all: ['全部供应商', 'All providers'],
    hint: ['点击供应商旁的星标收藏', 'Star a provider to save it here'],
    verified: ['旗舰核对于', 'SOTA verified'], collapse: ['切换侧栏 (⌘B)', 'Toggle sidebar (⌘B)'],
    menu: ['导航菜单', 'Menu'], close: ['关闭菜单', 'Close menu']
  };
  function link(key) {
    const [url, glyph] = routes[key];
    const counter = key === 'sota' ? 'total-flagships' : key === 'compare' ? 'compare-count' : '';
    return `<a data-route="${key}" href="${url}" ${key === 'api' ? 'id="api-open"' : ''}>
      ${icon(glyph)}<span data-nav="${key}"></span>${counter ? `<small id="${counter}"></small>` : ''}</a>`;
  }
  const logo = '<a class="wordmark" href="index.html" data-i18n-title="catalog"><img src="icon.svg?v=5" alt="" width="32" height="32"><span data-nav="brand">Model Catalog</span></a>';
  const links = ['catalog','leaderboard','sota','releases','compare','api'].map(link).join('');
  const extra = link('changelog') + link('about');
  const saved = `<div class="saved">
    <div class="saved-label"><span data-nav="saved"></span><a href="${home}#providers" data-hint="all">${icon('plus')}</a></div>
    <div id="saved-list"></div>
    <a href="${home}#providers" class="all-providers">${icon('building')}<span data-nav="all"></span><small id="total-providers"></small></a>
  </div>`;
  const side = `<div class="sidebar" id="nav-links">
    ${logo}
    ${links}${link('insights')}
    ${saved}<div class="nav-extra">${extra}</div></div>`;
  const menuButton = `<button id="nav-menu" data-hint="menu" aria-expanded="false" aria-controls="nav-links">${icon('menu')}</button>`;
  const searchButton = `<button data-search data-hint="find">${icon('search')}</button>`;
  const crumb = `<button id="collapse" data-hint="collapse" aria-keyshortcuts="Meta+B">${icon('panel')}</button>
    <span class="breadcrumb"><a href="index.html" data-nav="workspace"></a>${icon('chevron')}<strong id="current-view"></strong></span>
    <span id="verified" hidden>${icon('clock')}<span data-nav="verified"></span><time></time></span>`;
  nav.innerHTML = `<div class="nav-bar">
    ${menuButton}${logo}${crumb}
    <div class="nav-controls">
      ${searchButton}
      <button id="lang-toggle" data-i18n-title="langTitle">${icon('globe')}<span></span></button>
      <button id="theme-toggle">${icon('moon')}${icon('sun')}</button>
    </div></div>
    <button class="scrim" data-hint="close" tabindex="-1"></button>${side}`;

  const insights = nav.querySelector('[data-route="insights"]');
  function syncInsights() {
    insights.hidden = !window.insightsTestEnabled();
    if (insights.hidden && page === 'insights') location.replace('index.html');
  }
  syncInsights();
  window.addEventListener('pageshow', syncInsights);
  window.addEventListener('storage', syncInsights);

  let active = page;
  let lastLanguage, lastCatalog, savedKey;
  function setPage(next) {
    if (next !== page) {
      page = nav.dataset.page = next;
      home = page === 'catalog' ? '' : 'index.html';
      for (const key of ['catalog','releases','compare','api']) {
        nav.querySelector('[data-route="' + key + '"]').href = home + '#' + key;
      }
      nav.querySelectorAll('.saved-label a, .all-providers').forEach(a => a.href = home + '#providers');
    }
    const view = location.hash.slice(1).split('/')[0];
    sync(next === 'catalog' && ['api','releases','compare'].includes(view) ? view : next);
  }
  function sync(view = active) {
    active = view;
    const index = document.documentElement.lang === 'zh-CN' ? 0 : 1;
    const name = key => routes[key] ? routes[key][2 + index] : labels[key][index];
    if (lastLanguage !== index) {
      lastLanguage = index;
      nav.querySelectorAll('[data-nav]').forEach(el => el.textContent = name(el.dataset.nav));
      nav.querySelectorAll('[data-hint]').forEach(el => {
        el.title = name(el.dataset.hint);
        el.setAttribute('aria-label', el.title);
      });
    }
    nav.querySelectorAll('[data-route]').forEach(link => {
      if (link.dataset.route === active) {
        if (!link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'page');
      } else if (link.hasAttribute('aria-current')) link.removeAttribute('aria-current');
    });
    if ($('current-view').textContent !== name(active)) $('current-view').textContent = name(active);
  }

  function renderSaved(data, favorites, name, brand) {
    const key = JSON.stringify(favorites.map(id => [id, name(id), brand(id)]));
    if (lastCatalog === data && key === savedKey) return;
    lastCatalog = data;
    savedKey = key;
    const marked = data.models.filter(m => m.sota);
    $('total-flagships').textContent = marked.filter(m => m.sota.display).length;
    $('total-providers').textContent = data.providers.length;
    const date = marked.map(m => m.sota.verifiedAt).filter(Boolean).sort().pop();
    $('verified').hidden = !date;
    if (date) $('verified').querySelector('time').textContent = date;
    const list = $('saved-list');
    list.replaceChildren();
    for (const id of favorites) {
      const item = document.createElement('a');
      item.href = 'index.html?provider=' + encodeURIComponent(id) + '#catalog';
      item.dataset.saved = id;
      item.innerHTML = '<span></span><small></small>';
      item.querySelector('span').textContent = name(id);
      item.title = name(id);
      const count = marked.filter(m => m.p === id).length;
      item.querySelector('small').textContent = count ? '✦ ' + count : '';
      const img = new Image(18,18);
      img.alt = '';
      img.className = 'brand-icon';
      img.src = 'assets/brands/' + brand(id) + '.svg';
      item.prepend(img);
      list.appendChild(item);
    }
    if (!favorites.length) {
      list.innerHTML = '<p data-nav="hint"></p>';
      list.firstChild.textContent = labels.hint[document.documentElement.lang === 'zh-CN' ? 0 : 1];
    }
  }

  const menu = $('nav-menu');
  function expand(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  }
  const toggleMenu = () => expand(!nav.classList.contains('is-open'));
  const toggleSidebar = () => document.body.classList.toggle('collapsed');
  menu.onclick = toggleMenu;
  $('collapse').onclick = toggleSidebar;
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) expand(false);
  });
  nav.addEventListener('focusout', e => {
    if (e.relatedTarget && !nav.contains(e.relatedTarget)) expand(false);
  });
  function search() {
    if (active === 'api') $('api-search').focus();
    else if (active === 'releases') $('release-search').focus();
    else if (active === 'leaderboard') $('rank-search').focus();
    else if (active === 'catalog') {
      $('name-filter').focus();
      $('name-filter').select();
    } else if (page === 'catalog') location.hash = 'search';
    else nav.dispatchEvent(new Event('catalog-search'));
  }
  nav.querySelectorAll('[data-search]').forEach(el => el.onclick = search);
  document.addEventListener('keydown', e => {
    if (e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'b'
        && !e.defaultPrevented && !e.isComposing && !e.target.isContentEditable) {
      e.preventDefault();
      if (e.repeat) return;
      if (menu.offsetWidth) toggleMenu();
      else toggleSidebar();
      return;
    }
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      e.preventDefault();
      menu.focus();
      expand(false);
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      expand(false);
      search();
    }
  });
  const brands = {
    'amazon-bedrock': 'amazon-web-services', 'ant-ling': 'antgroup',
    anthropic: 'anthropic', azure: 'microsoft-azure', baseten: 'baseten', cerebras: 'cerebras',
    'cloudflare-ai-gateway': 'cloudflare', 'cloudflare-workers-ai': 'cloudflare',
    deepseek: 'deepseek', fireworks: 'fireworks', 'github-copilot': 'github-copilot',
    google: 'google', 'google-vertex': 'google', 'google-ai-ultra': 'google', groq: 'groq', huggingface: 'huggingface',
    'kimi-coding': 'kimi', meta: 'meta', minimax: 'minimax', 'minimax-cn': 'minimax',
    mistral: 'mistral', moonshotai: 'moonshot', 'moonshotai-cn': 'moonshot', nvidia: 'nvidia',
    openai: 'openai', 'openai-codex': 'openai', opencode: 'opencode', 'opencode-go': 'opencode',
    openrouter: 'openrouter', 'qwen-token-plan': 'qwen', 'qwen-token-plan-cn': 'qwen',
    'qwen-token-plan-individual': 'qwen', 'qwen-token-plan-individual-cn': 'qwen', radius: 'radius', together: 'together-ai',
    'vercel-ai-gateway': 'vercel', volcengine: 'volcengine', 'volcengine-coding-plan': 'volcengine',
    'volcengine-agent-plan': 'volcengine', xai: 'xai', xiaomi: 'xiaomi',
    'xiaomi-token-plan-ams': 'xiaomi', 'xiaomi-token-plan-cn': 'xiaomi', 'xiaomi-token-plan-sgp': 'xiaomi',
    zai: 'zai', 'zai-api': 'zai', 'zai-coding-cn': 'zhipu', 'zai-api-cn': 'zhipu'
  };

  // 侧栏计数和对比页都只保留当前目录中有效、不重复的选择。
  function comparisonModels(data, shared = []) {
    let pairs;
    if (shared.length) {
      pairs = shared.map(value => {
        try { return JSON.parse(value); } catch { return null; }
      });
    } else {
      try { pairs = JSON.parse(sessionStorage.getItem('pi-comparison')); } catch {}
    }
    if (!Array.isArray(pairs)) return [];
    const selected = new Set();
    for (const pair of pairs) {
      if (!Array.isArray(pair) || pair.length !== 2) continue;
      const model = data.models.find(m => m.p === pair[0] && m.id === pair[1]);
      if (model) selected.add(model);
    }
    return [...selected];
  }

  async function secondary(data, signal) {
    if (signal.aborted) return;
    const count = String(comparisonModels(data).length || '');
    if ($('compare-count').textContent !== count) $('compare-count').textContent = count;
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem('pi-favorite-providers')) || []; } catch {}
    const ids = data.providers.map(p => p.name).filter(id => Array.isArray(saved) && saved.includes(id));
    const details = ids.length ? await loadCatalogJSON('provider-apis.json').catch(() => []) : [];
    if (signal.aborted) return;
    renderSaved(data, ids, id => {
      const p = details.find(p => p.id === id);
      return (document.documentElement.lang === 'zh-CN' && p?.nameZh) || p?.name || id;
    }, id => brands[id] || 'model');
  }
  sync();
  return { icon, setPage, renderSaved, sync, secondary, comparisonModels, brands };
})();

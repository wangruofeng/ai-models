/* Model Catalog — 数据加载、筛选、渲染与多语言 */
function mountCatalog(scope) {
  'use strict';
  const {signal, listen} = scope;

  // 数据复核按北京时间计日。静态目录即使未重新发布，过期标记也应失效。
  const billingDay = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  var sotaList = document.getElementById('sota-models');
  const $ = id => document.getElementById(id);
  const icon = catalogNav.icon;
  var view = 'catalog';
  var sotaView = 'grid';
  if (sotaList) {
    try { if (localStorage.getItem('pi-sota-view') === 'list') sotaView = 'list'; } catch {}
    $('sota-sort').onchange = renderSotaPage;
    $('sota-grid').onclick = () => setSotaView('grid');
    $('sota-view-toggle').onclick = () => setSotaView('list');
  }
  function setSotaView(next) {
    sotaView = next;
    try { localStorage.setItem('pi-sota-view', next); } catch {}
    updateSotaView();
  }
  function updateSotaView() {
    if (!sotaList) return;
    document.querySelector('.sota-page').dataset.view = sotaView;
    $('sota-grid').setAttribute('aria-pressed', String(sotaView === 'grid'));
    $('sota-view-toggle').setAttribute('aria-pressed', String(sotaView === 'list'));
  }
  var isChangelog = document.body.classList.contains('changelog');
  const siteFooter = document.querySelector('.site-footer');
  if (siteFooter) {
    siteFooter.innerHTML = `
      <div class="footer-info">
        <span>© 2026 wangruofeng</span>
        <a href="https://wangruofeng.com/" target="_blank" rel="noopener noreferrer" data-i18n="footerBlog">Blog</a>
        <a href="https://x.com/oneruofeng" target="_blank" rel="noopener noreferrer" aria-label="X @oneruofeng"><svg class="footer-x-icon" width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a>
        <a id="footer-github" href="https://github.com/wangruofeng/ai-models" target="_blank" rel="noopener noreferrer" hidden>GitHub</a>
        <span class="footer-source">
          <span data-i18n="footerSource">Catalog sources</span>
          <a href="https://pi.dev/models">Pi</a>
          <span data-i18n="footerOfficial">Official provider docs</span>
          <a href="https://openrouter.ai/models">OpenRouter</a>
          <a href="https://models.dev/">models.dev</a>
        </span>
      </div>`;
  }
  const backToTopAnchor = siteFooter || sotaList?.closest('main');
  if (backToTopAnchor) {
    backToTopAnchor.insertAdjacentHTML('afterend', `
      <button class="back-to-top" id="back-to-top" type="button" aria-label="Back to top" title="Back to top" data-i18n-aria="backToTop" data-i18n-title="backToTop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4.6M5.6 11.2 12 4.6l6.4 6.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`);
  }
  var githubLink = document.getElementById('footer-github');
  if (githubLink) githubLink.hidden = !(
    window.location.protocol === 'file:' ||
    ['localhost', '127.0.0.1', '[::1]'].indexOf(window.location.hostname) !== -1
  );

  /* ---------- 回到顶部 ---------- */

  var backToTop = document.getElementById('back-to-top');
  if (backToTop) {
    var syncBackToTop = function () {
      backToTop.classList.toggle('is-visible', window.pageYOffset > 400);
    };
    listen(window, 'scroll', syncBackToTop, { passive: true });
    listen(window, 'resize', syncBackToTop);
    syncBackToTop();
    backToTop.addEventListener('click', function () {
      var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  var ORIGIN = 'https://pi.dev';
  var state = { query: '', providers: [], contextRanges: [], billing: [], sota: 'all', openWeights: 'all', china: 'all' };
  var FILTER_CACHE_KEY = 'pi-model-filters';
  var pkModels = [];
  var pkMode = false;
  var FAVORITES_CACHE_KEY = 'pi-favorite-providers';
  var favoriteProviders = [];
  var data = null;
  var currency = 'USD';
  var priceSort = { key: null, direction: 'none' };
  var exchange = null;
  var exchangeLoading = false;
  var exchangeError = false;
  var exchangeCacheFailed = false;
  var EXCHANGE_CACHE_KEY = 'pi-usd-exchange-rates';
  var CURRENCY_SYMBOLS = { USD: '$', CNY: 'CN¥', HKD: 'HK$', EUR: '€', JPY: 'JP¥', KRW: '₩' };
  var RATE_CURRENCIES = ['CNY', 'HKD', 'EUR', 'JPY', 'KRW'];
  var EXCHANGE_TTL = 60 * 60 * 1000;

  /* ---------- 多语言 ---------- */

  var I18N = {
    'en': {
      releases: 'Releases', releaseIntro: 'Dates refer to model releases. Prices reflect the current provider catalog.',
      findProvider: 'Search providers', releaseQuery: 'Search model or ID', dated: 'Releases', undated: 'Date unknown',
      archived: 'Archived', archiveHint: 'No longer in this catalog. Showing the last recorded context window.',
      archiveError: 'Archive unavailable. Showing the current catalog only.', releaseSource: 'Release source',
      secondarySource: 'Secondary source', releaseEmpty: 'No matching models', releaseDays: n => n === 1 ? '1 day later' : n + ' days later',
      developers: 'developers', allDevelopers: 'All developers', latest: 'Newest first', earliest: 'Oldest first',
      byDev: 'Developer', sortModels: 'Sort models', sotaGrid: 'Card view', all: 'All',
      pageSize: 'Rows per page', previous: 'Previous page', next: 'Next page',
      addModels: 'Add models', diffOnly: 'Differences only', estimate: 'Usage estimate',
      totalIn: 'Input', totalOut: 'Output', estimateNote: 'Standard token rates only. Excludes free quotas, cache, images and tiers.',
      estimatedPrice: 'Estimated cost', capabilities: 'Capabilities', comparisonEmpty: 'Choose Add models, then select two or more entries in the catalog.',
      example: 'Example request', copyCode: 'Copy code', browse: 'View models', exampleKey: 'Read the key from the environment. Check auth, model access and placeholders in the provider docs.',
      title: 'AI Model Catalog',
      catalog: 'Catalog', catalogTitle: 'AI model catalog', entries: 'models', providers: 'providers', flagships: 'flagships',
      advanced: 'Filters', shortFilters: 'Filters', shortFavorites: 'Saved', favorites: 'Favorites', unit: 'Per 1M tokens', menu: 'Menu', sort: 'Price sort',
      flat: 'All providers together', group: 'Group by provider', provider: 'Provider', copyId: 'Copy model ID',
      noProviders: 'No matching providers.', noFavorites: 'Star a provider to see its models here.', more: 'Show more', manualCopy: 'Select to copy',
      defaultSort: 'Default order',
      description: 'Catalog of AI models across providers: context window, input/output and cache pricing.',
      navAbout: 'About',
      changelog: 'Changelog',
      changelogDescription: 'Major updates to the model catalog, pricing, and API directory.',
      apiTitle: 'API endpoints',
      apiSearch: 'Search provider name or ID',
      apiSearchPlaceholder: 'Name or ID',
      apiBilling: 'Pricing',
      apiNote: 'Use the Base URL for your protocol. Replace any {placeholders} with your values. Model availability and authentication vary by provider.',
      apiProtocol: 'Protocol', apiAll: 'All protocols', apiLoading: 'Loading API endpoints…',
      apiError: 'Could not load API endpoints. Close and reopen to retry.', apiEmpty: 'No matching endpoints.',
      apiOfficial: 'Official docs', apiPi: 'Pi catalog', apiCommunity: 'Community report', apiCopy: 'Copy Base URL', apiCopied: 'Copied', apiCopyError: 'Select URL to copy',
      footerBlog: 'Blog',
      footerSource: 'Catalog sources',
      footerOfficial: 'Official provider docs',
      h1: 'Model Catalog',
      h2: 'All models',
      caption: 'All models',
      filterName: 'Search models',
      filterPlaceholder: 'Model name, ID or tag',
      pkTitle: 'Model comparison',
      pkSelect: 'Add to comparison',
      pkStart: 'View comparison',
      pkShare: 'Share comparison',
      pkShared: 'Comparison link copied',
      pkShareFallback: 'Copy this comparison link:',
      pkEnter: 'Compare',
      pkExit: 'Done',
      pkClear: 'Clear',
      pkClose: 'Close',
      pkRemove: 'Remove',
      pkRelease: 'Release date',
      pkPriceNote: 'Pricing notes',
      pkSelected: function (n) { return n ? n + ' selected' : 'Select at least two models'; },
      filterProvider: 'Filter by provider',
      favoriteProvider: 'Favorite provider',
      unfavoriteProvider: 'Remove favorite',
      filterContext: 'Context size',
      contextAny: 'Context',
      filterSota: 'SOTA status',
      filterOpen: 'Open weights',
      filterChina: 'Chinese model',
      traitYes: 'Yes',
      traitNo: 'No',
      badgeOpen: 'Open',
      badgeChina: 'Chinese',
      billingTitle: 'Billing', billingAll: 'All billing types', badgeFree: 'Free',
      billingLabels: { quota: 'Free quota', limited: 'Limited-time free', subscription: 'Subscription', paid: 'Pay per use', unknown: 'Unverified', tool: 'Paid search' },
      openHelp: 'Includes released model weights with usage restrictions; check the original license.',
      chinaHelp: 'Based on the model developer, regardless of API hosting provider.',
      sotaAll: 'All',
      sotaYes: 'SOTA only',
      sotaNo: 'Unmarked',
      sotaHelp: 'Manually verified flagship models by capability; not a cross-vendor ranking. Unmarked models may be unverified.',
      sotaCategories: { general: 'General', reasoning: 'Reasoning', coding: 'Coding', image: 'Image' },
      sotaListView: 'List view',
      sotaShowList: 'Switch to list view',
      sotaPage: 'SOTA models',
      sotaPageDescription: 'Flagships by developer, newest releases first.',
      sotaPageSource: 'Official source',
      sotaPageReleaseUnknown: 'Release date unknown',
      sotaPageLoading: 'Loading models…',
      sotaPageEmpty: 'No flagship models match these filters.',
      sotaDetail: function (categories, date) { return 'Flagship: ' + categories + ' · Verified ' + date; },
      contextUnknown: 'Unknown',
      contextSelected: function (n) { return n + ' selected'; },
      allProviders: 'All providers',
      priceCurrency: 'Price currency',
      sortNext: { none: 'Sort low to high', ascending: 'Sort high to low', descending: 'Restore default order' },
      currencyUSD: 'USD — US dollar',
      currencyCNY: 'CNY — Chinese yuan',
      currencyHKD: 'HKD — Hong Kong dollar',
      currencyEUR: 'EUR — Euro',
      currencyJPY: 'JPY — Japanese yen',
      currencyKRW: 'KRW — South Korean won',
      refreshRate: 'Refresh rate',
      rateLoading: 'Fetching the latest exchange rate…',
      rateFailed: 'Exchange rate unavailable. Prices remain in USD. Please retry.',
      rateStale: 'Refresh failed; using the last saved rate.',
      rateCacheFailed: 'Local cache unavailable; rate is valid for this visit only.',
      rateInfo: function (rate, date, code) { return '1 USD ≈ ' + rate + ' ' + code + ' · Rate date: ' + date + ' · Updated daily · Prices per 1M tokens'; },
      reset: 'Reset',
      imageText: 'Text',
      imageImage: 'Image',
      thModel: 'Model',
      thContext: 'Context',
      thInput: 'Input $/M',
      thOutput: 'Output $/M',
      thCacheRead: 'Cache read $/M',
      thCacheWrite: 'Cache write $/M',
      modelsCount: function (n) { return '(' + n + (n === 1 ? ' model)' : ' models)'); },
      modelCountSummary: function (shown, total) { return shown + ' / ' + total + ' models'; },
      empty: 'No models match the current filters.',
      loadError: 'Failed to load model data: ',
      themeLight: 'Switch to light theme',
      themeDark: 'Switch to dark theme',
      langTitle: 'Switch language',
      langLabel: 'EN',
      backToTop: 'Back to top'
    },
    'zh-CN': {
      releases: '发布历史', releaseIntro: '日期为模型原始发布日期，价格为供应商当前目录报价。',
      findProvider: '搜索供应商', releaseQuery: '搜索型号或 ID', dated: '发布记录', undated: '日期待核实',
      archived: '已归档', archiveHint: '已移出当前目录，仅展示最后收录的上下文。',
      archiveError: '归档加载失败，当前仅展示在库型号。', releaseSource: '发布来源',
      secondarySource: '第三方来源', releaseEmpty: '没有匹配的型号', releaseDays: n => '间隔 ' + n + ' 天',
      developers: '研发方', allDevelopers: '全部研发方', latest: '最新发布', earliest: '最早发布', byDev: '按研发方',
      sortModels: '模型排序', sotaGrid: '卡片视图', all: '全部',
      pageSize: '每页条数', previous: '上一页', next: '下一页',
      addModels: '添加模型', diffOnly: '只看差异', estimate: '用量估算',
      totalIn: '累计输入', totalOut: '累计输出', estimateNote: '按标准单价，不含免费额度、缓存、图像及阶梯价',
      estimatedPrice: '预估费用', capabilities: '旗舰能力', comparisonEmpty: '点击「添加模型」，在目录里选择两款或更多模型进行对比。',
      example: '接入示例', copyCode: '复制代码', browse: '浏览模型', exampleKey: '密钥从环境变量读取。请按供应商文档核对认证方式、可用模型和占位符。',
      title: '模型图鉴',
      catalog: '模型目录', catalogTitle: '模型图鉴', entries: '个模型入口', providers: '个供应商', flagships: '旗舰机型',
      advanced: '筛选', shortFilters: '筛选', shortFavorites: '收藏', favorites: '我的收藏', unit: '每百万 tokens', menu: '导航菜单', sort: '价格排序',
      flat: '跨供应商列表', group: '按供应商分组', provider: '供应商', copyId: '复制模型 ID',
      noProviders: '没有匹配的供应商。', noFavorites: '点击供应商旁的星标，即可在这里查看它的全部模型。', more: '加载更多', manualCopy: '请手动复制',
      defaultSort: '默认排序',
      description: '各大提供商的 AI 模型目录：上下文窗口、输入/输出与缓存价格。',
      navAbout: '关于',
      changelog: '更新日志',
      changelogDescription: '记录模型目录、价格和 API 地址的主要更新。',
      apiTitle: 'API 地址',
      apiSearch: '搜索供应商名称或 ID',
      apiSearchPlaceholder: '名称或 ID',
      apiBilling: '价格说明',
      apiNote: '按协议使用对应的 Base URL，并替换 {占位符}。可用模型和鉴权方式以各提供商的说明为准。',
      apiProtocol: '协议', apiAll: '全部协议', apiLoading: '正在读取 API 地址…',
      apiError: '无法读取 API 地址。关闭后重新打开即可重试。', apiEmpty: '没有匹配的 API 地址。',
      apiOfficial: '官方文档', apiPi: 'Pi 目录', apiCommunity: '社区反馈', apiCopy: '复制 Base URL', apiCopied: '已复制', apiCopyError: '请选中地址复制',
      footerBlog: '博客',
      footerSource: '目录数据来源',
      footerOfficial: '厂商官方资料',
      h1: '模型图鉴',
      h2: '全部模型',
      caption: '全部模型',
      filterName: '搜索模型',
      filterPlaceholder: '搜索模型名称、ID 或标签',
      pkTitle: '模型 PK',
      pkSelect: '加入 PK',
      pkStart: '开始 PK',
      pkShare: '分享对比',
      pkShared: '已复制对比链接',
      pkShareFallback: '请复制此对比链接：',
      pkEnter: '模型 PK',
      pkExit: '退出 PK',
      pkClear: '清空',
      pkClose: '关闭',
      pkRemove: '移除',
      pkRelease: '发布时间',
      pkPriceNote: '价格说明',
      pkSelected: function (n) { return n ? '已选 ' + n + ' 个模型' : '请选择至少两个模型'; },
      filterProvider: '选择供应商',
      favoriteProvider: '收藏厂商',
      unfavoriteProvider: '取消收藏',
      filterContext: '上下文大小',
      contextAny: '上下文',
      filterSota: 'SOTA',
      filterOpen: '是否开源',
      filterChina: '是否国产',
      traitYes: '是',
      traitNo: '否',
      badgeOpen: '开源',
      badgeChina: '国产',
      billingTitle: '计费方式', billingAll: '不限计费方式', badgeFree: '免费',
      billingLabels: { quota: '免费额度', limited: '限时免费', subscription: '订阅套餐', paid: '按量付费', unknown: '待确认', tool: '搜索另计' },
      openHelp: '包含已开放权重但带使用限制的模型，使用时请查阅原始许可证。',
      chinaHelp: '按模型研发方判断，与 API 托管平台无关。',
      sotaAll: '不限',
      sotaYes: '仅 SOTA',
      sotaNo: '未标记',
      sotaHelp: '按主要能力人工核实的供应商旗舰，不代表跨厂商排名；未标记也可能是尚未核实。',
      sotaCategories: { general: '通用', reasoning: '推理', coding: '编程', image: '图像' },
      sotaListView: '列表模式',
      sotaShowList: '切换为列表模式',
      sotaPage: 'SOTA 榜单',
      sotaPageDescription: '按发布日期浏览各研发方的旗舰模型。',
      sotaPageSource: '官方依据',
      sotaPageReleaseUnknown: '发布日期未知',
      sotaPageLoading: '正在读取模型…',
      sotaPageEmpty: '暂无符合当前筛选条件的旗舰模型。',
      sotaDetail: function (categories, date) { return '旗舰能力：' + categories + ' · 核对日期：' + date; },
      contextUnknown: '未知',
      contextSelected: function (n) { return '已选 ' + n + ' 项'; },
      allProviders: '全部供应商',
      priceCurrency: '价格货币',
      sortNext: { none: '按价格从低到高排序', ascending: '按价格从高到低排序', descending: '恢复默认顺序' },
      currencyUSD: 'USD — 美元',
      currencyCNY: 'CNY — 人民币',
      currencyHKD: 'HKD — 港币',
      currencyEUR: 'EUR — 欧元',
      currencyJPY: 'JPY — 日元',
      currencyKRW: 'KRW — 韩元',
      refreshRate: '刷新汇率',
      rateLoading: '正在查询最新可用汇率…',
      rateFailed: '汇率查询失败，价格仍以美元显示，请重试。',
      rateStale: '刷新失败，正在使用上次缓存的汇率。',
      rateCacheFailed: '本地缓存不可用，汇率仅在本次访问中生效。',
      rateInfo: function (rate, date, code) { return '1 美元 ≈ ' + rate + ' ' + t('currency' + code).split(' — ')[1] + ' · 汇率日期：' + date + ' · 按日更新 · 价格单位：每百万 tokens'; },
      reset: '重置',
      imageText: '文本',
      imageImage: '图片',
      thModel: '模型名称',
      thContext: '上下文',
      thInput: '输入 $/M',
      thOutput: '输出 $/M',
      thCacheRead: '缓存读 $/M',
      thCacheWrite: '缓存写 $/M',
      modelsCount: function (n) { return '(' + n + ' 个模型)'; },
      modelCountSummary: function (shown, total) { return shown + ' / ' + total + ' 个模型'; },
      empty: '没有符合当前筛选条件的模型。',
      loadError: '加载模型数据失败：',
      themeLight: '切换为浅色主题',
      themeDark: '切换为深色主题',
      langTitle: '切换语言',
      langLabel: '中文',
      backToTop: '回到顶部'
    }
  };

  var LANGS = ['en', 'zh-CN'];

  function detectLang() {
    try {
      var saved = localStorage.getItem('pi-lang');
      if (saved && LANGS.indexOf(saved) !== -1) return saved;
    } catch (e) { /* ignore */ }
    return /^zh\b|zh-/i.test(navigator.language || '') ? 'zh-CN' : 'en';
  }

  var lang = detectLang();

  function t(key) {
    var dict = I18N[lang];
    return dict[key] != null ? dict[key] : I18N['en'][key];
  }

  function applyI18n() {
    document.documentElement.lang = lang;
    var pageTitle = isChangelog ? 'changelog' : sotaList ? 'sotaPage' : '';
    document.title = pageTitle ? t(pageTitle) + ' · ' + t('h1') : t('title');
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', t(pageTitle ? pageTitle + 'Description' : 'description'));
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n'));
      if (v != null) el.textContent = v;
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n-aria'));
      if (v != null) el.setAttribute('aria-label', v);
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      var v = t(el.getAttribute('data-i18n-title'));
      if (v != null) el.title = v;
    });
    catalogNav.sync();
    refreshToggleLabels();
    if (isChangelog) return;
    CatalogDropdown.sync();
    updateSotaView();
    if (sotaList) return;
    updatePKToggle();
    const billing = $('billing-filter').dropdown;
    billing.panel.innerHTML = ['all', ...billingTypes].map(key => {
      const label = key === 'all' ? t('billingAll') : key === 'free' ? t('badgeFree') : t('billingLabels')[key];
      return `<label><input type="checkbox" value="${key}">${label}<small></small></label>`;
    }).join('');
    billing.values = state.billing;
    document.querySelector('#task-filter summary').textContent = taxonomy.label('tasks');
    els.nameFilter.placeholder = t('filterPlaceholder');
    document.getElementById('provider-search').placeholder = t('apiSearchPlaceholder');
    document.getElementById('api-search').placeholder = t('apiSearchPlaceholder');
    updateCurrencyUI();
    updateSortUI();
    updateContextSummary();
  }

  function setLang(next) {
    lang = next;
    try { localStorage.setItem('pi-lang', next); } catch (e) { /* ignore */ }
    applyI18n();
    if (data) {
      if (sotaList) {
        renderSotaPage();
        return;
      }
      buildProviderSelect();
      route();
    }
  }

  function refreshToggleLabels() {
    var theme = document.documentElement.dataset.theme || 'auto';
    if (els.themeToggle) {
      var label = t(theme === 'dark' ? 'themeLight' : 'themeDark');
      els.themeToggle.setAttribute('aria-label', label);
      els.themeToggle.title = label;
    }
    if (els.langToggle) els.langToggle.querySelector('span').textContent = t('langLabel');
  }

  var els = {
    tbody: document.getElementById('models-tbody'),
    count: document.getElementById('model-count'),
    nameFilter: document.getElementById('name-filter'),
    providerFilter: document.getElementById('provider-filter'),
    contextFilter: document.getElementById('context-filter'),
    sotaFilter: document.getElementById('sota-filter'),
    openWeightsFilter: document.getElementById('open-weights-filter'),
    chinaFilter: document.getElementById('china-filter'),
    reset: document.getElementById('reset-filters'),
    themeToggle: document.getElementById('theme-toggle'),
    langToggle: document.getElementById('lang-toggle'),
    currencySelect: document.getElementById('currency-select'),
    rateStatus: document.getElementById('exchange-status'),
    rateRefresh: document.getElementById('refresh-rate')
  };

  /* ---------- 工具 ---------- */

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function formatContext(v) {
    if (typeof v !== 'number') return escapeHtml(v == null ? '—' : v);
    if (v >= 1000000) return Number((v / 1000000).toFixed(2)) + 'M';
    if (v >= 1000) return Number((v / 1000).toFixed(2)) + 'K';
    return String(v);
  }

  function formatPrice(value) {
    if (value == null) return '—';
    if (typeof value !== 'number') return escapeHtml(value);
    var code = exchange ? currency : 'USD';
    var amount = code === 'USD' ? value : value * exchange.rates[code];
    var digits = code === 'USD' ? 8 : Math.max(2, Math.min(8, 3 - Math.floor(Math.log10(amount || 1))));
    var price = amount.toFixed(digits).replace(/(\.\d{2}\d*?)0+$/, '$1');
    return CURRENCY_SYMBOLS[code] + price;
  }

  function priceLabel(key) {
    return t(key).replace(' $/M', '').replace(' ', ' ');
  }

  /* ---------- 汇率：美元原价保持不变，仅在展示时换算 ---------- */

  function validExchange(value) {
    return value && value.rates && RATE_CURRENCIES.every(function (code) {
      return Number.isFinite(value.rates[code]) && value.rates[code] > 0;
    }) &&
      /^\d{4}-\d{2}-\d{2}$/.test(value.date) &&
      Number.isFinite(value.fetchedAt) && value.fetchedAt > 0 && value.fetchedAt <= Date.now();
  }

  function updateCurrencyUI() {
    els.currencySelect.dropdown.sync();
    ['thInput', 'thOutput', 'thCacheRead', 'thCacheWrite'].forEach(function (key) {
      document.querySelectorAll('[data-i18n="' + key + '"]').forEach(el => el.textContent = priceLabel(key));
    });
    els.rateRefresh.hidden = currency === 'USD';
    els.rateRefresh.disabled = exchangeLoading;
    var messages = [];
    if (currency !== 'USD') {
      if (exchange) messages.push(t('rateInfo')(exchange.rates[currency], exchange.date, currency));
      if (exchangeLoading) messages.push(t('rateLoading'));
      if (exchangeError) messages.push(t(exchange ? 'rateStale' : 'rateFailed'));
      if (exchange && exchangeCacheFailed) messages.push(t('rateCacheFailed'));
    }
    els.rateStatus.textContent = messages.join(' ');
    els.rateStatus.hidden = messages.length === 0;
  }

  async function loadExchange(force) {
    if (exchangeLoading) return;
    if (!exchange) {
      try {
        var saved = JSON.parse(localStorage.getItem(EXCHANGE_CACHE_KEY));
        if (validExchange(saved)) exchange = saved;
      } catch (err) { /* 缓存损坏或存储被禁用，继续查询 */ }
    }
    if (!force && exchange && Date.now() - exchange.fetchedAt < EXCHANGE_TTL) {
      updateCurrencyUI();
      if (data) render();
      return;
    }
    exchangeLoading = true;
    exchangeError = false;
    updateCurrencyUI();
    if (data) render();
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 10000);
    try {
      var response = await fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=' + RATE_CURRENCIES.join(','), {
        signal: controller.signal, cache: 'no-store'
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      var result = await response.json();
      var next = { rates: result.rates, date: result.date, fetchedAt: Date.now() };
      if (result.base !== 'USD' || result.amount !== 1 || !validExchange(next)) {
        throw new Error('Invalid exchange rate');
      }
      exchange = next;
      exchangeCacheFailed = false;
      try { localStorage.setItem(EXCHANGE_CACHE_KEY, JSON.stringify(exchange)); }
      catch (err) { exchangeCacheFailed = true; }
    } catch (err) {
      exchangeError = true;
    } finally {
      clearTimeout(timeout);
      if (signal.aborted) return;
      exchangeLoading = false;
      updateCurrencyUI();
      if (data) render();
    }
  }

  function updateSortUI() {
    var mobile = document.getElementById('mobile-sort');
    mobile.innerHTML = '<option value="">' + t('defaultSort') + '</option>' + Object.entries({ ctx: 'thContext', ...sortLabels }).map(function ([key, label]) {
      return '<option value="' + key + ':ascending">' + priceLabel(label) + ' ↑</option><option value="' + key + ':descending">' + priceLabel(label) + ' ↓</option>';
    }).join('');
    mobile.value = priceSort.key && priceSort.direction !== 'none' ? priceSort.key + ':' + priceSort.direction : '';
    mobile.dropdown.sync();
    document.querySelectorAll('[data-sort]').forEach(function (button) {
      var direction = button.dataset.sort === priceSort.key ? priceSort.direction : 'none';
      button.closest('th').setAttribute('aria-sort', direction);
      button.querySelector('.sort-indicator').textContent =
        direction === 'ascending' ? '↑' : direction === 'descending' ? '↓' : '↕';
      button.title = t('sortNext')[direction];
    });
  }

  function comparePrices(a, b) {
    var left = a[priceSort.key];
    var right = b[priceSort.key];
    var leftValid = typeof left === 'number' && Number.isFinite(left);
    var rightValid = typeof right === 'number' && Number.isFinite(right);
    if (!leftValid || !rightValid) return Number(rightValid) - Number(leftValid);
    return (left - right) * (priceSort.direction === 'ascending' ? 1 : -1);
  }

  /* 平台标识与模型品牌分开匹配，避免将聚合平台当成模型研发方。 */
  var PROVIDER_BRANDS = catalogNav.brands;
  var MODEL_BRANDS = [
    [/deepseek/i, 'deepseek'], [/claude/i, 'claude'], [/gemini/i, 'gemini'], [/gemma/i, 'gemma-google'],
    [/qwen|qwq|qvq/i, 'qwen'], [/glm|z-ai\//i, 'zhipu'], [/kimi|moonshot/i, 'kimi'],
    [/minimax/i, 'minimax'], [/mimo|xiaomi/i, 'xiaomi'], [/gpt|chatgpt|\bo[134](?:[- /]|$)/i, 'openai'],
    [/llama|muse[- ]|meta\//i, 'meta'], [/grok/i, 'xai'],
    [/mistral|mixtral|ministral|magistral|codestral|devstral|pixtral|voxtral/i, 'mistral'],
    [/nemotron|nvidia|cosmos/i, 'nvidia'], [/nova[- .]|amazon\//i, 'amazon-web-services'],
    [/bytedance|doubao|seed[- ]/i, 'bytedance'], [/hunyuan|tencent|\bhy[34]/i, 'tencent'],
    [/stepfun|step-[235]/i, 'stepfun'], [/longcat/i, 'longcat'], [/cohere|command[- ]/i, 'cohere'],
    [/ai21|jamba/i, 'ai21labs-jamba'], [/perplexity|sonar/i, 'perplexity'],
    [/inclusionai|\b(?:ling|ring)-/i, 'antgroup']
  ];

  function orderProviders(ids, prioritizeFavorites) {
    var groups = new Map();
    ids.forEach(function (id) {
      var family = PROVIDER_BRANDS[id] || id;
      if (family === 'zai') family = 'zhipu';
      if (id === 'kimi-coding') family = 'moonshot';
      if (!groups.has(family)) groups.set(family, []);
      groups.get(family).push(id);
    });
    var ordered = Array.from(groups.values()).flat();
    if (prioritizeFavorites) {
      var favorites = new Set(favoriteProviders);
      ordered.sort(function (a, b) { return Number(favorites.has(b)) - Number(favorites.has(a)); });
    }
    return ordered;
  }

  function brandIcon(brand) {
    return '<img class="brand-icon" src="assets/brands/' + (brand || 'model') + '.svg" width="18" height="18" alt="" aria-hidden="true" loading="lazy" decoding="async">';
  }

  var providerDetails = new Map();
  var providerDirectoryRequest;

  function loadProviderDirectory() {
    if (!providerDirectoryRequest) {
      providerDirectoryRequest = loadCatalogJSON('provider-apis.json').then(function (providers) {
        if (signal.aborted) return;
        providerDetails = new Map(providers.map(function (provider) { return [provider.id, provider]; }));
        if (data) {
          if (sotaList) renderSotaPage();
          else {
            buildProviderSelect();
            render();
          }
        }
        return providers;
      }).catch(function (error) {
        providerDirectoryRequest = null;
        throw error;
      });
    }
    return providerDirectoryRequest;
  }

  function providerName(id) {
    var provider = providerDetails.get(id);
    const fallback = { 'google-ai-ultra': 'Google AI Ultra', 'openai-codex': 'OpenAI Codex', radius: 'Radius' };
    return provider ? (lang === 'zh-CN' && provider.nameZh || provider.name) : fallback[id] || id;
  }

  function providerIdentity(id) {
    var name = providerName(id);
    return '<span class="provider-identity">' + brandIcon(PROVIDER_BRANDS[id]) + ' ' +
      (name === id ? '' : escapeHtml(name) + ' ') + '<code>' + escapeHtml(id) + '</code></span>';
  }

  function modelBrand(model) {
    if (model.sota?.display?.brand === 'zai') return 'zai';
    var name = model.id + ' ' + model.n;
    for (var i = 0; i < MODEL_BRANDS.length; i++) {
      if (MODEL_BRANDS[i][0].test(name)) return MODEL_BRANDS[i][1];
    }
    return null;
  }

  var capability = 'all';
  function initSotaFilters() {
    const picker = $('sota-developer');
    const names = new Set(data.models.filter(m => m.sota?.display).map(m => m.sota.display.developer));
    const spareArt = ['helix', 'turbine', 'magnet', 'heart', 'hourglass', 'processor']
      .filter(art => !Array.from(sotaArtwork.values()).includes(art));
    for (const name of [...names].sort((a, b) => a.localeCompare(b, 'en'))) {
      if (!sotaArtwork.has(name) && spareArt.length) sotaArtwork.set(name, spareArt.shift());
      picker.add(new Option(name, name));
    }
    const params = new URLSearchParams(location.search);
    const developer = params.get('developer');
    picker.value = names.has(developer) ? developer : '';
    picker.dropdown.sync();
    const requested = params.get('capability');
    if (Object.hasOwn(t('sotaCategories'), requested)) capability = requested;
    picker.onchange = applySotaFilters;
  }

  function applySotaFilters() {
    const url = new URL(location.href);
    const developer = $('sota-developer').value;
    if (developer) url.searchParams.set('developer', developer);
    else url.searchParams.delete('developer');
    if (capability !== 'all') url.searchParams.set('capability', capability);
    else url.searchParams.delete('capability');
    history.replaceState(history.state, '', url);
    renderSotaPage();
  }

  var sotaFilters = document.getElementById('sota-filters');
  if (sotaFilters) sotaFilters.addEventListener('click', function (event) {
    var button = event.target.closest('[data-capability]');
    if (!button || !data) return;
    capability = button.dataset.capability;
    applySotaFilters();
    sotaFilters.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  });

  function modelTitle(model) {
    // 只省略聚合平台为名称添加的研发方前缀，保留完整 ID 和来源。
    return escapeHtml(model.sota?.display ? model.n.replace(/^[^:]+: /, '') : model.n);
  }

  function capabilities(model) {
    return model.sota.categories.map(key => '<span>' + t('sotaCategories')[key] + '</span>').join('');
  }

  // 同一开发方在不同筛选、排序下使用固定装置和配色。
  const sotaArtwork = new Map(Object.entries({
    OpenAI: 'gyro', 'Google Gemini': 'prism', MiniMax: 'pulse', 'Z.ai': 'matrix',
    Anthropic: 'amber', DeepSeek: 'quantum', Meta: 'infinity', xAI: 'singularity',
    Qwen: 'octahedron', NVIDIA: 'circuit', Mistral: 'knot', StepFun: 'layers',
    ByteDance: 'ribbon', Kimi: 'iris', Meituan: 'gold', Cohere: 'star',
    Tencent: 'honeycomb', Xiaomi: 'battery', inclusionAI: 'lotus',
  }));

  // 有上下方向的装置仅小幅摆动，环形装置可以连续旋转。
  const rotatingArt = new Set(['gyro', 'pulse', 'quantum', 'knot', 'iris', 'star', 'turbine', 'honeycomb']);
  const artObserver = sotaList && 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle('in-view', entry.isIntersecting);
  }) : null;
  if (artObserver) {
    artObserver.observe(document.querySelector('.lab-landscape img'));
    signal.addEventListener('abort', () => artObserver.disconnect(), { once: true });
  }

  function renderSotaPage() {
    if (!data) return;
    const order = $('sota-sort').value;
    const all = data.models.filter(m => m.sota?.display)
      .sort((a, b) => (b.release?.date || '').localeCompare(a.release?.date || ''));
    const developer = $('sota-developer').value;
    const scoped = developer ? all.filter(m => m.sota.display.developer === developer) : all;
    $('lab-order').textContent = order === 'latest' && lang === 'zh-CN' ? '按发布时间倒序' : $('sota-sort').selectedOptions[0].textContent;
    const matches = (model, key) => key === 'all' || model.sota.categories.includes(key);
    sotaFilters.innerHTML = Object.entries({ all: t('all'), ...t('sotaCategories') }).map(([key, label]) =>
      `<button data-capability="${key}" aria-pressed="${capability === key}">${label}<small>${scoped.filter(m => matches(m, key)).length}</small></button>`
    ).join('');
    const entries = scoped.filter(m => matches(m, capability));
    $('lab-count').textContent = entries.length;
    $('developer-count').textContent = new Set(entries.map(m => m.sota.display.developer)).size;
    if (order === 'earliest') entries.sort((a, b) => (a.release?.date || '9999').localeCompare(b.release?.date || '9999'));
    if (order === 'developer') entries.sort((a, b) => a.sota.display.developer.localeCompare(b.sota.display.developer, lang));
    const cards = entries.map(m => {
      const { release, sota, id } = m;
      const art = sotaArtwork.get(sota.display.developer);
      const date = release ? `<a href="${escapeHtml(release.source)}" target="_blank" rel="noopener noreferrer"><time datetime="${escapeHtml(release.date)}">${escapeHtml(release.date)}</time></a>` : t('sotaPageReleaseUnknown');
      const info = t('sotaDetail')(sota.categories.map(key => t('sotaCategories')[key]).join(' / '), sota.verifiedAt);
      return `<li class="sota-event"><article class="sota-card" data-provider="${escapeHtml(m.p)}">
        ${art ? `<img class="form${rotatingArt.has(art) ? ' rotating' : ''}" alt="" loading="lazy" decoding="async" src="assets/lab/${art}.webp">` : ''}
        <header>${brandIcon(modelBrand(m) || sota.display.brand)} ${escapeHtml(sota.display.developer)}${date}</header>
        <div class="sota-main"><h2><a href="index.html?model=${encodeURIComponent(id)}" title="${escapeHtml(id)}">${modelTitle(m)}</a></h2>
          <code>${escapeHtml(id)}</code><div class="sota-capabilities">${capabilities(m)}</div>
        </div>
        <footer><span>${t('thContext')}<b>${formatContext(m.ctx)}</b></span>
          <a href="${escapeHtml(sota.source)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(info)}">${t('sotaPageSource')}</a></footer>
      </article></li>`;
    });
    if (artObserver) sotaList.querySelectorAll('.form').forEach(img => artObserver.unobserve(img));
    sotaList.innerHTML = cards.length ? '<ol class="sota-cards">' + cards.join('') + '</ol>' : '<p>' + t('sotaPageEmpty') + '</p>';
    if (artObserver) sotaList.querySelectorAll('.form').forEach(img => artObserver.observe(img));
  }

  /* ---------- 渲染 ---------- */

  function updateContextSummary() {
    document.getElementById('context-summary').textContent = state.contextRanges.length ? t('contextSelected')(state.contextRanges.length) : t('contextAny');
  }

  function filteredModels() {
    var terms = (state.query.toLowerCase().match(taxonomy.tokens) || []).map(function (term) {
      return term.replace(/\s+/g, ' ');
    });
    var tagFilters = new Map([['sota', function (model) { return Boolean(model.sota); }]]);
    Object.entries({
      badgeOpen: function (model) { return model.traits?.openWeights === true; },
      badgeChina: function (model) { return model.traits?.china === true; },
      badgeFree: isFreeModel
    }).forEach(function ([key, matches]) {
      LANGS.forEach(function (locale) { tagFilters.set(I18N[locale][key].toLowerCase(), matches); });
    });
    const matches = data.models.filter(function (m) {
      if (state.favorites && !favoriteProviders.includes(m.p)) return false;
      if (state.providers.length && state.providers.indexOf(m.p) === -1) return false;
      if (state.contextRanges.length && !state.contextRanges.some(function (range) {
        if (range === 'unknown') return typeof m.ctx !== 'number';
        var bounds = range.split(':').map(Number);
        return typeof m.ctx === 'number' && m.ctx >= bounds[0] && m.ctx < bounds[1];
      })) return false;
      if (!terms.length) return true;
      var fields = [m.n, m.id, m.p, providerName(m.p)].map(function (field) { return field.toLowerCase(); });
      return terms.every(function (term) {
        const taskMatch = taxonomy.search(m, term, state.facets);
        if (taskMatch !== null) return taskMatch;
        if (tagFilters.has(term)) return tagFilters.get(term)(m);
        return fields.some(function (field) { return field.includes(term); });
      });
    });
    function attributes(m) {
      if (['openWeights', 'china'].some(function (key) {
        var value = m.traits && m.traits[key];
        if (state[key] === 'all') return false;
        if (state[key] === 'unknown') return typeof value !== 'undefined' && value !== null;
        return value !== (state[key] === 'yes');
      })) return false;
      if (state.sota === 'yes' && !m.sota) return false;
      if (state.sota === 'no' && m.sota) return false;
      return true;
    }
    const matchesBilling = m => !state.billing.length || state.billing.includes(billingType(m));
    taxonomy.render(matches.filter(m => attributes(m) && matchesBilling(m)), state.facets);
    const scoped = matches.filter(m => taxonomy.matches(m, state.facets));
    const candidates = scoped.filter(attributes);
    const counts = { all: candidates.length };
    for (const model of candidates) {
      const kind = billingType(model);
      counts[kind] = (counts[kind] || 0) + 1;
    }
    const menu = $('billing-filter').dropdown;
    for (const input of menu.panel.querySelectorAll('input')) {
      input.nextElementSibling.textContent = (counts[input.value] || 0).toLocaleString(lang);
    }
    const selected = menu.trigger.querySelector('small');
    selected.hidden = !state.billing.length;
    selected.textContent = state.billing.length;
    const priced = scoped.filter(matchesBilling);
    quickCounts = {
      all: matches.length, sota: priced.filter(m => m.sota).length,
      openWeights: priced.filter(m => m.traits?.openWeights).length,
      china: priced.filter(m => m.traits?.china).length
    };
    return candidates.filter(matchesBilling);
  }

  function currentBilling(bill) {
    return bill?.source?.startsWith('https://') && bill.verifiedAt <= billingDay && billingDay <= bill.reviewBy;
  }

  function isFreeModel(model) {
    if (model.billing?.kind !== 'free' || !currentBilling(model.billing)) return false;
    if (model.in !== 0 || model.out !== 0) return false;
    if (model.imagePricing && model.imagePricing.input !== 0) return false;
    return [model.cr, model.cw, model.imagePricing?.cachedInput].every(function (price) {
      return price == null || price === 0;
    });
  }

  var pageSize = 9;
  var page = 1;
  var lastFilters;
  var quickCounts;
  var grouped = false;
  var extraFilters = ['sota', 'openWeights', 'china'];
  var toggles = ['favorites'];
  const billingTypes = ['free', 'quota', 'limited', 'subscription', 'paid', 'unknown'];
  // 专用订阅渠道可能同时列出折算单价。普通 API 渠道不继承同品牌的会员规则。
  const planChannels = new Set([
    'github-copilot', 'openai-codex', 'kimi-coding', 'opencode-go', 'google-ai-ultra',
    'zai', 'zai-coding-cn', 'volcengine-coding-plan', 'volcengine-agent-plan',
    'qwen-token-plan', 'qwen-token-plan-cn', 'qwen-token-plan-individual', 'qwen-token-plan-individual-cn',
    'xiaomi-token-plan-ams', 'xiaomi-token-plan-sgp', 'xiaomi-token-plan-cn'
  ]);

  function billingType(m) {
    if (m.billing) {
      const kind = m.billing.kind;
      if (!currentBilling(m.billing) || !billingTypes.includes(kind)) return 'unknown';
      return kind === 'free' && !isFreeModel(m) ? 'unknown' : kind;
    }
    if (planChannels.has(m.p)) return 'subscription';
    if ([m.in, m.out].some(rate => rate === 'Varies' || (Number.isFinite(rate) && rate > 0))) return 'paid';
    // 按张、按秒等非 Token 报价必须有来源，缺失价格不推断免费。
    const note = [m.descriptionZh, m.description, m.priceNote?.zh, m.priceNote?.en].join(' ');
    return (m.source || m.priceNote?.source) && /[¥$￥]\s*\d|\d\s*美元/.test(note) ? 'paid' : 'unknown';
  }
  var sortLabels = { in: 'thInput', out: 'thOutput', cr: 'thCacheRead', cw: 'thCacheWrite' };
  var modelIndices = new Map();

  function defaultOrder(a, b) {
    return Number(favoriteProviders.includes(b.p)) - Number(favoriteProviders.includes(a.p)) ||
      (grouped ? 0 : Number(!!b.sota?.display) - Number(!!a.sota?.display)) ||
      Number(!!b.sota) - Number(!!a.sota) ||
      (b.release?.date || '').localeCompare(a.release?.date || '');
  }

  function modelPrice(model, key) {
    var value = model[key] === 'Varies' && lang === 'zh-CN' ? '浮动' : formatPrice(model[key]);
    if (!model.imagePricing) return value;
    if (key === 'out') return t('imageImage') + ' ' + value;
    if (key === 'cw') return value;
    var image = key === 'in' ? model.imagePricing.input : model.imagePricing.cachedInput;
    return t('imageText') + ' ' + value + '<br>' + t('imageImage') + ' ' + formatPrice(image);
  }

  function contextBar(ctx) {
    if (!Number.isFinite(ctx)) return '';
    const width = Math.min(100, Math.max(7, ctx / 10000));
    return '<i style="--amount:' + width + '%" aria-hidden="true"></i>';
  }

  function alternateRate(d) {
    if (d.billing?.kind === 'paid' && d.in == null && currentBilling(d.billing)) {
      return d.billing[lang === 'zh-CN' ? 'zh' : 'en'];
    }
    if (!d.tasks || d.in != null || d.out != null) return '';
    return (lang === 'zh-CN' && d.descriptionZh) || d.description || '';
  }

  function billingBadge(m) {
    const bill = m.billing;
    if (!bill) return '';
    const type = billingType(m);
    const free = type === 'free';
    const valid = currentBilling(bill) && type === bill.kind;
    const kind = valid && bill.toolOnly ? 'tool' : type;
    const label = free ? t('badgeFree') : t('billingLabels')[kind];
    if (!bill.source?.startsWith('https://')) return '<span class="trait-badge">' + label + '</span>';
    const reason = valid && bill[lang === 'zh-CN' ? 'zh' : 'en'];
    const title = [reason, bill.verifiedAt, t('apiOfficial')].filter(Boolean).join(' · ');
    return '<a class="trait-badge billing-badge' + (free ? ' free-badge' : '') +
      '" href="' + escapeHtml(bill.source) + '" target="_blank" rel="noopener noreferrer" title="' +
      escapeHtml(title) + '" aria-label="' + escapeHtml(label + ' · ' + title) + '">' + label + '</a>';
  }

  function modelDetails(d, urlOverride) {
    var description = lang === 'zh-CN' && d.descriptionZh ? d.descriptionZh : d.description;
    if (currentBilling(d.billing) && d.billing.zh) {
      const note = d.billing[lang === 'zh-CN' ? 'zh' : 'en'];
      description = [note, d.billing.verifiedAt, description].filter(Boolean).join(' · ');
    }
    if (d.priceNote) description = (description ? description + '\n' : '') + d.priceNote[lang === 'zh-CN' ? 'zh' : 'en'];
    var url = urlOverride || d.source || ORIGIN + '/models/' + encodeURIComponent(d.p) + '/' + encodeURIComponent(d.id);
    var source = d.sota && t('sotaDetail')(d.sota.categories.map(function (key) { return t('sotaCategories')[key]; }).join(' / '), d.sota.verifiedAt);
    const tasks = taxonomy.orderedTasks(d, state.facets, state.query);
    const badges = [...new Map(tasks.map(path => [path.id, path])).values()].slice(0,2).map(path =>
      '<span class="trait-badge">'+taxonomy.taskLabel(path)+'</span>').join('');
    const details = tasks.map(t => taxonomy.taskLabel(t)+(t.basis ? ' · '+taxonomy.label(t.basis) : '')+
      ' · '+t.inputs.map(taxonomy.label).join('/')+' → '+t.outputs.map(taxonomy.label).join('/')+
      ' · '+t.verifiedAt+' · '+new URL(t.source).hostname);
    description = [description, ...details, d.features?.map(taxonomy.label).join(' · ')].filter(Boolean).join('\n');
    var info = description ? '<button type="button" class="model-info" aria-label="' + escapeHtml(description) + '">i<span class="model-info-tooltip" aria-hidden="true">' + escapeHtml(description) + '</span></button>' : '';
    return '<div class="model-details"><div class="model-name"><a href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">' + modelTitle(d) + '</a>' +
      (d.sota ? '<a class="sota-badge" href="' + escapeHtml(d.sota.source) + '" target="_blank" rel="noopener noreferrer" title="' + escapeHtml(source) + '">SOTA</a>' : '') +
      (d.traits?.openWeights ? '<span class="trait-badge" title="' + escapeHtml(t('openHelp')) + '">' + t('badgeOpen') + '</span>' : '') +
      (d.traits?.china ? '<span class="trait-badge" title="' + escapeHtml(t('chinaHelp')) + '">' + t('badgeChina') + '</span>' : '') +
      billingBadge(d) +
      badges + info + '</div>' +
      (alternateRate(d) ? '<div class="task-rate">' +
        escapeHtml(alternateRate(d)) + '</div>' : '') +
      '<button class="copy-id" type="button" title="' + escapeHtml(t('copyId') + ' · ' + d.id) + '"><code>' + escapeHtml(d.id) + '</code>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1"/></svg></button></div>';
  }

  function pkControl(d) {
    return '<label class="pk-select"><input type="checkbox" data-pk-index="' + modelIndices.get(d) + '"' + (pkModels.includes(d) ? ' checked' : '') + ' aria-label="' + escapeHtml(t('pkSelect') + ' · ' + d.p + ' / ' + d.n) + '"><span aria-hidden="true">' + icon('plus') + icon('check') + '</span></label>';
  }

  function modelRow(d) {
    return '<tr class="model-row"><th scope="row" class="models-model-col"><div class="model-cell">' +
      brandIcon(modelBrand(d) || d.sota?.display?.brand) +
      modelDetails(d) + '</div></th>' +
      (grouped ? '' : '<td class="provider-col"><div>' + favoriteButton(d.p) + '<a class="models-provider-link" title="' + escapeHtml(d.p) + '" href="?provider=' + encodeURIComponent(d.p) + '">' + escapeHtml(providerName(d.p)) + '</a></div></td>') +
      '<td class="data-table-col-num context" data-label="' + t('thContext') + '"><span class="context-value">' + formatContext(d.ctx) + contextBar(d.ctx) + '</span></td>' +
      Object.entries(sortLabels).map(function ([key, label]) {
        return '<td class="data-table-col-num price-' + key + '" data-label="' + priceLabel(label) + '">' + modelPrice(d, key) + '</td>';
      }).join('') + '<td class="pk-column">' + pkControl(d) + '</td></tr>';
  }

  function groupedRows(models, sort) {
    var groups = new Map();
    models.forEach(function (model) {
      if (!groups.has(model.p)) groups.set(model.p, []);
      groups.get(model.p).push(model);
    });
    return orderProviders(data.providers.map(function (provider) { return provider.name; }), true).map(function (provider) {
      var items = groups.get(provider);
      if (!items) return '';
      return '<tr class="models-provider-row"><th scope="rowgroup" colspan="7"><div>' +
        '<a class="models-provider-link" href="?provider=' + encodeURIComponent(provider) + '">' +
        providerIdentity(provider) + '<span class="models-provider-count">' + t('modelsCount')(items.length) + '</span></a>' +
        sotaCount(items.filter(function (m) { return m.sota; }).length) + favoriteButton(provider) + '</div></th></tr>' +
        items.sort(sort).map(modelRow).join('');
    }).join('');
  }

  function updateToolbar(count) {
    var traits = extraFilters.filter(function (key) { return state[key] !== 'all'; });
    var selected = state.billing.length || taxonomy.active(state.facets) || traits.length || toggles.some(function (key) { return state[key]; });
    document.querySelectorAll('[data-quick]').forEach(function (button) {
      var key = button.dataset.quick;
      var on = key === 'all' ? !selected : extraFilters.includes(key) ? state[key] === 'yes' : !!state[key];
      button.setAttribute('aria-pressed', String(on));
    });
    var badge = document.getElementById('extra-count');
    const advancedCount = traits.length + state.facets.inputs.length + state.facets.outputs.length + state.facets.features.length;
    badge.hidden = !advancedCount;
    badge.textContent = advancedCount;
    els.reset.hidden = !(selected || state.query || state.contextRanges.length || state.providers.length || currency !== 'USD' || priceSort.direction !== 'none');
    document.querySelectorAll('.quick-filters [data-quick]').forEach(button => {
      const n = button.getAttribute('aria-pressed') === 'true' ? count : quickCounts[button.dataset.quick];
      button.querySelector('small').textContent = n.toLocaleString(lang);
    });
    els.count.title = t('modelCountSummary')(count, data.models.length);
    document.getElementById('flat-view').setAttribute('aria-pressed', String(!grouped));
    document.getElementById('group-view').setAttribute('aria-pressed', String(grouped));
    document.getElementById('provider-heading').hidden = grouped;
    document.querySelector('.models-catalog-table').classList.toggle('grouped', grouped);
    const total = Math.max(1, Math.ceil(count / pageSize));
    const signature = JSON.stringify([state, priceSort, grouped, pageSize, favoriteProviders]);
    if (signature !== lastFilters) page = 1;
    lastFilters = signature;
    page = Math.min(page, total);
    $('page-size').dropdown.root.hidden = grouped || !count;
    $('pages').hidden = grouped || total <= 1;
    const range = (grouped ? 1 : (page - 1) * pageSize + 1) + ' – ' + (grouped ? count : Math.min(page * pageSize, count));
    const n = count.toLocaleString(lang);
    $('result-range').textContent = !count ? '' : lang === 'zh-CN' ? '第 ' + range + ' 条，共 ' + n + ' 条' : range + ' of ' + n;
    const pages = [];
    for (let i = 1; i <= total; i++) {
      if (i === 1 || i === total || Math.abs(i - page) <= 1 || (page === 1 && i === 3) || (page === total && i === total - 2)) {
        pages.push('<button data-page="' + i + '"' + (i === page ? ' aria-current="page"' : '') + '>' + i + '</button>');
      } else if (pages.at(-1) !== '…') pages.push('…');
    }
    function arrow(step) {
      const label = t(step === 1 ? 'next' : 'previous');
      const next = page + step;
      return '<button aria-label="' + label + '" data-page="' + next + '"' + (next < 1 || next > total ? ' disabled' : '') + '>' + icon('chevron') + '</button>';
    }
    $('pages').innerHTML = arrow(-1) + pages.join('') + arrow(1);
  }

  function render() {
    state.facets ||= taxonomy.blank();
    saveFilters();
    if (view !== 'catalog') {
      renderPK();
      if (view === 'api') renderApiDirectory();
      if (view === 'releases') releases.render();
      return;
    }
    updateProviderSummary();
    var models = filteredModels();
    var sort = priceSort.direction === 'none' ? defaultOrder : comparePrices;
    updateToolbar(models.length);
    els.tbody.innerHTML = grouped ? groupedRows(models, sort) : models.sort(sort).slice((page - 1) * pageSize, page * pageSize).map(modelRow).join('');
    if (!models.length) {
      var emptyFavorites = state.favorites && !favoriteProviders.length;
      els.tbody.innerHTML = '<tr><td colspan="' + (grouped ? 7 : 8) + '" class="table-empty">' +
        escapeHtml(t(emptyFavorites ? 'noFavorites' : 'empty')) + '<button type="button" data-clear>' + t('reset') + '</button></td></tr>';
    }
    renderPK();
  }

  function filterProviders() {
    var text = document.getElementById('provider-search').value.trim().toLowerCase();
    els.providerFilter.querySelectorAll('.provider-option').forEach(function (row) {
      var id = row.querySelector('input').value;
      row.hidden = ![providerName(id), providerDetails.get(id)?.name, id].join(' ').toLowerCase().includes(text);
    });
    els.providerFilter.querySelector('.provider-empty').hidden = !!els.providerFilter.querySelector('.provider-option:not([hidden])');
  }

  function bindCatalogTools() {
    // 键盘切换到部分可见的筛选项时，只滚动筛选栏，避免页面跳动。
    const quickFilters = document.querySelector('.catalog-tools .quick-filters');
    quickFilters.addEventListener('focusin', ({ target }) => {
      if (!target.matches('[data-quick], #task-filter > summary, #billing-filter > summary')) return;
      const bar = quickFilters.getBoundingClientRect();
      const item = target.getBoundingClientRect();
      if (item.left < bar.left) quickFilters.scrollLeft += Math.floor(item.left - bar.left);
      else if (item.right > bar.right) quickFilters.scrollLeft += Math.ceil(item.right - bar.right);
    });
    var advanced = document.getElementById('advanced');
    // 手机复用同一组输入控件，避免两套筛选状态不同步。
    const mobile = matchMedia('(max-width: 840px)');
    const tools = document.createElement('div');
    tools.className = 'mobile-tools';
    const toolbar = document.querySelector('.toolbar');
    const switcher = document.querySelector('.catalog-tools .view-switch');
    const saved = document.querySelector('[data-quick=favorites]');
    const pricing = $('catalog-pricing');
    const filters = advanced.querySelector('.filter-options');
    function arrange() {
      if (mobile.matches) {
        toolbar.after(tools);
        tools.append(els.providerFilter, saved, pricing);
        filters.prepend(els.contextFilter);
        filters.querySelector('.mobile-sort').append(switcher);
      } else {
        advanced.before(els.providerFilter, els.contextFilter);
        advanced.after(saved, pricing);
        document.querySelector('.catalog-tools .view-controls').append(switcher);
        tools.remove();
      }
    }
    arrange();
    listen(mobile, 'change', arrange);
    var search = document.getElementById('provider-search');
    search.addEventListener('input', filterProviders);
    search.addEventListener('change', function (event) { event.stopPropagation(); });
    els.providerFilter.addEventListener('toggle', function () {
      if (!els.providerFilter.open) { search.value = ''; filterProviders(); }
    });
    listen(document, 'keydown', function (event) {
      if (event.isComposing || event.defaultPrevented) return;
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey ||
          event.target.closest('input, textarea, select, [contenteditable]')) return;
      event.preventDefault();
      CatalogDropdown.closeOutside(null);
      const field = view === 'releases' ? $('release-search') : view === 'api' ? $('api-search') : els.nameFilter;
      if (view === 'compare') { location.hash = 'search'; return; }
      field.focus();
      field.select();
    });
    document.querySelectorAll('[data-quick]').forEach(function (button) {
      button.addEventListener('click', function () {
        var key = button.dataset.quick;
        if (key === 'all') {
          state.facets = taxonomy.blank();
          state.billing = [];
          extraFilters.forEach(function (k) { state[k] = 'all'; });
          toggles.forEach(function (k) { state[k] = false; });
        } else if (extraFilters.includes(key)) state[key] = state[key] === 'yes' ? 'all' : 'yes';
        else state[key] = !state[key];
        updateFilterControls();
        render();
      });
    });
    document.querySelectorAll('.view-switch button').forEach(function (button) {
      button.addEventListener('click', function () {
        grouped = button.id === 'group-view';
        try { localStorage.setItem('pi-grouped', String(grouped)); } catch (e) { /* ignore */ }
        render();
      });
    });
    $('pages').onclick = event => {
      const target = event.target.closest('button');
      if (!target) return;
      page = Number(target.dataset.page);
      render();
      window.scrollTo(0, 0);
      $('pages').querySelector('[aria-current]')?.focus({ preventScroll: true });
    };
    $('page-size').onchange = () => {
      pageSize = Number($('page-size').value);
      try { localStorage.setItem('pi-page-size', String(pageSize)); } catch {}
      render();
      window.scrollTo(0, 0);
    };
    document.getElementById('mobile-sort').addEventListener('change', function (event) {
      var [key, direction] = event.target.value.split(':');
      priceSort = { key: key || null, direction: direction || 'none' };
      updateSortUI();
      render();
    });
    const copyTimers = new WeakMap();
    function resetCopyFeedback(copy) {
      clearTimeout(copyTimers.get(copy));
      delete copy.dataset.copied;
      delete copy.dataset.feedback;
      delete copy.dataset.manualCopy;
    }
    listen(document, 'click', async function (event) {
      if (event.target.closest('[data-clear]')) els.reset.click();
      const copy = event.target.closest('.copy-id');
      if (!copy) return;
      const code = copy.querySelector('code');
      try {
        await navigator.clipboard.writeText(code.textContent);
        resetCopyFeedback(copy);
        if (copy.closest('#models-tbody')) copy.dataset.copied = '';
        else copy.dataset.feedback = t('apiCopied');
      } catch {
        resetCopyFeedback(copy);
        copy.dataset.manualCopy = '';
        window.getSelection().selectAllChildren(code);
        copy.dataset.feedback = t('manualCopy');
      }
      copyTimers.set(copy, setTimeout(() => resetCopyFeedback(copy), 1400));
    });
  }

  /* ---------- 模型 PK ---------- */

  function updatePKToggle() {
    const toggle = $('pk-toggle');
    const label = t(pkMode ? 'pkExit' : 'pkEnter');
    toggle.innerHTML = icon(pkMode ? 'cross' : 'compare') + '<span>' + label + '</span>';
    toggle.setAttribute('aria-pressed', String(pkMode));
  }

  function renderPK() {
    const showBar = view === 'releases' ? pkModels.length > 0 : pkMode && view === 'catalog';
    $('pk-bar').hidden = !showBar;
    document.body.classList.toggle('pk-mode', showBar);
    const count = String(pkModels.length || '');
    if ($('compare-count').textContent !== count) $('compare-count').textContent = count;
    try {
      sessionStorage.setItem('pi-comparison', JSON.stringify(pkModels.map(m => [m.p, m.id])));
    } catch {}
    if ($('pk-toggle').getAttribute('aria-pressed') !== String(pkMode)) updatePKToggle();
    document.getElementById('pk-share-feedback').hidden = true;
    document.getElementById('pk-count').textContent = t('pkSelected')(pkModels.length);
    document.getElementById('pk-start').disabled = pkModels.length < 2;
    document.getElementById('pk-selected').innerHTML = pkModels.map(function (model, index) {
      return '<button class="text-control pk-chip" type="button" data-pk-remove="' + index + '" aria-label="' + escapeHtml(t('pkRemove') + ' · ' + model.p + ' / ' + model.n) + '">' + escapeHtml(model.p + ' / ' + model.n) + ' ×</button>';
    }).join('');
    if (view === 'compare') renderPKTable();
  }

  // 限额试用的零价只适用于试用额度，不是可扩展用量的标准单价。
  // 即使计费证据过期，也不能将旧的额度零价重新当成标准价格。
  function usesQuota(model) {
    return model.billing?.kind === 'quota';
  }

  function renderPKTable() {
    $('pk-total').textContent = pkModels.length;
    $('pk-share').disabled = pkModels.length < 2;
    $('diff-only').disabled = pkModels.length < 2;
    $('compare-empty').hidden = !!pkModels.length;
    $('estimator').hidden = !pkModels.length;
    document.querySelector('.pk-table-wrap').hidden = !pkModels.length;
    $('pk-table').style.setProperty('--columns', pkModels.length);
    $('estimate-table').style.setProperty('--columns', pkModels.length);
    // 逐行比较相同计价方式。图像和文本多单价不混画，缺失值不按零价处理。
    function priceCell(key) {
      var prices = pkModels.filter(m => !usesQuota(m)).map(m => m[key]).filter(Number.isFinite);
      var highest = Math.max(...prices);
      var lowest = Math.min(...prices);
      var comparable = !pkModels.some(function (m) { return m.imagePricing; }) && highest > lowest;
      return function (model) {
        if (usesQuota(model)) return '—';
        var label = modelPrice(model, key);
        if (!comparable || !Number.isFinite(model[key])) return label;
        var width = (model[key] / highest * 100).toFixed(2);
        return '<div class="comparison-price' + (model[key] === lowest ? ' minimum' : '') + '">' + label +
          '<div aria-hidden="true"><i style="width:' + width + '%"></i></div></div>';
      };
    }
    function trait(model, key) {
      var value = model.traits && model.traits[key];
      return t(value === true ? 'traitYes' : value === false ? 'traitNo' : 'contextUnknown');
    }
    var rows = [
      [lang === 'zh-CN' ? '模型 ID' : 'Model ID', m => '<button class="copy-id" title="' + t('copyId') + '"><code>' + escapeHtml(m.id) + '</code>' + icon('copy') + '</button>'],
      [taxonomy.label('tasks'), m => m.tasks?.map(t => '<a target="_blank" rel="noopener noreferrer" href="' +
        escapeHtml(t.source) + '" title="' + taxonomy.label(t.basis || 'model') + '">' + taxonomy.taskLabel(t) + '</a>').join(' · ') || '—'],
      [t('pkRelease'), function (m) {
        return m.release ? '<a href="' + escapeHtml(m.release.source) + '" target="_blank" rel="noopener noreferrer"><time datetime="' + escapeHtml(m.release.date) + '">' + escapeHtml(m.release.date) + '</time></a>' : '—';
      }],
      [t('capabilities'), m => m.sota ? '<div class="sota-capabilities">' + capabilities(m) + '</div>' : t('sotaNo')],
      [t('thContext'), m => formatContext(m.ctx) + (Number.isFinite(m.ctx) ? ' tokens' : '')],
      [priceLabel('thInput'), priceCell('in')],
      [priceLabel('thOutput'), priceCell('out')],
      [priceLabel('thCacheRead'), priceCell('cr')],
      [priceLabel('thCacheWrite'), priceCell('cw')],
    ];
    for (const [key, label] of [['openWeights', 'filterOpen'], ['china', 'filterChina']]) {
      if (pkModels.some(m => typeof m.traits?.[key] === 'boolean')) rows.push([t(label), m => trait(m, key)]);
    }
    if (pkModels.some(m => m.billing)) {
      rows.push([lang === 'zh-CN' ? '计费方式' : 'Billing', m => billingBadge(m) || '—']);
    }
    if (pkModels.some(alternateRate)) rows.push([t('pkPriceNote'), m => escapeHtml(alternateRate(m)) || '—']);
    const notes = pkModels.filter(m => m.priceNote);
    $('pk-notes').innerHTML = notes.length ? '<h3>' + t('pkPriceNote') + '</h3>' + notes.map(m =>
      `<p><strong>${modelTitle(m)} · ${escapeHtml(providerName(m.p))}</strong>
       ${escapeHtml(m.priceNote[lang === 'zh-CN' ? 'zh' : 'en'])}
       <a href="${escapeHtml(m.priceNote.source)}" target="_blank" rel="noopener noreferrer">${t('apiOfficial')}</a></p>`
    ).join('') : '';
    document.getElementById('pk-table').innerHTML = '<caption class="visually-hidden">' + t('pkTitle') + '</caption><thead><tr><th scope="col">' + icon('compare') + t('pkSelected')(pkModels.length) + '</th>' + pkModels.map(function (m, index) {
      var badge = m.sota ? '<span class="pk-sota-badge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 14.8 9.2 21.5 12 14.8 14.8 12 21.5 9.2 14.8 2.5 12 9.2 9.2Z"/><path d="M12 7.5v9M7.5 12h9"/></svg>SOTA</span>' : '';
      return '<th scope="col"' + (m.sota ? ' class="pk-sota-column"' : '') + '><div class="pk-model-heading">' + brandIcon(modelBrand(m) || m.sota?.display?.brand) + '<span class="pk-model-name">' + modelTitle(m) + '</span><span class="pk-provider">' + escapeHtml(providerName(m.p)) + '</span>' + badge + '<button class="pk-remove" type="button" data-pk-remove="' + index + '" title="' + escapeHtml(t('pkRemove') + ' · ' + m.n) + '" aria-label="' + escapeHtml(t('pkRemove') + ' · ' + m.p + ' / ' + m.n) + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button></div></th>';
    }).join('') + '</tr></thead><tbody>' + rows.map(function (row) {
      const cells = pkModels.map(row[1]);
      if (pkModels.length > 1 && $('diff-only').checked && new Set(cells.map(cell => cell.replace(/<[^>]*>/g, ''))).size === 1) return '';
      return '<tr><th scope="row">' + escapeHtml(row[0]) + '</th><td>' + cells.join('</td><td>') + '</td></tr>';
    }).join('') + '</tbody>';
    estimateUsage();
  }

  function tokens(field) {
    const raw = field.value.trim();
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)) return null;
    const n = Number(raw.replaceAll(',', ''));
    return Number.isSafeInteger(n) ? n : null;
  }

  function estimateUsage() {
    const input = tokens($('usage-in'));
    const output = tokens($('usage-out'));
    const totals = pkModels.map(m => {
      if (usesQuota(m) || m.imagePricing || input === null || output === null ||
          (input && !Number.isFinite(m.in)) || (output && !Number.isFinite(m.out))) return null;
      return ((input ? input * m.in : 0) + (output ? output * m.out : 0)) / 1e6;
    });
    const prices = totals.filter(Number.isFinite);
    const low = Math.min(...prices);
    const cells = totals.map(cost => {
      const min = cost === low && low < Math.max(...prices);
      return '<td class="' + (min ? 'minimum' : '') + '">' + formatPrice(cost) + '</td>';
    });
    $('estimate-table').innerHTML = '<tbody><tr><th scope="row">' + t('estimatedPrice') + '</th>' + cells.join('') + '</tr></tbody>';
  }

  let releases;
  let addModelsFrom = 'pick';
  // 各视图共用目录快照、货币、收藏及 PK 选择。
  function route() {
    const hash = location.hash;
    const views = {catalog: 'catalog', compare: 'pkTitle', api: 'apiTitle', releases: 'releases'};
    const target = hash.slice(1).split('/')[0];
    if (target === 'compare' && view !== 'compare') addModelsFrom = view === 'releases' ? 'releases' : 'pick';
    view = Object.hasOwn(views, target) ? target : 'catalog';
    for (const key of Object.keys(views)) $(key + '-view').hidden = view !== key;
    document.querySelector('.site-footer').hidden = view !== 'catalog';
    catalogNav.sync(view);
    document.title = view === 'catalog' ? t('title') : t(views[view]) + ' · ' + t('h1');
    const pricing = view === 'compare' ? 'pk-options' : view === 'releases' ? 'release-pricing' : 'catalog-pricing';
    $(pricing).append($('price-controls'));
    $(view === 'compare' ? 'compare-rate' : view === 'releases' ? 'release-rate' : 'catalog-rate').append(document.querySelector('.exchange-info'));
    CatalogDropdown.closeOutside(null);
    if (hash === '#pick') pkMode = true;
    if (view === 'releases') {
      releases ??= createReleaseHistory({signal, data, $, t, escapeHtml, brandIcon, providerName, favoriteButton,
        orderProviders, modelDetails, modelPrice, priceLabel, formatContext, pkControl});
      releases.open(hash.split('/')[1]);
    }
    if (view === 'api' && !providerDetails.size) {
      $('api-status').textContent = t('apiLoading');
      loadProviderDirectory().catch(() => { if (!signal.aborted) $('api-status').textContent = t('apiError'); });
    }
    render();
    window.scrollTo(0, 0);
    if (['#search', '#providers', '#pick'].includes(hash)) {
      history.replaceState(null, '', location.pathname + location.search + '#catalog');
      if (hash === '#providers') els.providerFilter.open = true;
      else els.nameFilter.focus();
    }
  }

  /* ---------- 本地筛选记录 ---------- */

  function saveFilters() {
    try {
      var defaults = !state.billing.length && !taxonomy.active(state.facets) && !toggles.some(function (key) { return state[key]; }) && !state.query && !state.providers.length && !state.contextRanges.length &&
        state.sota === 'all' && state.openWeights === 'all' && state.china === 'all' &&
        currency === 'USD' && priceSort.direction === 'none';
      if (defaults) localStorage.removeItem(FILTER_CACHE_KEY);
      else localStorage.setItem(FILTER_CACHE_KEY, JSON.stringify({ state: state, currency: currency, priceSort: priceSort }));
    } catch (err) { /* 本地存储不可用时仍可正常筛选 */ }
  }

  function restoreFilters() {
    try {
      const size = localStorage.getItem('pi-page-size');
      if (Array.from($('page-size').options).some(item => item.value === size)) {
        pageSize = Number(size);
        $('page-size').value = size;
        $('page-size').dropdown.sync();
      }
      grouped = localStorage.getItem('pi-grouped') === 'true';
      var saved = JSON.parse(localStorage.getItem(FILTER_CACHE_KEY));
      if (!saved || !saved.state) return;
      var prior = saved.state;
      state.billing = Array.isArray(prior.billing) ? billingTypes.filter(key => prior.billing.includes(key))
        : prior.free === true ? ['free'] : [];
      state.facets = prior.facets || { image: prior.image };
      toggles.forEach(function (key) { state[key] = prior[key] === true; });
      if (typeof prior.query === 'string') state.query = prior.query;
      var providers = Array.isArray(prior.providers) ? prior.providers : [prior.provider];
      state.providers = data.providers.map(function (provider) { return provider.name; }).filter(function (name) { return providers.indexOf(name) !== -1; });
      ['sota', 'openWeights', 'china'].forEach(function (key) {
        var select = els[key + 'Filter'];
        if (Array.from(select.options).some(function (option) { return option.value === prior[key]; })) state[key] = prior[key];
      });
      if (Array.isArray(prior.contextRanges)) {
        var ranges = Array.from(els.contextFilter.querySelectorAll('input'), function (input) { return input.value; });
        state.contextRanges = ranges.filter(function (range) { return prior.contextRanges.indexOf(range) !== -1; });
      }
      if (Object.prototype.hasOwnProperty.call(CURRENCY_SYMBOLS, saved.currency)) currency = saved.currency;
      var sort = saved.priceSort;
      if (sort && ['ctx', 'in', 'out', 'cr', 'cw'].indexOf(sort.key) !== -1 &&
          ['ascending', 'descending'].indexOf(sort.direction) !== -1) priceSort = { key: sort.key, direction: sort.direction };
    } catch (err) { /* 忽略损坏或不可用的本地记录 */ }
  }

  function updateFilterControls() {
    els.nameFilter.value = state.query;
    ['sota', 'openWeights', 'china'].forEach(function (key) { els[key + 'Filter'].value = state[key]; });
    updateProviderSummary();
    $('billing-filter').dropdown.values = state.billing;
    els.contextFilter.dropdown.values = state.contextRanges;
    CatalogDropdown.sync($('advanced'));
    els.currencySelect.value = currency;
    updateContextSummary();
    updateCurrencyUI();
    updateSortUI();
  }

  /* ---------- URL 状态（?provider=…，与原站一致） ---------- */

  function syncUrl() {
    var url = new URL(window.location.href);
    url.searchParams.delete('provider');
    state.providers.forEach(function (provider) { url.searchParams.append('provider', provider); });
    window.history.replaceState(null, '', url);
  }

  /* ---------- 事件 ---------- */

  function bindEvents() {
    bindCatalogTools();
    bindApiDirectory();
    const catalogPath = location.pathname;
    listen(window, 'hashchange', () => {
      if (location.pathname === catalogPath) route();
    });
    function exitPK() {
      pkMode = false;
      pkModels = [];
      render();
    }
    $('pk-toggle').onclick = () => {
      if (pkMode) exitPK();
      else { pkMode = true; renderPK(); }
    };
    $('pk-start').onclick = () => { if (pkModels.length >= 2) location.hash = 'compare'; };
    $('pk-close').onclick = () => location.hash = addModelsFrom;
    $('diff-only').onchange = renderPKTable;
    for (const field of [$('usage-in'), $('usage-out')]) {
      field.onfocus = () => {
        const value = tokens(field);
        if (value !== null) field.value = String(value);
        field.select();
      };
      field.oninput = () => {
        field.setAttribute('aria-invalid', String(tokens(field) === null));
        estimateUsage();
      };
      field.onblur = () => { if (tokens(field) !== null) field.value = tokens(field).toLocaleString('en-US'); };
    }
    const table = document.querySelector('.pk-table-wrap');
    const costs = $('estimate-scroll');
    table.onscroll = () => costs.scrollLeft = table.scrollLeft;
    costs.onscroll = () => table.scrollLeft = costs.scrollLeft;
    document.getElementById('pk-share').addEventListener('click', async function () {
      var url = new URL('index.html#compare', location.href);
      pkModels.forEach(function (model) {
        url.searchParams.append('pk', JSON.stringify([model.p, model.id]));
      });
      var feedback = document.getElementById('pk-share-feedback');
      feedback.hidden = false;
      try {
        await navigator.clipboard.writeText(url.href);
        feedback.textContent = t('pkShared');
      } catch (err) {
        feedback.textContent = t('pkShareFallback');
        var input = document.createElement('input');
        input.type = 'text';
        input.readOnly = true;
        input.value = url.href;
        input.setAttribute('aria-label', t('pkShare'));
        feedback.appendChild(input);
        input.focus();
        input.select();
      }
    });
    document.getElementById('pk-clear').addEventListener('click', function () {
      if (view === 'releases') return exitPK();
      pkModels = [];
      render();
    });
    els.tbody.addEventListener('click', function (event) {
      if (!pkMode) return;
      if (event.target.closest('a, button, input, label, [tabindex]')) return;
      var row = event.target.closest('tr');
      var input = row && row.querySelector('[data-pk-index]');
      if (input) input.click();
    });
    for (const tbody of [els.tbody, $('release-rows')]) tbody.addEventListener('change', function (event) {
      var input = event.target.closest('[data-pk-index]');
      if (!input) return;
      pkMode = true;
      var model = data.models[Number(input.dataset.pkIndex)];
      if (input.checked) pkModels.push(model);
      else pkModels.splice(pkModels.indexOf(model), 1);
      if (view === 'releases' && !pkModels.length) pkMode = false;
      renderPK();
    });
    [document.getElementById('pk-selected'), $('compare-view')].forEach(function (container) {
      container.addEventListener('click', function (event) {
        var button = event.target.closest('[data-pk-remove]');
        if (!button) return;
        pkModels.splice(Number(button.dataset.pkRemove), 1);
        if (view === 'releases' && !pkModels.length) pkMode = false;
        render();
      });
    });
    document.querySelectorAll('[data-sort]').forEach(function (button) {
      button.addEventListener('click', function () {
        var key = button.dataset.sort;
        var current = priceSort.key === key ? priceSort.direction : 'none';
        var directions = ['none', 'ascending', 'descending'];
        priceSort = { key: key, direction: directions[(directions.indexOf(current) + 1) % 3] };
        updateSortUI();
        render();
      });
    });
    els.currencySelect.addEventListener('change', function () {
      currency = els.currencySelect.value;
      updateCurrencyUI();
      render();
      if (currency !== 'USD') loadExchange(false);
    });
    els.rateRefresh.addEventListener('click', function () { loadExchange(true); });

    // 长列表中重新筛选，确保第一条结果回到工具栏下方。
    function revealResults() {
      if (document.querySelector('.models-dashboard').getBoundingClientRect().top < 0) {
        document.querySelector('.toolbar').parentElement.scrollIntoView({ block: 'start' });
      }
    }
    [els.providerFilter, els.contextFilter, document.getElementById('advanced')].forEach(function (filter) {
      filter.addEventListener('change', revealResults);
    });
    els.nameFilter.addEventListener('input', function () {
      revealResults();
      state.query = els.nameFilter.value;
      render();
    });

    $('api-view').addEventListener('click', toggleFavorite);
    $('release-star').addEventListener('click', toggleFavorite);
    listen($('nav-links'), 'click', event => {
      const link = event.target.closest('[data-saved]');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      state.providers = [link.dataset.saved];
      syncUrl();
      if (view !== 'catalog') location.hash = 'catalog';
      else { render(); window.scrollTo(0, 0); }
    });
    els.providerFilter.addEventListener('click', toggleFavorite);
    els.tbody.addEventListener('click', toggleFavorite);
    function toggleFavorite(event) {
      var button = event.target.closest('[data-favorite-provider]');
      if (!button) return;
      event.stopPropagation();
      var provider = button.dataset.favoriteProvider;
      var index = favoriteProviders.indexOf(provider);
      if (index === -1) favoriteProviders.push(provider);
      else favoriteProviders.splice(index, 1);
      try { localStorage.setItem(FAVORITES_CACHE_KEY, JSON.stringify(favoriteProviders)); } catch (err) { /* ignore */ }
      buildProviderSelect();
      render();
      const container = button.closest('.api-title') ? $('api-results') : event.currentTarget;
      var replacement = container.querySelector('[data-favorite-provider="' + CSS.escape(provider) + '"]');
      if (replacement) replacement.focus({ preventScroll: event.currentTarget !== els.providerFilter });
    }

    els.providerFilter.addEventListener('change', function (event) {
      if (event.target.type !== 'checkbox') return;
      state.providers = els.providerFilter.dropdown.values;
      syncUrl();
      render();
    });

    els.reset.addEventListener('click', function () {
      state = { query: '', providers: [], contextRanges: [], billing: [], sota: 'all', openWeights: 'all', china: 'all' };
      priceSort = { key: null, direction: 'none' };
      currency = 'USD';
      CatalogDropdown.closeOutside(null);
      updateFilterControls();
      syncUrl();
      render();
      els.nameFilter.focus();
    });

    $('billing-filter').addEventListener('change', function () {
      state.billing = this.dropdown.values;
      render();
    });

    els.contextFilter.addEventListener('change', function () {
      state.contextRanges = els.contextFilter.dropdown.values;
      updateContextSummary();
      render();
    });

    ['openWeights', 'china'].forEach(function (key) {
      els[key + 'Filter'].addEventListener('change', function () {
        state[key] = els[key + 'Filter'].value;
        render();
      });
    });

    els.sotaFilter.addEventListener('change', function () {
      state.sota = els.sotaFilter.value;
      render();
    });

    listen(document, 'keydown', function (event) {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape' && event.target === els.nameFilter && state.query) return;
      if (event.key === 'Escape' && view === 'releases' && pkModels.length &&
          !(event.target.type === 'search' && event.target.value)) {
        event.preventDefault();
        exitPK();
        return;
      }
      if (event.key === 'Escape' && view !== 'catalog') {
        if (event.target.type === 'search' && event.target.value) return;
        location.hash = 'catalog';
        return;
      }
      if (event.key === 'Escape' && pkMode) {
        event.preventDefault();
        exitPK();
        document.getElementById('pk-toggle').focus();
        return;
      }
      if (event.code === 'KeyP' && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
        if (event.repeat || event.isComposing) return;
        if (event.target.closest('input:not([type=checkbox]), textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
        if (view !== 'catalog') { location.hash = 'pick'; return; }
        event.preventDefault();
        document.getElementById('pk-toggle').click();
        if (!pkMode) document.getElementById('pk-toggle').focus();
      }
    });

    // 点击 provider 分组行链接 → 本地筛选
    els.tbody.addEventListener('click', function (e) {
      var link = e.target.closest('.models-provider-link');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      var provider = new URL(link.href, window.location.href).searchParams.get('provider');
      state.providers = state.providers.length === 1 && state.providers[0] === provider ? [] : [provider];
      document.querySelector('.models-dashboard').scrollIntoView({ block: 'start' });
      syncUrl();
      render();
    });

  }

  function bindPreferences() {
    // 太阳／月亮图标在浅色与深色之间切换
    listen(els.themeToggle, 'click', function () {
      var current = document.documentElement.dataset.theme || 'auto';
      var next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('pi-theme', next); } catch (err) { /* ignore */ }
      refreshToggleLabels();
    });

    // 语言切换：EN ↔ 简体中文
    listen(els.langToggle, 'click', function () {
      setLang(lang === 'en' ? 'zh-CN' : 'en');
    });
  }

  let renderApiDirectory;
  function apiProviders() {
    const pinned = ['openai', 'anthropic', 'google', 'deepseek', 'openrouter'];
    return orderProviders([...new Set([...pinned, ...providerDetails.keys()])], true)
      .map(id => providerDetails.get(id)).filter(Boolean);
  }

  function bindApiDirectory() {
    const picker = $('api-provider');
    const search = $('api-search');
    const protocol = $('api-protocol');
    const status = $('api-status');
    const results = $('api-results');
    const sourceLabels = { official: 'apiOfficial', pi: 'apiPi', community: 'apiCommunity' };
    const names = {
      'openai-responses': 'Responses', 'openai-completions': 'Chat Completions',
      'anthropic-messages': 'Messages', 'google-generative-ai': 'Google Generative AI'
    };
    let selected = [];
    let current = 'openai';
    let language = 'Python';
    let endpointIndex = 0;
    let sample = '';

    function matches(query, text) {
      let i = 0;
      for (const c of text.toLowerCase()) {
        if (c === query[i] && ++i === query.length) return true;
      }
      return false;
    }

    function endpoints(provider) {
      return provider.endpoints.filter(e => !protocol.value || e.protocol === protocol.value)
        .sort((a, b) => Number(b.protocol === 'openai-responses') - Number(a.protocol === 'openai-responses'));
    }

    function renderExample(apis, models) {
      if (!apis[endpointIndex]) endpointIndex = 0;
      const endpoint = apis[endpointIndex];
      // 聚合网关的模型与协议未一一对应，保留占位符，避免推断可用型号。
      const firstParty = ['openai', 'anthropic', 'google'].includes(current);
      const flagship = firstParty && models.find(m => m.sota?.display && m.sota.categories.includes('general'));
      sample = apiExample(endpoint, flagship?.id || '{model_id}', language);
      const lines = sample.split('\n').map(line => {
        const content = line.split(/("[^"]*"|'[^']*'|\b(?:import|from|const|await|print|OpenAI|fetch|create)\b)/g)
          .map((part, index) => index % 2 ? `<span class="${/^["']/.test(part) ? 'literal' : 'keyword'}">${escapeHtml(part)}</span>` : escapeHtml(part)).join('');
        return `<div>${content || ' '}</div>`;
      });
      return `<div class="sample-title"><h3>${t('example')}</h3>
        <select id="sample-endpoint" aria-label="${t('apiProtocol')}">${apis.map((e, i) =>
          `<option value="${i}" ${endpointIndex === i ? 'selected' : ''}>${names[e.protocol]}${apis.filter(a => a.protocol === e.protocol).length > 1 ? ' · ' + (i + 1) : ''}</option>`).join('')}</select></div>
        <div class="sample"><div class="sample-tools">
          ${['Python','JavaScript','cURL'].map(l => `<button data-language="${l}" aria-pressed="${l === language}">${l}</button>`).join('')}
          <button id="copy-code">${icon('copy')}<span>${t('copyCode')}</span></button></div>
          <div class="sample-code" tabindex="0">${lines.join('')}</div>
        </div><p class="api-note">${icon('about')} ${t('exampleKey')}</p>`;
    }

    renderApiDirectory = function () {
      if (!providerDetails.size) return;
      const providers = apiProviders();
      const all = providers.flatMap(p => p.endpoints);
      const types = new Set(all.map(e => e.protocol)).size;
      $('api-counts').textContent = lang === 'zh-CN'
        ? `${providers.length} 个供应商，${all.length} 个接入地址，支持 ${types} 种协议。`
        : `${providers.length} providers · ${all.length} endpoints · ${types} protocols`;
      updateProviderSummary(picker, 'api-provider-summary', selected);
      const terms = search.value.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
      const filtered = providers.filter(p => (!selected.length || selected.includes(p.id)) && endpoints(p).length &&
        terms.every(term => [p.id, p.name, p.nameZh || ''].some(alias => matches(term, alias))));
      if (filtered.length && !filtered.some(p => p.id === current)) {
        current = filtered[0].id;
        endpointIndex = 0;
      }
      $('api-list').innerHTML = filtered.map(p => `<div class="api-row">
        <button data-api-id="${escapeHtml(p.id)}" title="${escapeHtml(p.id)}" aria-pressed="${p.id === current}">
          ${brandIcon(PROVIDER_BRANDS[p.id])}<span>${escapeHtml(providerName(p.id))}</span>
        </button>${favoriteButton(p.id)}</div>`).join('');
      const list = $('api-list');
      const active = list.querySelector('[data-api-id][aria-pressed=true]');
      if (active) {
        const row = active.getBoundingClientRect();
        const box = list.getBoundingClientRect();
        if (row.top < box.top || row.bottom > box.bottom) list.scrollTop += row.top - box.top;
        if (row.left < box.left || row.right > box.right) list.scrollLeft += row.left - box.left;
      }
      status.textContent = filtered.length ? '' : t('apiEmpty');
      if (!filtered.length) { results.replaceChildren(); return; }
      const p = providerDetails.get(current);
      const apis = endpoints(p);
      const models = data.models.filter(m => m.p === current).sort(defaultOrder);
      const note = info => escapeHtml(info[lang === 'zh-CN' ? 'zh' : 'en']);
      const browse = lang === 'zh-CN' ? '浏览 ' + models.length + ' 个模型' : 'View ' + models.length + ' models';
      results.innerHTML = `<header class="api-title">${brandIcon(PROVIDER_BRANDS[current])}<h2>${escapeHtml(providerName(current))}</h2>${favoriteButton(current)}
        <button id="browse-models">${browse}</button></header>
        ${p.accessNote ? `<p class="api-note">${note(p.accessNote)}</p>` : ''}
        ${p.billing ? `<p class="api-note">${note(p.billing)} <a href="${escapeHtml(p.billing.source)}" target="_blank" rel="noopener noreferrer">${t('apiBilling')}</a></p>` : ''}
        ${apis.map(e => `<div class="api-endpoint"><strong>${names[e.protocol]}</strong>
          <div class="api-address"><code>${escapeHtml(e.baseUrl)}</code>
          <button class="api-copy" title="${t('apiCopy')}" aria-label="${t('apiCopy')}">${icon('copy')}</button></div>
          <a href="${escapeHtml(e.source)}" target="_blank" rel="noopener noreferrer">${t(sourceLabels[e.sourceType])}</a></div>`).join('')}
        ${renderExample(apis, models)}`;
      CatalogDropdown.mount(results);
      $('sample-endpoint').onchange = e => {
        endpointIndex = Number(e.target.value);
        renderApiDirectory();
        $('sample-endpoint').dropdown.trigger.focus({ preventScroll: true });
      };
      $('browse-models').onclick = () => {
        state = { query: '', providers: [current], contextRanges: [], billing: [], sota: 'all', openWeights: 'all', china: 'all' };
        syncUrl();
        updateFilterControls();
        location.hash = 'catalog';
      };
    };
    search.oninput = renderApiDirectory;
    protocol.onchange = () => { endpointIndex = 0; renderApiDirectory(); };
    picker.onchange = () => {
      selected = picker.dropdown.values;
      renderApiDirectory();
    };
    $('api-list').onclick = event => {
      const button = event.target.closest('[data-api-id]');
      if (!button) return;
      current = button.dataset.apiId;
      endpointIndex = 0;
      renderApiDirectory();
      $('api-list').querySelector('[aria-pressed=true][data-api-id]').focus({preventScroll: true});
    };
    results.onclick = async event => {
      const button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.language) {
        language = button.dataset.language;
        renderApiDirectory();
        results.querySelector('[data-language][aria-pressed=true]').focus({preventScroll:true});
      } else if (button.matches('.api-copy, #copy-code')) {
        const code = button.id === 'copy-code';
        const text = code ? sample : button.previousElementSibling.textContent;
        const original = button.innerHTML;
        try {
          await navigator.clipboard.writeText(text);
          button.innerHTML = '<span class="check-icon" aria-hidden="true"></span>' + (code ? t('apiCopied') : '');
        } catch {
          window.getSelection().selectAllChildren(code ? results.querySelector('.sample-code') : button.previousElementSibling);
          button.title = t('manualCopy');
        }
        setTimeout(() => { button.innerHTML = original; }, 1400);
      }
    };
  }

  function updateProviderSummary(filter = els.providerFilter, summaryId = 'provider-summary', selected = state.providers) {
    var summary = document.getElementById(summaryId);
    summary.innerHTML = !selected.length ? escapeHtml(t('provider')) :
      (selected.length === 1 ? brandIcon(PROVIDER_BRANDS[selected[0]]) : '') +
      '<span>' + escapeHtml(selected.map(providerName).join(', ')) + '</span>';
    summary.title = selected.map(providerName).join(', ');
    filter.dropdown.values = selected;
  }

  function favoriteButton(id) {
    var favorite = favoriteProviders.indexOf(id) !== -1;
    var favoriteLabel = t(favorite ? 'unfavoriteProvider' : 'favoriteProvider') + ' · ' + providerName(id);
    return '<button class="provider-favorite" type="button" data-favorite-provider="' + escapeHtml(id) + '" aria-pressed="' + favorite + '" aria-label="' + escapeHtml(favoriteLabel) + '" title="' + escapeHtml(favoriteLabel) + '">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9Z"/></svg></button>';
  }

  function sotaCount(count) {
    return count ? '<small class="provider-sota">SOTA ' + count + '</small>' : '';
  }

  function providerOptions(ids, counts) {
    const all = `<label><input type="checkbox" value="all"><span>${escapeHtml(t('allProviders'))}</span></label>`;
    return all + ids.map(id => {
      const value = escapeHtml(id);
      const label = `<label title="${value}"><input type="checkbox" value="${value}">${brandIcon(PROVIDER_BRANDS[id])}<span>${escapeHtml(providerName(id))}</span>${sotaCount(counts?.get(id))}</label>`;
      return counts ? `<div class="provider-option">${label}${favoriteButton(id)}</div>` : label;
    }).join('');
  }

  // 仅在目录、语言或收藏变化时重建选项，连续勾选时保留焦点和滚动位置。
  function buildProviderSelect() {
    catalogNav.renderSaved(data, favoriteProviders, providerName, id => PROVIDER_BRANDS[id] || 'model');
    var counts = new Map();
    data.models.forEach(function (model) {
      if (model.sota) counts.set(model.p, (counts.get(model.p) || 0) + 1);
    });
    const ids = orderProviders(data.providers.map(provider => provider.name), true);
    els.providerFilter.querySelector('.provider-options').innerHTML = providerOptions(ids, counts);
    $('api-provider').querySelector('.provider-options').innerHTML = providerOptions(apiProviders().map(p => p.id));
    filterProviders();
  }

  function restoreFavoriteProviders() {
    try {
      var saved = JSON.parse(localStorage.getItem(FAVORITES_CACHE_KEY));
      if (Array.isArray(saved)) favoriteProviders = data.providers.map(function (provider) { return provider.name; }).filter(function (name) { return saved.indexOf(name) !== -1; });
    } catch (err) { /* 忽略损坏或不可用的收藏记录 */ }
  }

  function readUrlState() {
    var params = new URL(window.location.href).searchParams;
    pkModels = catalogNav.comparisonModels(data, params.getAll('pk'));
    pkMode = !!pkModels.length;
    const url = new URL(location.href);
    if (params.has('pk') && pkModels.length >= 2) url.hash = 'compare';
    url.searchParams.delete('pk');
    if (params.has('model') && data.models.some(m => m.id === params.get('model'))) {
      state = { query: params.get('model'), providers: [], contextRanges: [], billing: [], sota: 'all', openWeights: 'all', china: 'all' };
      url.searchParams.delete('model');
    }
    history.replaceState(null, '', url);
    if (params.has('provider')) {
      var providers = params.getAll('provider');
      state.providers = data.providers.map(function (provider) { return provider.name; }).filter(function (name) { return providers.indexOf(name) !== -1; });
    }
  }

  /* ---------- 启动 ---------- */

  bindPreferences();
  applyI18n();
  if (isChangelog) {
    loadCatalogJSON('data.json').then(data => catalogNav.secondary(data, signal)).catch(() => {});
    return;
  }

  if (!sotaList) loadProviderDirectory().catch(function () { /* Retry on opening the API directory. */ });
  loadCatalogJSON('data.json')
    .then(function (json) {
      if (signal.aborted) return;
      data = json;
      if (sotaList) {
        catalogNav.secondary(data, signal);
        initSotaFilters();
        renderSotaPage();
        return;
      }
      data.models.forEach(function (model, index) { modelIndices.set(model, index); });
      restoreFavoriteProviders();
      buildProviderSelect();
      restoreFilters();
      readUrlState();
      state.facets = taxonomy.init(data.models, state.facets || {}, (key, ids) => {
        const values = state.facets[key];
        state.facets[key] = ids.every(id => values.includes(id))
          ? values.filter(v => !ids.includes(v)) : [...new Set([...values, ...ids])];
        render();
      });
      updateFilterControls();
      syncUrl();
      bindEvents();
      route();
      if (currency !== 'USD') loadExchange(false);
    })
    .catch(function (err) {
      if (signal.aborted) return;
      if (sotaList) {
        sotaList.textContent = t('loadError') + err.message;
        return;
      }
      els.tbody.innerHTML = '<tr><td colspan="7" class="table-empty">' +
        escapeHtml(t('loadError') + err.message) + '</td></tr>';
      els.count.textContent = '—';
    });
}

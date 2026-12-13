(function () {
  'use strict';
  var lang = /^zh/i.test(navigator.language) ? 'zh-CN' : 'en';
  try { lang = localStorage.getItem('pi-lang') || lang; } catch (e) {}
  var view = 'price';
  var models = null;
  var samples = [['openai', 'openai', 'OpenAI'], ['anthropic', 'claude', 'Anthropic'], ['google', 'gemini', 'Google'], ['deepseek', 'deepseek', 'DeepSeek'], ['moonshotai', 'kimi', 'Moonshot AI']];
  var english = {
    skip: 'Skip to content', brand: 'Model Catalog', navPreview: 'Preview', navFeatures: 'Guide', navFaq: 'FAQ',
    hero: 'Find models by task, check release dates and compare prices and context windows across providers. Copy an API endpoint and code sample to get started.',
    models: 'model entries', providers: 'providers', currencies: '6 currencies', noSignup: 'No account needed',
    browse: 'Browse catalog', previewTitle: 'Flagship models', priceTab: 'Pricing', contextTab: 'Context', model: 'Model', loading: 'Loading catalog…',
    previewNote: 'Standard USD prices per million tokens', fullCatalog: 'Open full catalog',
    featuresTitle: 'Using the catalog',
    f1Title: 'Filter by task and modality', f1Text: 'For voice conversations, select audio for both input and output. Results include only models that accept and return audio within the same task.',
    f2Title: 'Compare context windows and prices', f2Text: 'Select one or more context ranges and a currency. Click an input, output or cache price heading to sort across providers in list view or within each provider in grouped view.',
    f3Title: 'Search with multiple keywords', f3Text: 'Press / to search. Separate terms with spaces to match all of them. Try “DeepSeek open” to find open-weight models. Click a model ID to copy it.',
    f4Title: 'Save your providers', f4Text: 'Star a provider in the catalog or on the API endpoints page for quick access in the sidebar. Select Favorites to see only models from saved providers.',
    f5Title: 'Explore flagship models', f5Text: 'Filter by general, reasoning, coding or image capabilities. Click a model name for catalog prices or its release date for the official source.', f5Link: 'Explore SOTA',
    f6Title: 'Track releases', f6Text: 'Choose a provider and search by name or ID to see the time between matching releases. Click a date for the source. Archived models are excluded from current price comparisons.', f6Link: 'Browse releases',
    f7Title: 'Compare models across providers', f7Text: 'Click + in the catalog or release history to select at least two models, then start the comparison. Show only differences, estimate costs from token usage or share a link to your selection.', f7Link: 'Compare models',
    f8Title: 'Copy API endpoints and examples', f8Text: 'Filter by provider and protocol. Copy a base URL or a Python, JavaScript or cURL example. Replace placeholders using the provider docs. This page never reads keys or sends sample requests.', f8Link: 'View API endpoints',
    openTag: 'Open weights', chinaTag: 'Chinese', faqTitle: 'Frequently asked questions',
    q1: 'Where does the model data come from?', a1: 'The catalog combines Pi, official provider information, OpenRouter and models.dev. Entries represent models on individual providers. The same model can appear on multiple platforms, so the entry count is not a count of unique models.',
    q2: 'How should I read prices and exchange rates?', a2: 'Table prices are per million tokens. Image models separate text and image tokens. Conversions use the latest available daily rates. Prices per image, request, character or song stay in their original currency and are excluded from token price sorting.',
    q5: 'What does the cost estimate include?', a5: 'Estimates use standard input and output token rates only. They exclude caching, images, tiered pricing and other units such as requests. A dash indicates missing rates or separate text and image prices. Shared links restore the selection using current catalog prices.',
    q3: 'What do SOTA and open-weight labels mean?', a3: 'SOTA identifies manually verified provider flagships by capability, rather than a cross-vendor ranking. The open label includes released weights with possible usage restrictions. Read the model license before use.',
    q4: 'Where are my filters and favorites saved?', a4: 'This browser saves filters, favorites, language and theme. Comparison selections stay in the current tab. Reset restores USD and default sorting while keeping favorites and selections.',
    blog: 'Blog', source: 'Base catalog from'
  };
  var nodes = Array.from(document.querySelectorAll('[data-copy]'));
  nodes.forEach(function (node) { node.dataset.original = node.textContent; });
  function esc(value) { return String(value).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function context(value) { return typeof value !== 'number' ? '—' : value >= 1000000 ? Number((value / 1000000).toFixed(2)) + 'M' : value >= 1000 ? Number((value / 1000).toFixed(2)) + 'K' : String(value); }
  function price(value) { return typeof value === 'number' ? '$' + value.toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : esc(value == null ? '—' : value); }
  function renderPreview() {
    var en = lang === 'en';
    document.querySelector('[data-copy="previewNote"]').hidden = view !== 'price';
    document.getElementById('preview-col-two').textContent = view === 'price' ? (en ? 'Input' : '输入') : (en ? 'Context' : '上下文');
    document.getElementById('preview-col-three').textContent = view === 'price' ? (en ? 'Output' : '输出') : (en ? 'Labels' : '标识');
    if (!models) return;
    document.getElementById('intro-preview').innerHTML = samples.map(function (sample) {
      var model = models.filter(function (m) {
        return m.p === sample[0] && m.sota?.display && m.sota.categories.includes('general');
      }).sort(function (a, b) { return (b.release?.date || '').localeCompare(a.release?.date || ''); })[0];
      if (!model) return '';
      var labels = [];
      if (model.sota) labels.push('SOTA');
      if (model.traits && model.traits.openWeights) labels.push(en ? 'Open' : '开源');
      if (model.traits && model.traits.china) labels.push(en ? 'Chinese' : '国产');
      return '<tr><td><div class="preview-model"><img class="brand-icon" src="assets/brands/' + sample[1] + '.svg" width="25" height="25" alt=""><div>' + esc(model.n) + '<small>' + sample[2] + '</small></div></div></td><td>' + (view === 'price' ? price(model.in) : context(model.ctx)) + '</td><td>' + (view === 'price' ? price(model.out) : esc(labels.join(' · ') || '—')) + '</td></tr>';
    }).join('');
  }
  function applyLanguage() {
    var en = lang === 'en';
    document.documentElement.lang = en ? 'en' : 'zh-CN';
    document.title = en ? 'About — AI Model Catalog' : '关于项目 — 模型图鉴';
    document.querySelector('meta[name="description"]').content = en ? 'Find AI models by task, explore flagship models and release timelines, compare context windows and prices, and copy API endpoints and code samples.' : '按任务筛选 AI 模型，查看 SOTA 榜单和发布历史，跨供应商比较上下文与价格，复制 API 地址和接入示例。';
    nodes.forEach(function (node) { node.textContent = en ? english[node.dataset.copy] : node.dataset.original; });
    catalogNav.sync();
    document.getElementById('nav-menu').setAttribute('aria-label', en ? 'Menu' : '导航菜单');
    document.getElementById('lang-toggle').title = en ? 'Switch language' : '切换语言';
    document.querySelector('#lang-toggle span').textContent = en ? 'EN' : '中文';
    document.getElementById('theme-toggle').setAttribute('aria-label', en ? 'Toggle color theme' : '切换明暗主题');
    document.querySelector('nav').setAttribute('aria-label', en ? 'Main navigation' : '主导航');
    document.querySelector('.preview-tabs').setAttribute('aria-label', en ? 'Preview content' : '预览内容');
    renderPreview();
  }
  document.getElementById('lang-toggle').addEventListener('click', function () {
    lang = lang === 'en' ? 'zh-CN' : 'en';
    try { localStorage.setItem('pi-lang', lang); } catch (e) {}
    applyLanguage();
  });
  document.getElementById('theme-toggle').addEventListener('click', function () {
    var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('pi-theme', next); } catch (e) {}
  });
  document.querySelectorAll('[data-view]').forEach(function (button) {
    button.addEventListener('click', function () {
      view = button.dataset.view;
      document.querySelectorAll('[data-view]').forEach(function (tab) { tab.setAttribute('aria-pressed', tab === button ? 'true' : 'false'); });
      renderPreview();
    });
  });
  document.querySelectorAll('.faq-section details').forEach(function (details) {
    var summary = details.querySelector('summary');
    var animation = null;
    var expanded = details.open;
    summary.addEventListener('click', function (event) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      event.preventDefault();
      var startHeight = details.getBoundingClientRect().height;
      expanded = animation ? !expanded : !details.open;
      if (animation) animation.cancel();
      details.open = true;
      details.style.overflow = 'hidden';
      var style = getComputedStyle(details);
      var endHeight = expanded ? details.getBoundingClientRect().height :
        summary.getBoundingClientRect().height + parseFloat(style.paddingTop) +
        parseFloat(style.paddingBottom) + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
      animation = details.animate([
        { height: startHeight + 'px' },
        { height: endHeight + 'px' }
      ], { duration: 240, easing: 'ease-in-out' });
      animation.onfinish = function () {
        details.open = expanded;
        details.style.overflow = '';
        animation = null;
      };
    });
  });
  applyLanguage();
  fetch('data.json').then(function (response) { if (!response.ok) throw Error('HTTP ' + response.status); return response.json(); }).then(function (data) {
    catalogNav.secondary(data);
    models = data.models;
    document.getElementById('intro-model-count').textContent = models.length.toLocaleString(lang);
    document.getElementById('intro-provider-count').textContent = data.providers.length;
    renderPreview();
  }).catch(function () {
    document.getElementById('intro-preview').innerHTML = '<tr><td colspan="3">' + (lang === 'en' ? 'Preview unavailable. Please open the full catalog.' : '预览暂时不可用，请打开完整目录。') + '</td></tr>';
  });
})();

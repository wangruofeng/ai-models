// 静态入口共用一个导航。页面模板、依赖和数据只在当前文档内复用。
(() => {
  const nav = document.querySelector('.sticky-nav');
  const files = {catalog:'index.html', leaderboard:'leaderboard.html', sota:'sota.html', about:'about.html',
    changelog:'changelog.html', insights:'insights.html'};
  const paths = new Map(Object.entries(files).map(([page, file]) => [new URL(file, location.href).pathname, page]));
  for (const [path, page] of [...paths]) paths.set(path.slice(0, -5), page);
  paths.set(new URL('.', location.href).pathname, 'catalog');
  const scripts = new Map([...document.scripts].filter(s => s.src).map(s => [s.src, Promise.resolve()]));
  const styles = new Map([...document.querySelectorAll('link[rel=stylesheet]')].map(s => [s.href, s]));
  const pages = new Map();
  let current = nav.dataset.page;
  let controller, sequence = 0;

  const metadata = 'meta[name=description], meta[name=robots], link[rel=canonical], meta[property^="og:"], meta[name^="twitter:"], script[type="application/ld+json"]';
  function template(doc) {
    const nodes = [...doc.body.children].filter(el => !el.matches('.sticky-nav, script'));
    return {
      nodes: nodes.map(el => el.cloneNode(true)),
      css: [...doc.querySelectorAll('link[rel=stylesheet]')].map(el => el.href),
      head: [...doc.head.querySelectorAll(metadata)].map(el => el.cloneNode(true))
    };
  }

  function dependency(url, css) {
    if (new URL(url).origin !== location.origin) throw Error('Unexpected dependency');
    const el = document.createElement(css ? 'link' : 'script');
    const ready = new Promise((resolve, reject) => {
      el.onload = resolve;
      el.onerror = () => { el.remove(); reject(Error(url)); };
    });
    if (css) {
      el.rel = 'stylesheet';
      el.media = 'not all';
      el.href = url;
      styles.set(url, el);
      el.ready = ready;
    } else {
      el.src = url;
      scripts.set(url, ready);
    }
    document.head.append(el);
    return ready;
  }

  async function prepare(page) {
    const response = await fetch(files[page]);
    if (!response.ok) throw Error('HTTP ' + response.status);
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    if (doc.querySelector('.sticky-nav')?.dataset.page !== page) throw Error('Invalid page');
    const target = template(doc);
    await Promise.all([
      ...target.css.map(url => styles.has(url) ? styles.get(url).ready : dependency(url, true)),
      ...[...doc.body.querySelectorAll('script[src]')].map(s => scripts.get(s.src) || dependency(s.src, false))
    ]);
    return target;
  }

  function prepareOnce(page) {
    if (!pages.has(page)) pages.set(page, prepare(page));
    return pages.get(page);
  }

  function mount(page) {
    controller = new AbortController();
    const signal = controller.signal;
    const listen = (target, type, handler, options) =>
      target.addEventListener(type, handler, {...options, signal});
    catalogNav.setPage(page);
    for (const img of document.images) {
      if (img.complete && img.naturalWidth) img.classList.add('image-loaded');
    }
    if (typeof CatalogDropdown !== 'undefined') CatalogDropdown.mount();
    const scope = {signal, listen};
    if (page === 'about') mountAbout(scope);
    else if (page === 'insights') mountInsights(scope);
    else if (page === 'leaderboard') mountLeaderboard(scope);
    else mountCatalog(scope);
  }

  async function navigate(url, back = false) {
    const id = ++sequence;
    const page = paths.get(url.pathname);
    if (page === current && back) return;
    if (page === 'insights' && !insightsTestEnabled()) {
      location.replace(files.catalog);
      return;
    }
    try {
      const target = await prepareOnce(page);
      if (id !== sequence) return;
      if (!back) history.pushState(null, '', url);
      controller.abort();
      if (typeof CatalogDropdown !== 'undefined') CatalogDropdown.closeOutside(null);
      for (const [href, style] of styles) {
        const enabled = target.css.includes(href);
        if (enabled !== (style.media !== 'not all')) style.media = enabled ? 'all' : 'not all';
      }
      for (const el of [...document.body.children]) if (el !== nav && el.tagName !== 'SCRIPT') el.remove();
      document.body.classList.remove('pk-mode');
      document.body.classList.toggle('changelog', page === 'changelog');
      document.body.append(...target.nodes.map(el => document.importNode(el, true)));
      document.head.querySelectorAll(metadata).forEach(el => el.remove());
      document.head.append(...target.head.map(el => document.importNode(el, true)));
      current = page;
      mount(page);
      window.scrollTo({top: 0, behavior: 'instant'});
      if (page !== 'catalog' && url.hash) document.getElementById(url.hash.slice(1))?.scrollIntoView();
    } catch (error) {
      if (id === sequence) {
        console.warn('Switching to full page navigation', error);
        location.replace(url);
      }
    }
  }

  pages.set(current, Promise.resolve(template(document)));
  mount(current);
  nav.addEventListener('catalog-search', () => navigate(new URL('index.html#search', location.href)));
  // 指针停留时才准备目标模块，不为路过的链接下载资源。
  if (matchMedia('(hover: hover)').matches && !navigator.connection?.saveData) {
    for (const link of nav.querySelectorAll('[data-route]')) {
      let timer;
      link.addEventListener('pointerenter', () => {
        const page = paths.get(new URL(link.href).pathname);
        if (page && !pages.has(page)) {
          timer = setTimeout(() => prepareOnce(page).catch(() => pages.delete(page)), 100);
        }
      });
      link.addEventListener('pointerleave', () => clearTimeout(timer));
    }
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !paths.has(url.pathname) || url.searchParams.has('metrics')) return;
    const page = paths.get(url.pathname);
    if (page === current && url.pathname === location.pathname && url.search === location.search) {
      sequence++;
      if (url.hash) return;
      if (location.hash) {
        event.preventDefault();
        location.hash = '';
        return;
      }
      event.preventDefault();
      window.scrollTo(0, 0);
      return;
    }
    event.preventDefault();
    navigate(url);
  });
  window.addEventListener('popstate', () => navigate(new URL(location.href), true));
})();

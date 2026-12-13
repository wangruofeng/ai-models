// 跨模块复用已解析的目录和进行中的请求。手动刷新页面会创建新的缓存。
const loadCatalogJSON = (() => {
  const entries = new Map();
  return function load(path, refresh = false) {
    const entry = entries.get(path);
    if (!refresh && entry && Date.now() < entry.expires) return entry.request;
    const next = { expires: Infinity };
    next.request = fetch(path, { cache: refresh ? 'no-store' : 'no-cache' })
      .then(response => {
        if (!response.ok) throw Error('HTTP ' + response.status);
        return response.json();
      }).then(json => {
        next.expires = Date.now() + 10 * 60 * 1000;
        return json;
      }).catch(error => {
        if (entries.get(path) === next) entries.delete(path);
        throw error;
      });
    entries.set(path, next);
    return next.request;
  };
})();

// 与页面脚本并行请求，失败时由页面自身提供重试或错误提示。
loadCatalogJSON('data.json').catch(() => {});

// 显示偏好只作用于当前站点；不作为访问权限控制。
(() => {
  const key = 'pi-insights-test';
  const url = new URL(location.href);
  const mode = url.searchParams.get('metrics');
  let fallback = false;
  function save(enabled) {
    fallback = enabled;
    try {
      if (enabled) localStorage.setItem(key, '1');
      else localStorage.removeItem(key);
      return true;
    } catch { return false; }
  }
  window.insightsTestEnabled = () => {
    try { return localStorage.getItem(key) === '1'; }
    catch { return fallback; }
  };
  if ((mode === '1' || mode === '0') && save(mode === '1')) {
    url.searchParams.delete('metrics');
    history.replaceState(history.state, '', url);
  }
  window.setInsightsTest = enabled => {
    save(enabled === true);
    const next = new URL(location.href);
    next.searchParams.delete('metrics');
    if (!enabled && document.querySelector('[data-page="insights"]')) location.replace('index.html');
    else location.replace(next);
  };
})();

// 同时用于浏览器和 Node 测试。null 表示该项不适用，不按缺失处理。
function catalogHealth({models, providers}) {
  const subscription = new Set(['zai', 'zai-coding-cn', 'volcengine-coding-plan', 'volcengine-agent-plan']);
  const text = v => typeof v === 'string' && v.trim().length > 0;
  const source = v => /^https?:\/\/[^/\s]+/.test(v);
  const key = m => JSON.stringify([m.p, m.id]);
  const ids = new Map();
  const channels = new Set(providers.map(p => p.name));
  for (const m of models) ids.set(key(m), (ids.get(key(m)) || 0) + 1);

  function price(m) {
    if (subscription.has(m.p) || m.billing?.kind === 'subscription') return null;
    const valid = v => Number.isFinite(v) && v >= 0;
    if ([m.in, m.out, m.cr, m.cw].some(v => v != null && v !== 'Varies' && !valid(v))) return false;
    if ([m.in, m.out].every(valid) || (m.in === 'Varies' && m.out === 'Varies')) return true;
    const note = [m.descriptionZh, m.description, m.priceNote?.zh, m.priceNote?.en, m.billing?.zh].join(' ');
    return source(m.priceNote?.source || m.billing?.source || m.source) && /(?:[¥$￥]\s*\d|\d\s*美元|人民币[^。]*\d)/.test(note);
  }
  function release(m) {
    const date = m.release?.date;
    if (!source(m.release?.source) || !/^\d{4}-\d\d(-\d\d)?$/.test(date)) return false;
    const day = date.length === 7 ? date + '-01' : date;
    return Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10) === day;
  }
  const rules = [
    ['identity', 20, m => text(m.p) && channels.has(m.p) && text(m.id) && text(m.n) && ids.get(key(m)) === 1],
    ['tasks', 25, m => Array.isArray(m.tasks) && m.tasks.some(t => text(t.id) && source(t.source) &&
      [t.inputs,t.outputs].every(a => Array.isArray(a) && a.length && a.every(text)))],
    ['price', 20, price],
    ['release', 15, release],
    ['context', 10, m => m.tasks?.some(t => ['text-generation','code-generation'].includes(t.id))
      ? Number.isInteger(m.ctx) && m.ctx > 0 : null],
    ['traits', 10, m => typeof m.traits?.china === 'boolean' && typeof m.traits?.openWeights === 'boolean']
  ];
  const parts = rules.map(([id, weight, test]) => {
    let total = 0;
    const issues = [];
    for (const m of models) {
      const ok = test(m);
      if (ok === null) continue;
      total++;
      if (!ok) issues.push({p:m.p, id:m.id});
    }
    return {id, weight, total, issues, passed:total - issues.length};
  });
  const weights = parts.reduce((sum, p) => sum + (p.total ? p.weight : 0), 0);
  for (const p of parts) p.loss = p.total ? 100 * p.weight / weights * p.issues.length / p.total : 0;
  const score = weights ? Math.max(0, 100 - parts.reduce((sum,p) => sum + p.loss, 0)) : null;
  return {score, parts};
}
if (typeof module !== 'undefined') module.exports = catalogHealth;

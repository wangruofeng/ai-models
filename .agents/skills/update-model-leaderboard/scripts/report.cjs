// 以站点实际使用的评分函数复算，汇总覆盖及名次变化，单项明细保留在候选文件。
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../../../..');
const folder = process.argv[2];
const score = require(path.join(root, 'benchmarking.js'));
const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const catalog = new Map(load(path.join(root, 'data.json')).models.map(m => [m.p + '/' + m.id, m]));

function stats(board) {
  const {tests, providers, anchors, checked} = board.benchmarking;
  const {models, suites} = score(board);
  const rows = models.filter(m => Number.isFinite(m.scores.overall))
    .sort((a,b) => b.scores.overall - a.scores.overall);
  const ranks = Object.fromEntries(rows.map(m => [m.id, {
    rank:rows.findIndex(r => r.scores.overall === m.scores.overall)+1,
    score:m.scores.overall, tests:m.count, sources:m.sourceCount
  }]));
  const coverage = Object.fromEntries(suites.flatMap(s => s.parts.map(t => [t.id, t.count])));
  return {checked, release:board.release, live:board.models.length, fx:board.fx,
    providers:Object.keys(providers).length, tests:Object.keys(tests).length,
    observations:Object.values(coverage).reduce((a,b) => a+b,0), anchors:anchors.length,
    models:models.length, ranked:rows.length, unranked:models.length-rows.length,
    domains:Object.fromEntries(suites.map(s => [s.id,models.filter(m => m.scores[s.id] != null).length])),
    coverage, ranks};
}

const old = load(path.join(root,'leaderboard.json'));
const board = load(path.join(folder,'candidate.json'));
const before = stats(old), after = stats(board);
const models = b => [...b.models, ...b.benchmarking.extra];
const entries = models(board);
const invalidQuotes = [], noPrice = [];
for (const m of entries) {
  if (!m.priceKey) {
    if (after.ranks[m.id]) noPrice.push(m.id);
    continue;
  }
  const row = catalog.get(m.priceKey.join('/'));
  if (!row || (row.billing && row.billing.kind !== 'paid') || row.imagePricing ||
      ![row.in,row.cr,row.out].every(n => Number.isFinite(n) && n >= 0) ||
      7*row.cr+2*row.in+row.out <= 0) invalidQuotes.push([m.id,m.priceKey]);
}
const ids = b => models(b).map(m => m.id);
const diff = (left,right) => left.filter(id => !right.includes(id));
const changed = Object.keys({...before.ranks,...after.ranks}).filter(id =>
  JSON.stringify(before.ranks[id]) !== JSON.stringify(after.ranks[id]));
const report = {before, after, added:diff(ids(board),ids(old)), removed:diff(ids(old),ids(board)),
  entered:diff(Object.keys(after.ranks),Object.keys(before.ranks)),
  exited:diff(Object.keys(before.ranks),Object.keys(after.ranks)), changed,
  reducedCoverage:Object.keys(before.coverage).filter(k => (after.coverage[k] || 0) < before.coverage[k]),
  noPrice, invalidQuotes};
fs.writeFileSync(path.join(folder,'report.json'),JSON.stringify(report,null,2)+'\n');
assert.deepEqual(invalidQuotes,[], '目录报价已失效，核对榜单对应的渠道和型号');
const {coverage,ranks,...summary} = after;
console.log('榜单复算',summary,'可比价',after.ranked-noPrice.length,'综合名次、分数或覆盖有变化',changed.length);
console.log('新增',report.added,'移除',report.removed,'覆盖下降',report.reducedCoverage,'暂无报价',noPrice);

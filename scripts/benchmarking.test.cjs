const {test} = require('node:test');
const assert = require('node:assert/strict');
const scoreBenchmarks = require('../benchmarking.js');
const board = require(process.env.LEADERBOARD_CANDIDATE || '../leaderboard.json');
const {anchors, tests, domains, providers, extra} = board.benchmarking;
const result = scoreBenchmarks(board);
const models = [...board.models, ...extra];
const average = values => values.reduce((s,x) => s+x,0) / values.length;
const raw = (m,k) => tests[k].source === 'live' ? m.scores?.[k] : tests[k].values[m.id];

test('单来源榜按项目隔离，保留未参与综合计分的原始值与型号', () => {
  for (const source of Object.keys(providers).filter(id => id !== 'live')) {
    const sourceBoard = scoreBenchmarks.sourceBenchmarks(board,source);
    const ids = domains.flatMap(d => d.tests).filter(k => tests[k].source === source);
    assert.deepEqual(sourceBoard.suites.map(s => s.id),ids);
    assert.deepEqual(new Set(sourceBoard.models.map(m => m.id)),
      new Set(ids.flatMap(k => Object.keys(tests[k].values))));
    for (const m of sourceBoard.models) {
      assert.equal(m.count,ids.filter(k => Number.isFinite(raw(m,k))).length);
      assert.equal(m.scores.overall,undefined);
      for (const s of sourceBoard.suites) {
        assert.equal(m.scores[s.id],raw(m,s.id) ?? null);
        if (m.scores[s.id] != null) assert(m.versions[s.versionKey]);
      }
    }
  }
});

test('快照汇率为正，交易日不晚于采集日', () => {
  assert(Number.isFinite(board.fx.rate) && board.fx.rate > 0);
  assert(Date.parse(board.fx.date) <= Date.parse(board.benchmarking.checked));
});

test('13 个来源、42 项评测均实际贡献综合分，版本映射无重复', () => {
  assert.equal(Object.keys(providers).length,13);
  assert.equal(Object.keys(tests).length,42);
  assert.equal(new Set(models.map(m => m.id)).size,models.length);
  assert.deepEqual(domains.map(d => d.weight),[38,19,19,14,10]);
  assert.deepEqual(domains.flatMap(d => d.tests).sort(), Object.keys(tests).sort());
  const ranked = result.models.filter(m => Number.isFinite(m.scores.overall));
  const used = ranked.flatMap(m => Object.values(m.groups).flatMap(g =>
    g.results.filter(r => r?.share > 0).map(r => r.test)));
  assert.deepEqual(new Set(used.map(t => t.id)),new Set(Object.keys(tests)));
  assert.deepEqual(new Set(used.map(t => t.source)),new Set(Object.keys(providers)));
  for (const [key,t] of Object.entries(tests)) {
    const matched = models.filter(m => Number.isFinite(raw(m,key)));
    assert(matched.length >= 20);
    assert(matched.filter(m => anchors.includes(m.id)).length >= 10);
    if (t.unit === '%') assert(matched.every(m => raw(m,key) >= 0 && raw(m,key) <= 100));
    if (t.source === 'live') assert.equal(matched.length,board.models.length);
    else {
      const versions = matched.map(m => m.versions[t.versionKey || t.source]);
      assert(versions.every(Boolean));
      assert.equal(new Set(versions).size,matched.length);
      assert.equal(matched.length,Object.keys(t.values).length);
    }
  }
  const expected = models.filter(m => {
    const valid = Object.keys(tests).filter(k => Number.isFinite(raw(m,k))).map(k => tests[k]);
    return new Set(valid.map(t => t.source)).size >= 2 && new Set(valid.map(t => t.family)).size >= 4;
  });
  assert.deepEqual(expected.map(m => m.id).sort(),anchors);
});

test('独立按二阶矩和任务类别的份额复算各项、各分榜及总分', () => {
  const scaled = {};
  for (const key of Object.keys(tests)) {
    const sample = models.filter(m => anchors.includes(m.id)).map(m => raw(m,key)).filter(Number.isFinite);
    const mean = average(sample);
    const sd = Math.sqrt(average(sample.map(x => x*x)) - mean*mean);
    scaled[key] = n => Math.min(100,Math.max(0,50+(n-mean)*15/sd));
  }
  for (const model of models) {
    const actual = result.models.find(m => m.id === model.id);
    let sum=0, weight=0, used=0, count=0;
    for (const domain of domains) {
      const available = domain.tests.filter(k => Number.isFinite(raw(model,k)));
      const sources = new Set(available.map(k => tests[k].source));
      const groups = available.map(k => tests[k].family);
      const n = new Set(groups).size;
      const g = actual.groups[domain.id];
      assert.equal(g.count,available.length);
      if (domain.id === 'arena' ? n === 0 : n < 2 || sources.size < 2) {
        assert.equal(actual.scores[domain.id], null);
        assert(g.results.every(r => !r?.share));
        continue;
      }
      const score = available.reduce((total,key) => {
        const share = 1/(n*groups.filter(name => name === tests[key].family).length);
        const r = g.results.find(r => r?.test.id === key);
        assert(Math.abs(r.share-share) < 1e-12);
        assert(Math.abs(r.normalized-scaled[key](raw(model,key))) < 1e-8);
        return total + scaled[key](raw(model,key))*share;
      },0);
      assert.equal(actual.scores[domain.id], +score.toFixed(2));
      sum += score*domain.weight;
      weight += domain.weight;
      count += available.length;
      if (domain.id !== 'arena') used++;
    }
    assert.equal(actual.scores.overall, used >= 2 ? +(sum/weight).toFixed(2) : null);
    assert.equal(actual.weight, weight);
    assert.equal(actual.count, count);
  }
});

test('有效零分和负分保留，缺测不补零，同类复跑与盲选不能单独满足准入条件', () => {
  const sample = structuredClone(board);
  const id = 'coverage-example';
  sample.benchmarking.extra.push({id});
  const add = (key,value) => sample.benchmarking.tests[key].values[id] = value;
  const get = () => scoreBenchmarks(sample).models.at(-1);
  add('text',1400);
  add('terminal',0);
  add('tb40',25);
  assert.equal(get().scores.coding,null);
  add('program',5);
  assert.equal(get().groups.coding.results[1].value,0);
  assert.equal(get().groups.coding.results[1].share,.25);
  assert.equal(get().groups.coding.results[0],null);
  assert.equal(get().scores.overall,null);
  add('omniscience',-25);
  add('mlcr',10);
  assert.equal(get().scores.knowledge,null);
  add('simpleqa',20);
  assert.equal(get().groups.knowledge.results[0].value,-25);
  assert(Number.isFinite(get().scores.overall));
});

test('MiMo V2.6 Flash 和 Hy4 Flash 无需 LiveBench 成绩即可参与综合榜与比价', () => {
  const catalog = require('../data.json').models;
  for (const id of ['mimo-v2.6-flash','hy4-flash']) {
    assert(!board.models.some(m => m.id === id));
    const m = result.models.find(m => m.id === id);
    assert(m.china && m.openWeights && m.sourceCount >= 2 && m.scores.overall > 0);
    assert(!m.groups.coding.results.some(r => r?.test.source === 'live'));
    const item = catalog.find(row => row.p === m.priceKey[0] && row.id === m.priceKey[1]);
    assert(item && [item.in,item.out,item.cr].every(Number.isFinite));
  }
  const sample = structuredClone(board);
  for (const m of [...sample.models, ...sample.benchmarking.extra]) m.priceKey = null;
  assert.deepEqual(scoreBenchmarks(sample).models.map(m => m.scores),result.models.map(m => m.scores));
});

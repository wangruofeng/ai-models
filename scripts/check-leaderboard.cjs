// 交叉检查综合榜、各分榜、原始任务明细和筛选后的名次。
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {models, suites, source, benchmarking, fx} = require('../leaderboard.json');
const catalog = require('../data.json').models;
const url = new URL('leaderboard.html', process.argv[2] || 'http://localhost:3456/');
const composite = require('../benchmarking.js')(require('../leaderboard.json'));

const overall = m => {
  const {long_agentic, coding, design, reasoning, research, data_analysis, browser} = m.scores;
  return +((4*long_agentic + 3*(coding + design) + 2*(reasoning + research + data_analysis + browser)) / 18).toFixed(2);
};
const liveRank = (m, metric) => 1 + models.filter(other => metric(other) > metric(m)).length;

async function checkMarkers(page, key) {
  const overlap = await page.locator('.frontier-point').evaluateAll(buttons => {
    const boxes = buttons.map(button => button.getBoundingClientRect());
    return boxes.some((a,i) => boxes.some((b,j) => j < i && b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top));
  });
  assert(!overlap, 'Overlapping markers in ' + key);
}

async function checkIcons(page, picker, values) {
  const selector = '#rank-' + picker + '-dropdown';
  await page.click(selector + ' summary');
  const choices = page.locator(selector + '-panel [role=option]');
  await choices.first().waitFor();
  assert.deepEqual(new Set(await choices.evaluateAll(opts => opts.map(o => o.dataset.value))),new Set(values));
  await choices.evaluateAll(async options => {
    for (const [i, option] of options.entries()) {
      const img = option.firstElementChild;
      await img.decode();
      if (img.alt !== '' || !img.naturalWidth || new URL(img.src).origin !== location.origin)
        throw Error('Invalid dropdown icon ' + option.dataset.value);
      if (i && option.getBoundingClientRect().top - options[i-1].getBoundingClientRect().bottom !== 4)
        throw Error('Unexpected dropdown spacing');
    }
  });
  await page.keyboard.press('Escape');
}

async function checkSources(page, layout) {
  const choose = async (picker,value) => {
    await page.click('#rank-' + picker + '-dropdown summary');
    await page.click('#rank-' + picker + '-dropdown [data-value="' + value + '"]');
  };
  const providers = Object.keys(benchmarking.providers);
  await checkIcons(page,'basis',['multi', ...providers]);
  await checkIcons(page,'developer',['', ...composite.models.map(m => m.developer)]);
  for (const id of providers.filter(id => id !== 'live')) {
    await choose('basis',id);
    assert.equal(await page.getAttribute('#rank-basis-dropdown summary img','src'),
      await page.getAttribute('#rank-basis option:checked','data-icon'));
    const keys = benchmarking.domains.flatMap(d => d.tests).filter(k => benchmarking.tests[k].source === id);
    assert.equal(await page.isVisible('#rank-test-dropdown'),keys.length > 1);
    await page.click('#rank-method');
    assert.equal(await page.locator('.bench-test').count(),keys.length);
    await page.keyboard.press('Escape');
    for (const key of keys) {
      if (key !== keys[0]) await choose('test',key);
      const test = benchmarking.tests[key];
      const expected = Object.values(test.values).sort((a,b) => b-a);
      const actual = await page.locator('#rank-rows tr').evaluateAll(rows => rows.map(row =>
        [row.dataset.model, Number(row.cells[0].textContent), row.cells[2].textContent]));
      assert.equal(actual.length,expected.length);
      actual.forEach(([mid,rank,text],i) => {
        assert.equal(test.values[mid],expected[i]);
        assert.equal(rank,expected.indexOf(expected[i])+1);
        assert.equal(text,expected[i].toFixed(2)+(test.unit === '%' ? '%' : ''));
      });
      assert.equal(await page.getAttribute('#rank-test-link a','href'),test.url);
      await layout();
    }
  }
  await choose('basis','aa');
  await choose('test','omniscience');
  await page.click('[data-rank-view=frontier]');
  for (const key of ['omniscience','gdp','aa_science']) {
    if (key !== 'omniscience') await choose('test',key);
    const scores = benchmarking.tests[key].values;
    const ids = await page.locator('.frontier-point').evaluateAll(nodes => nodes.map(n => n.dataset.point));
    assert.deepEqual(ids.sort(),composite.models.filter(m => m.priceKey && Number.isFinite(scores[m.id])).map(m => m.id).sort());
    const ticks = (await page.locator('.frontier-grid text[text-anchor=end]').allTextContents()).map(Number);
    assert(ticks.length && Math.min(...ticks) <= Math.min(...ids.map(id => scores[id])));
    assert(Math.max(...ticks) >= Math.max(...ids.map(id => scores[id])));
    await checkMarkers(page,key);
  }
  await choose('basis','arena');
  await choose('test','webdev');
  await page.reload();
  await page.waitForSelector('.frontier-point');
  assert.equal(await page.inputValue('#rank-basis'),'arena');
  assert.equal(await page.inputValue('#rank-test'),'webdev');
  await page.click('[data-rank-view=prices]');
  await page.locator('#rank-rows button').first().click();
  assert.match(await page.innerText('#rank-detail'),/Arena WebDev/);
  assert(!/undefined|NaN/.test(await page.textContent('#rank-detail')));
  await page.keyboard.press('Escape');
  await page.click('[data-rank-view=scores]');
  await choose('basis','multi');
}

async function checkComposite(page, layout) {
  assert.equal(await page.inputValue('#rank-basis'), 'multi');
  const toggle = page.locator('#rank-toggle-unranked');
  const hiddenRows = page.locator('#rank-unranked tr:visible');
  assert.equal(await hiddenRows.count(),0);
  assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  await page.click('#rank-method');
  assert.equal(await page.locator('.bench-domain .bench-test').count(), Object.keys(benchmarking.tests).length);
  assert.equal(await page.locator('.bench-mix span').count(), Object.keys(benchmarking.providers).length);
  await page.locator('.bench-domain summary').first().click();
  await layout();
  await page.keyboard.press('Escape');
  for (const query of ['GPT-6.3 Astra', 'MiMo V2.6 Flash', 'Hy4 Flash']) {
    await page.fill('#rank-search',query);
    const match = composite.models.find(m => m.name === query);
    assert.equal(await page.locator('#rank-rows tr').count(),1);
    assert(!await toggle.isVisible());
    await page.click('#rank-rows button');
    const measured = Object.values(match.groups).flatMap(g => g.results).filter(Boolean);
    assert.equal(await page.locator('.bench-values').count(), measured.length);
    const shares = await page.locator('.bench-mix span').evaluateAll(elements =>
      elements.map(el => [el.dataset.source,parseFloat(el.querySelector('b').textContent)]));
    assert.equal(shares.length, match.sourceCount);
    assert(Math.abs(shares.reduce((sum,[,pct]) => sum+pct,0)-100) <= .07);
    assert(!/undefined|NaN/.test(await page.textContent('#rank-detail')));
    await page.locator('.bench-domain summary').first().click();
    await layout();
    await page.keyboard.press('Escape');
  }
  await page.fill('#rank-search','');
  for (const key of ['overall', ...composite.suites.map(s => s.id)]) {
    await page.click('[data-suite="' + key + '"]');
    const eligible = composite.models.filter(m => m.scores[key] != null);
    const expected = eligible.map(m => m.scores[key]).sort((a,b) => b-a);
    const pending = composite.models.length - eligible.length;
    assert.equal(await page.locator('#rank-rows tr').count(),eligible.length);
    assert.equal(await hiddenRows.count(),0);
    assert.equal(await toggle.isVisible(),pending > 0);
    if (pending) {
      assert.equal(await toggle.getAttribute('aria-expanded'),'false');
      assert((await toggle.textContent()).includes(String(pending)));
      assert(await page.locator('.rank-table').evaluate(table =>
        Math.abs(table.tHead.rows[0].cells[table.tHead.rows[0].cells.length-1].getBoundingClientRect().right -
          table.getBoundingClientRect().right) < 2), 'Table header must span the visible columns');
      await toggle.click();
      assert.equal(await toggle.getAttribute('aria-expanded'),'true');
      assert.equal(await hiddenRows.count(),pending);
    }
    const actual = await page.locator('.rank-table tr[data-model]:visible').evaluateAll(rows => rows.map(row => ({
      id:row.dataset.model, score:Number(row.cells[2].textContent), rank:Number(row.cells[0].textContent)
    })));
    assert.equal(actual.length, composite.models.length);
    for (const [i, row] of actual.entries()) {
      const score = composite.models.find(m => m.id === row.id).scores[key];
      if (score == null) assert(i >= eligible.length && !Number.isFinite(row.rank));
      else {
        assert.equal(row.score, score);
        assert.equal(row.rank, expected.indexOf(score)+1);
      }
    }
    if (pending) {
      await toggle.press('Enter');
      assert.equal(await hiddenRows.count(),0);
    }
    await page.click('[data-rank-view=frontier]');
    assert(!await toggle.isVisible());
    await page.waitForSelector('.frontier-point');
    const plotted = await page.locator('.frontier-point').evaluateAll(points => points.map(el => el.dataset.point));
    assert.deepEqual(plotted.sort(), eligible.filter(m => m.priceKey).map(m => m.id).sort());
    const budgets = eligible.filter(m => m.priceKey).map(m => {
      const item = catalog.find(entry => entry.p === m.priceKey[0] && entry.id === m.priceKey[1]);
      return {id:m.id, cost:7*item.cr+2*item.in+item.out, score:m.scores[key]};
    });
    const best = budgets.filter(a => !budgets.some(b => b.cost <= a.cost &&
      (b.score > a.score || (b.score === a.score && b.cost < a.cost))));
    const steps = await page.locator('.frontier-point.on-line').evaluateAll(points => points.map(el => el.dataset.point));
    await checkMarkers(page, key);
    assert.deepEqual(steps, best.sort((a,b) => a.cost-b.cost).map(m => m.id));
    await layout();
    await page.click('[data-rank-view=prices]');
    assert(!await toggle.isVisible());
    assert.equal(await page.locator('#rank-rows tr').count(), plotted.length);
    await page.click('[data-rank-view=scores]');
  }
  await page.click('[data-suite=overall]');
  await page.fill('#rank-search', 'NVFP4');
  assert.equal(await page.locator('#rank-rows tr').count(),0);
  assert(!await page.isVisible('#rank-empty'));
  assert.equal(await hiddenRows.count(),0);
  await toggle.click();
  assert.equal(await hiddenRows.count(),1);
  await hiddenRows.first().click();
  assert.match(await page.innerText('#rank-dialog-title'),/NVFP4/);
  await page.keyboard.press('Escape');
  await page.click('[data-suite=coding]');
  assert.equal(await hiddenRows.count(),0);
  await page.click('[data-suite=overall]');
  await page.click('[data-rank-view=frontier]');
  assert(await page.isVisible('#price-status'));
  assert(!await page.isVisible('#frontier'));
  await page.fill('#rank-search', '');
  await page.click('[data-rank-view=scores]');
  await page.click('#rank-developer-dropdown summary');
  await page.click('#rank-developer-dropdown [data-value=Tencent] img');
  assert.equal(await page.getAttribute('#rank-developer-dropdown summary img','src'),
    await page.locator('#rank-rows .brand-icon').first().getAttribute('src'));
  await page.click('#rank-basis-dropdown summary');
  await page.click('#rank-basis-dropdown [data-value=live]');
  assert.equal(await page.inputValue('#rank-developer'),'');
  assert.equal(await page.getAttribute('#rank-developer-dropdown summary img','src'),'assets/brands/model.svg');
  assert.equal(await page.locator('#rank-developer option[value=Tencent]').count(),0);
  await page.reload();
  await page.waitForSelector('#rank-rows button');
  assert.equal(await page.inputValue('#rank-basis'), 'live');
}

async function checkFrontier(page, layout) {
  await page.click('[data-rank-view="frontier"]');
  await page.waitForSelector('.frontier-point');
  await page.click('#rank-currency-dropdown summary');
  await page.click('#rank-currency-dropdown [data-value=USD]');
  const quotes = models.filter(m => m.priceKey).map(model => {
    const [provider, id] = model.priceKey;
    const item = catalog.find(entry => entry.id === id && entry.p === provider);
    assert.ok(item && [item.in, item.out, item.cr].every(Number.isFinite), model.id);
    return {model, cost:(item.cr*7 + item.in*2 + item.out)/10};
  });
  assert.equal(await page.locator('.frontier-point').count(), quotes.length);
  for (const key of ['overall', ...suites.map(s => s.id)]) {
    await page.click('[data-suite="' + key + '"]');
    const score = ({model:m}) => key === 'overall' ? overall(m) : m.scores[key];
    // 逐一比较所有不贵于该点的候选，与图表的升序扫描独立。
    const optimal = quotes.filter(a => !quotes.some(b => b.cost <= a.cost &&
      (score(b) > score(a) || (score(b) === score(a) && b.cost < a.cost))));
    const ids = await page.locator('.frontier-point.on-line').evaluateAll(buttons => buttons.map(b => b.dataset.point));
    assert.deepEqual(ids, optimal.sort((a,b) => a.cost-b.cost).map(p => p.model.id));
    await checkMarkers(page, key);
    assert.equal(await page.locator('#frontier-steps li').count(), ids.length);
    await layout();
  }
  await page.click('[data-suite=overall]');
  await page.fill('#frontier-input', '0');
  assert.equal(await page.locator('#budget-match button').count(), 0);
  const budget = Math.max(1,Math.ceil(Math.min(...quotes.map(q => q.cost))));
  const best = quotes.filter(q => q.cost <= budget)
    .sort((a,b) => overall(b.model)-overall(a.model) || a.cost-b.cost)[0].model;
  await page.fill('#frontier-input', String(budget));
  assert.equal(await page.getAttribute('.budget-choice','data-point'),best.id);
  await page.reload();
  await page.waitForSelector('.budget-choice');
  assert.equal(await page.inputValue('#frontier-input'), String(budget));
  await page.click('.budget-choice');
  const quote = await page.innerText('.quote-detail');
  assert(best.priceKey.every(part => quote.includes(part)));
  await layout();
  await page.keyboard.press('Escape');
  await page.click('#rank-china');
  await page.click('#rank-open');
  assert.equal(await page.locator('.frontier-point').count(), quotes.filter(p => p.model.china && p.model.openWeights).length);
  await page.click('#rank-open');
  await page.click('#rank-china');
  await page.fill('#rank-search','NVFP4');
  assert(await page.isVisible('#price-status'));
  assert(!await page.isVisible('#frontier'));
  await page.fill('#rank-search','neon');
  assert.equal(await page.locator('.frontier-point').count(), 1);
  await page.click('[data-rank-view="prices"]');
  await page.fill('#rank-search','');
  assert.equal(await page.locator('#rank-rows tr').count(), quotes.length);
  const cheapest = await page.locator('#rank-rows tr').first().getAttribute('data-model');
  assert.equal(quotes.find(q => q.model.id === cheapest).cost,Math.min(...quotes.map(q => q.cost)));
  await page.click('#rank-currency-dropdown summary');
  await page.click('#rank-currency-dropdown [data-value=CNY]');
  const footnote = await page.innerText('#price-footnote');
  assert(footnote.includes(fx.date) && footnote.includes(String(fx.rate)));
  await layout();
  await page.click('[data-rank-view="scores"]');
}

async function check(browser, width, locale) {
  const page = await browser.newPage({viewport:{width, height:850}, locale});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(5000);
  const first = page.locator('#rank-rows tr').first();
  const scores = page.locator('#rank-rows .rank-score');
  const layout = async () => assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth &&
    [...document.querySelectorAll('.rank-boards button, .rank-dialog[open]')].every(el => el.scrollWidth <= el.clientWidth + 1)
  ), 'Unexpected horizontal overflow at ' + width);
  await page.goto(url.href);
  await first.waitFor();
  if (width === 1440 || width === 320) await checkSources(page,layout);
  await checkComposite(page, layout);
  await page.click('#rank-method');
  assert.equal(await page.locator('.rank-rule').count(), suites.length);
  for (const file of ['table.csv', 'categories.json', 'breakdown.json', 'notes.json']) {
    assert.equal(await page.locator('#rank-detail a[href="' + source + file + '"]').count(), 1);
  }
  await layout();
  await page.keyboard.press('Escape');
  for (const key of ['overall', ...suites.map(s => s.id)]) {
    await page.click('[data-suite="' + key + '"]');
    const expected = models.map(m => ({id:m.id, score:key === 'overall' ? overall(m) : m.scores[key]}));
    const values = expected.map(m => m.score).sort((a,b) => b-a);
    const actual = await page.locator('#rank-rows tr').evaluateAll(rows => rows.map(row => ({
      id:row.dataset.model, score:+row.cells[2].textContent, rank:+row.cells[0].textContent
    })));
    assert.deepEqual(actual.map(m => m.score), values);
    for (const {id, score, rank} of actual) {
      assert.equal(expected.find(m => m.id === id).score, score);
      assert.equal(rank, values.indexOf(score) + 1);
    }
    await layout();
  }
  await page.click('[data-suite="long_agentic"]');
  const agentic = m => m.details.long_agentic;
  const sample = models.find(m => agentic(m).some(v => v > 100)) || models[0];
  await page.click('[data-model="' + sample.id + '"] button');
  assert.deepEqual(await page.locator('.rank-suite[open] li b').evaluateAll(nodes =>
    nodes.map(node => parseFloat(node.textContent))), agentic(sample));
  await layout();
  await page.click('#rank-close');
  await page.click('[data-suite="overall"]');
  if (width > 840) {
    await page.click('[data-sort="1"]');
    const id = await first.getAttribute('data-model');
    const leader = models.find(m => m.id === id);
    assert.equal(liveRank(leader,m => m.scores[suites[1].id]),1);
    assert.equal(+await first.locator('td').first().textContent(), liveRank(leader,overall));
  }
  await page.click('[data-suite="coding"]');
  await page.click('[data-sort="-1"]');
  assert.ok(+await scores.first().textContent() < +await scores.last().textContent());
  await page.click('#rank-developer-dropdown summary');
  await page.click('[data-value="Google"]');
  await page.fill('#rank-search', 'neon');
  assert.equal(await scores.count(), 1);
  assert.equal(+await first.locator('td').first().textContent(), liveRank(models.find(m => m.id === 'gemini-4-neon'), m => m.scores.coding));
  await page.reload();
  await first.waitFor();
  assert.equal(await page.inputValue('#rank-developer'), 'Google');
  assert.equal(await page.inputValue('#rank-search'), 'neon');
  assert.equal(await page.getAttribute('[data-suite="coding"]','aria-pressed'), 'true');
  await first.locator('button').click();
  await page.click('#rank-catalog');
  await page.waitForSelector('#models-tbody img');
  assert.equal(await page.inputValue('#name-filter'), 'gemini-4-neon');
  await page.goBack();
  await first.waitFor();
  await page.fill('#rank-search', 'no-such-model');
  await page.click('#rank-empty button');
  assert.equal(await scores.count(), models.length);
  await page.click('#lang-toggle');
  await page.click('#theme-toggle');
  await layout();
  await checkFrontier(page, layout);
  await page.route('**/leaderboard.json', route => route.fulfill({status:503}), {times:1});
  await page.reload();
  await page.click('#rank-status button');
  await first.waitFor();
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Leaderboard OK', width, locale);
}

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const width of [1440, 841, 390, 320]) await check(browser, width, width === 841 || width === 320 ? 'en-US' : 'zh-CN');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

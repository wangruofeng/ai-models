// 与 check-tasks.cjs 共用本地 Chrome 和预览地址。
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {models} = require('../data.json');
const origin = process.argv[2] || 'http://localhost:3456/';
async function check(browser, width, lang) {
  const p = await browser.newPage({ viewport: {width, height: 900} });
  p.setDefaultTimeout(6000);
  await p.addInitScript(l => localStorage.setItem('pi-lang', l), lang);
  const day = new Date(Date.now()+8*3600000).toISOString().slice(0,10);
  const expected = models.filter(({billing:b}) => b?.kind === 'free' && b.verifiedAt <= day && b.reviewBy >= day);
  const filter = p.locator('#billing-filter summary');
  const option = key => p.locator(`#billing-filter-panel input[value="${key}"]`);
  const readCount = async key => Number((await option(key).evaluate(el => el.nextElementSibling.textContent)).replace(/,/g, ''));
  const total = async n => p.waitForFunction(value => {
    const text = document.querySelector('#result-range').textContent.replace(/,/g, '');
    return Number(text.match(/\d+/g)?.at(-1) || 0) === value;
  }, n);
  await p.goto(origin);
  await p.waitForSelector('#models-tbody .model-row');
  const types = ['free','quota','limited','subscription','paid','unknown'];
  const counts = await Promise.all(types.map(readCount));
  assert.equal(counts[0], expected.length);
  assert.equal(counts.reduce((sum, n) => sum + n, 0), models.length);
  await filter.click();
  await option('free').check();
  async function verify() {
    await total(expected.length);
    const rows = p.locator('#models-tbody .model-row');
    assert.equal(await rows.count(), await rows.locator('a.free-badge[href^="https://"]').count());
    for (const title of await rows.locator('.free-badge').evaluateAll(els => els.map(e => e.title))) {
      assert.match(title, /\d{4}-\d{2}-\d{2}/);
    }
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await verify();
  await option('quota').check();
  await total(counts[0] + counts[1]);
  assert.equal(await filter.locator('small').textContent(), '2');
  await p.keyboard.press('Escape');
  await p.reload();
  await total(counts[0] + counts[1]);
  await filter.click();
  for (const key of types.slice(2)) await option(key).check();
  await total(models.length);
  await option('all').check();
  assert.equal(await p.locator('#billing-filter input:checked').count(), 1);
  await option('subscription').check();
  await total(counts[3]);
  await p.keyboard.press('Escape');
  await p.locator('[data-quick=all]').click();
  await total(models.length);
  assert.ok(await option('all').isChecked());
  await p.evaluate(() => localStorage.setItem('pi-model-filters', JSON.stringify({state:{free:true}})));
  await p.reload();
  await verify();
  assert.ok(await option('free').isChecked());
  await p.locator('#reset-filters').click();
  await total(models.length);
  await p.locator('#name-filter').fill(lang === 'en' ? 'free' : '免费');
  await verify();
  await p.locator('#name-filter').fill('');
  await p.waitForFunction(() => document.querySelector('#models-tbody .model-row:not(:has(.free-badge))'));
  await p.goto(new URL('?provider=qwen-token-plan-cn', origin).href);
  await p.waitForSelector('#models-tbody .model-row');
  assert.equal(await p.locator('#models-tbody .free-badge').count(), 0);
  assert.equal(await p.locator('#models-tbody .price-in').first().textContent(), '—');
  // 目录可能包含证据不足或过期的套餐入口，不能一律断言为 subscription。
  const planRows = models.filter(m => m.p === 'qwen-token-plan-cn');
  const subscriptionCount = planRows.filter(m => !m.billing || (
    m.billing.kind === 'subscription' && m.billing.source?.startsWith('https://') &&
    m.billing.verifiedAt <= day && day <= m.billing.reviewBy
  )).length;
  assert.equal(await readCount('subscription'), subscriptionCount);
  assert.equal(await readCount('unknown'), planRows.length - subscriptionCount);
  console.log(width, lang, counts, 'OK');
  await p.close();
}
(async () => {
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    await check(browser, 1440, 'zh-CN');
    await check(browser, 390, 'en');
  } finally { await browser.close(); }
})();

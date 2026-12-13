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
  const filter = p.locator('[data-quick="free"]');
  await p.goto(origin);
  await p.waitForSelector('#models-tbody .model-row');
  assert.equal(Number(await filter.locator('small').textContent()), expected.length);
  await filter.click();
  async function verify() {
    await p.waitForFunction(n => Number(document.querySelector('#result-range').textContent.match(/\d+/g)?.at(-1)) === n, expected.length);
    const rows = p.locator('#models-tbody .model-row');
    assert.equal(await rows.count(), await rows.locator('a.free-badge[href^="https://"]').count());
    for (const title of await rows.locator('.free-badge').evaluateAll(els => els.map(e => e.title))) {
      assert.match(title, /\d{4}-\d{2}-\d{2}/);
    }
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await verify();
  await filter.click();
  await p.locator('#name-filter').fill(lang === 'en' ? 'free' : '免费');
  await verify();
  await p.locator('#name-filter').fill('');
  await p.waitForFunction(() => document.querySelector('#models-tbody .model-row:not(:has(.free-badge))'));
  await p.goto(new URL('?provider=qwen-token-plan-cn', origin).href);
  await p.waitForSelector('#models-tbody .model-row');
  assert.equal(await p.locator('#models-tbody .free-badge').count(), 0);
  assert.equal(await p.locator('#models-tbody .price-in').first().textContent(), '—');
  console.log(width, lang, expected.length, 'OK');
  await p.close();
}
(async () => {
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    await check(browser, 1440, 'zh-CN');
    await check(browser, 390, 'en');
  } finally { await browser.close(); }
})();

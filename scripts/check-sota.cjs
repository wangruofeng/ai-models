// 使用已安装的 Playwright 和 Chrome。参数为本地预览地址。
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {models, providers} = require('../data.json');
const origin = process.argv[2];
const marked = models.filter(m => m.sota);
const cards = marked.filter(m => m.sota.display);
const expected = Object.fromEntries(providers.map(({name}) => [name, marked.filter(m=>m.p===name).length]));

async function check(browser, width, lang, theme) {
  const p = await browser.newPage({viewport:{width, height:900}});
  p.setDefaultTimeout(6500);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', e => { if (e.type()==='error') errors.push(e.text()); });
  await p.addInitScript(([l,t]) => {
    localStorage.setItem('pi-theme',t);
    localStorage.setItem('pi-lang',l);
  }, [lang,theme]);
  await p.goto(origin, {waitUntil:'domcontentloaded'});
  await p.waitForSelector('.models-model-col');
  for (const selector of ['.provider-option','.models-provider-row']) {
    const counts = await p.locator(selector).evaluateAll(rows => Object.fromEntries(rows.map(row => [
      row.querySelector('[data-favorite-provider]').dataset.favoriteProvider,
      Number(row.querySelector('.provider-sota')?.textContent.split(' ')[1] || 0)
    ])));
    assert.deepEqual(counts,expected);
  }
  const star = '[data-favorite-provider="openai"]';
  await p.click('#provider-filter summary');
  const menu = p.locator('#provider-filter '+star);
  await menu.locator("..").hover();
  await menu.click();
  const table = p.locator('#models-tbody '+star);
  assert.equal(await table.getAttribute('aria-pressed'),'true');
  await p.reload({waitUntil:'domcontentloaded'});
  assert.equal(await table.getAttribute('aria-pressed'),'true');
  await table.click();
  assert.equal(await menu.getAttribute('aria-pressed'),'false');
  await p.selectOption('#sota-filter','yes');
  const indices = await p.locator('.models-model-col:has(.sota-badge) [data-pk-index]').evaluateAll(items=>items.map(x=>+x.dataset.pkIndex));
  assert.equal(await p.locator('.models-model-col').count(),marked.length);
  assert.deepEqual(new Set(indices),new Set(marked.map(m=>models.indexOf(m))));
  await p.fill('#name-filter','gpt-6.3-astra');
  await p.waitForFunction(n=>document.querySelectorAll('.models-model-col').length===n,marked.filter(m=>m.id.includes('gpt-6.3-astra')).length);
  if(width>1000) {
    await p.click('#pk-toggle');
    for(const box of (await p.locator('.pk-select').all()).slice(0,2)) await box.click();
    await p.click('#pk-start');
    assert.equal(await p.locator('.pk-sota-badge').count(),2);
  }
  await p.goto(new URL('/sota.html',origin).href,{waitUntil:'domcontentloaded'});
  await p.waitForSelector('.sota-card');
  for(let i=0;i<2;i++) {
    const ids = await p.locator('.sota-card code').allTextContents();
    assert.equal(ids.length,cards.length);
    assert.deepEqual(new Set(ids),new Set(cards.map(m=>m.id)));
    const dates = await p.locator('.sota-event time').allTextContents();
    assert.deepEqual(dates,cards.map(m=>m.release.date).sort().reverse());
    await p.click('#sota-view-toggle');
  }
  assert.deepEqual(errors,[]);
  console.log(width,lang,theme,providers.length,marked.length,cards.length);
  await p.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for(const width of [1440,390]) {
      await check(browser,width,'zh-CN','dark');
      await check(browser,width,'en','light');
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

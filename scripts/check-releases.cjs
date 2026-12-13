// 启动本地服务后运行 node scripts/check-releases.cjs http://localhost:3456/
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const {models, providers} = require('../data.json');
const archive = require('../release-archive.json');
const origin = process.argv[2] || 'http://localhost:3456/';

async function check(browser, width, locale, colorScheme) {
  const mobile = width < 960;
  const p = await browser.newPage({viewport: {width, height: 880}, locale, colorScheme, isMobile: mobile, hasTouch: mobile});
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', e => { if (e.type()==='error') errors.push(e.text()); });
  p.setDefaultTimeout(6000);
  const list = p.locator('#release-rows');
  const vendor = async id => {
    if (mobile) await p.click('#release-picker > summary');
    await p.fill('#release-vendor-search', id);
    await p.click('[data-vendor="' + id + '"]');
    await p.waitForSelector('[data-vendor="' + id + '"][aria-current]', {state:'attached'});
  };
  const fits = async () => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.goto(new URL('sota.html',origin).href);
  if (width <= 1160) await p.click('#nav-menu');
  await p.click('[data-route=releases]');
  await p.waitForSelector('.release-row');
  await p.waitForFunction(count => [...document.querySelectorAll('[data-vendor] small')].reduce((n,el)=>n + Number(el.textContent),0)===count,
    models.filter(m=>m.release).length + archive.length);
  assert.equal(await p.locator('#current-view').textContent(), locale==='zh-CN'?'发布历史':'Releases');
  assert.equal(await p.locator('[data-vendor]').count(), providers.length);
  assert.equal(await p.locator('[data-route=releases]').getAttribute('aria-current'), 'page');
  await fits();
  await p.keyboard.press('Control+k');
  assert.equal(await p.evaluate(()=>document.activeElement.id),'release-search');
  await p.fill('#release-search','astra');
  assert.ok(await list.locator('tr').count() >= 2);
  await p.fill('#release-search','gpt-4.1');
  assert.equal(await p.locator('[data-dated=yes]').getAttribute('aria-pressed'), 'true');
  assert.ok(await list.locator('time[datetime="2025-04-14"]').count());
  const pending = models.find(m=>m.p==='openai' && !m.release);
  if (pending) {
    await p.fill('#release-search',pending.id);
    assert.equal(await p.locator('[data-dated=no]').getAttribute('aria-pressed'), 'true');
  }
  await p.fill('#release-search','');
  await p.click('#release-order-dropdown > summary');
  await p.click('#release-order-dropdown [data-value=earliest]');
  const dates = await list.locator('time').allTextContents();
  assert.deepEqual(dates, dates.slice().sort());
  await list.locator('.pk-select').first().click();
  await vendor('anthropic');
  await list.locator('.pk-select').first().click();
  await p.click('#pk-start');
  await p.waitForSelector('#compare-view:not([hidden])');
  assert.equal(await p.locator('.pk-model-heading').count(),2);
  assert.deepEqual(await p.locator('.pk-provider').allTextContents(), ['OpenAI','Anthropic']);
  await p.goBack();
  await p.waitForSelector('#releases-view:not([hidden])');
  assert.equal(await list.locator('input:checked').count(),1);
  await p.click('#pk-start');
  await p.click('#pk-close');
  await p.waitForSelector('#releases-view:not([hidden])');
  assert.ok(p.url().endsWith('#releases/anthropic'));
  await p.click('#pk-clear');
  await p.click('#release-star button');
  assert.equal(await p.locator('#release-star button').getAttribute('aria-pressed'),'true');
  await p.reload();
  await p.waitForSelector('#release-star [aria-pressed=true]');
  await vendor('volcengine');
  await list.locator('time[datetime="2026-09"]').first().waitFor();
  await fits();
  await vendor('openrouter');
  await list.locator('.archived').first().waitFor();
  assert.equal(await list.locator('.archived input').count(),0);
  await fits();
  if (!mobile) {
    for (const {name} of providers) {
      await p.evaluate(id=>{location.hash = 'releases/' + id;},name);
      await p.waitForFunction(id=>document.querySelector('[data-vendor][aria-current]')?.dataset.vendor===id,name);
      const rows = [...models,...archive].filter(m=>m.p===name && m.release)
        .sort((a,b)=>b.release.date.localeCompare(a.release.date));
      const actual = await list.locator('tr').evaluateAll(all=>all.map(row=>[
        row.querySelector('code').textContent,
        row.querySelector('.model-name a').href,
        row.querySelector('.release-date time, .release-date span')?.textContent
      ]));
      assert.deepEqual(actual, rows.map(m=>[m.id,new URL(m.release.source).href,m.release.date]),name);
      await p.click('[data-dated=no]');
      assert.equal(await list.locator('tr').count(),models.filter(m=>m.p===name&&!m.release).length);
      await fits();
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Release history OK', width, locale, colorScheme);
  await p.close();
}
(async()=>{
  const browser = await chromium.launch({channel:'chrome'});
  try {
    await check(browser, 1440, 'zh-CN','light');
    await check(browser, 390, 'en','dark');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});

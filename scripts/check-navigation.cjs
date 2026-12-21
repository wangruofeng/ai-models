// 使用本机 Chrome，覆盖静态入口之间的局部导航与数据复用。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const origin = process.argv[2] || 'http://localhost:3456/';

async function check(browser, width) {
  const page = await browser.newPage({viewport: {width, height: 900}, colorScheme: 'light'});
  page.setDefaultTimeout(6000);
  const errors = [], requests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => requests.push(new URL(r.url()).pathname));
  const count = file => requests.filter(path => path.endsWith('/' + file)).length;
  await page.addInitScript(() => localStorage.setItem('pi-favorite-providers', '["openai"]'));
  await page.goto(new URL('index.html?metrics=1', origin).href);
  await page.waitForSelector('#models-tbody img');
  await page.waitForSelector('[data-saved=openai]', {state: 'attached'});
  const side = await page.locator('.sidebar').elementHandle();
  const saved = await page.locator('[data-saved=openai]').elementHandle();
  async function open(key, selector) {
    if (await page.locator('#nav-menu').isVisible()) await page.click('#nav-menu');
    await page.click('[data-route="' + key + '"]');
    await page.locator(selector).first().waitFor();
    assert.equal(await page.locator('[data-route][aria-current]').getAttribute('data-route'), key);
    assert(await side.evaluate(node => node.isConnected));
  }
  await open('leaderboard', '#rank-rows button');
  await page.keyboard.press('Control+k');
  await page.waitForSelector('#rank-search:focus');
  await open('sota', '.sota-card');
  await page.waitForSelector('.lab-landscape img.image-loaded');
  await page.click('#theme-toggle');
  assert.equal(count('reactor.webp'), 1);
  await open('about', '#intro-preview img');
  await open('insights', '.health-ring');
  const recent = page.locator('#recent-lists article > ul');
  assert.equal(await recent.count(), 2);
  for (const list of await recent.all()) assert.ok(await list.locator('li').count() > 0);
  assert.equal(await page.locator('.health-parts li').count(), 0);
  const flagged = page.locator('.health-parts details:has(ul)').first();
  if (await flagged.count()) {
    await flagged.locator('summary').click();
    await flagged.locator('li').first().waitFor();
  }
  await open('changelog', '.changelog-page');
  await open('catalog', '#models-tbody img');
  await open('releases', '#releases-view');
  await open('compare', '#compare-view');
  await open('api', '#api-view');
  await open('leaderboard', '#rank-rows button');
  await open('sota', '.sota-card');
  await page.goBack();
  await page.waitForSelector('#rank-rows button');
  await page.goBack();
  await page.waitForSelector('#api-view');
  await page.goForward();
  await page.waitForSelector('#rank-rows button');
  await page.goForward();
  await page.waitForSelector('.sota-card');
  assert(await saved.evaluate(node => node.isConnected));
  await page.setViewportSize({width: width === 390 ? 1440 : 390, height: 900});
  await page.waitForTimeout(100);
  await page.setViewportSize({width, height: 900});
  for (const file of ['data.json', 'provider-apis.json', 'sota.html', 'leaderboard.html', 'leaderboard.json', 'local-insights/snapshot.json']) {
    assert.equal(count(file), 1, file);
  }
  await page.evaluate(() => {
    for (const route of ['about', 'catalog', 'insights']) document.querySelector('[data-route="'+route+'"]').click();
  });
  await page.waitForSelector('.health-ring');
  await page.click('#reload-insights');
  await page.waitForSelector('#reload-insights:enabled');
  assert.equal(count('data.json'), 2);
  assert.equal(count('local-insights/snapshot.json'), 2);
  await page.evaluate(() => { const now = Date.now(); Date.now = () => now + 601000; });
  await open('catalog', '#models-tbody img');
  assert.equal(count('data.json'), 3);
  const lang = await page.getAttribute('html', 'lang');
  await page.click('#lang-toggle');
  assert.notEqual(await page.getAttribute('html', 'lang'), lang);
  const workspace = page.locator('.breadcrumb a[data-nav=workspace]');
  if (await workspace.isVisible()) {
    for (const [key, selector] of Object.entries({
      leaderboard: '#rank-rows button', sota: '.sota-card', releases: '#releases-view', compare: '#compare-view',
      api: '#api-view', insights: '.health-ring', changelog: '.changelog-page', about: '#intro-preview img'
    })) {
      await open(key, selector);
      if (key === 'about') await workspace.press('Enter');
      else await workspace.click();
      await page.waitForSelector('#models-tbody img');
      assert.equal(await page.getAttribute('[data-route][aria-current]', 'data-route'), 'catalog');
      assert(await side.evaluate(node => node.isConnected));
    }
  }
  await page.goto(new URL('about.html', origin).href);
  await page.waitForSelector('#intro-preview img');
  await page.keyboard.press('Control+k');
  await page.waitForSelector('#name-filter:focus');
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Navigation OK', width);
}

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const width of [1440, 390]) await check(browser, width);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

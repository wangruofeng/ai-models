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
  const viewportFits = async () => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const choose = async (id, value) => {
    const menu = p.locator('#' + id + '-dropdown');
    await menu.locator(':scope > summary').click();
    const selected = menu.locator('[role=option][aria-selected=true]');
    assert.match(await selected.evaluate(el => getComputedStyle(el, '::after').maskImage), /check\.svg/);
    await menu.locator('[role=option][data-value="' + value + '"]').click();
    assert.equal(await p.locator('#' + id).inputValue(), value);
    assert.equal(await menu.getAttribute('open'), null);
  };
  const selection = selector => p.locator(selector).first().evaluate(el => getComputedStyle(el).userSelect);
  const checkSearch = async field => {
    assert.equal(await p.locator('.sidebar [data-search]').count(), 0);
    await p.keyboard.press('Control+k');
    assert.equal(await p.evaluate(() => document.activeElement.id),field);
  };
  await checkSearch('name-filter');
  assert.equal(await selection('#name-filter'), 'text');
  for (const selector of ['#pk-toggle', '.quick-filters button', '.models-catalog-table', '.pk-select']) {
    assert.equal(await selection(selector), 'none');
  }
  await viewportFits();
  assert.equal(await p.locator('#total-flagships').textContent(), String(cards.length));
  assert.equal(await p.locator('.model-row').count(), 9);
  await p.click('#pages [data-page="2"]:not([aria-label])');
  assert.equal(await p.locator('#pages [aria-current]').getAttribute('data-page'), '2');
  await choose('page-size', '200');
  const top = await p.locator('.model-row [data-pk-index]').evaluateAll(rows => rows.map(row => Number(row.dataset.pkIndex)));
  assert.deepEqual(new Set(top.slice(0, cards.length)), new Set(cards.map(m => models.indexOf(m))));
  const setView = async id => {
    if (width <= 840) await p.click('#advanced > summary');
    await p.click('#' + id);
    if (width <= 840) await p.click('#advanced > summary');
  };
  await setView('group-view');
  await p.waitForSelector('.models-provider-row');
  for (const selector of ['.provider-option','.models-provider-row']) {
    const counts = await p.locator(selector).evaluateAll(rows => Object.fromEntries(rows.map(row => [
      row.querySelector('[data-favorite-provider]').dataset.favoriteProvider,
      Number(row.querySelector('.provider-sota')?.textContent.split(' ')[1] || 0)
    ])));
    assert.deepEqual(counts,expected);
  }
  const star = '[data-favorite-provider="openai"]';
  await p.click('#provider-filter summary');
  await p.waitForSelector('#provider-search:focus');
  assert.match(await p.locator('#provider-filter input:checked').evaluate(el => getComputedStyle(el).backgroundImage), /check\.svg/);
  const menu = p.locator('#provider-filter '+star);
  await menu.locator("..").hover();
  await menu.click();
  const table = p.locator('#models-tbody '+star);
  assert.equal(await table.getAttribute('aria-pressed'),'true');
  await p.reload({waitUntil:'domcontentloaded'});
  assert.equal(await table.getAttribute('aria-pressed'),'true');
  await table.click();
  assert.equal(await menu.getAttribute('aria-pressed'),'false');
  await p.click('#advanced > summary');
  await choose('sota-filter', 'yes');
  await p.click('#china-filter-dropdown > summary');
  await p.waitForSelector('#china-filter-dropdown [role=option]:focus');
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#advanced[open]').count(), 1);
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#advanced[open]').count(), 0);
  const indices = await p.locator('.model-row:has(.sota-badge) [data-pk-index]').evaluateAll(items=>items.map(x=>+x.dataset.pkIndex));
  assert.equal(await p.locator('.models-model-col').count(),marked.length);
  assert.deepEqual(new Set(indices),new Set(marked.map(m=>models.indexOf(m))));
  await p.fill('#name-filter','gpt-6.3-astra');
  await p.waitForFunction(n=>document.querySelectorAll('.models-model-col').length===n,marked.filter(m=>m.id.includes('gpt-6.3-astra')).length);
  await setView('flat-view');
  const pkLabel = lang === 'zh-CN' ? '模型 PK' : 'Compare';
  const pkIcon = await p.locator('.sidebar [data-route="compare"] svg path').getAttribute('d');
  assert.equal(await p.locator('#pk-toggle').innerText(), pkLabel);
  assert.equal(await p.locator('#pk-toggle svg path').getAttribute('d'), pkIcon);
  await p.click('#pk-toggle');
  assert.equal(await p.locator('#pk-toggle').innerText(), lang === 'zh-CN' ? '退出 PK' : 'Done');
  for(const box of (await p.locator('.pk-select').all()).slice(0,2)) await box.click();
  const checked = p.locator('.pk-select input:checked + span');
  assert.equal(await checked.locator('svg:last-child:visible').count(), 2);
  assert.equal(await checked.locator('svg:first-child:visible').count(), 0);
  await p.click('#pk-start');
  await p.waitForSelector('#compare-view');
  assert.equal(await p.locator('#current-view').textContent(), pkLabel);
  assert.equal(await p.locator('#pk-title').textContent(), lang === 'zh-CN' ? pkLabel : 'Model comparison');
  assert.equal(await p.locator('#pk-table thead th:first-child svg path').getAttribute('d'), pkIcon);
  await viewportFits();
  assert.equal(await p.locator('.pk-sota-badge').count(),2);
  await p.fill('#usage-in', '0');
  await p.fill('#usage-out', '1000000');
  const outputHeader = p.getByRole('rowheader', { name: lang === 'zh-CN' ? '输出' : 'Output', exact: true });
  const outputPrices = await p.locator('#pk-table tbody tr').filter({ has: outputHeader }).locator('td').allTextContents();
  assert.deepEqual(await p.locator('#estimate-table td').allTextContents(), outputPrices);
  const differentRows = await p.locator('#pk-table tbody tr').evaluateAll(rows =>
    rows.map(row => Array.from(row.querySelectorAll('td'), cell => cell.textContent))
      .filter(values => new Set(values).size > 1));
  await p.check('#diff-only');
  const shownRows = await p.locator('#pk-table tbody tr').evaluateAll(rows =>
    rows.map(row => Array.from(row.querySelectorAll('td'), cell => cell.textContent)));
  assert.deepEqual(shownRows, differentRows);
  await p.click('#pk-close');
  await p.click('#pk-toggle');
  await p.click('#reset-filters');
  await p.click('#models-tbody ' + star);
  await p.click('[data-quick="favorites"]');
  assert.equal(await p.locator('.model-row').count(), models.filter(m => m.p === 'openai').length);
  await p.click('[data-quick="sota"]');
  assert.equal(await p.locator('.model-row').count(), expected.openai);
  await viewportFits();
  await p.goto(new URL('/index.html#api',origin).href);
  await p.waitForSelector('.api-title');
  await checkSearch('api-search');
  assert.equal(await selection('.sample-code'), 'text');
  await p.click('#api-provider > summary');
  const picker = p.locator('#api-provider');
  await picker.locator('[value="openai"]').click();
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Space');
  assert.equal(await picker.locator('input:checked').count(), 2);
  assert.equal(await p.locator('.api-row').count(), 2);
  await picker.locator('[value="all"]').click();
  assert.equal(await picker.locator('input:checked').count(), 1);
  await p.keyboard.press('Escape');
  assert.equal(await p.locator('#api-view').isVisible(), true);
  await p.fill('#api-search','openai');
  await p.click('[data-api-id="openai"]');
  assert.equal(await p.locator('.api-title [data-favorite-provider="openai"]').getAttribute('aria-pressed'), 'true');
  for (const language of ['Python', 'JavaScript', 'cURL']) {
    await p.click('[data-language="' + language + '"]');
    assert.match(await p.locator('.sample-code').innerText(), /api\.openai\.com/);
  }
  await viewportFits();
  const mobileNav = width <= 1160;
  if (mobileNav) await p.click('#nav-menu');
  const saved = p.locator('#saved-list [data-saved="openai"]');
  const savedLabel = await saved.innerText();
  const verified = await p.locator('#verified time').textContent();
  await p.click('.sidebar [data-route="sota"]');
  await p.waitForSelector('.sota-card');
  const artwork = new Map();
  for (const [id, src] of await p.locator('.sota-card').evaluateAll(items =>
    items.map(el => [el.querySelector('code').textContent, el.querySelector('img.form')?.src]))) {
    const developer = cards.find(m => m.id === id).sota.display.developer;
    assert.ok(src, developer + ' 缺少装置插画');
    if (artwork.has(developer)) assert.equal(src, artwork.get(developer));
    artwork.set(developer, src);
  }
  assert.equal(new Set(artwork.values()).size, artwork.size, '不同研发方不能共用装置插画');
  assert.equal(await p.locator('.site-footer').count(), 0);
  assert.equal(await p.locator('#back-to-top').count(), 1);
  assert.equal(await p.locator('html').getAttribute('data-theme'),theme);
  assert.equal(await p.locator('#current-view').textContent(),lang === 'zh-CN' ? 'SOTA 榜单' : 'SOTA');
  assert.equal(await p.locator('.breadcrumb').isVisible(),!mobileNav);
  if (mobileNav) await p.click('#nav-menu');
  assert.equal(await p.locator('.sidebar [aria-current="page"]').getAttribute('data-route'),'sota');
  assert.equal(await saved.innerText(),savedLabel);
  assert.equal(await p.locator('#verified time').textContent(),verified);
  assert.equal(await p.locator('#total-flagships').textContent(),String(cards.length));
  assert.equal(await p.locator('#lab-count').textContent(), String(cards.length));
  assert.equal(await p.locator('#developer-count').textContent(), String(new Set(cards.map(m => m.sota.display.developer)).size));
  assert.equal(await p.locator('#total-providers').textContent(),String(providers.length));
  if (mobileNav) {
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('#nav-menu').getAttribute('aria-expanded'),'false');
  } else {
    const area = p.locator('.sota-page');
    const before = await area.boundingBox();
    await p.click('#collapse');
    assert.ok((await area.boundingBox()).width > before.width);
    await viewportFits();
    await p.click('#collapse');
  }
  assert.equal(await p.locator('.sidebar').isVisible(),!mobileNav);
  for(let i=0;i<2;i++) {
    const ids = await p.locator('.sota-card code').allTextContents();
    assert.equal(ids.length,cards.length);
    assert.deepEqual(new Set(ids),new Set(cards.map(m=>m.id)));
    const logos = p.locator('.sota-card .brand-icon');
    assert.equal(await logos.count(), cards.length);
    assert.equal(await logos.and(p.locator('[src$="/model.svg"]')).count(), 0);
    await logos.evaluateAll(images => Promise.all(images.map(img => {
      img.loading = 'eager';
      return img.decode();
    })));
    const dates = await p.locator('.sota-event time').allTextContents();
    assert.deepEqual(dates,cards.map(m=>m.release.date).sort().reverse());
    await p.click(i === 0 ? '#sota-view-toggle' : '#sota-grid');
    await viewportFits();
  }
  await choose('sota-sort', 'earliest');
  assert.deepEqual(await p.locator('.sota-event time').allTextContents(),cards.map(m=>m.release.date).sort());
  for (const key of ['general', 'reasoning', 'coding', 'image', 'all']) {
    const filter = p.locator('[data-capability="' + key + '"]');
    const filtered = cards.filter(m => key === 'all' || m.sota.categories.includes(key));
    assert.equal(await filter.locator('small').textContent(), String(filtered.length));
    await filter.click();
    assert.deepEqual(new Set(await p.locator('.sota-card code').allTextContents()), new Set(filtered.map(m => m.id)));
  }
  await viewportFits();
  const company = 'OpenAI';
  const companyCards = cards.filter(m => m.sota.display.developer === company);
  await choose('sota-developer', company);
  assert.equal(new URL(p.url()).searchParams.get('developer'), company);
  assert.equal(await p.innerText('#developer-count'), '1');
  assert.equal(await p.innerText('#lab-count'), String(companyCards.length));
  assert.deepEqual(new Set(await p.locator('.sota-card code').allTextContents()), new Set(companyCards.map(m => m.id)));
  const images = companyCards.filter(m => m.sota.categories.includes('image'));
  assert.equal(await p.textContent('[data-capability=image] small'), String(images.length));
  await p.click('[data-capability=image]');
  await p.reload();
  await p.waitForSelector('#sota-filters button');
  assert.equal(await p.inputValue('#sota-developer'), company);
  assert.equal(await p.innerText('#lab-count'), String(images.length));
  await p.click('#sota-view-toggle');
  assert.deepEqual(await p.locator('.sota-card code').allTextContents(), images.map(m => m.id));
  await viewportFits();
  await choose('sota-developer', '');
  await p.click('[data-capability=all]');
  assert.equal(new URL(p.url()).searchParams.has('developer'), false);
  assert.equal(new URL(p.url()).searchParams.has('capability'), false);
  assert.equal(await p.locator('.sota-card').count(), cards.length);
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

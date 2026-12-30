// Exercise the public PK deep link with real catalog rows (local preview or production).
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { models } = require('../data.json');
const origin = process.argv[2] || 'http://localhost:3456/';
const quota = models.filter(m => m.billing?.kind === 'quota');
const kimi = [['nvidia','moonshotai/kimi-k3.1-pro'], ['moonshotai','kimi-k3.1-pro'], ['qwen-token-plan','kimi-k3.1-pro']];
const cloudflare = ['gpt-4o','gpt-4o-mini','gpt-4.1','gpt-5.4-pro','gpt-5.5-pro'].map(id => ['cloudflare-ai-gateway',id]);
const free = ['google','gemma-4-26b-a4b-it'];
const paid = ['baseten','moonshotai/kimi-k3.1-pro'];
const otherPaid = ['openrouter','moonshotai/kimi-k3.1-pro'];
const pairs = ms => ms.map(m => [m.p,m.id]);
function comparableUrl(entries) {
  const url = new URL('index.html', origin);
  entries.forEach(pair => url.searchParams.append('pk', JSON.stringify(pair)));
  url.hash = 'compare';
  return url.href;
}
async function open(page, entries) {
  await page.goto(comparableUrl(entries));
  await page.waitForFunction(n => document.querySelectorAll('#pk-table thead th').length === n+1 &&
    document.querySelectorAll('#estimate-table td').length === n, entries.length);
}
async function cells(page, row) {
  return page.locator('#pk-table tbody tr').filter({has:page.locator('th', {hasText:row})}).locator('td').evaluateAll(els =>
    els.map(el => ({text:el.textContent.trim(), minimum:!!el.querySelector('.minimum'), bar:!!el.querySelector('.comparison-price')})));
}
async function costs(page) {
  return page.locator('#estimate-table td').evaluateAll(els =>
    els.map(el => ({text:el.textContent.trim(), minimum:el.classList.contains('minimum')})));
}
const amount = text => Number(text.replace(/^\$/, ''));
async function check(browser, lang, width) {
  const page = await browser.newPage({viewport:{width,height:900}});
  page.setDefaultTimeout(15000);
  await page.addInitScript(l => localStorage.setItem('pi-lang',l), lang);
  const zh = lang === 'zh-CN';
  const labels = zh ? [/^输入$/, /^输出$/, /^缓存读$/, /^缓存写$/] : [/^Input$/, /^Output$/, /^Cache read$/, /^Cache write$/];
  await open(page,kimi);
  for (const row of labels) {
    const values = await cells(page,row);
    assert.equal(values.length,3,String(row));
    assert.deepEqual(values[0], {text:'—',minimum:false,bar:false}, String(row));
  }
  assert.match((await cells(page,zh ? /^计费方式$/ : /^Billing$/))[0].text,zh ? /免费额度/ : /Free quota/);
  assert.equal((await costs(page))[0].text,'—');
  await page.locator('#usage-out').fill('1000000');
  const estimated = await costs(page);
  assert.deepEqual(estimated[0],{text:'—',minimum:false});
  assert.equal(amount(estimated[1].text),12);
  assert.equal(estimated[2].text,'—');
  // Every current quota stays outside pricing, but paid values and verified free rates still rank.
  await open(page,[...pairs(quota),free,paid,otherPaid]);
  for (const row of labels) {
    const values = await cells(page,row);
    assert.ok(values.slice(0,quota.length).every(c=>c.text==='—'&&!c.minimum&&!c.bar), String(row));
  }
  const input = await cells(page,labels[0]);
  assert.equal(input.length,quota.length+3);
  assert.ok(input.slice(0,quota.length).every(c=>c.text==='—'&&!c.minimum&&!c.bar));
  assert.equal(amount(input[quota.length].text),0);
  assert.equal(input[quota.length].minimum,true);
  assert.equal(amount(input[quota.length+1].text),2);
  assert.equal(amount(input[quota.length+2].text),0.3);
  const allCosts = await costs(page);
  assert.ok(allCosts.slice(0,quota.length).every(c=>c.text==='—'&&!c.minimum));
  assert.equal(amount(allCosts[quota.length].text),0);
  assert.equal(allCosts[quota.length].minimum,true);
  await open(page,[kimi[0],paid,otherPaid]);
  const paidInput = await cells(page,labels[0]);
  assert.equal(paidInput[0].bar,false);
  assert.deepEqual(paidInput.map(c=>c.minimum),[false,false,true]);
  await page.locator('#usage-out').fill('1000000');
  assert.deepEqual((await costs(page)).map(c=>c.minimum),[false,false,true]);
  await page.locator('#usage-in').fill('0');
  await page.locator('#usage-out').fill('0');
  assert.equal((await costs(page))[0].text,'—');
  // Compare the same default 5-minute cache-write tier across the four exact routes.
  await open(page, [['moonshotai','kimi-k3.1-pro'], ['moonshotai','kimi-k3.1-pro-highspeed'], ['moonshotai','kimi-k3'], ['anthropic','claude-opus-5-6']]);
  const writes = await cells(page, labels[3]);
  assert.deepEqual(writes.map(c=>amount(c.text)), [2,4,3,5]);
  assert.deepEqual(writes.map(c=>c.minimum), [true,false,false,false]);
  const notes = await page.locator('#pk-notes p').allTextContents();
  for (const [five,hour] of [[2,4],[4,8],[3,6]]) {
    assert.ok(notes.some(note=>note.includes('TTL') && note.includes('$'+five+'/') && note.includes('$'+hour+'/')));
  }
  await page.locator('#usage-in').fill('1000000');
  await page.locator('#usage-out').fill('1000000');
  assert.deepEqual((await costs(page)).map(c=>amount(c.text)), [12,24,18,24]);
  // The previous Cloudflare cached-read price correction remains intact.
  await open(page,cloudflare);
  const cached = await cells(page,labels[2]);
  assert.deepEqual(cached.map(c=>c.text==='—'?null:amount(c.text)),[0.625,0.0375,0.50,null,null]);
  assert.deepEqual(cached.map(c=>c.minimum),[false,true,false,false,false]);
  console.log(lang,width,'quota',quota.length,'verified');
  await page.close();
}
(async()=>{
  assert.ok(quota.length>0);
  const browser = await chromium.launch({channel:'chrome'});
  try { await check(browser,'zh-CN',1440); await check(browser,'en',390); }
  finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});

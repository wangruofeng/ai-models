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
  // The exact two K3.2 Flash direct routes compare default 5m writes;
  // China keeps the same converted USD rate as its regular-input price.
  await open(page, [['moonshotai','kimi-k3.2-flash'], ['moonshotai-cn','kimi-k3.2-flash'], ['opencode-go','kimi-k3.2-flash']]);
  const flashWrites = await cells(page, labels[3]);
  const cnRate = models.find(m => m.p==='moonshotai-cn' && m.id==='kimi-k3.2-flash').in;
  assert.deepEqual(flashWrites.map(c=>amount(c.text)), [0.3,cnRate,0.3]);
  const minimumWrite = Math.min(0.3,cnRate);
  assert.deepEqual(flashWrites.map(c=>c.minimum), [0.3,cnRate,0.3].map(n=>n===minimumWrite));
  const flashNotes = await page.locator('#pk-notes p').allTextContents();
  assert.equal(flashNotes.length,2);
  assert.ok(flashNotes[0].includes('$0.30/') && flashNotes[0].includes('$0.60/') && flashNotes[0].includes('TTL'));
  assert.ok(flashNotes[1].includes('¥2/') && flashNotes[1].includes('¥4/') && flashNotes[1].includes('TTL'));
  // Six exact Gemini routes retain the post-Jan 1 rates, with historical
  // conditions and lifecycle distinctions visible in both languages.
  for (const provider of ['google','google-vertex']) {
    await open(page, ['3.6','3.7','3.8'].map(version => [provider,'gemini-'+version+'-flash']));
    for (const [i,value] of [[0,1.5],[1,7.5],[2,0.15]]) {
      assert.deepEqual((await cells(page,labels[i])).map(c=>amount(c.text)), [value,value,value]);
    }
    const geminiNotes=await page.locator('#pk-notes p').allTextContents();
    assert.equal(geminiNotes.length,3);
    for (const note of geminiNotes) {
      for (const marker of ['2026-12-31','2027-01-01','$0.75/$3.75/$0.075','$1.50/$7.50/$0.15','Standard']) assert.ok(note.includes(marker),note);
    }
    if (provider==='google') {
      assert.ok(geminiNotes[1].includes(zh ? 'API 请求自动转至 3.8' : 'API requests route to 3.8'));
      assert.ok(geminiNotes.every(n=>!n.includes('2027-01-28')));
    } else {
      assert.ok(geminiNotes.every(n=>n.includes('Global')));
      assert.deepEqual(geminiNotes.map(n=>n.includes('2027-01-28')),[true,true,false]);
      assert.deepEqual(geminiNotes.map(n=>n.includes('2026-11-19')),[true,false,false]);
    }
  }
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

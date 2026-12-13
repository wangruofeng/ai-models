// 使用本地 Chrome。与 check-sota.cjs 共用 Playwright 和预览地址。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { models } = require('../data.json');
const origin = process.argv[2];
const count = (id, direct = false) => models.filter(m =>
  m.tasks?.some(t => t.id === id && (!direct || t.basis !== 'family'))).length;

async function check(browser, width, locale) {
  const page = await browser.newPage({locale, viewport: {width, height: 900}});
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const open = () => page.goto(origin, {waitUntil: 'domcontentloaded'});
  const menu = page.locator('#task-filter');
  const rows = page.locator('#models-tbody .model-name');
  const pick = id => menu.locator('[data-values="' + id + '"]');
  const read = async id => Number(await pick(id).locator('small').textContent());
  const show = async () => {
    if (!await menu.evaluate(el => el.open)) await menu.locator('summary').click();
    await menu.locator('#task-filter-panel').waitFor();
  };
  async function expectCount(n) {
    await page.waitForFunction(total => {
      const range = document.getElementById('result-range').textContent.replace(/,/g, '');
      return Number(range.match(/\d+/g)?.at(-1)) === total;
    }, n);
  }
  await open();
  await rows.first().waitFor();
  await show();
  const rect = await menu.locator('#task-filter-panel').boundingBox();
  assert(rect.x >= 0 && rect.x + rect.width <= width && rect.y + rect.height <= 900);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  for (const id of new Set(models.flatMap(m => m.tasks?.map(t => t.id) || []))) {
    assert.equal(await read(id), count(id), id);
  }
  await pick('code-generation').click();
  await expectCount(count('code-generation'));
  await show();
  await pick('direct').click();
  assert.equal(await read('code-generation'), count('code-generation', true));
  await expectCount(count('code-generation', true));
  await page.reload({waitUntil: 'domcontentloaded'});
  await expectCount(count('code-generation', true));
  await show();
  await pick('direct').click();
  await pick('code-generation').click();
  await page.keyboard.press('Escape');
  for (const [word, task] of [
    ['生成代码', 'code-generation'], ['写代码', 'code-generation'], ['代码生成', 'code-generation'],
    ['code generation', 'code-generation'], ['翻译', 'translation'], ['文字识别', 'ocr'],
    ['tts', 'tts'], ['转写', 'asr'], ['3d生成', '3d-generation']
  ]) {
    await page.locator('#name-filter').fill(word);
    await expectCount(count(task));
    const label = await pick(task).evaluate(el => el.firstChild.textContent);
    assert((await rows.first().innerText()).includes(label), word);
  }
  await page.locator('#name-filter').fill('生成代码');
  await expectCount(count('code-generation'));
  await show();
  await pick('direct').click();
  await expectCount(count('code-generation', true));
  assert.deepEqual(errors, []);
  await page.close();
  console.log(locale, width, 'OK');
}

(async () => {
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    for (const [width, locale] of [[1440,'zh-CN'], [390,'en-US'], [375,'zh-CN']]) {
      await check(browser, width, locale);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

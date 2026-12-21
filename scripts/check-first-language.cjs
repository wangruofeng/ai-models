// 刷新时分别阻塞页面挂载和目录数据，检查各阶段真正可见的文字。
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const origin = process.argv[2] || 'http://localhost:3456/';
const cases = [
  ['index', '#catalog-view h1', '模型目录', 'Catalog'],
  ['leaderboard', '.rank-heading h1', '模型评测榜', 'Model leaderboard'],
  ['sota', '.lab-hero h1', 'SOTA 榜单', 'SOTA models'],
  ['changelog', '.page-intro h1', '更新日志', 'Changelog']
];

async function check(browser, lang) {
  const zh = lang === 'zh-CN';
  const page = await browser.newPage({ locale: zh ? 'en-US' : 'zh-CN' });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const [file, selector, chinese, english] of cases) {
    await page.goto(new URL(file + '.html', origin).href);
    await page.evaluate(lang => localStorage.setItem('pi-lang', lang), lang);
    let mount, load;
    const scripts = new Promise(resolve => { mount = resolve; });
    const data = new Promise(resolve => { load = resolve; });
    await page.route('**/router.js', async route => { await scripts; await route.continue(); });
    await page.route('**/data.json', async route => { await data; await route.continue(); });
    await page.reload({waitUntil: 'commit'});
    const checkText = async () => {
      await page.waitForSelector(selector);
      assert.equal(await page.innerText(selector), zh ? chinese : english);
      assert.equal(await page.getAttribute('html', 'lang'), lang);
      if (file === 'index') {
        assert.equal(await page.innerText('#task-filter summary'), zh ? '模型任务' : 'Tasks');
        assert.equal(await page.innerText('#pk-toggle'), zh ? '模型 PK' : 'Compare');
        const text = await page.innerText('#catalog-view');
        assert.doesNotMatch(text, zh ? /All models|Favorites|Filters|Provider|Context|Input|Output|Cache read/ : /全部模型|我的收藏|筛选|供应商|上下文|输入|输出/);
      }
    };
    try {
      await checkText();
      mount();
      await page.waitForLoadState('domcontentloaded');
      await checkText();
      load();
      if (file === 'index') await page.waitForSelector('#models-tbody img');
      if (file === 'leaderboard') await page.waitForSelector('#rank-rows button');
      if (file === 'sota') await page.waitForSelector('.sota-card');
      await checkText();
      console.log(file, lang, 'OK');
    } finally {
      mount();
      load();
      await page.unrouteAll({behavior:'wait'});
    }
  }
  assert.deepEqual(errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const lang of ['zh-CN', 'en']) await check(browser, lang);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });

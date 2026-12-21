// 官网返回的首屏可能是新版。等归档选择器收到对应的公开榜单后再导入。
const {chromium} = require('playwright');

async function read(url) {
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    const page = await browser.newPage();
    const [response] = await Promise.all([
      page.waitForResponse(async r => r.ok() &&
        new URL(r.url()).pathname.endsWith('/leaderboard-read') &&
        (await r.json()).leaderboard?.name === '4-0-0', {timeout:35000}),
      page.goto(url, {waitUntil:'domcontentloaded'})
    ]);
    process.stdout.write(JSON.stringify(await response.json()));
  } finally {
    await browser.close();
  }
}

read(process.argv[2]).catch(error => { console.error(error); process.exitCode = 1; });

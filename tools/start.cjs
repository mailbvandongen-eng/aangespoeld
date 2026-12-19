// Snelle blik: node tools/start.cjs <uit.png> [wacht-ms]
const { chromium, devices } = require('/root/tools/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: +(process.env.SCHAAL || 1) })).newPage();
  p.on('pageerror', e => console.log('FOUT', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('C', m.text().slice(0, 200)); });
  await p.goto(process.env.URL || 'http://127.0.0.1:8794/'); await p.waitForFunction(() => window.aang?.klaar, null, { timeout: 120000 });
  await p.click('#spelen'); await p.waitForTimeout(+(process.argv[3] || 1500)); await p.screenshot({ path: process.argv[2] }); await b.close();
})();

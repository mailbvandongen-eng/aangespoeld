// Beelden uit de intro op vaste tijden (lokale server 8794): node tools/intro.cjs 1,5,9,15,22 → /root/aang-test/i_<t>.png
const { chromium, devices } = require('/root/tools/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('FOUT', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
  await p.goto('http://127.0.0.1:8794/?v=' + Date.now());
  await p.waitForFunction(() => window.aang && window.aang.klaar, null, { timeout: 120000 });
  await p.evaluate(() => { window.aang.introSnel = 0.0001; });
  await p.getByText('Play', { exact: true }).click();
  const tijden = (process.argv[2] || '1,3.5,5,6.5,8,10,12,14.5,17,20.5,22,24,26,28').split(',').map(Number);
  for (const t of tijden) {
    // vooruit in kleine stapjes (de intro rekent per frame)
    while (true) { const [nu, bezig] = await p.evaluate(() => [window.aang.introTijd || 0, document.body.classList.contains('inIntro')]); if (nu >= t - 0.01 || !bezig) break; await p.evaluate((d) => { window.aang.introSnel = d; }, Math.min(2, (t - nu) * 6)); await p.waitForTimeout(150); await p.evaluate(() => { window.aang.introSnel = 0.0001; }); }
    await p.waitForTimeout(1300); await p.screenshot({ path: `/root/aang-test/i_${t}.png` }); console.log('beeld', t, await p.evaluate(() => window.aang.introTijd.toFixed(2)));
  }
  await b.close();
})();

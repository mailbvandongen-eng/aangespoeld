// Schermafbeelding van een pagina op telefoonformaat: node tools/foto.cjs <url> <uit.png> [liggend] [wacht-ms]
const { chromium, devices } = require('/root/tools/pw/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices[process.argv[4] === 'liggend' ? 'iPhone 13 landscape' : 'iPhone 13'], deviceScaleFactor: +(process.env.SCHAAL || 1) });
  const p = await ctx.newPage(); p.on('pageerror', e => console.log('FOUT', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); }); p.on('requestfailed', r => console.log('MIST', r.url())); p.on('response', r => { if (r.status() >= 400) console.log('MIST', r.url()); });
  await p.goto(process.argv[2]); await p.waitForFunction(() => document.title === 'klaar', null, { timeout: 90000 }).catch(() => console.log('geen klaar'));
  await p.waitForTimeout(+(process.argv[5] || 500)); await p.screenshot({ path: process.argv[3] }); await b.close();
})();

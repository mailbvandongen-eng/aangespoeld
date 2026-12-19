// Maakt icon-64/180/192/512.png uit tools/icoon.html: node tools/icoon.cjs (lokale server op 8794)
const { chromium } = require('/root/tools/pw/node_modules/playwright-core'); const { execFileSync } = require('child_process');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1024, height: 1024 } }); p.on('pageerror', e => console.log(e.message));
  await p.goto((process.env.URL || 'http://127.0.0.1:8794/') + 'tools/icoon.html'); await p.waitForFunction(() => document.title === 'klaar', null, { timeout: 60000 });
  await p.locator('canvas').screenshot({ path: '/root/aang-test/icoon.png' }); await b.close();
  execFileSync('python3', ['-I', '-c', `from PIL import Image\nim=Image.open('/root/aang-test/icoon.png').convert('RGB')\nfor s in (64,180,192,512): im.resize((s,s), Image.LANCZOS).save('icon-%d.png'%s, optimize=True)`]);
  console.log('iconen klaar');
})();

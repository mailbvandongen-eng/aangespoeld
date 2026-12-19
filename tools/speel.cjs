// Echte route in de browser (telefoonformaat): kiezen, boom kappen, kist halen, nacht, herladen.
// node tools/speel.cjs [uitmap]   (lokale server op poort 8794)
const { chromium, devices } = require('/root/tools/pw/node_modules/playwright-core');
const url = process.env.URL || 'http://127.0.0.1:8794/'; const uit = process.argv[2] || '/root/aang-test/speel';
require('fs').mkdirSync(uit, { recursive: true });
const ok = (v, wat) => { if (!v) { console.log('FOUT:', wat); process.exitCode = 1; } else console.log('ok:', wat); };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices[process.env.LIGGEND ? 'iPhone 13 landscape' : 'iPhone 13'], deviceScaleFactor: +(process.env.SCHAAL || 1), colorScheme: process.env.DONKER ? 'dark' : 'light' });
  const p = await ctx.newPage(); const fouten = [];
  p.on('pageerror', e => fouten.push(e.message)); p.on('console', m => { if (m.type() === 'error') fouten.push(m.text().slice(0, 300)); });
  p.on('response', r => { if (r.status() >= 400) fouten.push('MIST ' + r.url()); });
  const foto = (n) => p.screenshot({ path: `${uit}/${n}.png` });
  const tik = async (x, z) => { const s = await p.evaluate(([x, z]) => window.aang.scherm(x, z, window.aang.eiland.hoogte(x, z)), [x, z]); await p.touchscreen.tap(s.x, s.y); };
  const spel = () => p.evaluate(() => JSON.parse(JSON.stringify(window.aang.spel)));
  await p.goto(url); await p.waitForFunction(() => window.aang?.klaar, null, { timeout: 120000 }); await p.evaluate(() => { window.aang.snel = 4; });
  await foto('01-begin'); await p.click('#spelen'); await p.waitForTimeout(1500);
  ok(await p.isVisible('#intro'), 'intro van de schipbreuk bij een nieuw spel'); await foto('01b-intro'); await p.click('#introOver'); await p.waitForTimeout(1200); await foto('02-kamp');
  ok(await p.isVisible('#boven'), 'na de intro: het kamp');
  let s = await spel(); ok(s.mensen.length === 8 && s.kisten.length >= 5, 'acht mensen, kisten op het strand');
  // Henk kiezen (heeft een bijl)
  const henk = s.mensen.find(m => m.id === 'henk'); await tik(henk.x, henk.z); await p.waitForTimeout(500);
  ok(await p.isVisible('#kaartje'), 'kaartje van de gekozen persoon'); await foto('03-gekozen');
  // de dichtstbijzijnde boom bij het kamp
  const boom = await p.evaluate(() => { const e = window.aang.eiland, k = window.aang.spel.kamp; return e.planten.bomen.slice().sort((a, b) => Math.hypot(a.x - k.x, a.z - k.z) - Math.hypot(b.x - k.x, b.z - k.z))[0]; });
  await p.evaluate(([x, z]) => window.aang.w.zetKijk(x, z + 4, 22, true), [boom.x, boom.z]); await p.waitForTimeout(400);
  await tik(boom.x, boom.z); await p.waitForTimeout(300);
  s = await spel(); ok(s.mensen.find(m => m.id === 'henk').taak?.soort === 'kap', 'Henk gaat de boom kappen');
  await p.waitForFunction(() => window.aang.spel.mensen.find(m => m.id === 'henk').taak?.fase === 'hakken', null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(600); await foto('04-hakken');
  await p.waitForFunction(() => window.aang.spel.gekapt.length > 0, null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(500); await foto('05-valt');
  await p.waitForFunction(() => window.aang.spel.voorraad.hout > 0, null, { timeout: 90000 }).catch(() => {}); await p.waitForTimeout(400); await foto('06-hout');
  s = await spel(); ok(s.voorraad.hout > 0 && s.gekapt.length === 1, 'hout in het kamp: ' + s.voorraad.hout); const gekapteBoom = s.gekapt[0];
  // iemand zonder bijl kan niet kappen; wel een kist halen
  await p.click('#kaartjeDicht');
  const kist = s.kisten[0]; await p.evaluate(([x, z]) => window.aang.w.zetKijk(x, z - 3, 24, true), [kist.x, kist.z]); await p.waitForTimeout(400);
  await tik(kist.x, kist.z); await p.waitForTimeout(300);
  await p.waitForFunction((id) => window.aang.spel.kisten.find(k => k.id === id).open, kist.id, { timeout: 60000 }).catch(() => {}); await foto('07-kist');
  await p.waitForFunction(() => window.aang.spel.mensen.every(m => !m.taak), null, { timeout: 90000 }).catch(() => {});
  s = await spel(); ok(s.kisten.find(k => k.id === kist.id).open, 'kist opgehaald');
  ok(s.mensen.filter(m => m.bijl).length === 3, 'bijl uit de kist: nu drie bijlen');
  // nacht
  await p.evaluate(() => { window.aang.spel.uur = 21.5; }); await p.evaluate(() => window.aang.w.zetKijk(window.aang.spel.kamp.x, window.aang.spel.kamp.z, 26, true)); await p.waitForTimeout(6000); await foto('08-nacht');
  s = await spel(); ok(s.mensen.filter(m => Math.hypot(m.x - s.kamp.x, m.z - s.kamp.z) < 4).length >= 6, 'in het donker bij het vuur');
  // herladen
  const hout = s.voorraad.hout; await p.reload(); await p.waitForFunction(() => window.aang?.klaar, null, { timeout: 120000 });
  s = await spel(); ok(s.voorraad.hout === hout && s.gekapt.includes(gekapteBoom), 'bewaard na herladen');
  console.log('fouten:', fouten.length ? fouten : 'geen'); if (fouten.length) process.exitCode = 1;
  await b.close();
})();

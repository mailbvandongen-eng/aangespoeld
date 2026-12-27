// Echte route in de browser (telefoonformaat): de besturing zoals in Warcraft II, plus een nep-GameSir.
// node tools/speel.cjs [uitmap]   (lokale server op poort 8794)
const { chromium, devices } = require('/root/tools/pw/node_modules/playwright-core');
const url = process.env.URL || 'http://127.0.0.1:8794/'; const uit = process.argv[2] || '/root/aang-test/speel';
require('fs').mkdirSync(uit, { recursive: true });
const ok = (v, wat) => { if (!v) { console.log('FOUT:', wat); process.exitCode = 1; } else console.log('ok:', wat); };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices[process.env.LIGGEND ? 'iPhone 13 landscape' : 'iPhone 13'], deviceScaleFactor: +(process.env.SCHAAL || 1), colorScheme: process.env.DONKER ? 'dark' : 'light' });
  // nep-controller: window.__pad.buttons[i] / axes[j] zetten
  await ctx.addInitScript(() => { window.__pad = null; navigator.getGamepads = () => [window.__pad]; });
  const p = await ctx.newPage(); const fouten = [];
  p.on('pageerror', e => fouten.push(e.message)); p.on('console', m => { if (m.type() === 'error') fouten.push(m.text().slice(0, 300)); });
  p.on('response', r => { if (r.status() >= 400) fouten.push('MIST ' + r.url()); });
  const foto = (n) => p.screenshot({ path: `${uit}/${n}.png` });
  const scherm = (x, z, y) => p.evaluate(([x, z, y]) => window.aang.scherm(x, z, y ?? window.aang.eiland.hoogte(x, z)), [x, z, y]);
  const tik = async (x, z, y) => { await beeldjes(); const s = await scherm(x, z, y); await p.touchscreen.tap(s.x, s.y); await p.waitForTimeout(250); };
  const spel = () => p.evaluate(() => JSON.parse(JSON.stringify(window.aang.spel)));
  const beeldjes = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const kijk = async (x, z, a = 24) => { await p.evaluate(([x, z, a]) => window.aang.w.zetKijk(x, z, a, true), [x, z, a]); await beeldjes(); };
  const zichtbaar = (sel) => p.evaluate((sel) => !document.querySelector(sel).classList.contains('verborgen'), sel);
  const wachtTot = (fn, arg, ms = 300000) => p.waitForFunction(fn, arg, { timeout: ms }).catch(() => {});
  await p.goto(url); await p.waitForFunction(() => window.aang?.klaar, null, { timeout: 120000 }); await p.evaluate(() => { window.aang.snel = 5; });
  await p.click('#spelen'); await p.waitForTimeout(1200);
  ok(await p.isVisible('#intro'), 'intro bij een nieuw spel'); await p.click('#introOver'); await p.waitForTimeout(1000); await foto('01-strand');
  let s = await spel(); ok(s.gebouwen.length === 0 && s.wrak.length === 0 && s.kisten.length === 5, 'geen kampvuur, geen rotzooi, vier kisten op het strand (en één bij het wrak)');
  // 1. iemand aantikken: cirkelmenu
  const henk = s.mensen.find(m => m.id === 'henk'); await kijk(henk.x, henk.z - 2, 20); await p.waitForTimeout(300);
  await tik(henk.x, henk.z, await p.evaluate(([x, z]) => window.aang.eiland.hoogte(x, z) + 0.8, [henk.x, henk.z]));
  ok(await zichtbaar('#ring') && await p.locator('#ring button').count() === 6, 'cirkelmenu met zes opdrachten'); await foto('02-cirkelmenu');
  ok(await p.locator('#ring button[data-k="mijn"].dicht').count() === 1 && await p.locator('#ring button[data-k="kap"]:not(.dicht)').count() === 1, 'Henk kan hakken, nog niet delven (geen houweel)');
  // 2. Chop uit het menu, dan een boom aantikken
  // regressie: een klik vlak na het openen (iOS-spookklik van dezelfde tik) doet niets
  await p.evaluate(() => document.querySelector('#ring button[data-k="bouw"]').click()); // klik zonder neerkomende vinger
  ok(await p.locator('#blad.verborgen').count() === 1, 'spookklik op het cirkelmenu doet niets');
  await p.waitForTimeout(500);
  await p.click('#ring button[data-k="kap"]'); await p.waitForTimeout(200); ok(await p.isVisible('#tip'), 'tip: tik een boom');
  const boom = await p.evaluate(([x, z]) => window.aang.eiland.planten.bomen.slice().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0], [henk.x, henk.z]);
  await kijk(boom.x, boom.z + 3, 22); await p.waitForTimeout(300); await tik(boom.x, boom.z);
  s = await spel(); ok(s.mensen.find(m => m.id === 'henk').taak?.soort === 'kap', 'Henk kapt de boom');
  ok(await p.evaluate(() => window.aang.besturing.gekozen.length === 0), 'na de opdracht is Henk niet meer geselecteerd');
  // 3. niemand gekozen: een kist aantikken → de dichtstbijzijnde gaat
  await p.evaluate(() => window.aang.besturing.wis()); const ki = s.kisten[1]; await kijk(ki.x, ki.z - 2, 22); await p.waitForTimeout(300); await tik(ki.x, ki.z); s = await spel(); ok(s.mensen.some(m => m.taak?.soort === 'haal'), 'kist: iemand haalt hem op');
  // wie aan het werk gaat is niet meer geselecteerd (Bob 27-12): een nieuwe tik stuurt hem niet opnieuw weg
  { const h = (await spel()).mensen.find(m => m.id === 'henk'), t0 = JSON.stringify([h.taak?.soort, h.taak?.boom]); await kijk(s.kamp.x, s.kamp.z - 6, 24); await tik(s.kamp.x + 2, s.kamp.z - 8); await p.waitForTimeout(400); const h2 = (await spel()).mensen.find(m => m.id === 'henk'); ok(h2.taak?.soort === 'kap', 'ergens anders tikken: Henk blijft gewoon doorwerken'); void t0; await p.evaluate(() => { const b = window.aang.besturing; b.sluitMenus(); const m = window.aang.spel.mensen.find(m => m.id === 'lisa'); m.taak = null; b.kies(['lisa'], { menu: false }); }); await beeldjes(); ok(await p.evaluate(() => window.aang.besturing.gekozen.length === 1), 'Lisa gekozen'); await p.evaluate(() => { window.aang.spel.mensen.find(m => m.id === 'lisa').taak = { soort: 'verken', x: 0, z: 0, klok: 0 }; }); await beeldjes(); await beeldjes(); ok(await p.evaluate(() => window.aang.besturing.gekozen.length === 0 && document.querySelector('#kaartje').classList.contains('verborgen')), 'begint iemand vanzelf aan werk, dan is de selectie ook weg'); }
  // doorwerken (Bob 25-12): na de eerste boom vanzelf door naar de volgende
  await wachtTot(() => window.aang.spel.gekapt.length >= 1 && window.aang.spel.mensen.find(m => m.id === 'henk').taak?.fase === 'hakken' && !window.aang.spel.gekapt.includes(window.aang.spel.mensen.find(m => m.id === 'henk').taak.boom)); s = await spel();
  ok(s.gekapt.length >= 1 && s.mensen.find(m => m.id === 'henk').taak?.soort === 'kap', 'Henk begint vanzelf aan de volgende boom');
  await wachtTot(() => window.aang.spel.voorraad.hout >= 6); s = await spel(); ok(s.voorraad.hout >= 6, 'hout bij het kamp: ' + s.voorraad.hout);
  // 4. groep kiezen: lang drukken en slepen
  await kijk(s.kamp.x, s.kamp.z, 30); await p.waitForTimeout(600);
  const a = await scherm(s.kamp.x - 9, s.kamp.z - 7, 0), c = await scherm(s.kamp.x + 9, s.kamp.z + 7, 0);
  await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.waitForTimeout(600); await p.mouse.move((a.x + c.x) / 2, (a.y + c.y) / 2, { steps: 4 }); await p.mouse.move(c.x, c.y, { steps: 4 }); await foto('03-vak'); await p.mouse.up(); await p.waitForTimeout(300);
  const groep = await p.evaluate(() => window.aang.besturing.gekozen.length); ok(groep >= 2, 'groep gekozen: ' + groep); await foto('04-groep');
  await p.evaluate(() => window.aang.besturing.wis());
  // 5. bouwen: grond aantikken → Build → Campfire → plaatsen → bevestigen
  const plek = { x: s.kamp.x - 4, z: s.kamp.z - 7 }; await kijk(plek.x, plek.z, 24); await p.waitForTimeout(300);
  await tik(plek.x, plek.z); ok(await zichtbaar('#grondMenu'), 'grond aangetikt: Build here'); await foto('05-bouw-hier');
  await p.waitForTimeout(500); await p.click('#grondMenu button'); await p.waitForTimeout(500); ok(await p.locator('.kaartje[data-type="kampvuur"]:not(.dicht)').count() === 1, 'bouwmenu: kampvuur kan'); await foto('06-bouwmenu');
  ok(await p.locator('.kaartje[data-type="werkbank"].dicht').count() === 1, 'werkbank nog te duur (steen)');
  await p.click('.kaartje[data-type="kampvuur"]'); await p.waitForTimeout(400); ok(await p.isVisible('#plaatsKnoppen'), 'plaatsen: vinkje en kruis'); await foto('07-plaatsen');
  await p.click('#plaatsJa'); await p.waitForTimeout(300);
  s = await spel(); ok(s.gebouwen.length === 1 && s.mensen.filter(m => m.taak?.soort === 'bouw').length === 2, 'twee mensen gaan het kampvuur bouwen');
  await wachtTot(() => window.aang.spel.gebouwen[0]?.voortgang > 0.4); await foto('08-bouwen');
  await wachtTot(() => window.aang.spel.gebouwen[0]?.klaar); await p.waitForTimeout(500); await foto('09-kampvuur');
  s = await spel(); ok(s.gebouwen[0].klaar, 'kampvuur klaar');
  // honger en dorst (Bob 25-12): voorraad rood, wolkje boven het hoofd; met water weer weg
  await p.evaluate(() => { const x = window.aang.spel; window.__bewaard = { ...x.voorraad }; x.voorraad.water = 0; x.voorraad.eten = 20; x.maal = 1; x.uur = 13; }); await wachtTot(() => window.aang.spel.mensen.some(m => m.dorst)); await beeldjes();
  ok(await p.locator('.gs.nood[data-g="water"]').count() === 1 && await p.locator('.gs.nood[data-g="eten"]').count() === 0, 'dorst: water wordt rood, eten niet'); await foto('09b-dorst');
  await p.evaluate(() => { window.aang.spel.voorraad.water = 30; }); await wachtTot(() => !window.aang.spel.mensen.some(m => m.dorst)); await beeldjes(); ok(await p.locator('.gs.nood').count() === 0, 'er is weer water: rood weg');
  // regressie (Bob 25-12): een boom vlak naast het kampvuur: tik op de kruin → kappen, niet roosteren
  { const t = await p.evaluate(() => { const a = window.aang, x = a.spel, v = x.gebouwen.find(g => g.type === 'kampvuur'), b = a.eiland.planten.bomen.filter(b => b.soort === 'boom' && !x.gekapt.includes(b.id)).sort((p, q) => Math.hypot(p.x - v.x, p.z - v.z) - Math.hypot(q.x - v.x, q.z - v.z))[0]; window.__vuur = [v.x, v.z]; v.x = b.x - 1.2; v.z = b.z - 1.5; x.gezien.fill(1); x.voorraad.vis = 3; for (const m of x.mensen) { m.taak = null; m.x = b.x + 9; m.z = b.z + 3; } a.w.zetKijk(b.x, b.z, 20, true); return { id: b.id, x: b.x, z: b.z, y: a.eiland.hoogte(b.x, b.z) + 3 * b.schaal }; });
    await beeldjes(); await tik(t.x, t.z, t.y); s = await spel(); ok(s.mensen.some(m => m.taak?.boom === t.id), 'boom naast het vuur: tik op de kruin en iemand kapt hem');
    await p.evaluate(() => { const x = window.aang.spel, v = x.gebouwen.find(g => g.type === 'kampvuur'); [v.x, v.z] = window.__vuur; x.voorraad.vis = 0; for (const m of x.mensen) { m.taak = null; m.x = x.kamp.x + Math.random() * 6; m.z = x.kamp.z; } }); }
  // verkennen: tik in de mist → iemand gaat kijken en de mist trekt op; rommel oprapen
  { await p.evaluate(() => { const a = window.aang; delete a.spel.gezien; const k = a.spel.kisten.findIndex(k => k.id === 'kwrak'); a.spel.kisten.splice(k, 1); }); await wachtTot(() => window.aang.spel.gezien); const vak0 = await p.evaluate(() => window.aang.spel.gezien.reduce((p, q) => p + q, 0));
    await kijk(-7, 24, 40); await tik(-7, 22); s = await spel(); ok(s.mensen.some(m => m.taak?.soort === 'verken'), 'tik in de mist: iemand gaat verkennen'); await foto('09c-mist');
    await wachtTot((v) => window.aang.spel.gezien.reduce((p, q) => p + q, 0) > v + 12, vak0); ok(await p.evaluate(() => window.aang.spel.gezien.reduce((p, q) => p + q, 0)) > vak0 + 12, 'de mist trekt op waar iemand loopt');
    await p.evaluate(() => { window.aang.spel.gezien.fill(1); }); await wachtTot(() => Object.keys(window.aang.spel.gevonden).length > 0 || true); await p.evaluate(() => { const m = window.aang.spel.mensen.find(m => m.id === 'mei'); m.taak = null; const x = window.aang.spel; x.gevonden = {}; }); }
  // akkers en dieren (Bob 26-12)
  { await p.evaluate(() => { const a = window.aang, x = a.spel, k = x.kamp; window.__oud = { v: { ...x.voorraad }, g: x.gebouwen.slice() }; Object.assign(x.voorraad, { eten: 30, water: 40 }); x.zaad = false;
      const h = { id: 'hk', type: 'hok', x: k.x + 200, z: k.z, straal: 5, klaar: true, voortgang: 1 }; x.gebouwen.push(h); const d = x.dieren.find(d => d.soort === 'hert'); d.x = d.thuisX; d.z = d.thuisZ; d.klok = 99; d.actie = 'graast'; for (const m of x.mensen) { m.taak = null; m.x = d.x + 7; m.z = d.z + 3; } window.__d = d; a.w.zetKijk(d.x, d.z, 18, true); });
    const d = await p.evaluate(() => [window.__d.x, window.__d.z]); await beeldjes(); await tik(d[0], d[1]); ok(await p.locator('#ring button[data-k="tem"]').count() === 1 && await p.locator('#ring button[data-k="jaag"]').count() === 1, 'hert aantikken met een hok: jagen of temmen'); await p.waitForTimeout(400);
    await p.click('#ring button[data-k="tem"]'); await beeldjes(); s = await spel(); ok(s.mensen.some(m => m.taak?.soort === 'tem') && s.voorraad.eten <= 28, 'temmen gekozen: iemand gaat op pad met eten'); await foto('09d-temmen');
    await p.evaluate(() => window.aang.besturing.bouwMenu({ x: 0, z: 0 })); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('.kaartje[data-type="akker"]').click()); const uitleg = await p.locator('#tip').textContent(); ok(/seeds|workbench/.test(uitleg) || await p.locator('.kaartje[data-type="akker"].dicht .eerst').count() === 1, 'akker op slot tot er zaad is'); await p.evaluate(() => window.aang.besturing.sluitMenus());
    await p.evaluate(() => { const x = window.aang.spel; x.gebouwen = window.__oud.g; Object.assign(x.voorraad, window.__oud.v); for (const m of x.mensen) { m.taak = null; m.mee = undefined; m.x = x.kamp.x + Math.random() * 6; m.z = x.kamp.z; } }); }
  // de boot en de andere eilanden (Bob 26-12)
  { await p.evaluate(() => { const a = window.aang, x = a.spel; window.__oud2 = { v: { ...x.voorraad }, g: x.gebouwen.slice(), m: x.mensen.map(m => ({ ...m })) }; Object.assign(x.voorraad, { eten: 60, planken: 40, ijzer: 10 });
      x.boot = { x: 14, z: 66, kijk: 0, plaats: 'thuis', fase: 'ligt', aan: [], route: [] }; x.mensen.forEach((m, i) => { m.taak = null; m.x = 8 + i; m.z = 51; }); a.w.zetKijk(14, 60, 30, true); });
    await p.waitForTimeout(400); await beeldjes(); await tik(14, 66, 0.4); ok(await p.locator('#zeekaart .eiland').count() === 4 && await p.locator('#zeekaart .wolk').count() === 5, 'boot aantikken: de zeekaart, vier eilanden en vijf wolken'); await p.waitForTimeout(700); await foto('09e-kaart'); { const n = await p.locator('.ploeg .mee').count(); await p.click('.ploeg button.mee >> nth=1'); ok(await p.locator('.ploeg .mee').count() === n - 1, 'iemand toch thuis laten'); } await p.click('#zeekaart [data-k="oost"]'); await beeldjes(); s = await spel(); ok(s.boot.fase === 'laadt' && s.mensen.some(m => m.taak?.soort === 'aanboord' || m.vaart), 'bemanning loopt naar de boot'); await foto('09e-boot');
    await wachtTot(() => window.aang.spel.boot.plaats === 'oost'); s = await spel(); ok(s.boot.plaats === 'oost' && s.mensen.some(m => m.x > 100 && !m.vaart), 'geland in het oosten');
    await p.evaluate(() => { const x = window.aang.spel, m = x.mensen.find(m => m.x > 100); m.x = 188.5; m.z = 20; m.taak = { soort: 'bezoek', stam: 'oost', x: 188.5, z: 17.9 }; }); await wachtTot(() => !document.querySelector('#blad').classList.contains('verborgen')); await p.waitForTimeout(700); const ij = (await spel()).voorraad.ijzer; ok(await p.locator('.ruil').count() === 4, 'ruilmenu met vier ruilen'); await p.click('.ruil[data-i="0"]'); await beeldjes(); s = await spel(); ok(s.voorraad.ijzer >= ij + 5 && s.stam.oost.hart === 1 && await p.locator('.harten svg.vol').count() === 1, 'geruild: ijzer erbij en een hartje'); await foto('09f-ruilen');
    // landen bij een kamp (Bob 27-12)
    await p.evaluate(() => { const a = window.aang, x = a.spel, h = a.eiland.eilanden.palm.haven; a.besturing.sluitMenus(); x.mensen.forEach((m, i) => { m.taak = null; delete m.vaart; m.x = 8 + i; m.z = 51; }); Object.assign(x.boot, { x: h.x + 30, z: h.z + 20, plaats: 'thuis', naar: 'palm', fase: 'vaart', route: [{ x: h.x, z: h.z }] }); x.mensen.slice(0, 3).forEach(m => { m.vaart = true; }); });
    await wachtTot(() => window.aang.spel.landing?.fase === 'voor'); await p.waitForTimeout(2500); ok(await zichtbaar('#landBalk') && await p.locator('#landBalk [data-l="geschenk"]').count() === 1 && !(await p.isVisible('#nietsKnop')), 'voor de kust: landen, een geschenk of naar huis'); await foto('09i-kust');
    { const st = await p.evaluate(() => { const q = window.aang.eiland.eilanden.palm.strand; window.aang.w.zetKijk(q.x, q.z, 40, true); return q; }); await beeldjes(); await tik(st.x, st.z); } await wachtTot(() => window.aang.spel.landing?.fase === 'land'); await p.evaluate(() => { window.aang.snel = 0.2; }); await p.waitForTimeout(600); ok(await p.locator('#landBalk button').count() === 5 && await p.locator('#landBalk .punten i').count() === 3, 'aan land: vijf knoppen, drie punten kracht'); // geen dorpshuis in deze proef
    await p.click('#landBalk [data-l="hoorn"]'); ok(await p.locator('#landBalk [data-l="hoorn"].aan').count() === 1, 'hoorn gekozen'); { const m = (await spel()).mensen.find(m => m.taak?.landt); await kijk(m.x, m.z - 3, 26); await tik(m.x, m.z - 5); } ok((await spel()).landing.kracht === 2 && await p.locator('#landBalk [data-l="kogel"].aan').count() === 1, 'hoorn gebruikt: een punt minder, en weer de lichtkogel'); { const m = (await spel()).mensen.find(m => m.taak?.landt); await tik(m.x + 1, m.z - 4); ok((await spel()).landing.doel, 'lichtkogel: de groep gaat erheen'); } await foto('09j-landen');
    await p.click('#landBalk [data-l="terug"]'); await p.evaluate(() => { window.aang.snel = 5; }); await wachtTot(() => window.aang.spel.landing?.fase === 'voor'); ok((await spel()).mensen.filter(m => m.vaart).length === 3, 'terug op de boot');
    await p.evaluate(() => { const x = window.aang.spel; x.voorraad.eten = 90; x.voorraad.planken = 60; }); await p.click('#landBalk [data-l="geschenk"]'); await beeldjes(); s = await spel(); ok(s.kampen.palm.van === 'vriend' && !s.landing && !(await zichtbaar('#landBalk')), 'geschenk gegeven: het eiland is open');
    await wachtTot(() => window.aang.spel.boot.fase === 'ligt'); ok((await spel()).boot.plaats === 'palm', 'de boot legt aan');
    await p.evaluate(() => { const a = window.aang, x = a.spel; a.besturing.sluitMenus(); delete x.kampen; delete x.boot; a.w.volg = null; x.gebouwen = window.__oud2.g; x.voorraad = { ...window.__oud2.v }; delete x.voorraad.planken; a.besturing.a.voorraadBij(); x.mensen.forEach((m, i) => { m.taak = null; delete m.vaart; m.x = x.kamp.x + (i % 4) * 1.2 - 2; m.z = x.kamp.z - (i >> 2) * 1.2; }); }); }
  // het dorp (Bob 25-12): werkbank aantikken → gereedschap; hut op slot tot er een zagerij is; planken pas in de balk als ze er zijn
  ok(await p.locator('#voorraad .gs[data-g="planken"].verborgen').count() === 1, 'nog geen planken in de balk');
  const wb = await p.evaluate(() => { const a = window.aang, x = a.spel; Object.assign(x.voorraad, { hout: 60, steen: 20 }); const g = { id: 'wb', type: 'werkbank', x: x.kamp.x + 13, z: x.kamp.z - 7, straal: 1.6, klaar: true, voortgang: 1 }; x.gebouwen.push(g); for (const m of x.mensen) if (Math.hypot(m.x - g.x, m.z - g.z) < 5) { m.taak = null; m.x -= 7; } return g; });
  await kijk(wb.x, wb.z, 14); await p.waitForTimeout(300); await tik(wb.x, wb.z); ok(await p.locator('.kaartje[data-wat]').count() === 3, 'werkbank: bijl, houweel en hamer'); await p.waitForTimeout(600);
  await p.click('.kaartje[data-wat="houweel"]'); await beeldjes(); s = await spel(); ok(s.gebouwen.find(g => g.id === 'wb').rij?.[0] === 'houweel' && s.mensen.some(m => m.taak?.soort === 'maak') && !(await zichtbaar('#blad')), 'houweel besteld, iemand gaat hem maken');
  await wachtTot(() => window.aang.spel.gebouwen.find(g => g.id === 'wb').rij.length === 0); s = await spel(); ok(s.mensen.some(m => m.houweel), 'houweel gemaakt en uitgedeeld');
  await p.evaluate(() => window.aang.besturing.bouwMenu({ x: 0, z: 0 })); await p.waitForTimeout(600); ok(await p.locator('.kaartje[data-type="hut"].dicht .eerst').count() === 1 && await p.locator('.kaartje[data-type="zagerij"] .eerst').count() === 0, 'hut op slot, zagerij mag'); await p.click('.kaartje[data-type="hut"]'); ok(await p.locator('#tip').textContent() === 'First build a sawmill', 'uitleg waarom de hut nog niet kan'); await p.evaluate(() => window.aang.besturing.sluitMenus());
  await p.evaluate(() => { window.aang.spel.gebouwen = window.aang.spel.gebouwen.filter(g => g.id !== 'wb'); });
  // aanspoelen en feest (Bob 27-12)
  { await p.evaluate(() => { const a = window.aang, x = a.spel, k = x.kamp; window.__g = x.gebouwen; if (!x.gebouwen.some(g => g.type === 'kampvuur' && g.klaar)) { const g = { id: 'fv', type: 'kampvuur', x: k.x, z: k.z - 2, straal: 1.6, klaar: true, voortgang: 1 }; x.gebouwen = [...x.gebouwen, g]; a.besturing.a.nieuwGebouw(g); } x.strand = { id: 'a9', soort: 'rum', x: k.x + 7, z: k.z + 0.5, zeeZ: k.z + 14, fase: 'ligt', klok: 9, sinds: x.dag * 14, draai: 0.4 }; x.mensen.forEach((m, i) => { m.taak = null; m.x = k.x - 6 + (i % 4); m.z = k.z - 4 - (i >> 2); }); });
    const v = (await spel()).strand; await kijk(v.x, v.z - 2, 20); await p.waitForTimeout(400); await foto('09k-krat'); await tik(v.x, v.z); ok(await p.locator('#ring button[data-k="feest"]').count() === 1 && await p.locator('#ring button[data-k="bewaar"]').count() === 1, 'krat rum aantikken: feest of bewaren'); await p.waitForTimeout(400); await p.click('#ring button[data-k="feest"]'); await beeldjes(); ok((await spel()).mensen.some(m => m.taak?.soort === 'strand'), 'iemand haalt het krat');
    await wachtTot(() => window.aang.spel.feest?.klok > 8); await p.evaluate(() => { window.aang.snel = 1; }); await p.waitForTimeout(1500); s = await spel(); ok(s.feest && s.mensen.filter(m => m.taak?.soort === 'feest').length >= 7, 'iedereen op het feest'); await foto('09l-feest'); await p.evaluate(() => { window.aang.snel = 5; }); await wachtTot(() => !window.aang.spel.feest); ok((await spel()).vrolijk > 0, 'na het feest is iedereen vrolijk'); await p.evaluate(() => { const x = window.aang.spel; x.gebouwen = window.__g; x.vrolijk = 0; x.strandOm = 1e9; x.mensen.forEach(m => { m.taak = null; }); }); }
  // het dorpshuis (Bob 27-12): aantikken → nu en straks, wat het kost, en bouwen terwijl het blijft staan
  const dh = await p.evaluate(() => { const a = window.aang, x = a.spel; window.__v = { ...x.voorraad }; Object.assign(x.voorraad, { hout: 60, steen: 60, planken: 90, ijzer: 20 }); const g = { id: 'dh', type: 'dorpshuis', x: x.kamp.x - 14, z: x.kamp.z - 12, straal: 4.4, klaar: true, voortgang: 1, niveau: 1 }; x.gekapt.push(...a.eiland.planten.bomen.filter(b => Math.hypot(b.x - g.x, b.z - g.z) < 9 && !x.gekapt.includes(b.id)).map(b => (a.beeldWeg?.(b.id), b.id))); x.gebouwen.push(g); a.besturing.a.nieuwGebouw(g); return g; });
  await kijk(dh.x, dh.z, 30); await p.waitForTimeout(300); await tik(dh.x, dh.z, await p.evaluate(([x, z]) => window.aang.eiland.hoogte(x, z) + 1.5, [dh.x, dh.z])); await p.waitForTimeout(600); ok(await p.locator('#groeiKnop:not(.dicht)').count() === 1 && await p.locator('.groei img').count() === 2, 'dorpshuis aantikken: nu en straks'); await foto('09g-dorpshuis');
  await p.click('#groeiKnop'); await beeldjes(); s = await spel(); ok(s.gebouwen.find(g => g.id === 'dh').verbouw !== undefined && s.mensen.filter(m => m.taak?.gebouw === 'dh').length === 2 && !(await zichtbaar('#blad')), 'verbeteren: twee bouwers gaan erheen');
  await p.evaluate(() => { window.aang.spel.gebouwen.find(g => g.id === 'dh').verbouw = 0.93; }); await wachtTot(() => window.aang.spel.gebouwen.find(g => g.id === 'dh').niveau === 2); ok((await spel()).gebouwen.find(g => g.id === 'dh').niveau === 2, 'het dorpshuis is nu een burcht'); await foto('09h-burcht');
  await p.evaluate(() => window.aang.besturing.bouwMenu({ x: 0, z: 0 })); await p.waitForTimeout(600); ok(await p.locator('.kaartje[data-type="post"].dicht .eerst').count() === 1, 'een buitenpost kan thuis niet'); await p.evaluate(() => window.aang.besturing.sluitMenus());
  await p.evaluate(() => { const x = window.aang.spel; x.gebouwen = x.gebouwen.filter(g => g.id !== 'dh'); x.voorraad = window.__v; x.mensen.forEach(m => { if (m.taak?.gebouw === 'dh') m.taak = null; }); });
  // iedereen werkt nu door; zet er een paar stil voor de volgende tests
  await p.evaluate(() => { for (const id of ['mei', 'sam', 'lisa']) window.aang.spel.mensen.find(m => m.id === id).taak = null; });
  // 6. de knop "wie doet niets?"
  await p.click('#nietsKnop'); await p.waitForTimeout(300); ok(await p.evaluate(() => window.aang.besturing.gekozen.length === 1), 'knop: volgende persoon zonder werk');
  // 7. GameSir (nep): cursor verschijnt, RB = volgende persoon, B = loslaten
  const pad = (knoppen = {}, assen = [0, 0, 0, 0]) => p.evaluate(([k, a]) => { window.__pad = { id: 'GameSir G8', connected: true, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!k[i], value: k[i] ? 1 : 0 })), axes: a }; }, [knoppen, assen]);
  await pad(); await wachtTot(() => !!window.aang.besturing.cursor, null, 15000); ok(await p.evaluate(() => !!window.aang.besturing.cursor), 'controller: cursor op de grond');
  // wacht op echte frames, niet op een vaste tijd: de testbrowser is soms traag (een knop mag niet tussen twee frames vallen)
  const druk = async (k) => { await pad({ [k]: true }); await beeldjes(); await beeldjes(); await pad(); await beeldjes(); await beeldjes(); await p.waitForTimeout(150); };
  await druk(1); await druk(1); ok(await p.evaluate(() => window.aang.besturing.gekozen.length === 0), 'B: menu dicht, dan loslaten');
  await druk(5); ok(await p.evaluate(() => window.aang.besturing.gekozen.length === 1), 'RB: volgende persoon');
  await druk(1); await druk(2); ok(await zichtbaar('#ring'), 'X: cirkelmenu'); await foto('10-pad-ring');
  await druk(15); ok(await p.locator('#ring .padFocus').count() === 1, 'D-pad: knop in focus');
  // regressie (Bob 21-12): een keuze maken met de controller moet ook echt iets doen
  await pad({}, [-0.8, 0.45, 0, 0]); await beeldjes(); await beeldjes(); ok(await p.locator('#ring button[data-k="loop"].padFocus').count() === 1, 'linkerstick naar linksonder: Move aangewezen');
  await pad(); await beeldjes(); await druk(0); ok(await p.evaluate(() => window.aang.besturing.wacht === 'loop') && !(await zichtbaar('#ring')), 'A: Move gekozen met de controller');
  await druk(1); await druk(2); await druk(13); await druk(13); await druk(0); ok(await p.evaluate(() => window.aang.besturing.wacht !== null || !document.querySelector('#blad').classList.contains('verborgen') || window.aang.spel.mensen.some(m => m.taak?.soort === 'vis')), 'D-pad + A: keuze uit het cirkelmenu doet iets');
  await druk(1); await druk(1); await druk(3); ok(await zichtbaar('#blad'), 'Y: bouwmenu'); await druk(0); ok(!(await zichtbaar('#blad')) || await p.evaluate(() => !!window.aang.besturing.plaats), 'A in het bouwmenu: gebouw kiezen');
  await druk(1); await druk(1);
  await druk(1); await pad({}, [0.8, 0, 0, 0]); await p.waitForTimeout(1500); await pad(); await foto('11-pad-cursor');
  // herladen
  await p.reload(); await p.waitForFunction(() => window.aang?.klaar, null, { timeout: 120000 }); s = await spel(); ok(s.gebouwen[0]?.klaar, 'bewaard na herladen');
  console.log('fouten:', fouten.length ? fouten : 'geen'); if (fouten.length) process.exitCode = 1;
  await b.close();
})();

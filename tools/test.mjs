// Tests voor het eiland en de spelregels (zonder browser): node tools/test.mjs
import { maakEiland, ZEE, vrijePlek } from '../src/terrein.js';
import { nieuwSpel, stap, geefKapklus, geefHaalklus, geefMijnklus, geefVisklus, geefWrakklus, bouw, magBouwen, heeftKampvuur, opslag, stuur, MENSEN, GEBOUWEN, KAP_SLAGEN, HOUT_PER_BOOM, donker, geefRoosterklus } from '../src/regels.js';
let fout = 0, n = 0; const ok = (v, wat) => { n++; if (!v) { fout++; console.log('FOUT:', wat); } };

const e = maakEiland(); const e2 = maakEiland();
ok(JSON.stringify(e.planten.bomen.slice(0, 20)) === JSON.stringify(e2.planten.bomen.slice(0, 20)), 'zelfde zaad, zelfde eiland');
let land = 0; for (const v of e.h) if (v > ZEE + 0.08) land++;
ok(land > 9000, 'groot eiland: ' + land + ' m²');
ok(e.planten.bomen.length > 300 && e.planten.klein.length > 300, 'vol bomen, planten en bloemen');
ok(new Set(e.planten.bomen.map(b => b.id)).size === e.planten.bomen.length, 'elke boom een eigen nummer');
for (const b of e.planten.bomen) ok(e.land(b.x, b.z), 'geen boom in het water');
ok(e.land(e.strand.kampX, e.strand.kampZ) && e.hoogte(e.strand.kampX, e.strand.kampZ) < 1.5, 'kamp op het strand');
ok(!e.land(e.strand.x, e.strand.z + 15), 'voor het strand ligt de zee');
ok(e.planten.bomen.every(b => Math.hypot(b.x - e.strand.kampX, b.z - e.strand.kampZ) > 4), 'geen boom in het kamp');
// open vlaktes: een flink deel van het land zonder bomen in de buurt
let open = 0, getest = 0; for (let x = -60; x <= 60; x += 6) for (let z = -45; z <= 45; z += 6) { if (!e.land(x, z)) continue; getest++; if (!e.planten.bomen.some(b => Math.hypot(b.x - x, b.z - z) < 4)) open++; }
ok(open / getest > 0.15 && open / getest < 0.8, 'bos én open vlaktes: ' + Math.round(open / getest * 100) + '% open');
ok(vrijePlek(e, e.strand.kampX, e.strand.kampZ - 6) !== undefined, 'vrijePlek werkt');

// het begin
const s = nieuwSpel(e, 0);
ok(s.mensen.length === MENSEN.length && s.mensen.length >= 6, 'zes tot acht mensen');
ok(s.mensen.filter(m => m.bijl).length === 2, 'twee bijlen meegenomen');
ok(s.kisten.length >= 5 && s.kisten.every(k => e.land(k.x, k.z)), 'kisten op het strand, niet in het water');
ok(s.voorraad.hout === 0 && !heeftKampvuur(s) && s.gebouwen.length === 0, 'nog geen hout en nog geen kampvuur');
ok(s.wrak.length >= 8 && s.wrak.every(w => e.land(w.x, w.z)), 'wrakhout op het strand');
ok(e.rotsen.length >= 8, 'rotsen om steen uit te halen');
ok(new Set(MENSEN.map(m => m.stem)).size === 3, 'drie verschillende stemmen');
ok(new Set(MENSEN.map(m => m.beroep)).size === MENSEN.length, 'ieder een eigen vak');

// boom kappen: alleen met een bijl, de stam gaat naar het kamp
const boom = e.planten.bomen.slice().sort((a, b) => Math.hypot(a.x - s.kamp.x, a.z - s.kamp.z) - Math.hypot(b.x - s.kamp.x, b.z - s.kamp.z))[0];
ok(geefKapklus(s, boom, 'mei').fout === 'bijl', 'zonder bijl kap je niet'); geefKapklus(s, boom);
const k1 = s.mensen.find(m => m.taak?.boom === boom.id); ok(k1 && k1.bijl, 'iemand met een bijl gaat kappen');
ok(geefKapklus(s, boom).fout === 'bezig', 'niet twee mensen op één boom');
let evs = [];
for (let i = 0; i < 2400 && !(s.voorraad.hout > 0); i++) evs.push(...stap(s, e, 0.05));
ok(evs.filter(x => x.t === 'slag').length === KAP_SLAGEN, 'zes bijlslagen');
ok(evs.some(x => x.t === 'valt') && s.gekapt.includes(boom.id), 'de boom valt om');
ok(s.voorraad.hout === HOUT_PER_BOOM && !k1.taak && !k1.draagt, 'hout in het kamp, klus klaar');
ok(geefKapklus(s, boom).fout === 'weg', 'een gekapte boom is weg');

// kist halen: inhoud komt in de voorraad, een bijl gaat naar wie er nog geen had
const kist = s.kisten.find(k => k.inhoud.bijl);
const eten0 = s.voorraad.eten, bijlen0 = s.mensen.filter(m => m.bijl).length;
ok(geefHaalklus(s, kist).persoon, 'iemand haalt de kist');
for (let i = 0; i < 3000 && s.mensen.some(m => m.taak); i++) stap(s, e, 0.05);
ok(kist.open && s.mensen.filter(m => m.bijl).length === bijlen0 + 1 && s.voorraad.eten >= eten0, 'kist uitgepakt: een bijl erbij');
ok(geefHaalklus(s, kist).fout === 'weg', 'een lege kist niet nog een keer');

// lopen en de tijd
const m = stuur(s, 'sam', s.kamp.x + 5, s.kamp.z - 3); for (let i = 0; i < 200; i++) stap(s, e, 0.05); ok(Math.hypot(m.x - s.kamp.x - 5, m.z - s.kamp.z + 3) < 0.5, 'iemand loopt waar je tikt');
const dag = s.dag; let nachten = 0, uurNa = -1; for (let i = 0; i < 14 * 42 * 20 + 40; i++) for (const ev of stap(s, e, 0.05)) if (ev.t === 'nacht') { nachten++; uurNa = s.uur; }
ok(s.dag === dag + 1 && nachten === 1, 'een dag duurt ongeveer 10 minuten, dan is het meteen weer ochtend');
ok(uurNa === 6, 'na de nacht begint de dag om 6 uur');
ok(donker(12) === 0 && donker(19) > 0 && donker(19) < 0.5 && donker(6.2) < 0.4, 'overdag licht, schemer, nooit zwart in het spel');
// regressie (Bob 21-12): houthakker weggeroepen na het omvallen → de stam blijft liggen als voorwerp en een ander haalt het hout
{ const s4 = nieuwSpel(e), b4 = e.planten.bomen.slice().sort((a, b) => Math.hypot(a.x - s4.kamp.x, a.z - s4.kamp.z) - Math.hypot(b.x - s4.kamp.x, b.z - s4.kamp.z))[0];
  geefKapklus(s4, b4, 'henk'); let i = 0; while (!s4.gekapt.includes(b4.id) && i++ < 4000) stap(s4, e, 0.05);
  stuur(s4, 'henk', s4.kamp.x, s4.kamp.z); const stam = s4.wrak.find(w => w.stam);
  ok(stam && !stam.weg, 'gevallen stam blijft liggen als de houthakker wordt weggeroepen');
  const voor = s4.voorraad.hout; ok(!!geefWrakklus(s4, stam, 'joost').persoon, 'een ander kan de stam ophalen');
  for (let j = 0; j < 3000 && s4.voorraad.hout === voor; j++) stap(s4, e, 0.05); ok(s4.voorraad.hout === voor + HOUT_PER_BOOM && stam.weg, 'stam opgehaald: hout binnen, stam weg'); }
{ const s5 = nieuwSpel(e), b5 = e.planten.bomen.slice().sort((a, b) => Math.hypot(a.x - s5.kamp.x, a.z - s5.kamp.z) - Math.hypot(b.x - s5.kamp.x, b.z - s5.kamp.z))[0];
  geefKapklus(s5, b5, 'henk'); for (let j = 0; j < 6000 && s5.mensen.find(m => m.id === 'henk').taak; j++) stap(s5, e, 0.05);
  ok(s5.wrak.filter(w => w.stam).every(w => w.weg) && s5.voorraad.hout === HOUT_PER_BOOM, 'houthakker maakt het af: stam weg, hout binnen'); }
// regressie (Bob 21-12): niemand gaat 's avonds bij het vuur zitten, werk loopt door over de nacht heen
{ const s3 = nieuwSpel(e); s3.gebouwen.push({ id: 'g9', type: 'kampvuur', x: s3.kamp.x, z: s3.kamp.z, klaar: true, voortgang: 1 }); s3.uur = 19.9;
  const b3 = e.planten.bomen.slice().sort((a, b) => Math.hypot(a.x - s3.kamp.x, a.z - s3.kamp.z) - Math.hypot(b.x - s3.kamp.x, b.z - s3.kamp.z))[0]; geefKapklus(s3, b3, 'henk');
  let zit = false; for (let i = 0; i < 400; i++) { stap(s3, e, 0.05); if (s3.mensen.some(m => m.actie === 'zit')) zit = true; }
  ok(!zit && s3.mensen.find(m => m.id === 'henk').taak?.soort === 'kap' && s3.uur < 7, 'nacht overgeslagen: niemand zit bij het vuur, Henk kapt gewoon door'); }


// wrakhout rapen kan zonder gereedschap
{ const s2 = nieuwSpel(e, 0); const w0 = s2.wrak[0]; ok(geefWrakklus(s2, w0, 'sam').persoon?.id === 'sam', 'Sam raapt wrakhout');
  for (let i = 0; i < 4000 && s2.mensen.some(m => m.taak); i++) stap(s2, e, 0.05); ok(w0.weg && s2.voorraad.hout === 2, 'wrakhout = hout in het kamp');
  // delven: alleen met een houweel
  const r0 = e.rotsen[0]; ok(geefMijnklus(s2, r0).fout === 'houweel', 'zonder houweel geen steen');
  s2.mensen[1].houweel = true; ok(geefMijnklus(s2, r0).persoon?.id === s2.mensen[1].id, 'met houweel wel');
  for (let i = 0; i < 8000 && s2.mensen.some(m => m.taak); i++) stap(s2, e, 0.05); ok(s2.voorraad.steen === 2, 'steen in het kamp');
  // vissen aan de kust
  const vk = geefVisklus(s2, e, s2.kamp.x, s2.kamp.z + 6, 'ali'); ok(vk.persoon && !e.land(vk.persoon.taak.x + vk.persoon.taak.kijkX, vk.persoon.taak.z + vk.persoon.taak.kijkZ), 'Ali gaat aan de waterkant vissen');
  // speervissen: waden, gooien (raak of mis), optillen, twee rauwe vissen naar het kamp (Bob 21-12)
  const eten0 = s2.voorraad.eten, soorten = new Set(), fasen = new Set(); let diep = false;
  for (let i = 0; i < 12000 && s2.mensen.some(m => m.taak); i++) { for (const ev of stap(s2, e, 0.05)) soorten.add(ev.t); const a = s2.mensen.find(m => m.id === 'ali'); if (a.taak) { fasen.add(a.taak.fase); if (e.hoogte(a.x, a.z) < ZEE - 1.3) diep = true; } }
  ok(fasen.has('waden') && fasen.has('loeren') && fasen.has('gooien') && fasen.has('optillen'), 'vissen: waden, loeren, gooien, optillen');
  ok(soorten.has('worp') && soorten.has('vangst'), 'de speer wordt gegooid en er wordt iets gevangen');
  ok(!diep, 'de visser blijft in ondiep water');
  ok(s2.voorraad.vis === 2 && s2.voorraad.eten === eten0, 'twee rauwe vissen in het kamp (nog geen eten)');
  // roosteren aan het kampvuur
  if (!heeftKampvuur(s2)) s2.gebouwen.push({ id: 'gv', type: 'kampvuur', x: s2.kamp.x, z: s2.kamp.z, klaar: true, voortgang: 1, straal: 1.6 });
  const rk = geefRoosterklus(s2, 'fatima'); ok(rk.persoon, 'Fatima gaat vis roosteren');
  const ev2 = []; for (let i = 0; i < 2000 && s2.mensen.some(m => m.taak); i++) ev2.push(...stap(s2, e, 0.05).map(x => x.t));
  ok(s2.voorraad.vis === 0 && s2.voorraad.eten === eten0 + 2 && ev2.filter(x => x === 'geroosterd').length === 2, 'twee vissen geroosterd: eten erbij, geen rauwe vis meer');
  ok(geefRoosterklus(s2, 'fatima').fout === 'vis', 'zonder rauwe vis valt er niets te roosteren');
  s2.gebouwen = s2.gebouwen.filter(g => g.id !== 'gv'); // het proef-kampvuur weer weg: hieronder wordt het echt gebouwd
  { const s6 = nieuwSpel(e); s6.voorraad.vis = 3; ok(geefRoosterklus(s6, 'fatima').fout === 'vuur', 'zonder kampvuur geen roosteren'); }
  // bouwen: eerst genoeg hout, dan twee bouwers, daarna is het kampvuur de opslag
  const plek = { x: s2.kamp.x - 3, z: s2.kamp.z - 6 };
  s2.voorraad.hout = 2; ok(magBouwen(s2, e, 'kampvuur', plek.x, plek.z) === 'geld', 'te weinig hout voor een kampvuur');
  s2.voorraad.hout = 20; ok(magBouwen(s2, e, 'kampvuur', s2.kamp.x, s2.kamp.z + 30) === 'plek', 'niet in zee bouwen');
  const r = bouw(s2, e, 'kampvuur', plek.x, plek.z); ok(r.gebouw && r.bouwers.length === 2 && s2.voorraad.hout === 15, 'kampvuur: hout betaald, twee bouwers');
  ok(magBouwen(s2, e, 'kampvuur', plek.x + 6, plek.z) === 'aantal', 'maar één kampvuur');
  let klaar = []; for (let i = 0; i < 4000 && !heeftKampvuur(s2); i++) klaar.push(...stap(s2, e, 0.05).filter(x => x.t === 'klaar'));
  ok(heeftKampvuur(s2) && klaar.length === 1, 'kampvuur gebouwd (Construction complete)');
  ok(opslag(s2).x === r.gebouw.x, 'spullen gaan voortaan naar het kampvuur');
  ok(Object.keys(GEBOUWEN).length >= 3, 'meer dan één ding om te bouwen');
}
console.log(`${n - fout}/${n} goed`); if (fout) process.exit(1);

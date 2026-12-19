// Tests voor het eiland en de spelregels (zonder browser): node tools/test.mjs
import { maakEiland, ZEE, vrijePlek } from '../src/terrein.js';
import { nieuwSpel, stap, geefKapklus, geefHaalklus, stuur, MENSEN, KAP_SLAGEN, HOUT_PER_BOOM, donker } from '../src/regels.js';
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
ok(s.voorraad.hout === 0, 'nog geen hout');
ok(new Set(MENSEN.map(m => m.beroep)).size === MENSEN.length, 'ieder een eigen vak');

// boom kappen: alleen met een bijl, de stam gaat naar het kamp
const boom = e.planten.bomen.slice().sort((a, b) => Math.hypot(a.x - s.kamp.x, a.z - s.kamp.z) - Math.hypot(b.x - s.kamp.x, b.z - s.kamp.z))[0];
ok(geefKapklus(s, boom, 'mei').persoon?.id !== 'mei', 'zonder bijl kap je niet (iemand met een bijl gaat)');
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
const dag = s.dag; for (let i = 0; i < 24 * 30 * 20 + 20; i++) stap(s, e, 0.05); ok(s.dag === dag + 1, 'een dag duurt 12 minuten');
ok(donker(12) === 0 && donker(23) === 1 && donker(19) > 0 && donker(19) < 1, 'dag, avond en nacht');
s.uur = 22; for (let i = 0; i < 400; i++) stap(s, e, 0.05); ok(s.mensen.filter(x => !x.taak).every(x => Math.hypot(x.x - s.kamp.x, x.z - s.kamp.z) < 3), 's nachts bij het vuur');

console.log(`${n - fout}/${n} goed`); if (fout) process.exit(1);

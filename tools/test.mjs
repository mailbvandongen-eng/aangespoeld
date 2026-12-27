// Tests voor het eiland en de spelregels (zonder browser): node tools/test.mjs
import { maakWereld as maakEiland, ZEE, vrijePlek, eilandVan, KLEIN } from '../src/terrein.js';
import fs from 'fs'; import { vrolijk, geluk, nu } from '../src/aanspoelen.js'; import { niveau, magVerbeteren } from '../src/posten.js'; import { kampVan, plekVan, kijkers, ziet, kiesLanding, lichtkogel, gebruik, ploeg, geefGeschenk, vaarWeg } from '../src/landen.js'; import { KAMPEN } from '../src/kampen.js'; import { bekend, bekendeEilanden, plekken, kistOp } from '../src/archipel.js'; import { zeeRoute } from '../src/zee.js';
import { dorp, ruil, bijDorp, aanbod } from '../src/stammen.js';
import { inIets } from '../src/botsing.js';
import { kaart, gezien, deelGezien } from '../src/verkennen.js';
import { nieuwSpel, stap, geefKapklus, geefHaalklus, geefMijnklus, geefVisklus, geefWrakklus, bouw, magBouwen, heeftKampvuur, opslag, stuur, MENSEN, GEBOUWEN, KAP_SLAGEN, HOUT_PER_BOOM, donker, geefRoosterklus, tempo, geefZaagklus, maakGereedschap, magMaken, geefVerkenklus, geefWaterklus, geefErtsklus, geefJaagklus, geefZaadklus, geefAkkerklus, geefTemklus, geefHerderklus, inHok, vrijHok, geefVaarklus, geefBezoekklus, verbeter, geefPostklus, geefSchatklus, geefStrandklus, geefKruisklus, geefFeest } from '../src/regels.js';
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
ok(s.kisten.filter(k => k.id !== 'kwrak').length === 4 && s.kisten.every(k => e.land(k.x, k.z)), 'vier kisten op het strand, niet in het water'); ok(['bijl', 'houweel', 'hamer'].every(g => s.kisten.some(k => k.inhoud[g])), 'met al het gereedschap erin');
ok(s.voorraad.hout === 0 && !heeftKampvuur(s) && s.gebouwen.length === 0, 'nog geen hout en nog geen kampvuur');
ok(s.wrak.length === 0, 'geen rotzooi op het strand (Bob 27-12)');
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
ok(s.voorraad.hout === HOUT_PER_BOOM && !k1.draagt && k1.taak?.soort === 'kap' && k1.taak.boom !== boom.id, 'hout in het kamp, en vanzelf door naar de volgende boom');
k1.taak = null;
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
  geefKapklus(s5, b5, 'henk'); for (let j = 0; j < 6000 && s5.voorraad.hout === 0; j++) stap(s5, e, 0.05);
  ok(s5.wrak.filter(w => w.stam).every(w => w.weg) && s5.voorraad.hout === HOUT_PER_BOOM, 'houthakker maakt het af: stam weg, hout binnen'); }
// regressie (Bob 21-12): niemand gaat 's avonds bij het vuur zitten, werk loopt door over de nacht heen
{ const s3 = nieuwSpel(e); s3.gebouwen.push({ id: 'g9', type: 'kampvuur', x: s3.kamp.x, z: s3.kamp.z, klaar: true, voortgang: 1 }); s3.uur = 19.9;
  const b3 = e.planten.bomen.slice().sort((a, b) => Math.hypot(a.x - s3.kamp.x, a.z - s3.kamp.z) - Math.hypot(b.x - s3.kamp.x, b.z - s3.kamp.z))[0]; geefKapklus(s3, b3, 'henk');
  let zit = false; for (let i = 0; i < 400; i++) { stap(s3, e, 0.05); if (s3.mensen.some(m => m.actie === 'zit')) zit = true; }
  ok(!zit && s3.mensen.find(m => m.id === 'henk').taak?.soort === 'kap' && s3.uur < 7, 'nacht overgeslagen: niemand zit bij het vuur, Henk kapt gewoon door'); }


// een gevallen stam die iemand liet liggen kan een ander zonder bijl ophalen
{ const s2 = nieuwSpel(e, 0); s2.maal = 9; s2.wrak.push({ id: 's1', x: s2.kamp.x + 6, z: s2.kamp.z - 3, draai: 0, weg: false, stam: true }); ok(geefWrakklus(s2, s2.wrak[0], 'sam').persoon?.id === 'sam', 'Sam haalt de stam op');
  for (let i = 0; i < 4000 && !(s2.voorraad.hout > 0); i++) stap(s2, e, 0.05); ok(s2.wrak[0].weg && s2.voorraad.hout === HOUT_PER_BOOM, 'de stam wordt hout in het kamp'); s2.mensen.find(m => m.id === 'sam').taak = null;
  // delven: alleen met een houweel
  const r0 = e.rotsen[0]; ok(geefMijnklus(s2, r0).fout === 'houweel', 'zonder houweel geen steen');
  s2.mensen[1].houweel = true; ok(geefMijnklus(s2, r0).persoon?.id === s2.mensen[1].id, 'met houweel wel');
  for (let i = 0; i < 8000 && !(s2.voorraad.steen > 0); i++) stap(s2, e, 0.05); ok(s2.voorraad.steen === 2, 'steen in het kamp'); ok(s2.mensen[1].taak?.soort === 'mijn', 'de mijnwerker gaat door'); s2.mensen[1].taak = null;
  // vissen aan de kust
  const vk = geefVisklus(s2, e, s2.kamp.x, s2.kamp.z + 6, 'ali'); ok(vk.persoon && !e.land(vk.persoon.taak.x + vk.persoon.taak.kijkX, vk.persoon.taak.z + vk.persoon.taak.kijkZ), 'Ali gaat aan de waterkant vissen');
  // speervissen: waden, gooien (raak of mis), optillen, twee rauwe vissen naar het kamp (Bob 21-12)
  const eten0 = s2.voorraad.eten, soorten = new Set(), fasen = new Set(); let diep = false;
  for (let i = 0; i < 12000 && !(s2.voorraad.vis > 0); i++) { for (const ev of stap(s2, e, 0.05)) soorten.add(ev.t); const a = s2.mensen.find(m => m.id === 'ali'); if (a.taak) { fasen.add(a.taak.fase); if (e.hoogte(a.x, a.z) < ZEE - 1.3) diep = true; } }
  ok(fasen.has('waden') && fasen.has('loeren') && fasen.has('gooien') && fasen.has('optillen'), 'vissen: waden, loeren, gooien, optillen');
  ok(soorten.has('worp') && soorten.has('vangst'), 'de speer wordt gegooid en er wordt iets gevangen');
  ok(!diep, 'de visser blijft in ondiep water');
  ok(s2.voorraad.vis === 2 && s2.voorraad.eten === eten0, 'twee rauwe vissen in het kamp (nog geen eten)');
  ok(s2.mensen.find(m => m.id === 'ali').taak?.soort === 'vis', 'de visser gaat door'); s2.mensen.find(m => m.id === 'ali').taak = null;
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
// ---------- doorwerken, vakmanschap, eten en drinken (Bob 25-12) ----------
{ const vers = () => { const x = nieuwSpel(e); x.maal = 9; return x; }, wie = (x, id) => x.mensen.find(m => m.id === id), loop = (x, sec, tot = () => false) => { const ev = []; for (let i = 0; i < sec * 20 && !tot(); i++) ev.push(...stap(x, e, 0.05)); return ev; };
  const bij = (x, lijst) => lijst.slice().sort((a, b) => Math.hypot(a.x - x.kamp.x, a.z - x.kamp.z) - Math.hypot(b.x - x.kamp.x, b.z - x.kamp.z));
  // doorgaan
  const a = vers(); geefKapklus(a, bij(a, e.planten.bomen)[0], 'henk'); loop(a, 400, () => a.voorraad.hout >= 12); ok(a.voorraad.hout >= 12 && a.gekapt.length >= 3, 'één opdracht: Henk kapt boom na boom');
  // lading blijft behouden bij een nieuwe opdracht
  const b = vers(); geefKapklus(b, bij(b, e.planten.bomen)[0], 'henk'); loop(b, 200, () => wie(b, 'henk').draagt === 'stam'); stuur(b, 'henk', b.kamp.x, b.kamp.z - 8); loop(b, 60);
  ok(b.voorraad.hout === HOUT_PER_BOOM && !wie(b, 'henk').mee && !wie(b, 'henk').taak, 'weggeroepen met een stam: het hout komt toch in het kamp, precies één keer');
  const b2 = vers(), k2 = b2.kisten.find(k => k.inhoud.houweel); geefHaalklus(b2, k2, 'mei'); loop(b2, 100, () => k2.open); stuur(b2, 'mei', b2.kamp.x, b2.kamp.z - 6); loop(b2, 60);
  ok(wie(b2, 'kees').houweel && b2.voorraad.water === 18, 'weggeroepen met een kist: de inhoud gaat niet verloren, Kees krijgt het houweel');
  // bouwers gaan terug naar hun werk
  const c = vers(); c.voorraad.hout = 40; const bomen = bij(c, e.planten.bomen); c.mensen.forEach((m, i) => { m.bijl = true; geefKapklus(c, bomen[i], m.id); });
  const g = bouw(c, e, 'kampvuur', c.kamp.x - 3, c.kamp.z - 6); ok(g.bouwers?.length === 2, 'iedereen bezig: toch twee bouwers'); loop(c, 60, () => heeftKampvuur(c));
  ok(heeftKampvuur(c) && g.bouwers.every(id => wie(c, id).taak?.soort === 'kap'), 'na het bouwen terug naar het kappen');
  // regressie (26-12): de roosteraar helpt bouwen en gaat daarna terug naar het vuur
  { const x = vers(); x.gebouwen.push({ id: 'v', type: 'kampvuur', x: x.kamp.x, z: x.kamp.z, klaar: true, straal: 1.6 }); Object.assign(x.voorraad, { hout: 40, vis: 30 }); geefRoosterklus(x, 'fatima'); loop(x, 10); const g2 = bouw(x, e, 'regenton', x.kamp.x - 5, x.kamp.z - 5, ['fatima']).gebouw; loop(x, 90, () => g2?.klaar); loop(x, 3); ok(g2?.klaar && wie(x, 'fatima').taak?.soort === 'rooster', 'Fatima bouwt mee en gaat daarna weer roosteren'); }
  // vakmanschap
  const bouwtijd = (id) => { const x = vers(); x.voorraad.hout = 20; const h = bouw(x, e, 'schuilplek', x.kamp.x - 3, x.kamp.z - 7, [id]).gebouw; wie(x, id).x = h.x + 2.5; wie(x, id).z = h.z; let t = 0; while (!h.klaar && t < 200) { stap(x, e, 0.05); t += 0.05; } return t; };
  ok(bouwtijd('joost') < bouwtijd('henk') * 0.75, 'Joost bouwt duidelijk sneller');
  const vangst = (id) => { const x = vers(); geefVisklus(x, e, x.kamp.x, x.kamp.z + 6, id); const ev = loop(x, 500); return ev.filter(v => v.t === 'worp' && v.raak).length / ev.filter(v => v.t === 'worp').length; };
  ok(vangst('ali') > vangst('henk') + 0.1, 'Ali gooit vaker raak');
  const rooster = (id) => { const x = vers(); x.voorraad.vis = 6; x.gebouwen.push({ id: 'v', type: 'kampvuur', x: x.kamp.x, z: x.kamp.z, klaar: true, straal: 1.6 }); geefRoosterklus(x, id); let t = 0; while (x.voorraad.eten < 14 && t < 200) { stap(x, e, 0.05); t += 0.05; } return t; };
  ok(rooster('fatima') < rooster('henk') * 0.75, 'Fatima roostert sneller');
  // eten en drinken
  const d = nieuwSpel(e), et = d.voorraad.eten; loop(d, 41); ok(d.voorraad.eten === et && !d.mensen.some(m => m.honger), 'niet meteen honger bij het begin');
  loop(d, 6 * 42); ok(d.voorraad.eten === 0 && d.voorraad.water === 0 && d.mensen.filter(m => m.dorst).length === 2 && !d.mensen.some(m => m.honger), 'om 13 uur eet en drinkt iedereen; twee komen water tekort');
  ok(tempo(d.mensen.find(m => m.dorst)) === 0.75 && tempo(d.mensen.find(m => !m.dorst)) === 1, 'dorst: trager, niet dood');
  d.voorraad.water = 5; stap(d, e, 0.05); ok(!d.mensen.some(m => m.dorst) && d.voorraad.water === 3, 'zodra er water is, is de dorst meteen weg');
  loop(d, 3 * 600); ok(d.mensen.length === 8 && d.mensen.every(m => tempo(m) === 0.5) && Object.values(d.voorraad).every(v => v >= 0), 'dagen zonder eten en water: niemand dood, voorraad nooit onder nul');
  // regenton
  const f = vers(); f.gebouwen.push({ id: 't', type: 'regenton', x: f.kamp.x, z: f.kamp.z - 5, klaar: true, straal: 1 }); const w0 = f.voorraad.water; loop(f, 42 * 5 + 1); ok(f.voorraad.water === w0 + 5, 'een regenton geeft één water per uur');
  // oud spel zonder maaltijden erin
  const o = nieuwSpel(e); delete o.maal; o.uur = 19; stap(o, e, 0.05); ok(!o.mensen.some(m => m.honger) && o.maal === 3, 'opgeslagen spel van vóór 0.8: niet in één keer drie maaltijden');
  // de roosteraar wacht op de vissers
  const h = vers(); h.gebouwen.push({ id: 'v', type: 'kampvuur', x: h.kamp.x, z: h.kamp.z, klaar: true, straal: 1.6 }); geefVisklus(h, e, h.kamp.x, h.kamp.z + 6, 'ali'); ok(geefRoosterklus(h, 'fatima').persoon, 'roosteren kan al als er iemand vist'); loop(h, 300); ok(h.voorraad.eten > 10 && wie(h, 'fatima').taak?.soort === 'rooster', 'Fatima blijft roosteren zolang Ali vist');
}
// ---------- het dorp (Bob 25-12) ----------
{ const vers = () => { const x = nieuwSpel(e); x.maal = 9; return x; }, wie = (x, id) => x.mensen.find(m => m.id === id), loop = (x, sec, tot = () => false) => { const ev = []; for (let i = 0; i < sec * 20 && !tot(); i++) ev.push(...stap(x, e, 0.05)); return ev; };
  const zet = (x, type, dx, dz) => { const g = { id: type + dx, type, x: x.kamp.x + dx, z: x.kamp.z + dz, straal: GEBOUWEN[type].straal, klaar: true, voortgang: 1 }; x.gebouwen.push(g); return g; };
  // volgorde en plek
  const a = vers(); Object.assign(a.voorraad, { hout: 500, steen: 90, planken: 90 }); const vlak = [a.kamp.x - 2, a.kamp.z - 1];
  ok(magBouwen(a, e, 'zagerij', ...vlak) === 'nodig' && magBouwen(a, e, 'hut', ...vlak) === 'nodig', 'eerst een werkbank, dan een zagerij, dan hutten');
  zet(a, 'werkbank', 40, 0); ok(magBouwen(a, e, 'zagerij', ...vlak) !== 'nodig', 'met een werkbank mag de zagerij');
  const boom = e.planten.bomen.find(b => vrijePlek(e, b.x, b.z, 3)); ok(magBouwen(a, e, 'schuilplek', boom.x, boom.z) === 'bos', 'niet bovenop een boom bouwen'); a.gezien.fill(1); a.gekapt = e.planten.bomen.map(b => b.id); ok(magBouwen(a, e, 'schuilplek', boom.x, boom.z) !== 'bos', 'na het kappen wel');
  // gereedschap
  const b = vers(); const bank = zet(b, 'werkbank', -5, -5); ok(maakGereedschap(b, bank, 'bijl').fout === 'geld', 'gereedschap kost hout en steen');
  Object.assign(b.voorraad, { hout: 100, steen: 100 }); ok(maakGereedschap(b, bank, 'bijl', 'mei').persoon?.id === 'mei', 'Mei maakt een bijl'); maakGereedschap(b, bank, 'hamer'); loop(b, 90, () => !bank.rij.length);
  ok(wie(b, 'mei').bijl && wie(b, 'joost').hamer && b.voorraad.hout === 93 && b.voorraad.steen === 96, 'bijl voor Mei, hamer voor de timmerman, eerlijk betaald'); ok(!wie(b, 'sam').bijl, 'de jongste krijgt geen bijl');
  let n = 0; while (!maakGereedschap(b, bank, 'bijl').fout && n++ < 20); ok(n === 4 && magMaken(b, 'bijl') === 'genoeg', 'niet meer bijlen dan mensen'); stuur(b, 'mei', b.kamp.x, b.kamp.z); loop(b, 150); ok(b.mensen.filter(m => m.bijl).length === 7 && !bank.rij.length, 'bestellingen gaan door als iemand wegloopt');
  // zagerij
  const c = vers(), zg = zet(c, 'zagerij', -6, -6); c.voorraad.hout = 40; ok(geefZaagklus(c, zg, 'mei').persoon, 'Mei gaat zagen'); loop(c, 120); ok(c.voorraad.planken === 8 && c.voorraad.hout === 24 && wie(c, 'mei').taak?.soort === 'zaag', 'vier keer vier hout wordt acht planken; er blijft genoeg over voor een hut');
  c.voorraad.hout = 40; loop(c, 3); stuur(c, 'mei', c.kamp.x, c.kamp.z); ok(c.voorraad.hout === 40 || c.voorraad.hout === 36 && c.voorraad.planken > 8, 'onderbroken: het hout is niet weg');
  { const d = vers(), g = zet(d, 'zagerij', -20, -14), hk = wie(d, 'henk'); d.gebouwen.push({ id: 'v', type: 'kampvuur', x: d.kamp.x, z: d.kamp.z, klaar: true, straal: 1.6 }); const bm = e.planten.bomen.slice().sort((p, q) => Math.hypot(p.x - g.x, p.z - g.z) - Math.hypot(q.x - g.x, q.z - g.z)).find(b => Math.hypot(b.x - g.x, b.z - g.z) > 5); geefKapklus(d, bm, 'henk'); loop(d, 200, () => d.voorraad.hout > 0); ok(Math.hypot(hk.x - g.x, hk.z - g.z) < 5, 'hout gaat naar de zagerij als die dichterbij is'); }
  // slapen
  const f = vers(); zet(f, 'hut', -10, -8); zet(f, 'schuilplek', 9, -8); f.uur = 19.99; loop(f, 2); ok(f.mensen.filter(m => m.slaap === 'hut').length === 2 && f.mensen.filter(m => m.slaap === 'schuil').length === 4 && f.mensen.filter(m => !m.slaap).length === 2, 'zes bedden: twee in de hut, vier in de schuilplek');
  ok(tempo(f.mensen.find(m => m.slaap === 'hut')) === 1.25 && tempo(f.mensen.find(m => !m.slaap)) === 1, 'uitgerust werkt sneller');
  // om de hut heen lopen
  const h = vers(), hut = zet(h, 'hut', 0, -12), lp = wie(h, 'mei'); lp.x = hut.x - 9; lp.z = hut.z + 0.1; stuur(h, 'mei', hut.x + 9, hut.z); let dicht = 9; for (let i = 0; i < 400; i++) { stap(h, e, 0.05); dicht = Math.min(dicht, Math.hypot(lp.x - hut.x, lp.z - hut.z)); } ok(dicht > 2.8 && !lp.taak, 'mensen lopen om een hut heen en komen aan (' + dicht.toFixed(1) + ' m)');
  // Sam leert een vak
  const s7 = vers(); geefVisklus(s7, e, s7.kamp.x, s7.kamp.z + 6, 'sam'); const ev = loop(s7, 1500, () => wie(s7, 'sam').vak); ok(wie(s7, 'sam').vak === 'vis' && ev.some(x => x.t === 'geleerd'), 'Sam leert vissen door het te doen');
  // een bouwplaats zonder bouwers
  const j = vers(); j.voorraad.hout = 30; const bp = bouw(j, e, 'kampvuur', j.kamp.x - 3, j.kamp.z - 6); for (const id of bp.bouwers) stuur(j, id, j.kamp.x + 8, j.kamp.z); loop(j, 60, () => heeftKampvuur(j)); ok(heeftKampvuur(j), 'een verlaten bouwplaats wordt afgemaakt door wie niets doet');
  // oud spel met een hamer in de voorraad
  const o = vers(); o.voorraad.hamer = 1; stap(o, e, 0.05); ok(wie(o, 'joost').hamer && !('hamer' in o.voorraad), 'oud spel: de hamer komt bij Joost terecht');
}
// ---------- verkennen (Bob 25-12) ----------
{ const vers = () => { const x = nieuwSpel(e); x.maal = 9; return x; }, wie = (x, id) => x.mensen.find(m => m.id === id), loop = (x, sec, tot = () => false) => { const ev = []; for (let i = 0; i < sec * 20 && !tot(); i++) { ev.push(...stap(x, e, 0.05)); x.maal = 9; } return ev; };
  const v = kaart(e).vondsten, ver = (p) => Math.hypot(p.x - e.strand.kampX, p.z - e.strand.kampZ), open = (x) => { x.gezien.fill(1); return x; };
  ok(['bron', 'mijn', 'wrak', 'sporen'].every(id => e.land(v[id].x, v[id].z) && kaart(e).bereik[kaart(e).vak(v[id].x, v[id].z)]) && v.weides.length === 3, 'bron, mijn, wrak, sporen en drie weides liggen op bereikbaar land');
  ok(ver(v.bron) < 48 && ver(v.mijn) > 50 && ver(v.wrak) > ver(v.mijn), 'de bron dichtbij, de mijn verder, het wrak het verst');
  // mist
  const a = vers(); ok(deelGezien(a, e) < 0.15 && gezien(a, e, a.kamp.x, a.kamp.z) && !gezien(a, e, v.mijn.x, v.mijn.z), 'in het begin zie je alleen het strand');
  ok(a.mensen.every(m => gezien(a, e, m.x, m.z)) && a.kisten.filter(k => k.id !== 'kwrak').every(k => gezien(a, e, k.x, k.z)) && a.wrak.every(w => gezien(a, e, w.x, w.z)), 'alle mensen, kisten en rommel zijn zichtbaar');
  ok(geefVerkenklus(a, e).persoon?.id === 'mei', 'Mei gaat als eerste verkennen'); const ev = loop(a, 1500, () => !wie(a, 'mei').taak);
  const gev = ev.filter(x => x.t === 'gevonden').map(x => x.wat); ok(['bron', 'mijn', 'wrak', 'sporen', 'herten'].every(w => gev.filter(g => g === w).length === 1), 'Mei vindt alles, precies één keer: ' + gev);
  ok(deelGezien(a, e) === 1 && ev.some(x => x.t === 'allesgezien'), 'het hele eiland is te verkennen'); ok(geefVerkenklus(a, e).fout === 'alles', 'daarna is er niets meer te verkennen');
  { let nat = 0; const b = vers(); geefVerkenklus(b, e, null, null, 'henk'); for (let i = 0; i < 30000 && wie(b, 'henk').taak; i++) { stap(b, e, 0.05); if (e.hoogte(wie(b, 'henk').x, wie(b, 'henk').z) < ZEE - 0.7) nat++; } ok(nat === 0, 'verkenners lopen niet door diep water'); }
  { const b = vers(); ok(magBouwen(b, e, 'regenton', -46, 36) === 'mist', 'niet bouwen in de mist'); const far = e.planten.bomen.filter(q => !gezien(b, e, q.x, q.z)).length; ok(far > 500, 'het meeste bos ligt nog in de mist'); }
  // bron, mijn, wrak
  const c = open(vers()); geefWaterklus(c, e, 'sam'); const w0 = c.voorraad.water; loop(c, 200, () => c.voorraad.water > w0); ok(c.voorraad.water === w0 + 6 && wie(c, 'sam').taak?.soort === 'water', 'water halen bij de bron, en door');
  ok(geefErtsklus(c, e).fout === 'houweel', 'de mijn in kan niet zonder houweel'); wie(c, 'kees').houweel = true; geefErtsklus(c, e); let binnen = false; for (let i = 0; i < 6000 && !(c.voorraad.ijzer > 0); i++) { stap(c, e, 0.05); if (wie(c, 'kees').binnen) binnen = true; } ok(binnen && c.voorraad.ijzer === 1 && c.voorraad.steen === 2, 'Kees gaat de mijn in en brengt ijzer en steen');
  const kw = c.kisten.find(k => k.id === 'kwrak'); geefHaalklus(c, kw, 'henk'); loop(c, 400, () => c.kompas); ok(c.kompas && c.voorraad.planken >= 20 && c.voorraad.ijzer >= 5, 'het oude wrak: kompas, ijzer en planken');
  // smidse
  const g = { id: 'sm', type: 'smidse', x: c.kamp.x - 8, z: c.kamp.z - 8, straal: 3.4, klaar: true, voortgang: 1 }; c.gebouwen.push(g); Object.assign(c.voorraad, { ijzer: 9, hout: 20 });
  ok(magMaken(c, 'ijzerhamer') === 'hamer', 'een ijzeren hamer kan pas als iemand een hamer heeft'); maakGereedschap(c, g, 'ijzerbijl'); loop(c, 120, () => !g.rij.length); ok(c.mensen.filter(m => m.ijzerbijl).length === 1 && c.mensen.find(m => m.ijzerbijl).bijl && c.voorraad.ijzer >= 6, 'ijzeren bijl voor iemand met een bijl');
  // herten
  const d = open(vers()); ok(d.dieren.length === 9 && d.dieren.filter(x => x.soort === 'bok').length === 3, 'negen herten, waarvan drie bokken'); loop(d, 120); ok(d.dieren.every(x => e.land(x.x, x.z) && Math.hypot(x.x - x.thuisX, x.z - x.thuisZ) < 12), 'herten blijven rond hun weide');
  geefJaagklus(d, d.dieren[0], 'ali'); const je = loop(d, 900, () => d.voorraad.vlees > 0); ok(d.voorraad.vlees === 6 && je.some(x => x.t === 'geveld') && d.dieren.filter(x => x.dood).length >= 1, 'Ali jaagt en brengt vlees'); d.uur = 19.99; loop(d, 1); ok(d.dieren.filter(x => x.dood).length === 0, 'elke ochtend komt er een hert bij');
  d.gebouwen.push({ id: 'v', type: 'kampvuur', x: d.kamp.x, z: d.kamp.z, klaar: true, straal: 1.6 }); const e0 = d.voorraad.eten; geefRoosterklus(d, 'fatima'); loop(d, 60); ok(d.voorraad.eten > e0 + 4, 'vlees roosteren wordt eten');
  { let gewond = null, x; for (let z = 1; z < 40 && !gewond; z++) { x = open(vers()); x.lot = z * 7919; geefJaagklus(x, x.dieren.find(q => q.soort === 'bok'), 'henk'); if (loop(x, 90, () => wie(x, 'henk').gewond).length && wie(x, 'henk').gewond) gewond = wie(x, 'henk'); } ok(gewond?.taak.soort === 'verzorg' && tempo(gewond) < 0.7, 'een bok kan je verwonden'); loop(x, 200, () => !gewond.gewond); ok(!gewond.gewond && gewond.taak?.soort === 'jaag', 'Lisa verzorgt de wond en Henk gaat weer verder'); }
  // oud spel
  const o = vers(); o.gekapt = [e.planten.bomen.slice().sort((p, q) => p.z - q.z)[40].id]; for (const k of ['gezien', 'gevonden', 'dieren']) delete o[k]; o.kisten = o.kisten.filter(k => k.id !== 'kwrak'); stap(o, e, 0.05); const gb = e.planten.bomen.find(b => b.id === o.gekapt[0]); ok(gezien(o, e, gb.x, gb.z) && o.dieren.length === 9 && o.kisten.some(k => k.id === 'kwrak'), 'oud spel: waar je al was blijft zichtbaar, de rest komt erbij');
}
// ---------- alles is hard (Bob 25-12: "de herten lopen door de huizen heen") ----------
{ const x = nieuwSpel(e); x.maal = 9; x.gezien.fill(1); const k = x.kamp, zet = (type, dx, dz) => x.gebouwen.push({ id: type + dx, type, x: k.x + dx, z: k.z + dz, straal: GEBOUWEN[type].straal, klaar: true, voortgang: 1 });
  zet('kampvuur', 0, -2); zet('hut', -8, -9); zet('hut', 2, -10); zet('schuilplek', 9, -9); zet('werkbank', -4, -3); zet('regenton', 5, -4); zet('zagerij', -17, -9); zet('smidse', 14, -16);
  const w = x.dieren[0]; zet('hut', w.thuisX - k.x, w.thuisZ - k.z); // een huis midden op de weide
  x.gekapt = e.planten.bomen.filter(b => x.gebouwen.some(g => Math.hypot(g.x - b.x, g.z - b.z) < g.straal + 0.3)).map(b => b.id); x.voorraad.hout = 60; x.voorraad.steen = 30; stap(x, e, 0.05);
  // tien rondjes kriskras door het dorp en het bos
  let door = 0, dier = 0, n2 = 0, aan = 0, elkaar = 0; const doelen = [[-8, -15], [2, -16], [9, -15], [-17, -16], [14, -22], [-22, -3], [18, -4], [-30, -30], [24, -40], [0, 0]];
  for (const [dx, dz] of doelen) { x.mensen.forEach((m, i) => stuur(x, m.id, k.x + dx, k.z + dz, i)); let i = 0; for (; i < 2400 && x.mensen.some(m => m.taak); i++) { stap(x, e, 0.05); x.maal = 9; n2++; for (const m of x.mensen) if (inIets(m.x, m.z, 0)) door++; if (n2 > 400) for (const d of x.dieren) if (inIets(d.x, d.z, 0)) dier++; } if (i < 2400) aan++; for (let j = 0; j < 40; j++) stap(x, e, 0.05); for (const a of x.mensen) for (const b of x.mensen) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < 0.45) elkaar++; }
  ok(door / n2 / 8 < 0.005, 'mensen lopen nergens doorheen: ' + (door / n2 / 8 * 100).toFixed(2) + '%'); ok(aan === doelen.length, 'en komen toch overal aan: ' + aan + ' van ' + doelen.length); ok(elkaar === 0, 'niemand staat in een ander');
  ok(dier === 0, 'herten lopen niet door huizen, bomen of rotsen, ook niet als er een huis op hun weide staat');
  { const p0 = x.dieren.slice(0, 3).map(d => [d.x, d.z]); let ver = [0, 0, 0]; for (let i = 0; i < 2400; i++) { stap(x, e, 0.05); x.maal = 9; x.dieren.slice(0, 3).forEach((d, j) => { ver[j] = Math.max(ver[j], Math.hypot(d.x - p0[j][0], d.z - p0[j][1])); }); } ok(ver.every(v => v > 2), 'herten bij het huis blijven rondlopen: ' + ver.map(v => v.toFixed(1))); }
  const h = x.mensen[0], hut = x.gebouwen.find(g => g.type === 'hut'); stuur(x, 'henk', hut.x, hut.z); for (let i = 0; i < 1200 && h.taak; i++) stap(x, e, 0.05); ok(!h.taak && !inIets(h.x, h.z, 0.1), 'naar het midden van een hut gestuurd: hij stopt ervoor');
  h.x = hut.x; h.z = hut.z; stuur(x, 'henk', k.x, k.z); for (let i = 0; i < 200; i++) stap(x, e, 0.05); ok(!inIets(h.x, h.z, 0), 'stond hij er al in, dan loopt hij eruit');
}
// ---------- akkers en dieren (Bob 26-12) ----------
{ const vers = () => { const x = nieuwSpel(e); x.maal = 9; x.gezien.fill(1); return x; }, wie = (x, id) => x.mensen.find(m => m.id === id), loop = (x, sec, tot = () => false) => { const ev = []; for (let i = 0; i < sec * 20 && !tot(); i++) { ev.push(...stap(x, e, 0.05)); x.maal = 9; } return ev; };
  const zet = (x, type, px, pz, id = type) => { const g = { id, type, x: px, z: pz, straal: GEBOUWEN[type].straal, klaar: true, voortgang: 1 }; x.gebouwen.push(g); return g; };
  const plekVoor = (x, type) => { for (let r = 5; r < 60; r += 1) for (let a = 0; a < 40; a++) { const px = x.kamp.x + Math.cos(a / 40 * 6.283) * r, pz = x.kamp.z + Math.sin(a / 40 * 6.283) * r; if (!magBouwen(x, e, type, px, pz)) return [px, pz]; } };
  // zaad uit de oude tuin
  const a = vers(); zet(a, 'werkbank', a.kamp.x + 60, a.kamp.z); Object.assign(a.voorraad, { hout: 200, planken: 200, water: 60 }); ok(magBouwen(a, e, 'akker', a.kamp.x, a.kamp.z) === 'zaad', 'geen akker zonder zaad'); geefZaadklus(a, e, 'mei'); loop(a, 200, () => a.zaad); ok(a.zaad && geefZaadklus(a, e).fout === 'leeg', 'Mei vindt zaad bij de oude ruïne, één keer');
  a.gekapt = e.planten.bomen.map(b => b.id); const p1 = plekVoor(a, 'akker'); ok(!!p1, 'er is een vlakke plek voor een akker'); const f = zet(a, 'akker', ...p1);
  const w0 = a.voorraad.water, e0 = a.voorraad.eten; geefAkkerklus(a, f, 'mei'); loop(a, 200, () => f.gewas); ok(f.gewas && a.voorraad.water === w0 - 2, 'gezaaid, kost twee water'); a.uur = 7; loop(a, 330, () => f.gewas && !f.gewas.nat); ok(f.gewas && f.gewas.groei >= 0.5, 'halverwege wil het gewas weer water'); a.uur = 7; loop(a, 400, () => a.voorraad.eten > e0); ok(a.voorraad.eten === e0 + 14 && a.voorraad.water === w0 - 4 && wie(a, 'mei').taak?.soort === 'akker', 'geoogst: veertien eten, en Mei begint opnieuw');
  // regressie (26-12): de boer loopt langs de rijen, niet na elke rij om de akker heen
  { const b = vers(); b.voorraad.water = 60; b.gekapt = a.gekapt; const g = zet(b, 'akker', ...p1); wie(b, 'mei').x = g.x - 5; wie(b, 'mei').z = g.z; geefAkkerklus(b, g, 'mei'); let t = 0, buiten = 0, in_ = false; while (!g.gewas && t < 200) { stap(b, e, 0.05); t += 0.05; const m = wie(b, 'mei'), bin = Math.abs(m.x - g.x) < 2.9 && Math.abs(m.z - g.z) < 2.4; if (bin) in_ = true; else if (in_) buiten++; } ok(g.gewas && t < 45 && buiten === 0, 'een akker inzaaien duurt ' + t.toFixed(0) + ' s, zonder omlopen'); }
  { const b = vers(); b.zaad = true; b.voorraad.water = 9; const g = zet(b, 'akker', ...p1); geefAkkerklus(b, g, 'mei'); loop(b, 60); ok(!g.gewas && b.voorraad.water === 9, 'mensen drinken eerst: met weinig water wordt er niet gezaaid'); }
  { const b = vers(); b.voorraad.water = 90; const g = zet(b, 'akker', ...p1); loop(b, 100); ok(!g.gewas, 'zonder boer gebeurt er niets'); g.gewas = { groei: 0.2, nat: true }; b.uur = 19.99; loop(b, 1); ok(g.gewas.groei > 0.39, 'gewassen groeien ’s nachts door'); }
  // dieren
  const c = vers(); c.gekapt = a.gekapt; zet(c, 'zagerij', c.kamp.x + 60, c.kamp.z); c.gebouwen.push({ id: 'dh', type: 'dorpshuis', x: 70, z: -40, straal: 4.4, klaar: true, voortgang: 1, niveau: 1 }); Object.assign(c.voorraad, { hout: 200, planken: 200, eten: 40 }); ok(geefTemklus(c, c.dieren[0], 'lisa').fout === 'hok', 'temmen kan pas met een hok'); const p2 = plekVoor(c, 'hok'); ok(!!p2, 'er is plek voor een hok'); const h = zet(c, 'hok', ...p2);
  ok(geefTemklus(c, c.dieren.find(d => d.soort === 'bok'), 'lisa').fout === 'weg', 'een bok laat zich niet temmen');
  const hert = c.dieren[0]; ok(geefTemklus(c, hert, 'lisa').persoon && c.voorraad.eten === 38, 'temmen kost twee eten'); loop(c, 400, () => hert.tam); ok(hert.tam === h.id, 'Lisa lokt een hert naar het hok'); loop(c, 60); ok(Math.abs(hert.x - h.x) < 3.6 && Math.abs(hert.z - h.z) < 2.5, 'en het blijft binnen het hek'); ok(geefJaagklus(c, hert, 'ali').fout === 'weg', 'een tam hert wordt niet gejaagd');
  geefTemklus(c, c.dieren[1], 'lisa'); loop(c, 400, () => c.dieren[1].tam); geefHerderklus(c, h, 'lisa'); const e1 = c.voorraad.eten; c.uur = 19.99; loop(c, 120, () => c.voorraad.eten > e1); ok(c.voorraad.eten === e1 + 8, 'elke dag melk: twee herten geven acht eten'); const e2 = c.voorraad.eten; loop(c, 60); ok(c.voorraad.eten === e2, 'maar één keer per dag');
  for (let i = 0; i < 14; i++) { c.uur = 19.99; loop(c, 1); } const l = inHok(c, h); ok(l.length === 5 && new Set(l.map(d => d.id)).size === 5, 'er komen kalfjes, tot het hok vol is: ' + l.length); ok(!vrijHok(c), 'een vol hok is vol');
  { const b = vers(); b.gekapt = a.gekapt; zet(b, 'hok', ...p2); const d = b.dieren[0]; geefTemklus(b, d, 'henk'); loop(b, 400, () => d.volgt); stuur(b, 'henk', b.kamp.x, b.kamp.z); loop(b, 2); ok(!d.volgt && !d.tam, 'weggeroepen tijdens het lokken: het hert is weer vrij'); }
}
// ---------- de boot, de Gardeners en de Wreckers (Bob 26-12) ----------
{ const vers = () => { const x = nieuwSpel(e); x.maal = 9; return x; }, wie = (x, id) => x.mensen.find(m => m.id === id), loop = (x, sec, tot = () => false) => { const ev = []; for (let i = 0; i < sec * 20 && !tot(); i++) { ev.push(...stap(x, e, 0.05)); x.maal = 9; } return ev; };
  const kustplek = (x) => { for (let r = 2; r < 40; r++) for (let a = 0; a < 40; a++) { const px = x.kamp.x + Math.cos(a / 40 * 6.283) * r, pz = x.kamp.z + Math.sin(a / 40 * 6.283) * r; if (!magBouwen(x, e, 'werf', px, pz)) return [px, pz]; } };
  const klaar = (x) => { x.gekapt = e.planten.bomen.filter(b => Math.hypot(b.x - x.kamp.x, b.z - x.kamp.z) < 30).map(b => b.id); x.gebouwen.push({ id: 'sm', type: 'smidse', x: x.kamp.x - 60, z: x.kamp.z - 20, straal: 3.4, klaar: true, voortgang: 1 }, { id: 'dh', type: 'dorpshuis', x: 70, z: -40, straal: 4.4, klaar: true, voortgang: 1, niveau: 2 }); Object.assign(x.voorraad, { hout: 200, planken: 200, ijzer: 60, eten: 200, water: 100, steen: 50 }); x.wrak.forEach(w => { w.weg = true; }); };
  // de wereld
  ok(e.eilanden.oost.strand.x > 100 && e.eilanden.west.strand.x < -100 && e.planten.bomen.some(b => b.x > 110) && e.planten.bomen.some(b => b.x < -110) && new Set(e.planten.bomen.map(b => b.id)).size === e.planten.bomen.length, 'drie eilanden, elk met bomen en eigen nummers');
  for (const id of ['oost', 'west']) { const d = dorp(e, id); ok(d.huizen.every(h => e.hoogte(h.x, h.z) > 0.3) && d.mensen.every(m => e.land(m.x, m.z)), 'het dorp ' + id + ' ligt op land'); }
  // de steiger
  const a = vers(); klaar(a); const p0 = [a.kamp.x, a.kamp.z]; ok(magBouwen(a, e, 'werf', ...p0) === 'kompas', 'zonder kompas geen boot'); a.kompas = true; ok(magBouwen(a, e, 'werf', a.kamp.x, a.kamp.z - 30) === 'kust', 'een steiger hoort aan zee');
  const p = kustplek(a); ok(!!p, 'er is een plek voor de steiger'); const g = bouw(a, e, 'werf', ...p).gebouw; loop(a, 400, () => g.klaar); ok(a.boot?.fase === 'ligt' && e.hoogte(a.boot.x, a.boot.z) < ZEE - 0.7, 'steiger klaar: de boot ligt in diep water'); ok(magBouwen(a, e, 'werf', p[0] + 9, p[1]) === 'aantal', 'één boot');
  // varen
  for (const m of a.mensen) m.taak = null; ok(geefVaarklus(a, e, 'oost', ['henk', 'mei', 'lisa', 'joost', 'ali']).ploeg?.length === 4, 'er passen er vier in'); let droog = 0; const e1 = loop(a, 200, () => { if (a.boot.fase === 'vaart' && e.hoogte(a.boot.x, a.boot.z) > ZEE - 0.4) droog++; return a.boot.plaats === 'oost'; });
  ok(a.boot.plaats === 'oost' && droog === 0 && e1.some(x => x.t === 'afvaart'), 'de boot vaart naar het oosten en loopt niet vast'); const aan = a.mensen.filter(m => m.x > 100); ok(aan.length === 4 && aan.every(m => e.land(m.x, m.z) && !m.vaart), 'vier mensen staan daar aan land');
  ok(geefVaarklus(a, e, 'thuis', ['kees']).fout === 'niemand', 'wie thuis is kan de boot aan de overkant niet halen');
  // werken aan de overkant
  const henk = wie(a, 'henk'), bm = e.planten.bomen.filter(b => b.x > 100).sort((q, r) => Math.hypot(q.x - henk.x, q.z - henk.z) - Math.hypot(r.x - henk.x, r.z - henk.z))[0], h0 = a.voorraad.hout; geefKapklus(a, bm, 'henk'); loop(a, 200, () => a.voorraad.hout > h0); ok(a.voorraad.hout === h0 + 4 && henk.x > 100, 'kappen op het andere eiland: hout wordt daar op het strand gebracht'); ok(geefKapklus(a, e.planten.bomen[5], 'henk').fout, 'iemand daar kan niet hier een boom kappen');
  geefVerkenklus(a, e, null, null, 'mei'); loop(a, 60); ok(a.gezien.some((v, i) => v && kaart(e).bereik[i] === 2), 'ook dat eiland is te verkennen'); stuur(a, 'mei', 185, 40);
  // ruilen en vriendschap
  ok(ruil(a, e, 'oost', 0, []).fout === 'ver', 'ruilen kan alleen als er iemand is'); geefBezoekklus(a, e, 'oost', 'lisa'); const eb = loop(a, 100, () => bijDorp(a, e, 'oost')); loop(a, 10); const ij = a.voorraad.ijzer, et = a.voorraad.eten; ok(ruil(a, e, 'oost', 0, []).ok && a.voorraad.ijzer === ij + 5 && a.voorraad.eten === et - 20 && a.stam.oost.hart === 1, 'twintig eten voor vijf ijzer, en een hartje erbij'); void eb;
  for (let i = 0; i < 5; i++) ruil(a, e, 'oost', 1, []); loop(a, 5); ok(!wie(a, 'noor'), 'zonder vrij bed komt er niemand wonen'); for (let i = 0; i < 3; i++) a.gebouwen.push({ id: 'sp' + i, type: 'schuilplek', x: a.kamp.x - 40, z: a.kamp.z - 30 - i * 8, straal: 2.5, klaar: true }); loop(a, 5); const noor = wie(a, 'noor'); ok(noor && noor.x > 100 && geefVaarklus(a, e, 'thuis', ['noor', 'lisa']).ploeg.length === 2, 'Noor komt erbij en kan mee naar huis'); loop(a, 200, () => a.boot.plaats === 'thuis'); ok(noor.x < 100 && a.mensen.length === 9, 'Noor is thuis');
  // overval
  const c = vers(); klaar(c); c.boot = { x: 14, z: 64, kijk: 0, plaats: 'thuis', fase: 'ligt', aan: [], route: [] }; c.mensen.forEach((m, i) => { m.x = c.kamp.x - 45 + i; m.z = c.kamp.z - 25; m.taak = { soort: 'loop', x: m.x, z: m.z }; }); c.uur = 19.99; loop(c, 1); ok(!c.stam.west.vandaag && c.stam.west.volgende === 3, 'niet meteen: eerst een dag rust'); c.uur = 19.99; loop(c, 1); ok(c.stam.west.vandaag, 'dan komen ze'); c.uur = 9.6; const v0 = { ...c.voorraad }; for (const m of c.mensen) m.taak = { soort: 'zaag', gebouw: 'x' }; const eo = []; for (let i = 0; i < 20 * 300 && !(c.stam.over === null && i > 100); i++) { for (const m of c.mensen) m.taak = { soort: 'verken', x: m.x, z: m.z, klok: 0 }; const stil = c.mensen.map(m => [m.x, m.z]); eo.push(...stap(c, e, 0.05)); c.maal = 9; c.mensen.forEach((m, j) => { [m.x, m.z] = stil[j]; }); }
  ok(eo.some(x => x.t === 'overval') && eo.filter(x => x.t === 'gestolen').length === 2 && c.stam.over === null, 'niemand let op: twee dieven stelen iets en varen weg'); const kwijt = Object.keys(v0).reduce((t, k) => t + Math.max(0, v0[k] - (c.voorraad[k] || 0)), 0); ok(kwijt > 0 && kwijt <= 20, 'verlies is beperkt: ' + kwijt);
  const d = vers(); klaar(d); d.boot = { x: 14, z: 64, kijk: 0, plaats: 'thuis', fase: 'ligt', aan: [], route: [] }; d.stam.west.vandaag = true; d.uur = 9.6; for (const m of d.mensen) m.taak = null; const v1 = d.voorraad.eten + d.voorraad.planken + d.voorraad.ijzer + d.voorraad.hout; const ed = loop(d, 300, () => d.stam.over === null && d.stam.west.keer); ok(ed.filter(x => x.t === 'verjaagd').length === 2 && d.voorraad.eten + d.voorraad.planken + d.voorraad.ijzer + d.voorraad.hout >= v1, 'mensen in de buurt jagen ze weg, alles blijft'); ok(d.mensen.length === 8, 'niemand gaat dood');
  const t = vers(); klaar(t); t.stam.west.vandaag = true; t.uur = 9.6; t.boot = d.boot; t.gebouwen.push({ id: 'tw', type: 'toren', x: t.kamp.x, z: t.kamp.z - 3, straal: 2.1, klaar: true }); t.mensen.forEach(m => { m.x = -60; m.z = 0; }); const et2 = loop(t, 300, () => t.stam.over === null && t.stam.west.keer); ok(et2.some(x => x.t === 'torenschot') && et2.filter(x => x.t === 'verjaagd').length === 2, 'een uitkijktoren jaagt ze zelf weg');
  // vrede
  const f = vers(); klaar(f); f.stam.west.volgende = 1; const dw = dorp(e, 'west').plein; wie(f, 'henk').x = dw.x; wie(f, 'henk').z = dw.z + 1; const ev = []; for (let i = 0; i < 3; i++) ruil(f, e, 'west', i, ev); ok(f.stam.west.vrede && ev.some(x => x.t === 'vrede') && ruil(f, e, 'west', 0, []).ok, 'drie geschenken: vrede, en daarna ruilen'); f.boot = d.boot; f.uur = 19.99; loop(f, 700); ok(!f.stam.over && !f.stam.west.vandaag, 'na de vrede geen overvallen meer');
  // oud spel (kleinere kaart): 0.11 kende alleen ons eiland, 0.12 drie eilanden naast elkaar
  { const k = kaart(e), nz = k.nz - 80, o = vers(), oud = new Array(64 * nz).fill(0); oud[40 * 64 + 30] = 1; o.gezien = oud; delete o.stam; stap(o, e, 0.05); ok(o.gezien.length === k.nx * k.nz && o.gezien[80 * k.nx + 80] === 1 && o.stam.oost.hart === 0, 'oud spel: wat je gezien had zit op de juiste plek');
    const q = vers(), was = vers().gezien, oud2 = []; for (let j = 0; j < nz; j++) oud2.push(...was.slice((j + 40) * k.nx, (j + 41) * k.nx)); q.gezien = oud2; stap(q, e, 0.05); ok(q.gezien.every((v, i) => v === was[i] || (v && !was[i] && gezien(q, e, k.x(i), k.z(i)))) && was.every((v, i) => !v || q.gezien[i]), 'een spel van 0.12 houdt alles wat je gezien had'); }
}
// ---------- het dorpshuis en de buitenpost (Bob 27-12) ----------
{ const vers = () => { const x = nieuwSpel(e); x.maal = 9; Object.assign(x.voorraad, { hout: 300, planken: 300, steen: 300, ijzer: 60, eten: 200, water: 100 }); x.wrak.forEach(w => { w.weg = true; }); return x; }, loop = (x, sec, tot = () => false) => { const ev = []; for (let i = 0; i < sec * 20 && !tot(); i++) { ev.push(...stap(x, e, 0.05)); x.maal = 9; } return ev; }, vast = (x, type, px, pz, meer = {}) => { const g = { id: type, type, x: px, z: pz, straal: GEBOUWEN[type].straal, klaar: true, voortgang: 1, ...meer }; x.gebouwen.push(g); return g; };
  const plek = (x, type, mx, mz, max = 40) => { for (let r = 0; r < max; r++) for (let a = 0; a < 40; a++) { const px = mx + Math.cos(a / 40 * 6.283) * r, pz = mz + Math.sin(a / 40 * 6.283) * r; if (!magBouwen(x, e, type, px, pz)) return [px, pz]; } };
  const a = vers(); a.gekapt = e.planten.bomen.filter(b => Math.hypot(b.x - a.kamp.x, b.z - a.kamp.z) < 26).map(b => b.id); ok(magBouwen(a, e, 'dorpshuis', a.kamp.x, a.kamp.z - 9) === 'nodig', 'eerst een zagerij'); vast(a, 'zagerij', a.kamp.x - 60, a.kamp.z - 20); ok(magBouwen(a, e, 'smidse', a.kamp.x, a.kamp.z - 9) === 'niveau', 'de smidse wacht op het dorpshuis');
  const p = plek(a, 'dorpshuis', a.kamp.x, a.kamp.z); ok(!!p, 'er is plek voor het dorpshuis'); const g = bouw(a, e, 'dorpshuis', ...p).gebouw; loop(a, 600, () => g.klaar); ok(g.klaar && niveau(a) === 1 && !magBouwen(a, e, 'smidse', ...(plek(a, 'smidse', a.kamp.x, a.kamp.z) || [0, 0])), 'dorpshuis klaar: nu mag de smidse'); ok(magBouwen(a, e, 'dorpshuis', p[0] + 12, p[1]) === 'aantal', 'één dorpshuis');
  const ij = a.voorraad.ijzer; ok(verbeter(a, g).bouwers.length === 2 && a.voorraad.ijzer === ij - 8 && g.klaar, 'verbeteren: betaald, twee bouwers, het huis blijft staan'); ok(verbeter(a, g).fout === 'bezig', 'niet twee keer tegelijk'); const ev = loop(a, 900, () => g.niveau === 2); ok(niveau(a) === 2 && ev.some(v => v.t === 'verbeterd') && g.verbouw === undefined, 'stap twee is af'); loop(a, 3); ok(!a.mensen.some(m => m.taak?.soort === 'bouw'), 'de bouwers zijn klaar'); ok(verbeter(a, g).fout === 'geld', 'stap drie kost klei');
  { const t = vast(a, 'toren', a.kamp.x + 20, a.kamp.z - 12); a.voorraad.klei = 100; ok(!magVerbeteren(a, t), 'een toren kan ook verder'); t.niveau = 2; ok(magVerbeteren(a, t) === 'niveau', 'maar niet verder dan het dorpshuis'); a.gebouwen.pop(); a.voorraad.klei = 0; }
  a.uur = 19.99; loop(a, 1); ok(a.mensen.filter(m => m.slaap === 'hut').length === 4, 'in het dorpshuis slapen er twee per stap');
  // de kelder
  { const c = vers(); vast(c, 'dorpshuis', 70, -40, { niveau: 2 }); Object.assign(c.voorraad, { eten: 60, planken: 30, ijzer: 10, hout: 20, klei: 5 }); c.boot = { x: 14, z: 64, kijk: 0, plaats: 'thuis', fase: 'ligt', aan: [], route: [] }; c.stam.west.vandaag = true; c.uur = 9.6; for (const m of c.mensen) { m.x = -60; m.z = 0; } const w = { ...c.voorraad }; loop(c, 300, () => c.stam.over === null && c.stam.west.keer); ok(c.voorraad.eten >= 50 && ['planken', 'ijzer', 'klei'].every(k => c.voorraad[k] === w[k]), 'wat in de kelder ligt is veilig: ' + JSON.stringify(c.voorraad)); }
  // de buitenpost
  const kl = kaart(e).bronnen.oost, ob = e.eilanden.oost.strand; ok(kl.wat === 'klei' && e.land(kl.x, kl.z) && Math.hypot(kl.x - dorp(e, 'oost').x, kl.z - dorp(e, 'oost').z) > 20, 'er ligt klei in het oosten, niet in het dorp');
  a.gezien.fill(1); ok(magBouwen(a, e, 'post', a.kamp.x, a.kamp.z - 12) === 'bron', 'een buitenpost hoort bij een bron'); const q = plek(a, 'post', kl.x, kl.z, 12); ok(!!q, 'er is plek naast de klei'); a.mensen.forEach((m, i) => { m.taak = null; if (i < 3) { m.x = ob.x + i; m.z = ob.z - 2; } });
  const o = bouw(a, e, 'post', ...q).gebouw; const e2 = loop(a, 400, () => (a.voorraad.klei || 0) >= 20); ok(o.klaar && a.mensen.filter(m => m.taak?.soort === 'post').length === 2, 'de bouwers blijven er vanzelf werken'); ok(a.voorraad.klei >= 20 && e2.some(v => v.t === 'lading'), 'het bootje brengt klei naar huis: ' + a.voorraad.klei); ok(magBouwen(a, e, 'post', q[0] + 5, q[1]) === 'aantal' || magBouwen(a, e, 'post', q[0] + 5, q[1]) === 'bron', 'één post per bron');
  let nat = 0; loop(a, 200, () => { const s = o.sloep; if (['heen', 'terug'].includes(s.fase) && e.hoogte(s.x, s.z) > ZEE - 0.4) nat++; return false; }); ok(nat === 0, 'het bootje loopt niet vast'); const k0 = a.voorraad.klei; loop(a, 300); console.log('   klei per minuut:', ((a.voorraad.klei - k0) / 5).toFixed(1)); ok(a.voorraad.klei > k0 + 20, 'en het gaat door'); { const m = a.mensen.find(m => m.taak?.soort === 'post'); ok(geefPostklus(a, e, o, a.mensen.find(p => p.x > 100 && p.taak?.soort !== 'post')?.id || 'x').fout === 'bezig', 'twee mensen is genoeg'); stuur(a, m.id, ob.x, ob.z - 2); loop(a, 60); ok(!m.taak && geefPostklus(a, e, o, m.id).persoon, 'wegroepen en terugsturen kan'); }
  // de boot roepen
  a.boot = { x: e.eilanden.oost.haven.x, z: e.eilanden.oost.haven.z, kijk: 0, plaats: 'oost', fase: 'ligt', aan: [], route: [] }; ok(!geefVaarklus(a, e, 'thuis', []).fout, 'de boot naar huis roepen'); loop(a, 200, () => a.boot.plaats === 'thuis' && a.boot.fase === 'ligt'); ok(a.boot.plaats === 'thuis' && a.mensen.filter(m => m.taak?.soort === 'post').length === 2, 'de boot komt leeg terug, de mensen op de post werken door');
}
// ---------- landen bij een kamp, de zeekaart en de kleine eilanden (Bob 27-12) ----------
{ const loop = (x, sec, tot = () => false) => { const ev = []; for (let i = 0; i < sec * 20 && !tot(); i++) { ev.push(...stap(x, e, 0.05)); x.maal = 9; } return ev; }, H = (id) => e.eilanden[id].haven, vers = (hal = 2) => { const x = nieuwSpel(e); x.maal = 9; Object.assign(x.voorraad, { hout: 300, planken: 300, steen: 300, ijzer: 60, eten: 200, water: 100, klei: 50 }); x.gebouwen.push({ id: 'dh', type: 'dorpshuis', x: 70, z: -40, straal: 4.4, klaar: true, voortgang: 1, niveau: hal }); x.boot = { x: H('thuis').x, z: H('thuis').z, kijk: 0, plaats: 'thuis', fase: 'ligt', aan: [], route: [] }; return x; };
  const zetNeer = (x, id, ids) => { for (const i of ids) { const m = x.mensen.find(m => m.id === i), s = e.eilanden[id].strand; m.x = s.x + Math.random(); m.z = s.z - 1.5; m.taak = null; } };
  // de wereld
  const modellen = new Set(JSON.parse(fs.readFileSync(new URL('../assets/modellen.json', import.meta.url)))); ok(e.planten.bomen.every(b => modellen.has(b.model)), 'alle boommodellen van alle eilanden zijn er'); ok(new Set(e.planten.bomen.map(b => b.id)).size === e.planten.bomen.length && new Set(e.rotsen.map(r => r.id)).size === e.rotsen.length, 'elke boom en rots heeft een eigen nummer');
  for (const k of KLEIN) { const h = H(k.id); ok(e.hoogte(h.x, h.z) < ZEE - 0.7 && eilandVan(h.x, h.z) === k.id && eilandVan(k.x, k.z) === k.id, 'aanlegplek ' + k.id); let d = 0; for (const p of zeeRoute(e, H('thuis'), h)) if (e.hoogte(p.x, p.z) > ZEE - 0.5) d++; ok(d === 0, 'de vaarroute naar ' + k.id + ' is diep genoeg'); }
  for (const id of Object.keys(KAMPEN)) { const p = plekVan(e, id); ok(p.dingen.every(o => e.land(o.x, o.z)) && p.torens.every(t => e.land(t.x, t.z)) && p.rond.flat().every(q => e.land(q.x, q.z)), 'kamp ' + id + ' staat op het droge'); }
  // wolken en torens
  const a = vers(); ok(bekendeEilanden(a).join() === 'thuis,oost,west,palm', 'zonder toren ken je vier eilanden'); a.gebouwen.push({ id: 't', type: 'toren', x: 60, z: -30, straal: 2, klaar: true, niveau: 1 }); ok(bekend(a, 'schat') && !bekend(a, 'rif'), 'een toren haalt wolken weg'); a.gebouwen.at(-1).niveau = 3; ok(bekendeEilanden(a).length === 9, 'de hoogste toren ziet alles');
  // landen: kijken, kiezen, kruipen
  const land = (x, id, ids) => { ids.forEach((i, n) => { const m = x.mensen.find(m => m.id === i); m.x = H('thuis').x + n; m.z = e.strand.z - 1; m.taak = null; }); geefVaarklus(x, e, id, ids); return loop(x, 300, () => x.landing?.fase === 'voor'); };
  const ev = land(a, 'palm', ['henk', 'mei', 'ali']); ok(a.landing?.fase === 'voor' && a.boot.fase === 'voor' && ev.some(v => v.t === 'voorKust') && a.mensen.filter(m => m.vaart).length === 3, 'bij een kamp blijft de boot voor de kust liggen'); const p = plekVan(e, 'palm'); ok(gezien(a, e, p.x, p.z), 'vanaf de boot zie je het kamp'); ok(kijkers(a, 'palm').length === 3, 'twee wachters en een toren kijken');
  ok(lichtkogel(a, e, p.x, p.z).fout && gebruik(a, e, 'rook', p.x, p.z, []).fout, 'eerst landen'); const s = e.eilanden.palm.strand; ok(kiesLanding(a, e, s.x, s.z).ok, 'landingsplek kiezen'); loop(a, 100, () => a.landing.fase === 'land'); ok(ploeg(a).length === 3 && ploeg(a).every(m => e.land(m.x, m.z) && !m.vaart), 'de groep staat aan land'); ok(geefKapklus(a, e.planten.bomen.find(b => eilandVan(b.x, b.z) === 'palm'), 'henk').fout, 'wie landt krijgt geen ander werk');
  const kr = a.landing.kracht; ok(gebruik(a, e, 'rook', s.x, s.z - 8, []).ok && a.landing.kracht === kr - 3 && gebruik(a, e, 'rook', p.x, p.z - 14, []).fout === 'ver', 'rook kost kracht en moet dichtbij'); ok(gebruik(a, e, 'hoorn', s.x, s.z - 6, []).ok && a.kampen.palm.wacht.some(w => w.fase === 'zoek'), 'de hoorn trekt wachters aan'); const et = a.voorraad.eten; ok(gebruik(a, e, 'eten', s.x + 2, s.z - 8, []).ok && a.voorraad.eten === et - 4, 'loketen kost eten');
  // rook en muren houden het zicht tegen
  { a.landing.rook = []; let q, m; for (let i = 0; i < 40; i++) { const h = i / 40 * 6.283; q = { x: p.x, z: p.z + 2.5, kijk: h, ver: 8, half: 0.6, begin: 0.4 }; m = { x: q.x + Math.sin(h) * 6, z: q.z + Math.cos(h) * 6 }; if (ziet(a, q, m)) break; } const vrij = ziet(a, q, m); a.landing.rook = [{ x: (q.x + m.x) / 2, z: (q.z + m.z) / 2, r: 2, t: 5 }]; ok(vrij && !ziet(a, q, m), 'door rook kijken ze niet heen'); a.landing.rook = []; ok(!ziet(a, { ...q, kijk: q.kijk + Math.PI }, m), 'achter hun rug zien ze niets'); }
  // gezien: terug naar de boot, met verlies, maar iedereen leeft
  const v0 = a.voorraad.eten + a.voorraad.planken + a.voorraad.hout; const m0 = a.mensen.length; const w = a.kampen.palm.wacht[0]; w.x = ploeg(a)[0].x; w.z = ploeg(a)[0].z - 3; w.kijk = 0; w.fase = 'kijk'; w.midden = 0; w.klok = 9; const eb = loop(a, 60, () => a.landing.fase === 'vlucht'); ok(eb.some(v => v.t === 'betrapt'), 'gezien worden = betrapt'); loop(a, 80, () => a.landing.fase === 'voor'); const kwijt = v0 - (a.voorraad.eten + a.voorraad.planken + a.voorraad.hout); ok(a.landing.fase === 'voor' && a.mensen.length === m0 && a.mensen.filter(m => m.vaart === true).length === 3 && kwijt > 0 && kwijt <= 9, 'terug op de boot, ' + kwijt + ' spullen kwijt, je mag het opnieuw proberen');
  // winnen
  kiesLanding(a, e, s.x, s.z); loop(a, 100, () => a.landing.fase === 'land'); a.kampen.palm.torens = []; for (const w of a.kampen.palm.wacht) { w.x = p.x - 20; w.z = p.z + 3; w.fase = 'zoek'; w.klok = 999; w.zx = w.x; w.zz = w.z; } lichtkogel(a, e, p.x, p.z + 1); const ij = a.voorraad.ijzer, ew = loop(a, 60, () => a.kampen.palm.van === 'jij'); ok(ew.some(v => v.t === 'kampVan' && v.van === 'jij') && a.voorraad.ijzer === ij + 8 && !a.landing, 'bij de vlag: het eiland is van jou, met buit'); loop(a, 60, () => a.boot.fase === 'ligt'); ok(a.boot.fase === 'ligt' && a.boot.plaats === 'palm' && a.mensen.filter(m => eilandVan(m.x, m.z) === 'palm').every(m => !m.taak), 'de boot legt aan, de mensen zijn vrij');
  // een buitenpost daar
  const bk = kaart(e).bronnen.palm; let q = null; for (let r = 4; r < 9 && !q; r += 0.5) for (let h = 0; h < 6.2 && !q; h += 0.26) if (!magBouwen(a, e, 'post', bk.x + Math.cos(h) * r, bk.z + Math.sin(h) * r)) q = [bk.x + Math.cos(h) * r, bk.z + Math.sin(h) * r]; ok(!!q, 'naast de klei kan een buitenpost'); const o = bouw(a, e, 'post', ...q).gebouw; loop(a, 300, () => o.klaar && o.voor > 2); ok(a.mensen.filter(m => m.taak?.soort === 'post').length === 2, 'twee mensen blijven er werken');
  // terugpakken: niemand let op → kwijt, en iedereen vaart veilig naar huis
  const weg = structuredClone(a); a.stam.terugNaar = 'palm'; a.uur = 9.6; const et2 = loop(a, 400, () => a.stam.over === null && a.stam.terugNaar === null); ok(et2.some(v => v.t === 'overval' && v.naar === 'palm') && et2.filter(v => v.t === 'verjaagd').length > 0 && a.kampen.palm.van === 'jij', 'de mensen op de post verdedigen het eiland');
  { const x = weg; x.stam.terugNaar = 'palm'; x.uur = 9.6; const ex = []; for (let i = 0; i < 20 * 400 && !(i > 200 && x.stam.over === null); i++) { for (const m of x.mensen) if (m.taak?.soort === 'verjaag' || (m.taak?.soort === 'post')) m.taak = { soort: 'verken', x: m.x + 0.3, z: m.z, klok: 0 }; ex.push(...stap(x, e, 0.05)); x.maal = 9; } ok(ex.some(v => v.t === 'kampKwijt') && kampVan(x, 'palm') === 'west', 'niemand let op: het eiland is weer van de Wreckers'); loop(x, 250, () => !x.mensen.some(m => eilandVan(m.x, m.z) === 'palm' || m.vaart)); ok(x.mensen.every(m => eilandVan(m.x, m.z) === 'thuis' && !m.vaart) && x.mensen.length === 8, 'iedereen is veilig thuis'); ok(geefPostklus(x, e, x.gebouwen.find(g => g.type === 'post'), 'henk').fout === 'kamp', 'de post ligt stil'); }
  // een geschenk
  const g = vers(3); g.gebouwen.push({ id: 't', type: 'toren', x: 60, z: -30, straal: 2, klaar: true, niveau: 3 }); land(g, 'ijzer', ['henk', 'kees']); g.voorraad.klei = 5; ok(geefGeschenk(g, e, []).fout === 'geld', 'een geschenk moet je hebben'); g.voorraad.klei = 50; const eg = []; ok(geefGeschenk(g, e, eg).ok && kampVan(g, 'ijzer') === 'vriend' && !g.landing, 'met een geschenk mag je er ook wonen'); loop(g, 100, () => g.boot.fase === 'ligt'); ok(g.mensen.filter(m => eilandVan(m.x, m.z) === 'ijzer').length === 2, 'en je gaat gewoon aan land'); for (let d = 0; d < 6; d++) { g.uur = 19.99; loop(g, 1); } ok(!g.stam.terugNaar, 'wie je vriend is pakt niets terug');
  land(g, 'rots', ['ali', 'mei', 'sam', 'joost', 'fatima', 'lisa']); ok(g.landing?.id === 'rots' || g.boot.plaats === 'ijzer', 'een kamp verderop');
  { const x = vers(3); x.gebouwen.push({ id: 't', type: 'toren', x: 60, z: -30, straal: 2, klaar: true, niveau: 3 }); land(x, 'rots', ['ali', 'mei', 'sam', 'joost', 'fatima', 'lisa']); ok(x.mensen.filter(m => m.vaart).length === 6, 'bij het kasteel hoort een schip voor zes'); ok(vaarWeg(x, e).ok, 'wegvaren kan altijd'); loop(x, 200, () => x.boot.fase === 'ligt'); ok(x.boot.plaats === 'thuis' && !x.mensen.some(m => m.vaart), 'weer thuis'); }
  // de schat, Yara en een aangespoelde kist
  const c = vers(3); c.gebouwen.push({ id: 't', type: 'toren', x: 60, z: -30, straal: 2, klaar: true, niveau: 3 }); zetNeer(c, 'schat', ['kees']); const es = (geefSchatklus(c, e, 'kees'), loop(c, 120, () => c.schat)); ok(c.schat && c.zeil && es.some(v => v.t === 'schat') && geefSchatklus(c, e, 'kees').fout === 'leeg', 'de schat: spullen en een zeil');
  zetNeer(c, 'rif', ['mei']); const y = plekken(e).rif; stuur(c, 'mei', y.x + 1, y.z + 1); loop(c, 60); ok(!c.mensen.some(m => m.id === 'yara'), 'zonder bed gaat Yara niet mee'); for (let i = 0; i < 2; i++) c.gebouwen.push({ id: 'st' + i, type: 'steenhuis', x: -40 - i * 9, z: 20, straal: 3, klaar: true }); loop(c, 3); ok(c.mensen.some(m => m.id === 'yara' && eilandVan(m.x, m.z) === 'rif'), 'met een bed wel'); ok(!c.mensen.some(m => m.id === 'tom'), 'Tom zit nog in het kamp');
  let kist = null; for (let d = 0; d < 8 && !kist; d++) { c.uur = 19.99; loop(c, 1); kist = c.kisten.find(k => k.zee); } ok(kist && e.land(kist.x, kist.z) && kistOp(c, kist.zee) === kist && !['palm', 'ijzer', 'rots'].includes(kist.zee), 'er spoelt een kist aan op ' + kist?.zee); zetNeer(c, kist.zee, ['ali']); geefHaalklus(c, kist, 'ali'); loop(c, 120, () => kist.open); ok(kist.open, 'en die is open te maken');
}
{ const l = JSON.parse(fs.readFileSync(new URL('../assets/modellen.json', import.meta.url))), k = JSON.parse(fs.readFileSync(new URL('../assets/modelkenmerk.json', import.meta.url))); ok(l.every(m => k[m]) && Object.keys(k).length === l.length, 'elk model heeft een kenmerk voor de cache'); ok(!/modellen\/\$\{naam\}\.glb`/.test(fs.readFileSync(new URL('../src/wereld.js', import.meta.url), 'utf8')), 'modellen worden met hun kenmerk opgehaald'); }
// ---------- aanspoelen en feest (Bob 27-12) ----------
{ const vers = () => { const x = nieuwSpel(e); x.maal = 9; Object.assign(x.voorraad, { eten: 60, water: 60 }); return x; }, loop = (x, sec, tot = () => false) => { const ev = []; for (let i = 0; i < sec * 20 && !tot(); i++) { ev.push(...stap(x, e, 0.05)); x.maal = 9; } return ev; }, wie = (x, id) => x.mensen.find(m => m.id === id), leg = (x, soort) => { x.strandOm = 0; loop(x, 60, () => x.strand?.fase === 'ligt'); x.strand.soort = soort; return x.strand; }, vuur = (x) => x.gebouwen.push({ id: 'v', type: 'kampvuur', x: x.kamp.x, z: x.kamp.z - 2, straal: 1.6, klaar: true, voortgang: 1 });
  { const o = vers(); delete o.schoon; o.wrak.push({ id: 'r1', x: o.kamp.x + 5, z: o.kamp.z, draai: 0, weg: false, rommel: 3 }, { id: 'w1', x: o.kamp.x + 9, z: o.kamp.z, draai: 0, weg: false }, { id: 's7', x: o.kamp.x + 12, z: o.kamp.z - 4, draai: 0, weg: false, stam: true }); wie(o, 'sam').taak = { soort: 'wrak', wrak: 'r1', x: o.kamp.x + 5, z: o.kamp.z, fase: 'heen', klok: 0 }; loop(o, 30); ok(o.wrak.filter(w => !w.weg).every(w => w.stam), 'een ouder spel: de rotzooi is weg, gekapte stammen blijven'); }
  const a = vers(), ev = loop(a, 240, () => a.strand?.fase === 'ligt'); ok(a.strand && ev.some(v => v.t === 'aangespoeld') && e.land(a.strand.x, a.strand.z), 'na een poosje spoelt er iets aan'); ok(geefStrandklus(a, 'feest').fout === 'geenvuur', 'een feest kan alleen bij een kampvuur'); vuur(a);
  for (const m of a.mensen) m.taak = null; const b1 = a.mensen.find(m => m.bijl), boom = e.planten.bomen.slice().sort((p, q) => Math.hypot(p.x - b1.x, p.z - b1.z) - Math.hypot(q.x - b1.x, q.z - b1.z))[0]; geefKapklus(a, boom, b1.id); ok(geefStrandklus(a, 'feest', 'sam').persoon?.id === 'sam' && geefStrandklus(a, 'bewaar').fout === 'bezig', 'Sam haalt het krat rum'); const ef = loop(a, 120, () => a.feest); ok(a.feest && ef.some(v => v.t === 'feest') && a.voorraad.rum === 0, 'feest!'); loop(a, 14); ok(a.mensen.every(m => m.taak?.soort === 'feest' && Math.hypot(m.x - a.kamp.x, m.z - a.kamp.z + 2) < 5), 'iedereen danst rond het vuur'); const t0 = tempo(b1); const ek = loop(a, 60, () => !a.feest); loop(a, 1); ok(ek.some(v => v.t === 'feestKlaar') && tempo(b1) > t0 * 1.2, 'na het feest werkt iedereen sneller'); ok(b1.taak?.soort === 'kap', 'en gaat weer verder met zijn werk'); ok(!a.strand && a.strandOm > nu(a) + 4, 'één ding tegelijk, het volgende komt later'); a.dag += 2; loop(a, 1); ok(!vrolijk(a) && tempo(b1) <= t0, 'een dag later is dat over');
  const c = vers(); vuur(c); leg(c, 'rum'); geefStrandklus(c, 'bewaar', 'lisa'); loop(c, 120, () => c.voorraad.rum); ok(c.voorraad.rum === 1 && !c.feest, 'rum bewaren'); { const d = dorp(e, 'oost').plein, m = wie(c, 'henk'); m.x = d.x; m.z = d.z + 1; const rij = aanbod(c, 'oost').length - 1; ok(ruil(c, e, 'oost', rij, []).ok && c.stam.oost.hart === 3 && c.voorraad.rum === 0 && aanbod(c, 'oost').length === rij, 'rum is een mooi cadeau: drie hartjes'); } c.voorraad.rum = 1; ok(geefFeest(c, []).ok, 'of later een feest');
  const f = vers(); f.gezien.fill(1); leg(f, 'fles'); geefStrandklus(f, 'lees', 'mei'); loop(f, 60, () => f.kruis); ok(f.kruis && e.land(f.kruis.x, f.kruis.z), 'in de fles zit een schatkaart'); const som = () => Object.values(f.voorraad).reduce((p, q) => p + q, 0), v0 = som(); geefKruisklus(f, 'kees'); loop(f, 150, () => !f.kruis); ok(!f.kruis && som() > v0 + 15, 'graven bij het kruis levert iets op');
  const g = vers(); leg(g, 'schildpad'); geefStrandklus(g, 'help', 'lisa'); loop(g, 60, () => geluk(g)); ok(geluk(g) && g.strand?.fase === 'weg', 'de schildpad gaat terug de zee in'); loop(g, 15); ok(!g.strand, 'en is weg'); geefVisklus(g, e, g.kamp.x, g.kamp.z + 6, 'henk'); const eg = loop(g, 200); ok(eg.filter(v => v.t === 'vangst').length > 5 && !eg.some(v => v.t === 'mis'), 'geluk: elke worp raak');
  const h = vers(); leg(h, 'net'); geefStrandklus(h, 'vang', 'ali'); loop(h, 120, () => h.voorraad.vis >= 14); ok(h.voorraad.vis >= 14, 'het net haalt veertien vissen op'); const k = vers(); leg(k, 'strandkist'); const s0 = Object.values(k.voorraad).reduce((p, q) => p + q, 0); geefStrandklus(k, 'open', 'sam'); loop(k, 60, () => !k.strand); ok(Object.values(k.voorraad).reduce((p, q) => p + q, 0) > s0 + 10, 'een kist met spullen'); const q = vers(); leg(q, 'schildpad'); q.dag += 2; loop(q, 20); ok(!q.strand, 'laat je het liggen, dan neemt de zee het weer mee');
}
console.log(`${n - fout}/${n} goed`); if (fout) process.exit(1);

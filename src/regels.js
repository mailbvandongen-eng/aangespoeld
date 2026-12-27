// Game rules without graphics: the survivors, their jobs, the stockpile, buildings and time. Also runs in node (tools/test.mjs).
import { toeval, vrijePlek, ZEE, eilandVan, eilandBij } from './terrein.js';
import { zeeRichting, stapBoot, nieuweBoot, vaar } from './zee.js';
import { GASTEN, nieuweStammen, dorp, stapGasten, planOverval, stapOverval, jaagWeg } from './stammen.js';
import { STRAND, stapStrand, klaar as strandKlaar, plekStrand, openKist, openKruis, zetKruis, nu, vrolijk, geluk, vuurThuis, FEEST_S, VROLIJK, NET_VIS, KOOK } from './aanspoelen.js';
import { stapLanding, kampVan, SLUIP } from './landen.js';
import { spoelAan, plekken, SCHAT } from './archipel.js';
import { STAPPEN, BRON, POST_MAX, POST_MENSEN, stapPosten, bronBij, postOp, niveau, dorpshuis, stapVan, inBouw, magVerbeteren } from './posten.js';
import { zetHindernissen, zetStap, vrijDoel, kijkKlem, klaarMetLopen, planRoute, lijnVrij, padVersie, duwUitElkaar, inIets, MARGE, MARGE_DIER } from './botsing.js';
import { kaart, gezien, zie, beginZicht, onbekend, pasGezienAan } from './verkennen.js';

// The survivors. Each has a trade (later: skills that matter) and one of three voices.
export const MENSEN = [
  { id: 'henk', naam: 'Henk', beroep: 'Captain', model: 'm_Suit_Male', huid: 0xf1c7a8, stem: 'b' },
  { id: 'fatima', naam: 'Fatima', beroep: 'Cook', model: 'm_Chef_Female', huid: 0x8d5a3b, stem: 'c' },
  { id: 'joost', naam: 'Joost', beroep: 'Carpenter', model: 'm_Worker_Male', huid: 0xe8b796, stem: 'a' },
  { id: 'lisa', naam: 'Lisa', beroep: 'Nurse', model: 'm_Doctor_Female_Young', huid: 0xc68a62, stem: 'c' },
  { id: 'kees', naam: 'Kees', beroep: 'Mechanic', model: 'm_Casual3_Male', huid: 0xf0c4a0, stem: 'b' },
  { id: 'mei', naam: 'Mei', beroep: 'Biologist', model: 'm_Casual2_Female', huid: 0xf3d2b0, stem: 'c' },
  { id: 'ali', naam: 'Ali', beroep: 'Fisherman', model: 'm_Casual_Male', huid: 0x7a4a2e, stem: 'a' },
  { id: 'sam', naam: 'Sam', beroep: 'Student', model: 'm_Casual_Female', huid: 0xd9a57e, stem: 'c', kind: true },
];
export const UUR_S = 42;               // one island hour = 42 seconds: a day (6:00-20:00) is about 10 minutes
// Bob 21-12: no long dark nights by the fire. At 20:00 the night is skipped: next morning, everyone carries on.
export const OCHTEND = 6, AVOND = 20;
export const KAP_SLAGEN = 10;          // axe strokes per tree (Bob 21-12: niet na twee klappen om)
export const HOUT_PER_BOOM = 4;
export const LOOP = 2.2;               // metres per second
export const DRAAG = 1.6;              // carrying something

// What can be built. werk = seconds of work for one person (two builders: half the time).
export const GEBOUWEN = {
  kampvuur:   { naam: 'Campfire', kosten: { hout: 5 }, werk: 16, straal: 1.6, model: 'campfire-pit' },
  schuilplek: { naam: 'Shelter', kosten: { hout: 20 }, werk: 60, straal: 2.5, model: 'd_schuil', bedden: 4 },
  regenton:   { naam: 'Rain barrel', kosten: { hout: 8 }, werk: 24, straal: 1.0, model: 'd_regenton' },
  werkbank:   { naam: 'Workbench', kosten: { hout: 10, steen: 4 }, werk: 50, straal: 1.6, model: 'workbench' },
  zagerij:    { naam: 'Sawmill', kosten: { hout: 60, steen: 16 }, werk: 200, straal: 3.6, model: 'd_zagerij', nodig: 'werkbank' },
  hut:        { naam: 'Hut', kosten: { planken: 30, hout: 20, steen: 10 }, werk: 220, straal: 3.5, model: 'd_hut', bedden: 2, nodig: 'zagerij' },
};

// What someone is good at (Bob 25-12): that work goes faster or better
export const VAK = { ali: 'vis', joost: 'bouw', fatima: 'rooster', kees: 'mijn', mei: 'verken' };
const VAK_SNEL = { bouw: 1.6, rooster: 2, mijn: 1.6, zaag: 1.6, akker: 1.6, herder: 1.6 };
export const GAST_VAK = Object.fromEntries(GASTEN.map(g => [g.id, g.vak]));
export const VAK2 = { mei: 'akker', lisa: 'herder' }; // a second thing they are good at
export const vakman = (m, soort) => GAST_VAK[m.id] === soort || VAK[m.id] === soort || VAK2[m.id] === soort || m.vak === soort;
const IJZER = { kap: 'ijzerbijl', mijn: 'ijzerhouweel', bouw: 'ijzerhamer' };
const snelheid = (m, soort) => (vakman(m, soort) ? VAK_SNEL[soort] || 1 : 1) * (m[IJZER[soort]] ? 1.5 : 1);

// Eating and drinking (Bob 25-12): three times a day everybody eats 1 and drinks 1. Too little? They work slower, nobody dies.
// As soon as there is food or water again, whoever went without gets it straight away.
export const MAALTIJDEN = [8, 13, 18];
export const TON_S = UUR_S;            // a rain barrel gives 1 water per island hour (14 a day; the group drinks 24)
export const tempo = (m) => (1 - (m.honger ? 0.25 : 0) - (m.dorst ? 0.25 : 0)) * (SLAAP[m.slaap] || 1) * (m.vrolijk ? VROLIJK : 1) * (m.gewond ? 0.6 : 1);
function stapEten(spel, dt, ev) {
  // older saves: start with the next meal that is still to come
  if (spel.maal === undefined) spel.maal = MAALTIJDEN.filter(u => u <= spel.uur).length;
  if (spel.maal < MAALTIJDEN.length && spel.uur >= MAALTIJDEN[spel.maal]) { spel.maal++; for (const m of spel.mensen) { m.honger = true; m.dorst = true; } ev.push({ t: 'maaltijd' }); }
  for (const [nood, wat] of [['honger', 'eten'], ['dorst', 'water']]) for (const m of spel.mensen) if (m[nood] && (spel.voorraad[wat] || 0) >= 1) { spel.voorraad[wat]--; m[nood] = false; ev.push({ t: 'at', id: m.id, wat }); }
  for (const g of spel.gebouwen) if (g.klaar && g.type === 'regenton') { g.klok = (g.klok || 0) + dt; if (g.klok >= TON_S) { g.klok -= TON_S; spel.voorraad.water = (spel.voorraad.water || 0) + 1; ev.push({ t: 'water', x: g.x, z: g.z }); } }
}

// The village (Bob 25-12). Tools are made at the workbench, planks at the sawmill, and people with a bed start the day rested.
export const GEREEDSCHAP = {
  bijl:     { naam: 'Axe', kosten: { hout: 4, steen: 2 } },
  houweel:  { naam: 'Pickaxe', kosten: { hout: 4, steen: 3 } },
  hamer:    { naam: 'Hammer', kosten: { hout: 3, steen: 2 } },
};
export const MAAK_S = 12, HAMER_SNEL = 1.3;                       // seconds per tool; a hammer builds faster
export const ZAAG_S = 10, ZAAG_HOUT = 4, ZAAG_PLANKEN = 2, ZAAG_REST = 24; // the sawmill always leaves some logs for building
export const SLAAP = { hut: 1.25, schuil: 1.1 };                  // how much faster after a good night
export const HENK_STRAAL = 10, HENK_SNEL = 1.15;                  // people around the captain work faster
export const LEER_KLUSSEN = 8;                                    // Sam learns a trade by doing it this often
const volwassen = (m) => !persoon(m.id).kind;
export const heeftKlaar = (spel, type) => spel.gebouwen.some(g => g.type === type && g.klaar);
export function verdeelBedden(spel) { // huts first, then shelters; the same people keep the same kind of bed
  let hut = 2 * niveau(spel), schuil = 0; for (const g of spel.gebouwen) if (g.klaar) { if (g.type === 'hut' || g.type === 'steenhuis') hut += GEBOUWEN[g.type].bedden; if (g.type === 'schuilplek') schuil += GEBOUWEN.schuilplek.bedden; }
  for (const m of spel.mensen) m.slaap = hut-- > 0 ? 'hut' : schuil-- > 0 ? 'schuil' : null;
}
function geefGereedschap(spel, wat, liefst = null) { // the specialist first, then the maker, then someone who has nothing yet
  const van = GEREEDSCHAP[wat]?.van, vrij = spel.mensen.filter(p => !p[wat] && volwassen(p) && (!van || p[van]));
  const m = (/houweel/.test(wat) && vrij.find(p => vakman(p, 'mijn'))) || (/hamer/.test(wat) && vrij.find(p => vakman(p, 'bouw'))) || (liefst && vrij.includes(liefst) && liefst) || vrij.find(p => !p.bijl && !p.houweel) || vrij[0];
  if (m) m[wat] = true; else spel.gereedschap[wat] = (spel.gereedschap[wat] || 0) + 1; return m;
}
function leer(spel, m, soort, ev) {
  if (!persoon(m.id).kind || m.vak) return; const l = (m.leer ||= {}); l[soort] = (l[soort] || 0) + 1;
  if (l[soort] >= LEER_KLUSSEN) { m.vak = soort; delete m.leer; ev.push({ t: 'geleerd', id: m.id, soort }); }
}

// Exploring (Bob 25-12): iron from the mine, water from the spring, deer to hunt, and a smithy for better tools
Object.assign(GEBOUWEN, { smidse: { naam: 'Smithy', kosten: { planken: 20, steen: 20, ijzer: 6 }, werk: 240, straal: 3.4, model: 'k_smidse', nodig: 'zagerij' } });
// Fields and animals (Bob 26-12): food that needs fewer hands than fishing. Seeds come from the old ruins.
Object.assign(GEBOUWEN, {
  akker: { naam: 'Field', kosten: { hout: 10 }, werk: 50, straal: 3.2, model: 'd_akker', nodig: 'werkbank', zaad: true, vlak: [2.7, 2.2] },
  hok: { naam: 'Pen', kosten: { planken: 20, hout: 10 }, werk: 120, straal: 5, model: 'd_hok', nodig: 'zagerij', vlak: [4.5, 3] },
});
// The sea and the others (Bob 26-12)
Object.assign(GEBOUWEN, {
  werf: { naam: 'Dock', kosten: { planken: 40, hout: 20, ijzer: 8 }, werk: 260, straal: 1.6, model: 'd_steiger', nodig: 'smidse', kompas: true, kust: true },
  toren: { naam: 'Watchtower', kosten: { planken: 15, steen: 10 }, werk: 120, straal: 2.1, model: 'k_toren', nodig: 'zagerij' },
});
// The town hall grows in three steps; stone houses need clay, and clay only comes from an outpost on another island (Bob 27-12)
Object.assign(GEBOUWEN, {
  dorpshuis: { naam: 'Town hall', kosten: { planken: 24, hout: 30, steen: 10 }, werk: 240, straal: 4.4, model: 'k_hal1', nodig: 'zagerij' },
  post:      { naam: 'Outpost', kosten: { planken: 24, hout: 12 }, werk: 90, straal: 2.4, model: 'k_post', niveau: 2, bron: true },
  steenhuis: { naam: 'Stone house', kosten: { klei: 24, planken: 16, steen: 10 }, werk: 200, straal: 3, model: 'k_steenhuis', bedden: 4, niveau: 2 },
});
for (const [type, n] of [['smidse', 1], ['hok', 1], ['toren', 1], ['werf', 2]]) GEBOUWEN[type].niveau = n;
export const GROEI_S = 450, OOGST = 14, AKKER_WATER = 2, WATER_REST = 8;  // seconds to grow; food per harvest; water per round; people drink first
export const HOK_MAX = 5, MELK = { eten: 4, water: 2 }, TEM_ETEN = 2;     // deer per pen; what one doe gives each day; bait
Object.assign(GEREEDSCHAP, {
  ijzerbijl:    { naam: 'Iron axe', kosten: { ijzer: 3, hout: 2 }, van: 'bijl', bij: 'smidse' },
  ijzerhouweel: { naam: 'Iron pickaxe', kosten: { ijzer: 3, hout: 2 }, van: 'houweel', bij: 'smidse' },
  ijzerhamer:   { naam: 'Iron hammer', kosten: { ijzer: 3, hout: 2 }, van: 'hamer', bij: 'smidse' },
});
export const ERTS_S = 9, WATER_KEER = 6, VLEES_KEER = 6, VERZORG_S = 6;
const ZICHT = 6.5, ZICHT_MEI = 9, KOMPAS = 1.4;       // metres; the compass from the old wreck helps everybody
const ERTS = { ijzer: 1, steen: 2 };                   // what one trip into the mine brings
const kans = (spel) => { spel.lot = ((spel.lot || 12345) * 48271) % 2147483647; return spel.lot / 2147483647; };
const rauw = (spel) => (spel.voorraad.vis || 0) + (spel.voorraad.vlees || 0);
const inhoudVan = (w) => ({ hout: w?.stam ? HOUT_PER_BOOM : 2 }); // a felled tree that somebody left lying
// Older saves (and a new game): fog, deer, things on the beach, the chest in the old wreck
export function werkBij(spel, e) {
  spel.stam ||= nieuweStammen();
  if (!spel.schoon) { spel.schoon = true; for (const w of spel.wrak) if (!w.stam) w.weg = true; } // the old driftwood and junk is gone (Bob 27-12)
  if (spel.gezien) { pasGezienAan(spel, e); return; }
  beginZicht(spel, e); const v = kaart(e).vondsten;
  for (const g of spel.gebouwen) zie(spel, e, g.x, g.z, 16);
  for (const m of spel.mensen) zie(spel, e, m.x, m.z, 12);
  for (const id of spel.gekapt) { const b = e.planten.bomen.find(b => b.id === id); if (b) zie(spel, e, b.x, b.z, 9); }
  for (const id of Object.keys(spel.gemijnd)) { const b = e.rotsen.find(b => b.id === id); if (b) zie(spel, e, b.x, b.z, 9); }
  spel.gevonden = {};
  spel.kisten.push({ id: 'kwrak', x: v.wrak.x + 5.2, z: v.wrak.z - 0.5, inhoud: { kompas: 1, ijzer: 4, planken: 20 }, soort: 'kist', open: false });
  spel.dieren = v.weides.flatMap((w, i) => [0, 1, 2].map(j => ({ id: 'd' + i + j, soort: j === 2 ? 'bok' : 'hert', thuisX: w.x, thuisZ: w.z, x: w.x + Math.cos(j * 2.1) * 3, z: w.z + Math.sin(j * 2.1) * 3, kijk: j, klok: j * 2, actie: 'graast' })));
}
export const ingang = (e) => { const m = kaart(e).vondsten.mijn; return { x: m.x, z: m.z + 5.1 }; };

// What washed up from the ship
// Bob 27-12: no junk all over the beach. Four crates, close together; later something washes ashore now and then (aanspoelen.js)
const INHOUD = [
  { bijl: 1, eten: 12, water: 8 }, { houweel: 1, eten: 12, water: 12 }, { hamer: 1, eten: 12, water: 12 }, { bijl: 1, hout: 16, planken: 8, eten: 8, verband: 1 },
];
export function nieuwSpel(eiland, nu = Date.now()) {
  const s = eiland.strand, rnd = toeval(eiland.zaad + 99);
  const kamp = { x: s.kampX, z: s.kampZ };
  // aangespoeld: verspreid langs de waterlijn, net op het droge zand (Bob 20-12)
  const mensen = MENSEN.map((m, i) => {
    const x = s.x + (i - (MENSEN.length - 1) / 2) * 3.1 + (rnd() - 0.5) * 1.4;
    let z = s.z + 3; while (eiland.hoogte(x, z) < 0.0 && z > s.z - 15) z -= 0.3; // net uit het water, op het natte zand
    z -= 0.8 + rnd() * 1.6;
    return { id: m.id, x, z, taak: null, draagt: null, bijl: i === 0 || i === 2, houweel: false, hamer: false };
  });
  const kisten = [], wrak = [];
  for (let i = 0; i < INHOUD.length; i++) {
    const x = s.x - 8.6 - i * 2.8 + (rnd() - 0.5) * 0.8; // in a row on the sand next to the camp, not where the fire will be
    let z = s.z + 0.5; while (!eiland.land(x, z) && z > s.z - 12) z -= 0.5; z -= 1.6 + (i % 2) * 1.1; while (mensen.some(m => Math.hypot(m.x - x, m.z - z) < 1.5)) z -= 0.4;
    kisten.push({ id: 'k' + i, x, z, inhoud: INHOUD[i], soort: 'kist', open: false });
  }
  const spel = {
    versie: 2, dag: 1, uur: 7, maal: 1, gemaakt: nu, // the first meal is at 13:00
    kamp, voorraad: { hout: 0, steen: 0, eten: 8, water: 6, vis: 0 }, gereedschap: { bijl: 0, houweel: 0 },
    mensen, kisten, wrak, gebouwen: [], gekapt: [], gemijnd: {}, stats: { bomen: 0, vis: 0 },
  };
  werkBij(spel, eiland); return spel;
}
export const persoon = (id) => MENSEN.find(m => m.id === id) || GASTEN.find(m => m.id === id);
export const heeftKampvuur = (spel) => spel.gebouwen.some(g => g.type === 'kampvuur' && g.klaar);
// Wood goes to the campfire or the sawmill, whichever is closer (so a sawmill near the forest saves a lot of walking)
// On another island: the campfire there, or the beach where the boat lies (whatever is brought there counts for everybody)
const hier = (a, b) => eilandBij(a) === eilandBij(b);
export function opslagVan(spel, m) {
  const i = eilandBij(m); if (i === 'thuis' || !grond?.eilanden) return opslag(spel); const v = spel.gebouwen.find(g => g.type === 'kampvuur' && g.klaar && hier(g, m)); if (v) return { x: v.x, z: v.z }; const s = grond.eilanden[i].strand; return { x: s.x - 1.6, z: s.z - 1.5 };
}
function leverPlek(spel, m, wat) {
  const o = opslagVan(spel, m); let best = { x: o.x + 1.6, z: o.z - 1.9 };
  const type = { hout: 'zagerij', ijzer: 'smidse' }[wat];
  if (type) for (const g of spel.gebouwen) if (g.klaar && g.type === type && hier(g, m)) { const a = Math.atan2(m.z - g.z, m.x - g.x), p = { x: g.x + Math.cos(a) * (g.straal + 0.4), z: g.z + Math.sin(a) * (g.straal + 0.4) }; if (Math.hypot(p.x - m.x, p.z - m.z) < Math.hypot(best.x - m.x, best.z - m.z)) best = p; }
  { const g = dorpshuis(spel); if (g && hier(g, m)) { const a = Math.atan2(m.z - g.z, m.x - g.x), p = { x: g.x + Math.cos(a) * 4.8, z: g.z + Math.sin(a) * 4.8 }; if (Math.hypot(p.x - m.x, p.z - m.z) < Math.hypot(best.x - m.x, best.z - m.z)) best = p; } } // the town hall takes everything
  return best;
}
// Where people bring what they collect: the campfire, or the beach camp until there is one
export const opslag = (spel) => { const v = spel.gebouwen.find(g => g.type === 'kampvuur' && g.klaar && eilandBij(g) === 'thuis'); return v ? { x: v.x, z: v.z } : spel.kamp; };
export const kanBetalen = (spel, k) => Object.entries(k).every(([g, v]) => (spel.voorraad[g] || 0) >= v);

// ---------- giving orders ----------
// Work that goes on until you say otherwise; one-off jobs (building, a crate, roasting) return to it afterwards
const DOORGAAND = new Set(['kap', 'mijn', 'vis', 'wrak', 'zaag', 'water', 'erts', 'jaag', 'verken', 'akker', 'herder', 'post']);
const LADING = { kap: () => ({ pak: { hout: HOUT_PER_BOOM } }), mijn: () => ({ pak: { steen: 2 } }), vis: () => ({ pak: { vis: 2 } }), water: () => ({ pak: { water: WATER_KEER } }), erts: () => ({ pak: ERTS }), jaag: () => ({ pak: { vlees: VLEES_KEER } }), akker: () => ({ pak: { eten: OOGST } }), herder: (spel, t) => ({ pak: t.pak }), strand: (spel, t) => ({ pak: t.pak || {} }), post: (spel, t) => ({ pak: { [t.wat]: BRON[t.wat].n } }), wrak: (spel, t) => ({ pak: t.pak || inhoudVan(spel.wrak.find(w => w.id === t.wrak)) }), haal: (spel, t) => ({ kist: t.kist }) };
function zetTaak(spel, m, taak) {
  const oud = m.taak;
  // called away with something in the hands: keep it, and drop it at the store later (nothing gets lost)
  if (oud && m.draagt && LADING[oud.soort]) (m.mee ||= []).push(LADING[oud.soort](spel, oud));
  if (oud?.soort === 'rooster' && oud.fase === 'roosteren') { const w = oud.wat || 'vis'; spel.voorraad[w] = (spel.voorraad[w] || 0) + 1; }
  if (oud?.soort === 'zaag' && oud.bezig) spel.voorraad.hout = (spel.voorraad.hout || 0) + ZAAG_HOUT;
  if (oud?.soort === 'verjaag') taak.hierna ||= oud.hierna;
  if (oud && taak.soort !== 'loop' && taak.soort !== 'lever' && !DOORGAAND.has(taak.soort)) taak.hierna = oud.soort === 'rooster' && taak.soort !== 'rooster' ? { soort: 'rooster', x: oud.x, z: oud.z, hierna: oud.hierna } : DOORGAAND.has(oud.soort) ? { soort: oud.soort, x: oud.x, z: oud.z, gebouw: oud.gebouw } : oud.hierna;
  m.taak = taak; m.draagt = null; return m;
}
// Next tree, rock or driftwood close to where they were working
function verder(spel, e, m, w) {
  m.taak = null; if (!w) return;
  const dichtst = (lijst, max) => { let b = null, bd = max; for (const o of lijst) { const d = Math.hypot(o.x - w.x, o.z - w.z); if (d < bd) { bd = d; b = o; } } return b; };
  if (w.soort === 'kap' && m.bijl) { const weg = new Set(spel.gekapt), b = dichtst(e.planten.bomen.filter(b => !weg.has(b.id) && gezien(spel, e, b.x, b.z) && !bezet(spel, 'boom', b.id)), 30); if (b) geefKapklus(spel, b, m.id); }
  if (w.soort === 'mijn' && m.houweel) { const r = dichtst(e.rotsen.filter(r => gezien(spel, e, r.x, r.z) && (spel.gemijnd[r.id] || 0) < STEEN_PER_ROTS && !bezet(spel, 'rots', r.id)), 45); if (r) geefMijnklus(spel, r, m.id); }
  if (w.soort === 'wrak') { const o = dichtst(spel.wrak.filter(o => !o.weg && gezien(spel, e, o.x, o.z) && !bezet(spel, 'wrak', o.id) && !bezet(spel, 'stam', o.id)), 30); if (o) geefWrakklus(spel, o, m.id); }
  if (w.soort === 'vis') geefVisklus(spel, e, w.x, w.z, m.id);
  if (w.soort === 'rooster') { if (geefRoosterklus(spel, m.id).persoon) m.taak.hierna = w.hierna; else verder(spel, e, m, w.hierna); }
  if (w.soort === 'water') geefWaterklus(spel, e, m.id);
  if (w.soort === 'erts' && m.houweel) geefErtsklus(spel, e, m.id);
  if (w.soort === 'verken') geefVerkenklus(spel, e, null, null, m.id);
  if (w.soort === 'jaag') { const d = dichtst(spel.dieren.filter(d => !d.dood && !d.tam && gezien(spel, e, d.x, d.z) && !bezet(spel, 'dier', d.id)), 60); if (d) geefJaagklus(spel, d, m.id); }
  if (w.soort === 'akker' || w.soort === 'herder') { const g = spel.gebouwen.find(g => g.id === w.gebouw); if (g) (w.soort === 'akker' ? geefAkkerklus : geefHerderklus)(spel, g, m.id); }
  if (w.soort === 'post') { const g = spel.gebouwen.find(g => g.id === w.gebouw); if (g) geefPostklus(spel, e, g, m.id); }
  if (w.soort === 'zaag') { const g = spel.gebouwen.find(g => g.id === w.gebouw); if (g) geefZaagklus(spel, g, m.id); }
}
const klaarMet = (spel, e, m) => verder(spel, e, m, m.taak?.hierna);
// Who does a job: the given person, else whoever is closest and idle (someone who is good at it may come from further away)
export function kiesPersoon(spel, x, z, { nodig = null, wie = null, vak = null } = {}) {
  if (wie) { const m = spel.mensen.find(p => p.id === wie); if (m && (!nodig || m[nodig]) && !m.vaart && !m.taak?.landt && m.taak?.soort !== 'evac' && eilandBij(m) === eilandVan(x, z)) return m; if (m) return null; }
  let best = null, bd = 1e9;
  for (const m of spel.mensen) {
    if ((nodig && !m[nodig]) || m.vaart || m.taak?.soort === 'aanboord' || m.taak?.landt || m.taak?.soort === 'evac' || eilandBij(m) !== eilandVan(x, z)) continue;
    const d = Math.hypot(m.x - x, m.z - z) + (m.taak && m.taak.soort !== 'loop' ? 50 : 0) - (vak && vakman(m, vak) ? 15 : 0); if (d < bd) { bd = d; best = m; }
  }
  return best;
}
const bezet = (spel, sleutel, waarde) => spel.mensen.some(m => m.taak && m.taak[sleutel] === waarde);
export function geefKapklus(spel, boom, wie = null) {
  if (spel.gekapt.includes(boom.id)) return { fout: 'weg' };
  if (bezet(spel, 'boom', boom.id)) return { fout: 'bezig' };
  const m = kiesPersoon(spel, boom.x, boom.z, { nodig: 'bijl', wie }); if (!m) return { fout: 'bijl' };
  zetTaak(spel, m, { soort: 'kap', boom: boom.id, x: boom.x, z: boom.z, fase: 'heen', slagen: 0, klok: 0 });
  return { persoon: m };
}
export const STEEN_PER_ROTS = 6;
export function geefMijnklus(spel, rots, wie = null) {
  if ((spel.gemijnd[rots.id] || 0) >= STEEN_PER_ROTS) return { fout: 'weg' };
  if (bezet(spel, 'rots', rots.id)) return { fout: 'bezig' };
  const m = kiesPersoon(spel, rots.x, rots.z, { nodig: 'houweel', wie, vak: 'mijn' }); if (!m) return { fout: 'houweel' };
  zetTaak(spel, m, { soort: 'mijn', rots: rots.id, x: rots.x, z: rots.z, fase: 'heen', klok: 0 });
  return { persoon: m };
}
export function geefVisklus(spel, eiland, x, z, wie = null) {
  // a spot on the shore close to where you tapped
  const plek = oeverPlek(eiland, x, z); if (!plek) return { fout: 'plek' };
  const m = kiesPersoon(spel, plek.x, plek.z, { wie, vak: 'vis' }); if (!m) return { fout: 'niemand' };
  zetTaak(spel, m, { soort: 'vis', x: plek.x, z: plek.z, kijkX: plek.zeeX, kijkZ: plek.zeeZ, fase: 'heen', klok: 0, n: 0 });
  return { persoon: m };
}
// Roast raw fish at the campfire, one by one, until there is none left (Bob 21-12)
export function geefRoosterklus(spel, wie = null) {
  const zelf = wie && spel.mensen.find(m => m.id === wie), vuur = spel.gebouwen.find(g => g.type === 'kampvuur' && g.klaar && (!zelf || hier(g, zelf))); if (!vuur) return { fout: 'vuur' };
  if (rauw(spel) < 1 && !spel.mensen.some(m => ['vis', 'jaag'].includes(m.taak?.soort) && m.id !== wie)) return { fout: 'vis' };
  if (!wie && spel.mensen.some(m => m.taak?.soort === 'rooster')) return { fout: 'bezig' };
  const m = kiesPersoon(spel, vuur.x, vuur.z, { wie, vak: 'rooster' }); if (!m) return { fout: 'niemand' };
  const a = Math.atan2(m.z - vuur.z, m.x - vuur.x);
  zetTaak(spel, m, { soort: 'rooster', x: vuur.x + Math.cos(a) * 1.5, z: vuur.z + Math.sin(a) * 1.5, vuurX: vuur.x, vuurZ: vuur.z, fase: 'heen', klok: 0 });
  return { persoon: m };
}
export const VIS_RAAK = 0.55, VIS_RAAK_ALI = 0.85, ROOSTER_S = 6;
export function geefWrakklus(spel, w, wie = null) {
  if (w.weg) return { fout: 'weg' }; if (bezet(spel, 'wrak', w.id)) return { fout: 'bezig' };
  const m = kiesPersoon(spel, w.x, w.z, { wie }); if (!m) return { fout: 'niemand' };
  zetTaak(spel, m, { soort: 'wrak', wrak: w.id, x: w.x, z: w.z, fase: 'heen', klok: 0 });
  return { persoon: m };
}
export function geefHaalklus(spel, kist, wie = null) {
  if (kist.open) return { fout: 'weg' };
  if (bezet(spel, 'kist', kist.id)) return { fout: 'bezig' };
  const m = kiesPersoon(spel, kist.x, kist.z, { wie }); if (!m) return { fout: 'niemand' };
  zetTaak(spel, m, { soort: 'haal', kist: kist.id, x: kist.x, z: kist.z, fase: 'heen', klok: 0 });
  return { persoon: m };
}
export function stuur(spel, id, x, z, i = 0) {
  const m = spel.mensen.find(p => p.id === id); if (!m) return null;
  const a = i * 2.4, r = i ? 0.9 + Math.floor(i / 6) * 0.8 : 0; // a group spreads out a little
  return zetTaak(spel, m, { soort: 'loop', x: x + Math.cos(a) * r, z: z + Math.sin(a) * r });
}
export function geefBouwklus(spel, g, wie = null) {
  if (!inBouw(g)) return { fout: 'klaar' };
  const m = kiesPersoon(spel, g.x, g.z, { wie, vak: 'bouw' }); if (!m) return { fout: 'niemand' };
  zetTaak(spel, m, { soort: 'bouw', gebouw: g.id, x: g.x, z: g.z, fase: 'heen', klok: 0 }); return { persoon: m };
}
// The next step for the town hall or a watchtower: pay, and two people build it. It keeps working in the meantime
export function verbeter(spel, g, wie = []) {
  const fout = magVerbeteren(spel, g); if (fout) return { fout }; const n = stapVan(g) + 1; for (const [k, v] of Object.entries(STAPPEN[g.type][n].kosten)) spel.voorraad[k] -= v; g.verbouw = 0;
  const bouwers = []; for (const id of wie.length ? wie : bouwersVoor(spel, g)) { const r = geefBouwklus(spel, g, id); if (r.persoon) bouwers.push(r.persoon.id); } return { gebouw: g, bouwers };
}
const bouwersVoor = (spel, g) => { const ver = (m) => Math.hypot(m.x - g.x, m.z - g.z) + (m.taak && m.taak.soort !== 'loop' ? 100 : 0) + (m.taak?.soort === 'bouw' ? 200 : 0) - (vakman(m, 'bouw') ? 15 : 0); return spel.mensen.filter(m => !m.vaart && hier(m, g)).sort((a, b) => ver(a) - ver(b)).slice(0, 2).map(m => m.id); };
// Work at an outpost: dig, bring it to the shelter, again. The little boat does the rest
export function geefPostklus(spel, e, g, wie = null) {
  if (g?.type !== 'post' || !g.klaar) return { fout: 'plek' }; const b = bronBij(e, g.x, g.z, 20); if (kampVan(spel, b.id) === 'west') return { fout: 'kamp' };
  if (spel.mensen.filter(m => m.taak?.soort === 'post' && m.taak.gebouw === g.id && m.id !== wie).length >= POST_MENSEN) return { fout: 'bezig' };
  const m = kiesPersoon(spel, g.x, g.z, { wie, vak: b.wat === 'eten' ? 'akker' : 'mijn' }); if (!m) return { fout: 'niemand' };
  const n = spel.mensen.filter(o => o !== m && o.taak?.soort === 'post' && o.taak.gebouw === g.id).length, a = Math.atan2(g.z - b.z, g.x - b.x) + (n ? 0.9 : -0.9);
  zetTaak(spel, m, { soort: 'post', gebouw: g.id, wat: b.wat, x: b.x + Math.cos(a) * 2.2, z: b.z + Math.sin(a) * 2.2, bx: b.x, bz: b.z, fase: 'heen', klok: 0 }); return { persoon: m };
}
export function geefWaterklus(spel, e, wie = null) {
  const b = kaart(e).vondsten.bron, m = kiesPersoon(spel, b.x, b.z, { wie }); if (!m) return { fout: 'niemand' };
  zetTaak(spel, m, { soort: 'water', x: b.x, z: b.z, fase: 'heen', klok: 0 }); return { persoon: m };
}
export function geefErtsklus(spel, e, wie = null) {
  const g = ingang(e), m = kiesPersoon(spel, g.x, g.z, { nodig: 'houweel', wie, vak: 'mijn' }); if (!m) return { fout: 'houweel' };
  zetTaak(spel, m, { soort: 'erts', x: g.x, z: g.z, fase: 'heen', klok: 0 }); return { persoon: m };
}
export function geefVerkenklus(spel, e, x = null, z = null, wie = null) {
  const m = kiesPersoon(spel, x ?? e.strand.kampX, z ?? e.strand.kampZ, { wie, vak: 'verken' }); if (!m) return { fout: 'niemand' };
  const doel = onbekend(spel, e, x ?? m.x, z ?? m.z, spel.mensen.filter(o => o !== m && o.taak?.soort === 'verken').map(o => o.taak)); if (!doel) return { fout: 'alles' };
  zetTaak(spel, m, { soort: 'verken', x: doel.x, z: doel.z, klok: 0 }); return { persoon: m };
}
export function geefJaagklus(spel, dier, wie = null) {
  if (dier.dood || dier.tam) return { fout: 'weg' }; if (bezet(spel, 'dier', dier.id)) return { fout: 'bezig' };
  const m = kiesPersoon(spel, dier.x, dier.z, { wie, vak: 'vis' }); if (!m) return { fout: 'niemand' };
  zetTaak(spel, m, { soort: 'jaag', dier: dier.id, x: dier.x, z: dier.z, fase: 'sluip', klok: 0 }); return { persoon: m };
}
// Search the old ruins: whoever lived here left a garden, and seeds
export function geefZaadklus(spel, e, wie = null) {
  if (spel.zaad) return { fout: 'leeg' }; const v = kaart(e).vondsten.sporen, m = kiesPersoon(spel, v.x, v.z, { wie, vak: 'akker' }); if (!m) return { fout: 'niemand' };
  zetTaak(spel, m, { soort: 'zaad', x: v.x + 1.6, z: v.z + 0.2, fase: 'heen', klok: 0 }); return { persoon: m };
}
// Something washed ashore: who goes there, and what do we do with it?
export function geefStrandklus(spel, keuze, wie = null) {
  const v = spel.strand; if (!v || v.fase !== 'ligt' || !STRAND[v.soort].keuzes.includes(keuze)) return { fout: 'weg' }; if (keuze === 'feest' && !vuurThuis(spel)) return { fout: 'geenvuur' }; if (spel.mensen.some(m => m.taak?.soort === 'strand')) return { fout: 'bezig' };
  const m = kiesPersoon(spel, v.x, v.z, { wie }); if (!m) return { fout: 'niemand' }; zetTaak(spel, m, { soort: 'strand', keuze, x: v.x, z: v.z, fase: 'heen', klok: 0 }); return { persoon: m };
}
// Party! Everybody at home gathers around the fire; a day of good mood afterwards
export function geefFeest(spel, ev) {
  const v = vuurThuis(spel); if (!v) return { fout: 'geenvuur' }; if (spel.feest) return { fout: 'bezig' }; if ((spel.voorraad.rum || 0) < 1) return { fout: 'geld' }; spel.voorraad.rum--; spel.feest = { klok: 0, x: v.x, z: v.z };
  const er = spel.mensen.filter(m => !m.vaart && hier(m, v) && !m.taak?.landt && m.taak?.soort !== 'aanboord'); er.forEach((m, i) => zetTaak(spel, m, { soort: 'feest', plek: i / er.length * 6.2832 })); ev.push({ t: 'feest', x: v.x, z: v.z }); return { ok: true };
}
function stapFeest(spel, dt, ev) {
  for (const m of spel.mensen) m.vrolijk = vrolijk(spel); const f = spel.feest; if (!f) return; f.klok += dt; if (f.klok < FEEST_S && spel.stam.over?.fase !== 'land') return;
  spel.feest = null; spel.vrolijk = nu(spel) + 14; ev.push({ t: 'feestKlaar' });
}
// Dig where the map from the bottle has its cross
export function geefKruisklus(spel, wie = null) { const p = spel.kruis; if (!p) return { fout: 'leeg' }; const m = kiesPersoon(spel, p.x, p.z, { wie, vak: 'mijn' }); if (!m) return { fout: 'niemand' }; zetTaak(spel, m, { soort: 'schat', kruis: true, x: p.x + 0.9, z: p.z + 0.6, sx: p.x, sz: p.z, fase: 'heen', klok: 0 }); return { persoon: m }; }
// The treasure on one of the small islands: dig it up. There is a sail in it
export function geefSchatklus(spel, e, wie = null) {
  if (spel.schat) return { fout: 'leeg' }; const p = plekken(e).schat, m = kiesPersoon(spel, p.x, p.z, { wie, vak: 'mijn' }); if (!m) return { fout: 'niemand' };
  zetTaak(spel, m, { soort: 'schat', x: p.x + 0.9, z: p.z + 0.6, sx: p.x, sz: p.z, fase: 'heen', klok: 0 }); return { persoon: m };
}
export function geefAkkerklus(spel, g, wie = null) {
  if (g?.type !== 'akker' || !g.klaar) return { fout: 'plek' };
  const m = kiesPersoon(spel, g.x, g.z, { wie, vak: 'akker' }); if (!m) return { fout: 'niemand' };
  zetTaak(spel, m, { soort: 'akker', gebouw: g.id, x: g.x, z: g.z, fase: 'kijk', klok: 0 }); return { persoon: m };
}
export const inHok = (spel, g) => spel.dieren.filter(d => d.tam === g.id);
export const vrijHok = (spel) => spel.gebouwen.find(g => g.type === 'hok' && g.klaar && inHok(spel, g).length + spel.mensen.filter(m => m.taak?.soort === 'tem' && m.taak.hok === g.id).length < HOK_MAX);
export function geefTemklus(spel, d, wie = null) {
  const g = vrijHok(spel); if (!g) return { fout: 'hok' }; if (d.soort !== 'hert' || d.dood || d.tam) return { fout: 'weg' }; if (bezet(spel, 'dier', d.id)) return { fout: 'bezig' };
  if ((spel.voorraad.eten || 0) < TEM_ETEN) return { fout: 'eten' };
  const m = kiesPersoon(spel, d.x, d.z, { wie, vak: 'herder' }); if (!m) return { fout: 'niemand' };
  spel.voorraad.eten -= TEM_ETEN; zetTaak(spel, m, { soort: 'tem', dier: d.id, hok: g.id, x: d.x, z: d.z, fase: 'sluip', klok: 0 }); return { persoon: m };
}
export function geefHerderklus(spel, g, wie = null) {
  if (g?.type !== 'hok' || !g.klaar) return { fout: 'plek' }; const bezig = spel.mensen.find(m => m.taak?.soort === 'herder' && m.taak.gebouw === g.id && m.id !== wie); if (bezig) return { fout: 'bezig' };
  const m = kiesPersoon(spel, g.x, g.z, { wie, vak: 'herder' }); if (!m) return { fout: 'niemand' };
  zetTaak(spel, m, { soort: 'herder', gebouw: g.id, x: g.x, z: g.z + 3.7, fase: 'kijk', klok: 0 }); return { persoon: m };
}
// The boat, the villages, and chasing thieves
export const geefVaarklus = (spel, e, naar, ids) => vaar(spel, e, naar, ids, zetTaak);
export function geefBezoekklus(spel, e, id, wie = null) {
  const p = dorp(e, id).plein, m = kiesPersoon(spel, p.x, p.z, { wie }); if (!m) return { fout: 'niemand' };
  zetTaak(spel, m, { soort: 'bezoek', stam: id, x: p.x, z: p.z }); return { persoon: m };
}
const dichtsteRover = (spel, m, max) => { let b = null, bd = max; for (const r of spel.stam.over?.rovers || []) if (!['weg', 'bang'].includes(r.fase) && !bezet(spel, 'rover', r.id)) { const d = Math.hypot(r.x - m.x, r.z - m.z); if (d < bd) { bd = d; b = r; } } return b; };
export function geefVerjaagklus(spel, r, wie = null) {
  const m = kiesPersoon(spel, r.x, r.z, { wie }); if (!m) return { fout: 'niemand' }; zetTaak(spel, m, { soort: 'verjaag', rover: r.id, x: r.x, z: r.z, klok: 0 }); return { persoon: m };
}
export function geefZaagklus(spel, g, wie = null) {
  if (g?.type !== 'zagerij' || !g.klaar) return { fout: 'plek' };
  if (spel.mensen.filter(m => m.taak?.soort === 'zaag' && m.taak.gebouw === g.id && m.id !== wie).length >= 2) return { fout: 'bezig' }; // two saws
  const m = kiesPersoon(spel, g.x, g.z, { wie, vak: 'zaag' }); if (!m) return { fout: 'niemand' };
  if (m.taak?.soort === 'zaag' && m.taak.gebouw === g.id) return { persoon: m };
  zetTaak(spel, m, { soort: 'zaag', gebouw: g.id, x: g.x, z: g.z, fase: 'heen', klok: 0 }); return { persoon: m };
}
// Order a tool at the workbench: paid straight away, made one by one
export function magMaken(spel, wat) {
  if (!kanBetalen(spel, GEREEDSCHAP[wat].kosten)) return 'geld';
  const besteld = spel.gebouwen.reduce((t, g) => t + (g.rij || []).filter(r => r === wat).length, 0);
  const van = GEREEDSCHAP[wat].van; if (van && !spel.mensen.some(m => m[van])) return van;
  return spel.mensen.filter(m => volwassen(m) && !m[wat] && (!van || m[van])).length <= besteld ? 'genoeg' : null;
}
export function maakGereedschap(spel, g, wat, wie = null) {
  const fout = magMaken(spel, wat); if (fout) return { fout };
  for (const [k, v] of Object.entries(GEREEDSCHAP[wat].kosten)) spel.voorraad[k] -= v;
  (g.rij ||= []).push(wat); return geefMaakklus(spel, g, wie);
}
export function geefMaakklus(spel, g, wie = null) {
  const bezig = spel.mensen.find(m => m.taak?.soort === 'maak' && m.taak.gebouw === g.id); if (bezig) return { persoon: bezig };
  const m = kiesPersoon(spel, g.x, g.z, { wie, vak: 'bouw' }); if (!m) return { fout: 'niemand' };
  zetTaak(spel, m, { soort: 'maak', gebouw: g.id, x: g.x, z: g.z, fase: 'heen', klok: 0 }); return { persoon: m };
}
// Place a building: pay from the stockpile, two people go and build
export function magBouwen(spel, eiland, type, x, z) {
  const d = GEBOUWEN[type]; if (!d) return 'soort';
  if (type === 'kampvuur' && spel.gebouwen.some(g => g.type === 'kampvuur' && eilandBij(g) === eilandVan(x, z))) return 'aantal';
  if ((type === 'werf' || type === 'dorpshuis') && spel.gebouwen.some(g => g.type === type)) return 'aantal';
  if (d.kompas && !spel.kompas) return 'kompas';
  if (d.kust && (eilandVan(x, z) !== 'thuis' || !zeeRichting(eiland, x, z))) return 'kust';
  if (d.nodig && !heeftKlaar(spel, d.nodig)) return 'nodig';
  if (d.niveau > niveau(spel)) return 'niveau';
  if (type === 'dorpshuis' && eilandVan(x, z) !== 'thuis') return 'plek';
  if (d.bron) { const b = bronBij(eiland, x, z); if (!b) return 'bron'; if (postOp(spel, b.id)) return 'aantal'; if (kampVan(spel, b.id) === 'west') return 'kamp'; }
  if (d.zaad && !spel.zaad) return 'zaad';
  if (d.vlak) { const [a, b] = d.vlak, h = [[-a, -b], [a, -b], [-a, b], [a, b], [0, 0]].map(([p, q]) => eiland.hoogte(x + p, z + q)); if (Math.max(...h) - Math.min(...h) > 1.3) return 'schuin'; } // fields and pens need level ground
  if (!vrijePlek(eiland, x, z, d.straal)) return 'plek';
  // big buildings do not fit between standing trees or rocks: clear the spot first
  const in_ = (o) => Math.hypot(o.x - x, o.z - z) < d.straal + 0.2;
  if (eiland.planten.bomen.some(b => in_(b) && !spel.gekapt.includes(b.id)) || eiland.rotsen.some(r => in_(r) && (spel.gemijnd[r.id] || 0) < STEEN_PER_ROTS)) return 'bos';
  if (spel.gebouwen.some(g => Math.hypot(g.x - x, g.z - z) < g.straal + d.straal + 0.4)) return 'plek';
  for (const id of Object.keys(kaart(eiland).dorpen)) { const v = kaart(eiland).dorpen[id]; if (Math.hypot(v.x - x, v.z - z) < 14 + d.straal) return 'plek'; }
  if (Object.values(kaart(eiland).vondsten).some(v => v.id && Math.hypot(v.x - x, v.z - z) < v.straal + d.straal + 1)) return 'plek';
  if (Object.values(kaart(eiland).bronnen).some(b => Math.hypot(b.x - x, b.z - z) < 3.4 + d.straal)) return 'plek';
  if (spel.kisten.some(k => !k.open && Math.hypot(k.x - x, k.z - z) < d.straal + 1)) return 'plek';
  if (!gezien(spel, eiland, x, z)) return 'mist';
  if (!kanBetalen(spel, d.kosten)) return 'geld';
  return null;
}
export function bouw(spel, eiland, type, x, z, wie = []) {
  const fout = magBouwen(spel, eiland, type, x, z); if (fout) return { fout };
  const d = GEBOUWEN[type]; for (const [k, v] of Object.entries(d.kosten)) spel.voorraad[k] -= v;
  const g = { id: type + '_' + spel.gebouwen.length + '_' + Math.round(x * 10), type, x, z, straal: d.straal, voortgang: 0, klaar: false, draai: 0 };
  if (d.kust) { const w = zeeRichting(eiland, x, z); g.draai = w.h; g.zee = { x: w.x, z: w.z }; }
  spel.gebouwen.push(g);
  // two people: idle ones first, otherwise the closest workers (they go back to their work afterwards)
  const ver = (m) => Math.hypot(m.x - x, m.z - z) + (m.taak && m.taak.soort !== 'loop' ? 100 : 0) + (m.taak?.soort === 'bouw' ? 200 : 0) - (vakman(m, 'bouw') ? 15 : 0);
  const bouwers = [], kandidaten = wie.length ? wie : spel.mensen.filter(m => !m.vaart && hier(m, g)).sort((a, b) => ver(a) - ver(b)).slice(0, 2).map(m => m.id);
  for (const id of kandidaten) { const r = geefBouwklus(spel, g, id); if (r.persoon) bouwers.push(r.persoon.id); }
  return { gebouw: g, bouwers };
}

// ---------- time passes ----------
// stap(spel, eiland, dt) → events for graphics and sound
const LISA = 'lisa';
function verwond(spel, m, ev) { // hurt: walk to the nurse by itself, and back to work afterwards
  m.gewond = true; ev.push({ t: 'gewond', id: m.id }); if (m.id !== LISA) zetTaak(spel, m, { soort: 'verzorg', klok: 0 });
}
function stapZicht(spel, e, ev) {
  const v = kaart(e).vondsten, r = spel.kompas ? KOMPAS : 1;
  for (const m of spel.mensen) if (!m.binnen && !m.vaart && zie(spel, e, m.x, m.z, (vakman(m, 'verken') ? ZICHT_MEI : ZICHT) * r)) {
    ev.push({ t: 'zicht' });
    for (const id of ['bron', 'mijn', 'wrak', 'sporen']) if (!spel.gevonden[id] && gezien(spel, e, v[id].x, v[id].z)) { spel.gevonden[id] = spel.dag; ev.push({ t: 'gevonden', wat: id, id: m.id, x: v[id].x, z: v[id].z }); }
    for (const b of Object.values(kaart(e).bronnen)) if (!spel.gevonden[b.id + '_bron'] && gezien(spel, e, b.x, b.z)) { spel.gevonden[b.id + '_bron'] = spel.dag; ev.push({ t: 'gevonden', wat: b.wat, id: m.id, x: b.x, z: b.z }); }
    if (!spel.gevonden.herten) { const d = spel.dieren.find(d => !d.dood && gezien(spel, e, d.x, d.z)); if (d) { spel.gevonden.herten = spel.dag; ev.push({ t: 'gevonden', wat: 'herten', id: m.id, x: d.x, z: d.z }); } }
  }
}
function stapAkkers(spel, dt) {
  for (const g of spel.gebouwen) if (g.klaar && g.type === 'akker' && g.gewas && g.gewas.nat && g.gewas.groei < 1) { const w = g.gewas, v = w.groei; w.groei = Math.min(1, v + dt / GROEI_S); if (v < 0.5 && w.groei >= 0.5) { w.groei = 0.5; w.nat = false; } } // halfway it needs water again
}
export const akkerWerk = (spel, g) => !g.gewas ? 'zaai' : g.gewas.groei >= 1 ? 'oogst' : !g.gewas.nat ? 'giet' : null;
function stapDieren(spel, e, dt) {
  for (const d of spel.dieren) {
    if (d.dood) continue; d.klok -= dt;
    if (d.tam) { // lives in the pen
      const g = spel.gebouwen.find(g => g.id === d.tam); if (!g) { delete d.tam; continue; }
      const melker = d.melk && !(d.jong < 1) && spel.mensen.find(m => m.taak?.soort === 'herder' && m.taak.gebouw === g.id && m.taak.fase === 'melk' && m.taak.dier === d.id);
      if (melker) { d.doelX = g.x + 0.9; d.doelZ = g.z + 1.9; d.actie = 'loopt'; d.klok = 1; } else if (d.klok <= 0) { const k = kans(spel); d.actie = k < 0.6 ? 'graast' : k < 0.75 ? 'kijkt' : 'loopt'; d.klok = 3 + kans(spel) * 5; d.doelX = g.x + (kans(spel) - 0.5) * 6; d.doelZ = g.z + (kans(spel) - 0.5) * 3.4; }
      if (d.actie === 'loopt') { const dx = d.doelX - d.x, dz = d.doelZ - d.z, l = Math.hypot(dx, dz), v = Math.min(l, 1.3 * dt); if (l < 0.15) d.actie = 'graast'; else { d.x += dx / l * v; d.z += dz / l * v; d.kijk = Math.atan2(dx, dz); } }
      continue;
    }
    if (d.volgt) { // walks behind whoever feeds it
      const m = spel.mensen.find(m => m.id === d.volgt); if (m?.taak?.soort !== 'tem' || m.taak.dier !== d.id) { delete d.volgt; d.thuisX = d.x; d.thuisZ = d.z; d.klok = 0; continue; }
      if (Math.hypot(m.x - d.x, m.z - d.z) > 1.9) { loopNaar(d, m.x, m.z, 1.9, dt); d.actie = 'loopt'; } else d.actie = 'kijkt'; continue;
    }
    if (d.klok <= 0) { // graze, look up, or wander a bit around the meadow
      const k = kans(spel); if (d.actie === 'vlucht' || k < 0.45) { d.actie = 'graast'; d.klok = 4 + kans(spel) * 6; } else if (k < 0.6) { d.actie = 'kijkt'; d.klok = 2 + kans(spel) * 2; }
      else { // a free spot they can walk to in a straight line; a few tries, so a house on the meadow does not pin them down
        d.actie = 'graast'; d.klok = 1; for (let i = 0; i < 8 && d.actie !== 'loopt'; i++) { const a = kans(spel) * 6.28, r = 2 + kans(spel) * 7, x = d.thuisX + Math.cos(a) * r, z = d.thuisZ + Math.sin(a) * r; if (e.land(x, z) && !inIets(x, z, MARGE_DIER) && lijnVrij(e, d.x, d.z, x, z, MARGE_DIER)) Object.assign(d, { doelX: x, doelZ: z, actie: 'loopt', klok: 8 }); }
      }
      if (inIets(d.x, d.z, 0.7)) { const p = vrijDoel({ x: d.thuisX, z: d.thuisZ + 9 }, d.x, d.z, 1.4); d.doelX = p.x; d.doelZ = p.z; d.actie = 'loopt'; d.klok = 4; } // somebody built a house on top of it
    }
    const snel = d.actie === 'vlucht' ? 6.5 : d.actie === 'loopt' ? 1.1 : 0; if (!snel) continue;
    const dx = d.doelX - d.x, dz = d.doelZ - d.z, l = Math.hypot(dx, dz); if (l < 0.4) { d.klok = 0; continue; }
    const { x: nx, z: nz } = zetStap(d, d.doelX, d.doelZ, snel * dt, MARGE_DIER), weg = Math.hypot(nx - d.x, nz - d.z); if (!e.land(nx, nz) || (weg < snel * dt * 0.2 && d.actie === 'loopt')) { d.klok = 0; continue; } if (weg > 0.001) d.kijk = Math.atan2(nx - d.x, nz - d.z); d.x = nx; d.z = nz;
  }
}
let grond = null, telZicht = 0;
export function stap(spel, eiland, dt) {
  const ev = [];
  werkBij(spel, eiland); grond = eiland; zetHindernissen(spel, eiland, opslag(spel), STEEN_PER_ROTS);
  if (telZicht++ % 6 === 0) stapZicht(spel, eiland, ev);
  stapDieren(spel, eiland, dt); stapAkkers(spel, dt);
  if (spel.voorraad.hamer) { delete spel.voorraad.hamer; geefGereedschap(spel, 'hamer'); } // older saves kept the hammer in the stockpile
  spel.uur += dt / UUR_S;
  if (spel.uur >= AVOND || spel.uur < OCHTEND) { if (spel.uur >= AVOND) spel.dag++; spel.uur = OCHTEND; spel.maal = 0; verdeelBedden(spel); for (const m of spel.mensen) m.gewond = false;
    { const d = spel.dieren?.find(d => d.dood && !d.tam); if (d) Object.assign(d, { dood: false, x: d.thuisX, z: d.thuisZ, klok: 0, actie: 'graast' }); } // a new deer joins the herd
    for (const g of spel.gebouwen) if (g.klaar && g.type === 'akker' && g.gewas && g.gewas.nat && g.gewas.groei < 1) g.gewas.groei = Math.min(g.gewas.groei < 0.5 ? 0.5 : 1, g.gewas.groei + 0.2); // it grows at night too
    for (const g of spel.gebouwen) if (g.klaar && g.type === 'hok') {
      const l = inHok(spel, g); for (const d of l) { if (d.jong < 1) d.jong = Math.min(1, d.jong + 0.5); d.melk = true; }
      if (l.filter(d => !(d.jong < 1)).length >= 2 && l.length < HOK_MAX && kans(spel) < 0.6) { spel.dieren.push({ id: 'j' + spel.dag + g.id, soort: 'hert', tam: g.id, jong: 0, melk: false, thuisX: g.x, thuisZ: g.z, x: g.x + 1, z: g.z, kijk: 0, klok: 0, actie: 'kijkt' }); ev.push({ t: 'geboren', x: g.x, z: g.z }); }
    }
    planOverval(spel); { const k = eiland.eilanden && spoelAan(spel, eiland); if (k) ev.push({ t: 'zeekist', id: k.zee, x: k.x, z: k.z }); } ev.push({ t: 'nacht', dag: spel.dag }); }
  stapEten(spel, dt, ev); stapPosten(spel, eiland, dt, ev); if (eiland.eilanden) stapStrand(spel, eiland, dt, ev); stapFeest(spel, dt, ev);
  stapBoot(spel, eiland, dt, ev); if (eiland.eilanden) { stapLanding(spel, eiland, dt, ev, loopNaar); stapOverval(spel, eiland, dt, ev, loopNaar, opslag); if (telZicht % 20 === 0) stapGasten(spel, eiland, ev); }
  if (spel.stam.over?.fase === 'land') for (const m of spel.mensen) if ((!m.taak || (spel.stam.over.naar && m.taak.soort === 'post')) && !m.vaart && !m.gewond && volwassen(m)) { const r = dichtsteRover(spel, m, 14); if (r) geefVerjaagklus(spel, r, m.id); } // whoever is idle nearby helps at once
  // tools ordered but nobody at the bench: someone without work picks it up
  for (const g of spel.gebouwen) if (g.klaar && g.rij?.length && !spel.mensen.some(m => m.taak?.soort === 'maak' && m.taak.gebouw === g.id)) { const vrij = spel.mensen.find(m => !m.taak && !m.vaart && hier(m, g)); if (vrij) geefMaakklus(spel, g, vrij.id); }
  // a building site where nobody works any more: someone without work goes on with it
  for (const g of spel.gebouwen) if (inBouw(g) && !spel.mensen.some(m => m.taak?.soort === 'bouw' && m.taak.gebouw === g.id)) { const vrij = spel.mensen.find(m => !m.taak && !m.vaart && hier(m, g)); if (vrij) geefBouwklus(spel, g, vrij.id); }
  const henk = spel.mensen.find(m => m.id === 'henk');
  for (const m of spel.mensen) stapPersoon(spel, eiland, m, dt * tempo(m) * (m !== henk && henk && Math.hypot(m.x - henk.x, m.z - henk.z) < HENK_STRAAL ? HENK_SNEL : 1), ev);
  duwUitElkaar([...spel.mensen.filter(m => !m.binnen && !m.vaart && (m.actie === 'staat' || m.actie === 'loopt' || m.actie === 'draagt')), ...spel.dieren.filter(d => !d.dood && !d.tam)], dt);
  return ev;
}
function loopNaar(m, x, z, snel, dt) {
  ({ x, z } = vrijDoel(m, x, z)); // a target inside something solid: stand next to it
  const l = Math.hypot(x - m.x, z - m.z);
  if (l < 0.25) { delete m.pad; delete m.padNaar; delete m.padTijd; klaarMetLopen(m); return true; }
  // plan a route around everything; again when something was built, or the target moved
  const sleutel = Math.round(x * 2) + ',' + Math.round(z * 2) + ',' + padVersie();
  if (m.padNaar !== sleutel && !(m.pad && m.padTijd > 0)) { m.padNaar = sleutel; m.padTijd = 0.4; m.pad = l < 0.6 || lijnVrij(grond, m.x, m.z, x, z, MARGE, m) ? null : planRoute(grond, m.x, m.z, x, z, m); }
  m.padTijd -= dt; kijkKlem(m, dt);
  while (m.pad?.length > 1 && Math.hypot(m.pad[0].x - m.x, m.pad[0].z - m.z) < 0.3) m.pad.shift();
  const px = m.pad?.length > 1 ? m.pad[0].x : x, pz = m.pad?.length > 1 ? m.pad[0].z : z;
  const n = zetStap(m, px, pz, snel * dt); if (Math.hypot(n.x - m.x, n.z - m.z) > 0.001) m.kijk = Math.atan2(n.x - m.x, n.z - m.z); m.x = n.x; m.z = n.z; return false;
}
function pakUit(spel, kist, m, ev) {
  for (const [k, v] of Object.entries(kist.inhoud)) {
    if (k === 'kompas') spel.kompas = true;
    else if (k === 'hamer') geefGereedschap(spel, 'hamer');
    else if (k === 'bijl' || k === 'houweel') { // a tool: whoever had none gets it (the mechanic first for the pickaxe)
      const vrij = spel.mensen.filter(p => !p[k] && !persoon(p.id).kind);
      const zonder = (k === 'houweel' && vrij.find(p => vakman(p, 'mijn'))) || vrij.find(p => !p.bijl && !p.houweel) || vrij[0];
      if (zonder) zonder[k] = true; else spel.gereedschap[k] = (spel.gereedschap[k] || 0) + v;
    } else spel.voorraad[k] = (spel.voorraad[k] || 0) + v;
  }
  ev.push({ t: 'uitgepakt', kist: kist.id, inhoud: kist.inhoud, id: m.id });
}
function bergOp(spel, pak, m, ev) { for (const [k, v] of Object.entries(pak)) spel.voorraad[k] = (spel.voorraad[k] || 0) + v; ev.push({ t: 'gebracht', id: m.id, pak, wat: Object.keys(pak)[0] }); }
function leverMee(spel, m, ev) { // what they still had with them
  for (const l of m.mee || []) { if (l.kist) pakUit(spel, spel.kisten.find(k => k.id === l.kist), m, ev); else bergOp(spel, l.pak || { [l.wat]: l.n }, m, ev); }
  delete m.mee;
}
function breng(spel, m, dt, ev, pak) { // walk to the store and drop it there
  const o = leverPlek(spel, m, Object.keys(pak)[0]);
  if (loopNaar(m, o.x, o.z, DRAAG, dt)) { m.draagt = null; leer(spel, m, m.taak.soort, ev); m.taak = null; bergOp(spel, pak, m, ev); leverMee(spel, m, ev); return true; }
  m.actie = 'draagt'; return false;
}
function stapPersoon(spel, e, m, dt, ev) {
  const t = m.taak; m.actie = 'staat'; m.binnen = false; if (m.vaart) { m.actie = 'zit'; return; }
  if (!t) { if (m.mee?.length) m.taak = { soort: 'lever' }; return; }
  if (t.soort === 'lever') { const o = opslagVan(spel, m); if (loopNaar(m, o.x + 1.6, o.z - 1.9, LOOP, dt)) { leverMee(spel, m, ev); m.taak = null; } else m.actie = 'loopt'; return; }
  if (t.landt) { m.staatVast = false; if (!loopNaar(m, t.x, t.z, t.soort === 'vlucht' ? 3.6 : SLUIP, dt)) m.actie = t.soort === 'vlucht' ? 'rent' : 'loopt'; return; } // landing at a camp, see landen.js
  if (t.soort === 'evac') { if (!loopNaar(m, t.x, t.z, 2.8, dt)) m.actie = 'rent'; return; }
  if (t.soort === 'loop') { if (loopNaar(m, t.x, t.z, LOOP, dt)) { m.taak = null; ev.push({ t: 'aangekomen', id: m.id }); } else m.actie = 'loopt'; return; }
  // stand next to the target
  const naast = (afstand) => { if (t.px === undefined) { const a = Math.atan2(m.z - t.z, m.x - t.x); t.px = t.x + Math.cos(a) * afstand; t.pz = t.z + Math.sin(a) * afstand; } return loopNaar(m, t.px, t.pz, LOOP, dt); };
  if (t.soort === 'verken') {
    if (gezien(spel, e, t.x, t.z) || t.klok > 160) { m.taak = null; if (geefVerkenklus(spel, e, null, null, m.id).fout) ev.push({ t: 'allesgezien', id: m.id }); return; }
    t.klok += dt; loopNaar(m, t.x, t.z, LOOP * 0.7, dt); m.actie = 'loopt'; return; // carefully
  }
  if (t.soort === 'verzorg') {
    const lisa = spel.mensen.find(p => p.id === LISA && !p.vaart && hier(p, m)), verband = (spel.voorraad.verband || 0) > 0; if (!m.gewond) { klaarMet(spel, e, m); return; }
    if (!verband && lisa && Math.hypot(lisa.x - m.x, lisa.z - m.z) > 1.4) { loopNaar(m, lisa.x, lisa.z, LOOP, dt); m.actie = 'loopt'; return; }
    if (!verband && !lisa) { klaarMet(spel, e, m); return; } // nobody here who can help: it heals overnight
    m.actie = 'zit'; t.klok += dt / 0.6; if (t.klok > VERZORG_S) { if (verband) spel.voorraad.verband--; m.gewond = false; ev.push({ t: 'genezen', id: m.id }); klaarMet(spel, e, m); }
    return;
  }
  if (t.soort === 'aanboord') { if (loopNaar(m, t.x, t.z, LOOP * 1.2, dt) || Math.hypot(m.x - t.x, m.z - t.z) < 1.6) { m.vaart = true; m.taak = null; m.x = spel.boot.x; m.z = spel.boot.z; ev.push({ t: 'instap', id: m.id }); } else m.actie = 'loopt'; return; }
  if (t.soort === 'bezoek') { if (loopNaar(m, t.x, t.z, LOOP, dt)) { m.taak = null; m.kijk = Math.PI; ev.push({ t: 'bezoek', stam: t.stam, id: m.id }); } else m.actie = 'loopt'; return; }
  if (t.soort === 'verjaag') {
    const q = spel.stam.over?.rovers.find(q => q.id === t.rover); if (!q || q.fase === 'weg' || q.fase === 'bang') { const n = dichtsteRover(spel, m, 40); if (n) { t.rover = n.id; t.klok = 0; return; } klaarMet(spel, e, m); return; }
    if (Math.hypot(q.x - m.x, q.z - m.z) > 1.5) { loopNaar(m, q.x, q.z, LOOP * 1.45, dt); m.actie = 'rent'; t.klok = 0; return; }
    m.kijk = Math.atan2(q.x - m.x, q.z - m.z); m.actie = 'vecht'; q.kijk = m.kijk + Math.PI; q.klok -= dt; t.klok += dt; if (t.klok < 1) return;
    jaagWeg(spel, q, ev); if (kans(spel) < (m.bijl || m.hamer ? 0.1 : 0.25)) verwond(spel, m, ev); return;
  }
  if (t.soort === 'feest') { // circle around the fire, then cheer, then circle again
    const f = spel.feest; if (!f) { klaarMet(spel, e, m); return; } const rond = f.klok % 13 < 8; if (rond) t.plek += dt * 0.42; const x = f.x + Math.cos(t.plek) * 3, z = f.z + Math.sin(t.plek) * 3;
    if (Math.hypot(x - m.x, z - m.z) > 1.6) { loopNaar(m, x, z, 3, dt); m.actie = 'rent'; return; } const n = zetStap(m, x, z, 2.2 * dt, 0.15); m.x = n.x; m.z = n.z; m.kijk = rond ? Math.atan2(-Math.sin(t.plek), Math.cos(t.plek)) : Math.atan2(f.x - m.x, f.z - m.z); m.actie = rond ? 'danst' : 'juicht'; return;
  }
  if (t.soort === 'strand') {
    const v = spel.strand, k = t.keuze;
    if (t.fase === 'heen') { if (!v || v.fase !== 'ligt') { klaarMet(spel, e, m); return; } if (Math.hypot(v.x - m.x, v.z - m.z) < 1.3 || loopNaar(m, v.x, v.z - 0.9, LOOP, dt)) { t.fase = 'pak'; t.klok = 0; ev.push({ t: 'strandBegin', id: m.id, keuze: k }); } else m.actie = 'loopt'; return; }
    if (t.fase === 'pak') {
      if (!v) { klaarMet(spel, e, m); return; } m.kijk = Math.atan2(v.x - m.x, v.z - m.z); m.actie = k === 'help' ? 'duwt' : 'pakt'; t.klok += dt; if (t.klok < { help: 3.5, lees: 2.2, kook: 2.5 }[k] || t.klok < 1.4) return;
      if (k === 'help') { v.fase = 'weg'; v.klok = 0; spel.geluk = nu(spel) + 28; ev.push({ t: 'geholpen', id: m.id, x: v.x, z: v.z }); klaarMet(spel, e, m); return; }
      strandKlaar(spel);
      if (k === 'open') { const pak = openKist(spel); bergOp(spel, pak, m, ev); ev.push({ t: 'opgegraven', id: m.id, pak, x: v.x, z: v.z }); klaarMet(spel, e, m); return; }
      if (k === 'lees') { const p = zetKruis(spel, e); ev.push(p ? { t: 'kruis', id: m.id, ...p } : { t: 'leeg' }); klaarMet(spel, e, m); return; }
      if (k === 'vang') { let d = 0.5; while (d < 9 && e.hoogte(v.x, v.z + d) > ZEE - 0.3) d += 0.25; Object.assign(t, { fase: 'zee', x: v.x, z: v.z + d }); m.draagt = 'net'; return; }
      m.draagt = k === 'kook' ? 'vlees' : 'rum'; t.pak = k === 'kook' ? { eten: KOOK } : { rum: 1 }; t.fase = 'terug'; return;
    }
    if (t.fase === 'zee') { if (loopNaar(m, t.x, t.z, LOOP * 0.7, dt)) { t.fase = 'vang'; t.klok = 0; m.kijk = 0; m.draagt = null; ev.push({ t: 'netUit', id: m.id, x: t.x, z: t.z + 2.6 }); } else m.actie = 'draagt'; return; }
    if (t.fase === 'vang') { m.kijk = 0; m.actie = t.klok < 0.8 ? 'gooit' : 'loert'; t.klok += dt; if (t.klok > 6) { t.pak = { vis: NET_VIS }; m.draagt = 'vis'; t.fase = 'terug'; ev.push({ t: 'netBinnen', x: t.x, z: t.z + 1.5 }); } return; }
    const vuur = k === 'feest' && vuurThuis(spel); if (vuur) { if (!loopNaar(m, vuur.x + 1.7, vuur.z + 0.8, DRAAG, dt)) { m.actie = 'draagt'; return; } m.draagt = null; spel.voorraad.rum = (spel.voorraad.rum || 0) + 1; t.pak = null; const h = t.hierna; m.taak = null; geefFeest(spel, ev); if (m.taak?.soort === 'feest') m.taak.hierna = h; return; }
    const h = t.hierna; if (breng(spel, m, dt, ev, t.pak)) verder(spel, e, m, h); return;
  }
  if (t.soort === 'schat') {
    if (t.fase === 'heen') { if (loopNaar(m, t.x, t.z, LOOP, dt)) { t.fase = 'graaf'; t.klok = 0; t.tik = 0; } else m.actie = 'loopt'; return; }
    m.kijk = Math.atan2(t.sx - m.x, t.sz - m.z); m.actie = 'schoffelt'; t.klok += dt * snelheid(m, 'mijn'); t.tik += dt; if (t.tik > 1.4) { t.tik = 0; ev.push({ t: 'graaft', wat: 'klei', id: m.id, x: t.sx, z: t.sz }); }
    if (t.klok > 10 && t.kruis) { if (spel.kruis) { spel.kruis = null; const pak = openKruis(spel); for (const [k, v] of Object.entries(pak)) spel.voorraad[k] = (spel.voorraad[k] || 0) + v; ev.push({ t: 'opgegraven', id: m.id, pak, x: t.sx, z: t.sz }); } klaarMet(spel, e, m); return; }
    if (t.klok > 10) { if (!spel.schat) { spel.schat = true; spel.zeil = true; for (const [k, v] of Object.entries(SCHAT)) spel.voorraad[k] = (spel.voorraad[k] || 0) + v; ev.push({ t: 'schat', id: m.id, x: t.sx, z: t.sz }); } klaarMet(spel, e, m); } return;
  }
  if (t.soort === 'zaad') {
    if (t.fase === 'heen') { if (loopNaar(m, t.x, t.z, LOOP, dt)) { t.fase = 'zoek'; t.klok = 0; } else m.actie = 'loopt'; return; }
    m.actie = 'pakt'; t.klok += dt; if (t.klok > 3) { if (!spel.zaad) { spel.zaad = true; ev.push({ t: 'zaad', id: m.id }); } klaarMet(spel, e, m); } return;
  }
  if (t.soort === 'akker') { // one farmer looks after all fields: sow, water, harvest
    if (t.fase === 'terug') { if (breng(spel, m, dt, ev, { eten: OOGST })) { leer(spel, m, 'akker', ev); m.taak = t; t.fase = 'kijk'; } return; }
    const velden = spel.gebouwen.filter(g => g.type === 'akker' && g.klaar); if (!velden.length) { m.taak = null; return; }
    if (t.fase === 'kijk') {
      const kan = (g) => { const w = akkerWerk(spel, g); return w && (w === 'oogst' || (spel.voorraad.water || 0) >= AKKER_WATER + WATER_REST) && !spel.mensen.some(p => p !== m && p.taak?.soort === 'akker' && p.taak.gebouw === g.id && p.taak.fase !== 'kijk'); };
      const g = velden.filter(kan).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z))[0];
      if (!g) { const w = velden.find(g => g.id === t.gebouw) || velden[0]; if (Math.hypot(m.x - w.x, m.z - w.z) > 5) { loopNaar(m, w.x, w.z + 3, LOOP, dt); m.actie = 'loopt'; } else m.actie = 'staat'; return; }
      Object.assign(t, { gebouw: g.id, x: g.x, z: g.z, werk: akkerWerk(spel, g), rij: 0, fase: 'heen', klok: 0 }); return;
    }
    const g = velden.find(g => g.id === t.gebouw); if (!g || akkerWerk(spel, g) !== t.werk) { t.fase = 'kijk'; return; }
    // along the four rows, there and back
    const kant = t.rij % 2 ? 1 : -1, px = g.x + kant * 2, pz = g.z - 1.4 + Math.floor(t.rij / 2) * 0.95;
    if (t.fase === 'heen') { if (loopNaar(m, px, pz, LOOP * (t.rij ? 0.55 : 1), dt)) { t.fase = 'werk'; t.klok = 0; ev.push({ t: 'akker', werk: t.werk, id: m.id, x: m.x, z: m.z }); } else m.actie = 'loopt'; return; }
    m.actie = t.werk === 'oogst' ? 'pakt' : 'schoffelt'; t.klok += dt * snelheid(m, 'akker'); if (t.klok < { zaai: 1.6, giet: 0.9, oogst: 1.2 }[t.werk]) return;
    if (++t.rij < 8) { t.fase = 'heen'; return; }
    if (t.werk === 'oogst') { g.gewas = null; t.fase = 'terug'; m.draagt = 'oogst'; ev.push({ t: 'geoogst', id: m.id, gebouw: g.id }); return; }
    if ((spel.voorraad.water || 0) >= AKKER_WATER) { spel.voorraad.water -= AKKER_WATER; if (t.werk === 'zaai') { g.nr ??= velden.indexOf(g) % 3; g.gewas = { groei: 0, nat: true }; } else { g.gewas.nat = true; g.gewas.groei = Math.max(g.gewas.groei, 0.501); } ev.push({ t: 'gezaaid', gebouw: g.id }); }
    t.fase = 'kijk'; return;
  }
  if (t.soort === 'tem') {
    const d = spel.dieren.find(d => d.id === t.dier), g = spel.gebouwen.find(g => g.id === t.hok); if (!d || d.dood || !g) { klaarMet(spel, e, m); return; }
    if (t.fase === 'sluip') { t.x = d.x; t.z = d.z; if (Math.hypot(d.x - m.x, d.z - m.z) > 2.2) { loopNaar(m, d.x, d.z, LOOP * 0.6, dt); m.actie = 'loopt'; return; } t.fase = 'voer'; t.klok = 0; ev.push({ t: 'voert', id: m.id }); }
    if (t.fase === 'voer') { d.actie = 'graast'; d.klok = 1; d.kijk = Math.atan2(m.x - d.x, m.z - d.z); m.kijk = Math.atan2(d.x - m.x, d.z - m.z); m.actie = 'pakt'; t.klok += dt * snelheid(m, 'herder'); if (t.klok > 4) { d.volgt = m.id; t.fase = 'lok'; } return; }
    const ver = Math.hypot(d.x - m.x, d.z - m.z), pz = g.z + 3.9;
    if (Math.hypot(m.x - g.x, m.z - pz) > 0.5) { if (ver > 5) { m.actie = 'staat'; return; } loopNaar(m, g.x, pz, LOOP * 0.65, dt); m.actie = 'loopt'; return; } // wait when it falls behind
    m.actie = 'staat'; if (Math.hypot(d.x - g.x, d.z - pz) < 2.6) { delete d.volgt; delete d.pad; Object.assign(d, { tam: g.id, thuisX: g.x, thuisZ: g.z, doelX: g.x, doelZ: g.z, actie: 'loopt', klok: 5 }); ev.push({ t: 'getemd', id: m.id }); leer(spel, m, 'herder', ev); klaarMet(spel, e, m); }
    return;
  }
  if (t.soort === 'herder') {
    const g = spel.gebouwen.find(g => g.id === t.gebouw); if (!g) { m.taak = null; return; }
    if (t.fase === 'terug') { if (breng(spel, m, dt, ev, t.pak)) { m.taak = t; t.pak = null; t.fase = 'kijk'; } return; }
    if (t.fase === 'kijk') { if (!loopNaar(m, g.x, g.z + 3.7, LOOP, dt)) { m.actie = 'loopt'; return; } m.kijk = Math.PI; m.actie = 'staat'; const d = inHok(spel, g).find(d => d.melk && !(d.jong < 1)); if (d) { t.dier = d.id; t.fase = 'melk'; t.klok = 0; } else if (t.pak) { t.fase = 'terug'; m.draagt = 'melk'; } return; }
    const d = spel.dieren.find(d => d.id === t.dier); if (!d?.melk) { t.fase = 'kijk'; return; } m.kijk = Math.atan2(d.x - m.x, d.z - m.z);
    if (Math.hypot(d.x - g.x - 0.9, d.z - g.z - 1.9) > 0.5) { m.actie = 'staat'; return; } // it comes to the gate
    if (!t.klok) ev.push({ t: 'melkt', id: m.id }); m.actie = 'melkt'; t.klok += dt * snelheid(m, 'herder'); if (t.klok < 5) return;
    d.melk = false; d.klok = 0; t.pak ||= {}; for (const [k, v] of Object.entries(MELK)) t.pak[k] = (t.pak[k] || 0) + v; m.draagt = 'melk'; leer(spel, m, 'herder', ev); t.fase = 'kijk'; return;
  }
  if (t.soort === 'water') {
    if (t.fase === 'heen') { if (naast(2.3)) { t.fase = 'scheppen'; t.klok = 0; ev.push({ t: 'schept', id: m.id, x: t.x, z: t.z }); } else m.actie = 'loopt'; return; }
    if (t.fase === 'scheppen') { m.kijk = Math.atan2(t.x - m.x, t.z - m.z); m.actie = 'pakt'; t.klok += dt; if (t.klok > 2.4) { t.fase = 'terug'; m.draagt = 'water'; } return; }
    if (breng(spel, m, dt, ev, { water: WATER_KEER })) verder(spel, e, m, t); return;
  }
  if (t.soort === 'post') {
    const g = spel.gebouwen.find(g => g.id === t.gebouw); if (!g) { m.taak = null; return; } const b = BRON[t.wat];
    if (t.fase === 'heen') { if (loopNaar(m, t.x, t.z, LOOP, dt)) { t.fase = 'graaf'; t.klok = 0; t.tik = 0; } else m.actie = 'loopt'; return; }
    if (t.fase === 'graaf') {
      m.kijk = Math.atan2(t.bx - m.x, t.bz - m.z); if ((g.voor || 0) >= POST_MAX) { m.actie = 'staat'; return; } // full: wait for the little boat
      m.actie = t.wat === 'eten' ? 'pakt' : 'schoffelt'; t.klok += dt * snelheid(m, t.wat === 'eten' ? 'akker' : 'mijn'); t.tik += dt; if (t.tik > 1.5) { t.tik = 0; ev.push({ t: 'graaft', wat: t.wat, id: m.id, x: t.bx, z: t.bz }); }
      if (t.klok > b.tijd) { t.fase = 'terug'; m.draagt = t.wat; } return;
    }
    if (loopNaar(m, g.x + Math.sign(m.x - g.x || 1) * 2.1, g.z + 0.6, DRAAG, dt)) { m.draagt = null; g.voor = (g.voor || 0) + b.n; leverMee(spel, m, ev); ev.push({ t: 'inPost', id: m.id, gebouw: g.id }); t.fase = 'heen'; } else m.actie = 'draagt'; return;
  }
  if (t.soort === 'erts') {
    if (t.fase === 'heen') { if (loopNaar(m, t.x, t.z, LOOP, dt)) { t.fase = 'binnen'; t.klok = 0; t.tik = 0; } else m.actie = 'loopt'; return; }
    if (t.fase === 'binnen') { m.binnen = true; t.klok += dt * snelheid(m, 'mijn'); t.tik += dt; if (t.tik > 1.2) { t.tik = 0; ev.push({ t: 'diep', id: m.id, x: t.x, z: t.z }); } if (t.klok > ERTS_S) { t.fase = 'terug'; m.draagt = 'erts'; } return; }
    if (breng(spel, m, dt, ev, ERTS)) verder(spel, e, m, t); return;
  }
  if (t.soort === 'jaag') {
    const d = spel.dieren.find(d => d.id === t.dier);
    if (t.fase === 'sluip') { if (!d || d.dood) { verder(spel, e, m, t); return; } t.x = d.x; t.z = d.z; if (Math.hypot(d.x - m.x, d.z - m.z) > 5) { loopNaar(m, d.x, d.z, LOOP * (d.actie === 'vlucht' ? 1 : 0.75), dt); m.actie = 'loopt'; return; } if (d.actie === 'vlucht') return; t.fase = 'mik'; t.klok = 0; d.actie = 'kijkt'; d.klok = 4; }
    if (t.fase === 'mik') { m.kijk = Math.atan2(d.x - m.x, d.z - m.z); m.actie = 'loert'; t.klok += dt; if (t.klok > 0.8) { t.raak = kans(spel) < (vakman(m, 'vis') ? 0.85 : 0.6); t.fase = 'worp'; t.klok = 0; ev.push({ t: 'jachtworp', id: m.id, x: d.x, z: d.z, dier: d.id, raak: t.raak }); } return; }
    if (t.fase === 'worp') {
      m.actie = 'gooit'; t.klok += dt; if (t.klok < 0.5) return;
      if (t.raak) { d.dood = true; d.actie = 'dood'; t.fase = 'ophalen'; t.klok = 0; ev.push({ t: 'geveld', id: m.id, dier: d.id }); return; }
      // missed: a doe runs, a buck may turn around
      if (d.soort === 'bok' && kans(spel) < 0.55) { d.actie = 'stoot'; d.klok = 1.6; d.kijk = Math.atan2(m.x - d.x, m.z - d.z); d.x = m.x - Math.sin(d.kijk) * 1.6; d.z = m.z - Math.cos(d.kijk) * 1.6; Object.assign(d, vrijDoel(m, d.x, d.z, MARGE_DIER)); t.fase = 'sluip'; ev.push({ t: 'stoot', id: m.id, dier: d.id }); verwond(spel, m, ev); return; }
      const a = Math.atan2(d.z - m.z, d.x - m.x) + (kans(spel) - 0.5); d.doelX = d.x + Math.cos(a) * 14; d.doelZ = d.z + Math.sin(a) * 14; if (Math.hypot(d.doelX - d.thuisX, d.doelZ - d.thuisZ) > 26) { d.doelX = d.thuisX; d.doelZ = d.thuisZ; } d.actie = 'vlucht'; d.klok = 3; t.fase = 'sluip'; return;
    }
    if (t.fase === 'ophalen') { if (!loopNaar(m, d.x + 0.9, d.z + 0.3, LOOP, dt)) { m.actie = 'loopt'; return; } m.kijk = Math.atan2(d.x - m.x, d.z - m.z); m.actie = 'pakt'; t.klok += dt; if (t.klok > 1.4) { t.fase = 'terug'; m.draagt = 'vlees'; ev.push({ t: 'geslacht', id: m.id, dier: d.id }); } return; }
    if (breng(spel, m, dt, ev, { vlees: VLEES_KEER })) verder(spel, e, m, t); return;
  }
  if (t.soort === 'kap') {
    if (t.fase === 'heen') { if (naast(1.1)) { t.fase = 'hakken'; t.klok = 0; t.valRichting = Math.atan2(t.z - m.z, t.x - m.x); } else m.actie = 'loopt'; return; }
    if (t.fase === 'hakken') {
      m.kijk = Math.atan2(t.x - m.x, t.z - m.z); m.actie = 'hakt'; t.klok += dt * snelheid(m, 'kap');
      if (t.klok >= 1.0) { t.klok = 0; t.slagen++; ev.push({ t: 'slag', id: m.id, boom: t.boom, x: t.x, z: t.z, n: t.slagen }); }
      if (t.slagen >= KAP_SLAGEN) {
        spel.gekapt.push(t.boom); spel.stats.bomen++;
        // de gevallen stam is een echt voorwerp: wordt de houthakker weggeroepen, dan kan een ander hem ophalen (Bob 21-12)
        const r = t.valRichting; t.stam = 's' + t.boom; spel.wrak.push({ id: t.stam, x: t.x + Math.cos(r) * 2.5, z: t.z + Math.sin(r) * 2.5, draai: -r, weg: false, stam: true });
        ev.push({ t: 'valt', boom: t.boom, x: t.x, z: t.z, richting: r }); t.fase = 'wacht'; t.klok = 0;
      }
      return;
    }
    if (t.fase === 'wacht') { t.klok += dt; if (t.klok > 1.4) { const st = spel.wrak.find(w => w.id === t.stam); if (st) st.weg = true; t.fase = 'terug'; m.draagt = 'stam'; ev.push({ t: 'pakt', id: m.id, wat: 'stam', boom: t.boom, wrak: t.stam }); } return; }
    if (t.fase === 'terug') { if (breng(spel, m, dt, ev, { hout: HOUT_PER_BOOM })) verder(spel, e, m, t); return; }
  }
  if (t.soort === 'mijn') {
    if (t.fase === 'heen') { if (naast(1.3)) { t.fase = 'hakken'; t.klok = 0; t.slagen = 0; } else m.actie = 'loopt'; return; }
    if (t.fase === 'hakken') {
      m.kijk = Math.atan2(t.x - m.x, t.z - m.z); m.actie = 'hakt'; t.klok += dt * snelheid(m, 'mijn');
      if (t.klok >= 1.0) { t.klok = 0; t.slagen++; ev.push({ t: 'tik', id: m.id, x: t.x, z: t.z }); }
      if (t.slagen >= 4) { spel.gemijnd[t.rots] = (spel.gemijnd[t.rots] || 0) + 2; t.fase = 'terug'; m.draagt = 'steen'; ev.push({ t: 'pakt', id: m.id, wat: 'steen', rots: t.rots }); }
      return;
    }
    if (t.fase === 'terug') { if (breng(spel, m, dt, ev, { steen: 2 })) verder(spel, e, m, t); return; }
  }
  if (t.soort === 'vis') {
    // speervissen (Bob 21-12): het water in waden, loeren, de speer gooien, raak of mis, de vis optillen, twee vissen naar het kamp
    const l = Math.hypot(t.kijkX, t.kijkZ) || 1, rx = t.kijkX / l, rz = t.kijkZ / l, rnd = () => { t.n = (t.n * 1103515245 + 12345 + m.id.length) % 2147483648; return t.n / 2147483648; };
    if (t.fase === 'heen') { if (loopNaar(m, t.x, t.z, LOOP, dt)) { t.fase = 'waden'; let d = 1; while (d < 8 && e.hoogte(t.x + rx * d, t.z + rz * d) > ZEE - 0.25) d += 0.25; t.wx = t.x + rx * d; t.wz = t.z + rz * d; /* tot de knieën het water in */ } else m.actie = 'loopt'; return; }
    if (t.fase === 'waden') { if (loopNaar(m, t.wx, t.wz, LOOP * 0.5, dt)) { t.fase = 'loeren'; t.klok = 0; t.wacht = 2 + rnd() * 2.5; } else m.actie = 'waadt'; return; }
    if (t.fase === 'loeren') {
      m.actie = 'loert'; t.klok += dt;
      if (!t.doelX) { const h = Math.atan2(rz, rx) + (rnd() - 0.5) * 1.1, d = 2.4 + rnd() * 1.6; t.doelX = m.x + Math.cos(h) * d; t.doelZ = m.z + Math.sin(h) * d; if (e.hoogte(t.doelX, t.doelZ) > ZEE - 0.05 || e.hoogte(t.doelX, t.doelZ) < ZEE - 1.2) { t.doelX = m.x + rx * 2.2; t.doelZ = m.z + rz * 2.2; } ev.push({ t: 'loer', id: m.id, x: t.doelX, z: t.doelZ }); }
      m.kijk = Math.atan2(t.doelX - m.x, t.doelZ - m.z);
      if (t.klok >= t.wacht) { t.fase = 'gooien'; t.klok = 0; t.raak = geluk(spel) || rnd() < (vakman(m, 'vis') ? VIS_RAAK_ALI : VIS_RAAK); ev.push({ t: 'worp', id: m.id, x: t.doelX, z: t.doelZ, raak: t.raak }); }
      return;
    }
    if (t.fase === 'gooien') { m.actie = 'gooit'; t.klok += dt; if (t.klok >= 0.9) { t.fase = 'ophalen'; t.klok = 0; } return; }
    if (t.fase === 'ophalen') {
      if (!loopNaar(m, t.doelX - rx * 0.6, t.doelZ - rz * 0.6, LOOP * 0.5, dt)) { m.actie = 'waadt'; return; }
      m.actie = 'pakt'; t.klok += dt;
      if (t.klok >= 0.8) {
        if (t.raak) { t.vangst = (t.vangst || 0) + 1; spel.stats.vis++; ev.push({ t: 'vangst', id: m.id, x: t.doelX, z: t.doelZ }); t.fase = 'optillen'; }
        else { ev.push({ t: 'mis', id: m.id, x: t.doelX, z: t.doelZ }); t.fase = 'loeren'; t.wacht = 1.5 + rnd() * 2; }
        t.klok = 0; t.doelX = 0;
      }
      return;
    }
    if (t.fase === 'optillen') { m.actie = 'tilt'; t.klok += dt; if (t.klok >= 1.6) { t.klok = 0; if (t.vangst >= 2) { t.fase = 'terug'; m.draagt = 'vis'; } else { t.fase = 'loeren'; t.wacht = 1.5 + rnd() * 2; } } return; }
    if (t.fase === 'terug') { if (breng(spel, m, dt, ev, { vis: 2 })) { t.fase = 'heen'; t.vangst = 0; t.doelX = 0; m.taak = t; } return; }
  }
  if (t.soort === 'rooster') {
    const vuur = spel.gebouwen.find(g => g.type === 'kampvuur' && g.klaar && hier(g, m)); if (!vuur) { klaarMet(spel, e, m); return; }
    if (t.fase === 'heen') { if (loopNaar(m, t.x, t.z, LOOP, dt)) { t.fase = 'pak'; } else m.actie = 'loopt'; return; }
    m.kijk = Math.atan2(t.vuurX - m.x, t.vuurZ - m.z); m.actie = 'roostert';
    if (t.fase === 'pak') { if (rauw(spel) < 1) { if (spel.mensen.some(p => ['vis', 'jaag'].includes(p.taak?.soort))) { m.actie = 'staat'; return; } /* wait for the fishers */ klaarMet(spel, e, m); ev.push({ t: 'klaarRoosteren', id: m.id }); return; } t.wat = spel.voorraad.vlees > 0 ? 'vlees' : 'vis'; spel.voorraad[t.wat]--; t.fase = 'roosteren'; t.klok = 0; ev.push({ t: 'rooster', wat: t.wat, id: m.id, x: t.vuurX, z: t.vuurZ }); return; }
    if (t.fase === 'roosteren') { t.klok += dt * snelheid(m, 'rooster'); if (t.klok >= ROOSTER_S) { spel.voorraad.eten = (spel.voorraad.eten || 0) + 1; leer(spel, m, 'rooster', ev); ev.push({ t: 'geroosterd', id: m.id, x: t.vuurX, z: t.vuurZ }); t.fase = 'pak'; } return; }
  }
  if (t.soort === 'wrak') {
    const w = spel.wrak.find(x => x.id === t.wrak);
    if (t.fase === 'heen') { if (naast(0.8)) { t.fase = 'pak'; t.klok = 0; } else m.actie = 'loopt'; return; }
    if (!w || (w.weg && t.fase !== 'terug')) { if (t.pak) { t.fase = 'terug'; return; } verder(spel, e, m, t); return; }
    if (t.fase === 'pak') { m.actie = 'pakt'; t.klok += dt; if (t.klok > 0.9) { w.weg = true; t.fase = 'terug'; t.pak ||= {}; for (const [k, v] of Object.entries(inhoudVan(w))) t.pak[k] = (t.pak[k] || 0) + v; m.draagt = w.stam ? 'stam' : 'plank'; ev.push({ t: 'pakt', id: m.id, wat: 'wrak', wrak: w.id });
    } return; }
    if (t.fase === 'terug') { if (breng(spel, m, dt, ev, t.pak || inhoudVan(w))) verder(spel, e, m, t); return; }
  }
  if (t.soort === 'maak' || t.soort === 'zaag') {
    const g = spel.gebouwen.find(x => x.id === t.gebouw); if (!g || (t.soort === 'maak' && !g.rij?.length)) { klaarMet(spel, e, m); return; }
    if (t.fase === 'heen') { if (naast(g.straal + 0.2)) t.fase = 'werk'; else m.actie = 'loopt'; return; }
    m.kijk = Math.atan2(g.x - m.x, g.z - m.z);
    if (t.soort === 'maak') {
      m.actie = 'bouwt'; t.klok += dt * snelheid(m, 'bouw'); t.tik = (t.tik || 0) + dt; if (t.tik > 1.1) { t.tik = 0; ev.push({ t: 'timmer', id: m.id, x: g.x, z: g.z }); }
      if (t.klok >= MAAK_S) { t.klok = 0; const wat = g.rij.shift(), voor = geefGereedschap(spel, wat, m); ev.push({ t: 'gemaakt', id: m.id, wat, voor: voor?.id }); }
      return;
    }
    // sawing: logs in, planks out; waits when there are only enough logs left for building
    if (!t.bezig) { if ((spel.voorraad.hout || 0) < ZAAG_HOUT + ZAAG_REST) return; spel.voorraad.hout -= ZAAG_HOUT; t.bezig = true; t.klok = 0; t.tik = 9; ev.push({ t: 'zaaghout', id: m.id }); }
    m.actie = 'zaagt'; t.klok += dt * snelheid(m, 'zaag'); t.tik += dt; if (t.tik > 2.4) { t.tik = 0; ev.push({ t: 'zaag', id: m.id, x: m.x, z: m.z }); }
    if (t.klok >= ZAAG_S) { t.bezig = false; spel.voorraad.planken = (spel.voorraad.planken || 0) + ZAAG_PLANKEN; leer(spel, m, 'zaag', ev); ev.push({ t: 'planken', id: m.id, x: g.x, z: g.z }); }
    return;
  }
  if (t.soort === 'bouw') {
    const g = spel.gebouwen.find(x => x.id === t.gebouw); if (!g || !inBouw(g)) { klaarMet(spel, e, m); return; }
    if (t.fase === 'heen') { if (naast(g.straal + 0.5)) t.fase = 'bouwen'; else m.actie = 'loopt'; return; }
    m.kijk = Math.atan2(g.x - m.x, g.z - m.z); m.actie = 'bouwt'; t.klok += dt;
    if (g.klaar) { // the next step of a building that is already there
      g.verbouw = Math.min(1, g.verbouw + dt * snelheid(m, 'bouw') * (m.hamer ? HAMER_SNEL : 1) / STAPPEN[g.type][stapVan(g) + 1].werk); if (t.klok > 1.1) { t.klok = 0; ev.push({ t: 'timmer', id: m.id, x: g.x, z: g.z }); }
      if (g.verbouw >= 1) { g.niveau = stapVan(g) + 1; delete g.verbouw; ev.push({ t: 'verbeterd', gebouw: g.id, type: g.type, niveau: g.niveau, id: m.id }); for (const p of spel.mensen) if (p.taak?.soort === 'bouw' && p.taak.gebouw === g.id) { leer(spel, p, 'bouw', ev); klaarMet(spel, e, p); } } return;
    }
    g.voortgang = Math.min(1, g.voortgang + dt * snelheid(m, 'bouw') * (m.hamer ? HAMER_SNEL : 1) / GEBOUWEN[g.type].werk);
    if (t.klok > 1.1) { t.klok = 0; ev.push({ t: 'timmer', id: m.id, x: g.x, z: g.z }); }
    if (g.voortgang >= 1) { g.klaar = true; if (g.type === 'werf') nieuweBoot(spel, e); ev.push({ t: 'klaar', gebouw: g.id, type: g.type, id: m.id }); for (const p of spel.mensen) if (p.taak?.soort === 'bouw' && p.taak.gebouw === g.id) { leer(spel, p, 'bouw', ev); klaarMet(spel, e, p); if (g.type === 'post' && !p.taak) geefPostklus(spel, e, g, p.id); } }
    return;
  }
  if (t.soort === 'haal') {
    const kist = spel.kisten.find(k => k.id === t.kist);
    if (t.fase === 'heen') { if (loopNaar(m, kist.x, kist.z + 0.9, LOOP, dt)) { t.fase = 'open'; t.klok = 0; } else m.actie = 'loopt'; return; }
    if (t.fase === 'open') { m.kijk = Math.atan2(kist.x - m.x, kist.z - m.z); m.actie = 'pakt'; t.klok += dt; if (t.klok > 1.2) { kist.open = true; t.fase = 'terug'; m.draagt = 'kist'; ev.push({ t: 'open', kist: kist.id, id: m.id }); } return; }
    if (t.fase === 'terug') {
      const o = opslagVan(spel, m);
      if (loopNaar(m, o.x - 1.6, o.z - 1.9, DRAAG, dt)) {
        m.draagt = null; pakUit(spel, kist, m, ev); leverMee(spel, m, ev); klaarMet(spel, e, m);
      } else m.actie = 'draagt';
    }
  }
}
// A spot on the beach where you can fish, close to (x, z)
export function oeverPlek(e, x, z) {
  let best = null, bd = 1e9;
  for (let a = 0; a < 24; a++) for (let r = 0; r < 18; r += 1) {
    const px = x + Math.cos(a / 24 * Math.PI * 2) * r, pz = z + Math.sin(a / 24 * Math.PI * 2) * r;
    if (!e.land(px, pz)) continue;
    // water within 2 metres?
    for (let b = 0; b < 8; b++) { const wx = px + Math.cos(b / 8 * Math.PI * 2) * 2, wz = pz + Math.sin(b / 8 * Math.PI * 2) * 2; if (!e.land(wx, wz)) { const d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = { x: px, z: pz, zeeX: wx - px, zeeZ: wz - pz }; } break; } }
    if (best && r > bd) break;
  }
  return best;
}
// Day or night? 0 = noon, 1 = midnight
// how dark (0..1). In the game it is never fully dark: dawn after 6:00, golden dusk before 20:00. Full night only in the intro.
export const donker = (uur) => { const u = (uur + 24) % 24; return u >= AVOND || u < 5 ? 1 : u < OCHTEND ? 1 - (u - 5) * 0.65 : u < 7.5 ? 0.35 * (7.5 - u) / 1.5 : u >= 18 ? 0.42 * (u - 18) / 2 : 0; };

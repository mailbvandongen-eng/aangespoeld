// Het eiland zelf, zonder three.js: vorm, hoogte, strand, bos en open vlaktes. Vast zaad = steeds hetzelfde eiland.
// Ook bruikbaar in node (tools/test.mjs).

// ---------- ruis ----------
export function toeval(zaad) {
  let a = zaad >>> 0 || 1;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function maakRuis(zaad) {
  const p = new Uint8Array(512), r = toeval(zaad);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const g = (h, x, y) => { const v = h & 3; return (v & 1 ? -x : x) + (v & 2 ? -y : y); };
  const f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => { // perlin, ongeveer -1..1
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y);
    const u = f(x), v = f(y), a = p[X] + Y, b = p[X + 1] + Y;
    const l1 = g(p[a], x, y) + u * (g(p[b], x - 1, y) - g(p[a], x, y));
    const l2 = g(p[a + 1], x, y - 1) + u * (g(p[b + 1], x - 1, y - 1) - g(p[a + 1], x, y - 1));
    return l1 + v * (l2 - l1);
  };
}
const fbm = (ruis, x, y, n = 4) => { let s = 0, a = 1, f = 1, t = 0; for (let i = 0; i < n; i++) { s += ruis(x * f, y * f) * a; t += a; a *= 0.5; f *= 2; } return s / t; };
const glad = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

import { BOSJES } from './bosjes.js';
import { GROEPEN } from './tropisch.js';

// Bomen: de KayKit-bosjes van eerst (Bob 21-12: "liever betere bomen terug"), maar elk bosje als losse bomen geplant.
// Zo ziet het bos er hetzelfde uit, en valt bij kappen maar één boom om.
// Bob 21-12 ("fix het en hou je niet in"): een tropisch eiland. Palmen langs de kust, in het laagland een gemengd bos van
// ronde bomen, schermbomen en palmen; de KayKit-naaldbomen alleen hoog op de heuvels. Schaal per model (1 eenheid = 1 m).
export const BOOM = {
  palm:   { modellen: ['t_palm_1', 't_palm_2', 't_palm_3', 'q_palm_3', 't_palm_2', 'q_palm_4'], schaal: { t_palm_1: 2.3, t_palm_2: 2.9, t_palm_3: 2.9, q_palm_3: 1.45, q_palm_4: 1.4 } },
  rond:   { modellen: ['t_rond'], schaal: 1.35 },
  scherm: { modellen: ['t_scherm'], schaal: 1.4 },
  groep:  { modellen: ['t_groep'], schaal: 8.5 },
  boom:   { modellen: ['k_trees_B_medium', 'k_tree_single_B', 'k_trees_B_large'], schaal: 4.4 },
  den:    { modellen: ['k_tree_single_A', 'k_trees_A_medium'], schaal: 4.6 },
};
const schaalVan = (d, model) => typeof d.schaal === 'number' ? d.schaal : d.schaal[model];
export const kiesModel = (lijst, x, z) => lijst[Math.abs(Math.floor(x * 7.31 + z * 3.17)) % lijst.length];

export const ZEE = -0.15;      // hoogte van het water
export const STAP = 1;         // één hokje = 1 meter

// ---------- het eiland ----------
// opties: breed (m), diep (m). Het strand waar je aanspoelt ligt aan de zuidkant (+z), waar de camera kijkt.
export function maakEiland(zaad = 2026, { breed = 150, diep = 120 } = {}) {
  const ruis = maakRuis(zaad), ruis2 = maakRuis(zaad + 101), ruis3 = maakRuis(zaad + 202), rnd = toeval(zaad + 7);
  const nx = Math.ceil(breed / STAP) + 41, nz = Math.ceil(diep / STAP) + 41; // ruim water rondom
  const x0 = -(nx - 1) * STAP / 2, z0 = -(nz - 1) * STAP / 2;
  const h = new Float32Array(nx * nz), bos = new Float32Array(nx * nz), kust = new Float32Array(nx * nz);
  const rx = breed / 2, rz = diep / 2;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * STAP, z = z0 + j * STAP;
    // vorm: een afgeronde rechthoek met een grillige rand, en een brede baai op het zuiden
    const ex = x / rx, ez = z / rz, r = Math.pow(Math.pow(Math.abs(ex), 2.6) + Math.pow(Math.abs(ez), 2.6), 1 / 2.6);
    const rand = fbm(ruis, x * 0.018, z * 0.018, 4) * 0.32 + fbm(ruis2, x * 0.06, z * 0.06, 2) * 0.06;
    const baai = Math.exp(-Math.pow(x / 22, 2)) * glad(0.2, 1.0, ez) * 0.12;
    const binnen = 1 - r + rand - baai; // > 0 = land
    kust[j * nx + i] = binnen;
    // hoogte: strand vlak bij zee, daarachter golvend land, in het noorden heuvels
    const land = glad(-0.02, 0.16, binnen);
    const golf = (fbm(ruis3, x * 0.025, z * 0.025, 4) * 0.5 + 0.5);
    const heuvel = glad(0.25, -0.6, ez) * glad(0.1, 0.5, binnen) * (2.5 + 7 * Math.max(0, fbm(ruis2, x * 0.03 + 5, z * 0.03, 3)));
    // het strand: rond het nulpunt van 'binnen' laag en vlak, op het zuiden breder; daarna glooiend omhoog (geen randje)
    const strandBreed = 0.06 + glad(-0.2, 0.9, ez) * 0.08;
    const landY = -0.35 + land * (0.75 + golf * 2.4) + heuvel, strandY = -0.1 + Math.min(1, binnen / strandBreed) * 0.5;
    // onder water loopt het zand glooiend door (geen sprong): zo volgt de waterlijn geen rasterlijnen maar een gladde kust (Bob 21-12)
    let y = binnen < 0 ? Math.max(ZEE - 3, -0.1 + binnen * 9) : strandY + (Math.max(strandY, landY) - strandY) * glad(strandBreed * 0.7, strandBreed * 2.2, binnen);
    h[j * nx + i] = y;
    // bos: dicht in het binnenland, open vlaktes waar de ruis laag is, geen bos op het strand
    const dicht = fbm(ruis, x * 0.035 + 31, z * 0.035 - 17, 3);
    bos[j * nx + i] = binnen > strandBreed + 0.03 ? glad(-0.12, 0.18, dicht) * glad(strandBreed, strandBreed + 0.08, binnen) : 0;
  }
  const e = { zaad, nx, nz, x0, z0, h, bos, kust, breed, diep };
  e.hoogte = (x, z) => hoogteOp(e, x, z);
  e.land = (x, z) => hoogteOp(e, x, z) > ZEE + 0.08;
  e.planten = maakPlanten(e, rnd);
  e.strand = zoekStrand(e);
  // het kamp vrijhouden
  const vrij = (p) => Math.hypot(p.x - e.strand.kampX, p.z - e.strand.kampZ) > 7;
  e.planten.bomen = e.planten.bomen.filter(vrij); e.planten.klein = e.planten.klein.filter(vrij);
  // rotsen om steen uit te halen: op heuvels en aan de bosrand, niet op het strand
  e.rotsen = []; const rr = toeval(zaad + 31);
  for (let p = 0; p < 4000 && e.rotsen.length < 16; p++) {
    const x = (rr() - 0.5) * breed * 0.85, z = (rr() - 0.5) * diep * 0.85, y = e.hoogte(x, z);
    if (y < 1.2 || helling(e, x, z) > 0.6 || !vrij({ x, z })) continue;
    if (e.rotsen.some(r => Math.hypot(r.x - x, r.z - z) < 9)) continue;
    if (e.planten.bomen.some(b => Math.hypot(b.x - x, b.z - z) < 2)) continue;
    e.rotsen.push({ id: 'r' + e.rotsen.length, x, z, schaal: 0.9 + rr() * 0.6, draai: rr() * 6.28 });
  }
  e.planten.klein = e.planten.klein.filter(k => !e.rotsen.some(r => Math.hypot(r.x - k.x, r.z - k.z) < 2));
  return e;
}
// ---------- de hele wereld (Bob 26-12): ons eiland in het midden, de Gardeners in het oosten, de Wreckers in het westen ----------
// Eén raster voor alles, zodat mist, routes, bomen en bouwen overal hetzelfde werken. Ons eiland blijft precies zoals het was (zelfde nummers en plekken).
export const VER = 100, VERZ = 92; // voorbij x = ±100 begint een ander eiland; voorbij z = ±92 liggen de kleine eilanden (Bob 27-12)
// de kleine eilanden: midden, maat en zaad. Alleen wie er met de boot heen gaat komt er.
export const KLEIN = [
  { id: 'palm', x: 60, z: -146, zaad: 311 }, { id: 'schat', x: -60, z: -146, zaad: 415 }, { id: 'rif', x: 182, z: -137, zaad: 523 },
  { id: 'ijzer', x: -182, z: -137, zaad: 641 }, { id: 'tuin', x: 180, z: 145, zaad: 733 }, { id: 'rots', x: -180, z: 145, zaad: 877 },
];
export const EILANDEN = ['thuis', 'oost', 'west', ...KLEIN.map(k => k.id)];
export const eilandVan = (x, z) => z < -VERZ ? (x < -121 ? 'ijzer' : x < 0 ? 'schat' : x < 121 ? 'palm' : 'rif') : z > VERZ && Math.abs(x) > 90 ? (x < 0 ? 'rots' : 'tuin') : x < -VER ? 'west' : x > VER ? 'oost' : 'thuis';
const eilandBij = (p) => eilandVan(p.x, p.z);
export { eilandBij };
export function maakWereld() {
  const thuis = maakEiland(), opt = { breed: 96, diep: 86 }, mini = { breed: 58, diep: 52 };
  const delen = [['thuis', thuis, 0, 0], ['oost', maakEiland(77, opt), 175, 5], ['west', maakEiland(848, opt), -175, 5], ...KLEIN.map(k => [k.id, maakEiland(k.zaad, mini), k.x, k.z])];
  const x0 = thuis.x0 - 150, z0 = thuis.z0 - RAND_Z, nx = 489, nz = thuis.nz + 2 * RAND_Z, h = new Float32Array(nx * nz).fill(ZEE - 3), bos = new Float32Array(nx * nz), kust = new Float32Array(nx * nz).fill(-1);
  const e = { zaad: thuis.zaad, nx, nz, x0, z0, h, bos, kust, breed: thuis.breed, diep: thuis.diep, strand: thuis.strand, planten: { bomen: [], klein: [] }, rotsen: [], eilanden: {}, delen: [] };
  delen.forEach(([id, d, dx, dz], n) => {
    const i0 = Math.round(d.x0 + dx - x0), j0 = Math.round(d.z0 + dz - z0); e.delen.push({ id, i0, j0, nx: d.nx, nz: d.nz });
    for (let j = 0; j < d.nz; j++) for (let i = 0; i < d.nx; i++) { if (j + j0 < 0 || j + j0 >= nz || i + i0 < 0 || i + i0 >= nx) continue; const a = (j + j0) * nx + i + i0, b = j * d.nx + i; if (d.kust[b] < kust[a]) continue; h[a] = d.h[b]; bos[a] = d.bos[b]; kust[a] = d.kust[b]; }
    for (const b of d.planten.bomen) e.planten.bomen.push(n ? { ...b, id: b.id + n * 10000, x: b.x + dx, z: b.z + dz } : b);
    for (const k of d.planten.klein) e.planten.klein.push(n ? { ...k, x: k.x + dx, z: k.z + dz } : k);
    for (const r of d.rotsen) e.rotsen.push(n ? { ...r, id: 'r' + (n * 100 + +r.id.slice(1)), x: r.x + dx, z: r.z + dz } : r);
    e.eilanden[id] = { id, x: dx, z: dz, strand: { x: d.strand.x + dx, z: d.strand.z + dz, kampX: d.strand.kampX + dx, kampZ: d.strand.kampZ + dz } };
  });
  e.hoogte = (x, z) => hoogteOp(e, x, z); e.land = (x, z) => hoogteOp(e, x, z) > ZEE + 0.08;
  // aanlegplek voor een boot: recht voor het strand, waar het diep genoeg is
  for (const i of Object.values(e.eilanden)) { let z = i.strand.z; while (e.hoogte(i.strand.x, z) > ZEE - 1 && z < i.strand.z + 30) z += 0.5; i.haven = { x: i.strand.x, z: z + 1.5 }; }
  return e;
}
export const RAND_Z = 120; // meters zee en eilandjes boven en onder de oude kaart (een veelvoud van CEL: zie pasGezienAan)
export function hoogteOp(e, x, z) {
  const fx = (x - e.x0) / STAP, fz = (z - e.z0) / STAP;
  const i = Math.max(0, Math.min(e.nx - 2, Math.floor(fx))), j = Math.max(0, Math.min(e.nz - 2, Math.floor(fz)));
  const u = Math.max(0, Math.min(1, fx - i)), v = Math.max(0, Math.min(1, fz - j)), n = e.nx;
  const a = e.h[j * n + i], b = e.h[j * n + i + 1], c = e.h[(j + 1) * n + i], d = e.h[(j + 1) * n + i + 1];
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
const waarde = (e, veld, x, z) => { const i = Math.round((x - e.x0) / STAP), j = Math.round((z - e.z0) / STAP); return (i < 0 || j < 0 || i >= e.nx || j >= e.nz) ? 0 : veld[j * e.nx + i]; };
export const helling = (e, x, z) => { const d = 0.7; return Math.hypot(e.hoogte(x + d, z) - e.hoogte(x - d, z), e.hoogte(x, z + d) - e.hoogte(x, z - d)) / (2 * d); };

// Bomen, struiken, bloemen en gras. Bomen hebben een id: die kun je kappen.
function maakPlanten(e, rnd) {
  const bomen = [], klein = [];
  let id = 1;
  for (let z = e.z0 + 2; z < e.z0 + e.nz * STAP - 2; z += 2.3) for (let x = e.x0 + 2; x < e.x0 + e.nx * STAP - 2; x += 2.3) {
    const px = x + (rnd() - 0.5) * 2.2, pz = z + (rnd() - 0.5) * 2.2, y = e.hoogte(px, pz);
    if (y < ZEE + 0.3) continue;
    const b = waarde(e, e.bos, px, pz), k = waarde(e, e.kust, px, pz), hel = helling(e, px, pz);
    if (hel > 0.75) continue;
    // palmen langs het strand, loofbomen in het bos, dennen hoog op de heuvels
    // een rij palmen langs het strand (dicht, wisselend hoog)
    if (k < 0.12 && k > 0.012 && rnd() < 0.24 - k) { const schaal = 0.8 + rnd() * 0.45, model = kiesModel(BOOM.palm.modellen, px, pz); bomen.push({ id: id++, soort: 'palm', model, maat: schaalVan(BOOM.palm, model) * schaal, x: px, z: pz, schaal, draai: rnd() * 6.28 }); continue; }
    if (rnd() < b * 0.42) {
      // hoog: naaldbomen; middelhoog: rond loofbos; laag: tropisch gemengd
      const r = rnd(), soort = y > 5 ? 'den' : y > 3.6 ? (r < 0.5 ? 'den' : r < 0.8 ? 'boom' : 'rond') : r < 0.14 ? 'groep' : r < 0.42 ? 'rond' : r < 0.58 ? 'scherm' : r < 0.88 ? 'palm' : 'boom';
      const schaal = soort === 'groep' ? 0.85 + rnd() * 0.3 : 0.7 + rnd() * 0.6, draai = rnd() * 6.28, d = BOOM[soort], model = kiesModel(d.modellen, px, pz), maat = schaalVan(d, model) * schaal;
      const bosje = BOSJES[model] || GROEPEN[model];
      if (!bosje) { bomen.push({ id: id++, soort, model, maat, x: px, z: pz, schaal, draai }); continue; }
      const c = Math.cos(draai), s = Math.sin(draai);
      for (const t of bosje) {
        const x = px + (t.x * c + t.z * s) * maat, z = pz + (-t.x * s + t.z * c) * maat;
        if (e.hoogte(x, z) < ZEE + 0.3 || (GROEPEN[model] && rnd() < 0.4)) continue; // groepjes iets uitgedund: natuurlijker
        bomen.push({ id: id++, soort, model: t.naam, maat, x, z, schaal, draai });
      }
      continue;
    }
    // open vlakte of bosrand: gras, bloemen, varens en struiken
    const v = rnd();
    if (k > 0.1) {
      if (v < 0.22) klein.push({ soort: 'gras', x: px, z: pz, schaal: 0.8 + rnd() * 0.6, draai: rnd() * 6.28 });
      else if (v < 0.3) klein.push({ soort: 'bloemen', x: px, z: pz, schaal: 0.8 + rnd() * 0.5, draai: rnd() * 6.28 });
      else if (v < 0.34) klein.push({ soort: b > 0.2 ? 'varen' : 'struik', x: px, z: pz, schaal: 0.8 + rnd() * 0.5, draai: rnd() * 6.28 });
      else if (v < 0.36 && b > 0.25 && y < 3.6) klein.push({ soort: 'blad', x: px, z: pz, schaal: 0.7 + rnd() * 0.6, draai: rnd() * 6.28 });
      else if (v < 0.38 && b > 0.25 && y < 3.6) klein.push({ soort: 'tvaren', x: px, z: pz, schaal: 0.7 + rnd() * 0.5, draai: rnd() * 6.28 });
      else if (v < 0.36) klein.push({ soort: 'bloemstruik', x: px, z: pz, schaal: 0.8 + rnd() * 0.4, draai: rnd() * 6.28 });
      else if (v < 0.375) klein.push({ soort: 'steen', x: px, z: pz, schaal: 0.6 + rnd() * 0.8, draai: rnd() * 6.28 });
      else if (v < 0.385 && b > 0.1) klein.push({ soort: 'paddenstoel', x: px, z: pz, schaal: 0.8 + rnd() * 0.4, draai: rnd() * 6.28 });
    }
  }
  return { bomen, klein };
}
// Het strand waar de schipbreukelingen aanspoelen: zuidkant, midden, vlak en open
function zoekStrand(e) {
  let best = null;
  for (let x = -14; x <= 14; x += 2) for (let z = 0; z < e.diep; z += 0.5) {
    const k = waarde(e, e.kust, x, z); if (k <= 0.005 || k > 0.05) continue;
    if (!best || z > best.z || (Math.abs(z - best.z) < 1 && Math.abs(x) < Math.abs(best.x))) best = { x, z };
  }
  best ||= { x: 0, z: e.diep / 2 - 6 };
  // een stukje landinwaarts: daar komt het kamp
  let kz = best.z; while (waarde(e, e.kust, best.x, kz) < 0.07 && kz > -e.diep / 2) kz -= 0.5;
  return { x: best.x, z: best.z, kampX: best.x, kampZ: kz + 1.5 };
}
// Vrij om iets neer te zetten? (land, niet te steil, niet in het water)
export function vrijePlek(e, x, z, straal = 1.5) {
  for (const [dx, dz] of [[0, 0], [straal, 0], [-straal, 0], [0, straal], [0, -straal]]) { if (!e.land(x + dx, z + dz) || helling(e, x + dx, z + dz) > 0.5) return false; }
  return true;
}

// Verkennen: wat ligt waar op het eiland, wat heeft de groep al gezien, en hoe loop je om het water heen. Zonder three.js (ook voor node).
import { helling, ZEE, eilandVan, EILANDEN, RAND_Z } from './terrein.js';
import { kampPlek } from './kampen.js';
export const CEL = 3;                                  // de mist gaat in vakjes van 3 meter
const cache = new WeakMap();
// Eenmalig per eiland: raster, welke vakjes je lopend kunt bereiken, en de vondsten
export function kaart(e) {
  if (cache.has(e)) return cache.get(e);
  const nx = Math.ceil(e.nx / CEL), nz = Math.ceil(e.nz / CEL), k = { nx, nz, x: (i) => e.x0 + (i % nx + 0.5) * CEL, z: (i) => e.z0 + (Math.floor(i / nx) + 0.5) * CEL };
  k.vak = (x, z) => { const i = Math.floor((x - e.x0) / CEL), j = Math.floor((z - e.z0) / CEL); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };
  k.land = new Uint8Array(nx * nz); for (let i = 0; i < nx * nz; i++) k.land[i] = e.hoogte(k.x(i), k.z(i)) > ZEE - 0.1 ? 1 : 0;
  k.buren = (i) => { const x = i % nx, r = []; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const a = x + dx, j = Math.floor(i / nx) + dz; if (a >= 0 && j >= 0 && a < nx && j < nz && k.land[j * nx + a] && k.land[Math.floor(i / nx) * nx + a] && k.land[j * nx + x]) r.push(j * nx + a); } return r; };
  k.bereik = new Uint8Array(nx * nz); const rij = [k.vak(e.strand.kampX, e.strand.kampZ)]; k.bereik[rij[0]] = 1; while (rij.length) for (const b of k.buren(rij.pop())) if (!k.bereik[b]) { k.bereik[b] = 1; rij.push(b); }
  // de andere eilanden: 2 = oost, 3 = west, 4 en verder = de kleine (elk apart te verkennen)
  for (const id of EILANDEN.slice(1)) { const n = EILANDEN.indexOf(id) + 1; const i = e.eilanden?.[id]; if (!i) continue; const r = [k.vak(i.strand.kampX, i.strand.kampZ)]; k.bereik[r[0]] = n; while (r.length) for (const b of k.buren(r.pop())) if (!k.bereik[b]) { k.bereik[b] = n; r.push(b); } }
  k.dorpen = {}; for (const [n, id] of [[2, 'oost'], [3, 'west']]) if (e.eilanden?.[id]) k.dorpen[id] = zoekDorp(e, k, n, e.eilanden[id].strand);
  k.vondsten = zoekVondsten(e, k); k.kampen = {}; if (e.eilanden) for (const id of KAMP_OP) k.kampen[id] = zoekKamp(e, k, id); k.bronnen = zoekBronnen(e, k); cache.set(e, k);
  for (const [id, d] of Object.entries(k.kampen)) { const v = (p) => !kampPlek(e, k, id).dingen.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 3) && Math.hypot(p.x - d.x, p.z - d.z) > 6; e.planten.bomen = e.planten.bomen.filter(p => v(p) && Math.hypot(p.x - d.x, p.z - d.z) > 9); e.rotsen = e.rotsen.filter(v); e.planten.klein = e.planten.klein.filter(v); }
  // geen bomen, struiken of rotsen dwars door een vondst heen
  for (const d of Object.values(k.dorpen)) { const v = (p) => Math.hypot(p.x - d.x, p.z - d.z) > 13; e.planten.bomen = e.planten.bomen.filter(v); e.rotsen = e.rotsen.filter(v); e.planten.klein = e.planten.klein.filter(p => Math.hypot(p.x - d.x, p.z - d.z) > 10); }
  for (const b of Object.values(k.bronnen)) { const r = b.wat === 'eten' ? 8 : 5, v = (p) => Math.hypot(p.x - b.x, p.z - b.z) > r && !(p.z > b.z && p.z < b.z + r + 6 && Math.abs(p.x - b.x) < r - 1); e.planten.bomen = e.planten.bomen.filter(v); e.rotsen = e.rotsen.filter(v); e.planten.klein = e.planten.klein.filter(v); }
  const vrij = (p) => !Object.values(k.vondsten).some(v => v.id && Math.hypot(v.x - p.x, v.z - p.z) < v.straal + 1.2 || (v.id && p.z > v.z && p.z < v.z + v.straal + 8 && Math.abs(p.x - v.x) < v.straal)); // en vrij zicht vanaf de voorkant
  e.planten.bomen = e.planten.bomen.filter(vrij); e.planten.klein = e.planten.klein.filter(vrij); e.rotsen = e.rotsen.filter(vrij); return k;
}
// een vlakke plek voor een dorp, een eindje van het strand. Huizen staan in een halve kring om het plein.
function zoekDorp(e, k, n, s) {
  let best = null, bs = -1e9; for (let i = 0; i < k.bereik.length; i++) if (k.bereik[i] === n) { const x = k.x(i), z = k.z(i), ver = Math.hypot(x - s.kampX, z - s.kampZ); if (ver < 20 || ver > 44) continue; let lo = 9, hi = -9; for (let a = 0; a < 12; a++) for (const r of [5, 10]) { const y = e.hoogte(x + Math.cos(a / 12 * 6.283) * r, z + Math.sin(a / 12 * 6.283) * r); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (lo < 0.5) continue; const sc = -(hi - lo) * 10 - Math.abs(ver - 28) * 0.3; if (sc > bs) { bs = sc; best = { x, z }; } }
  return best;
}
// wat er op andere eilanden te halen is en thuis niet: een vlakke plek, een eindje van het strand en van het dorp
export const BRON_OP = { oost: 'klei', palm: 'klei', ijzer: 'ijzer', tuin: 'eten', rots: 'steen' }, KAMP_OP = ['palm', 'ijzer', 'rots'];
function zoekKamp(e, k, id) { // vlak en open, een eind van het strand
  const n = EILANDEN.indexOf(id) + 1, s = e.eilanden[id].strand; let best = null, bs = -1e9; for (let i = 0; i < k.bereik.length; i++) if (k.bereik[i] === n) { const x = k.x(i), z = k.z(i), ver = Math.hypot(x - s.kampX, z - s.kampZ); let lo = 9, hi = -9; for (let a = 0; a < 12; a++) for (const r of [5, 9, 13]) { const y = e.hoogte(x + Math.cos(a * 0.5236) * r, z + Math.sin(a * 0.5236) * r); if (r < 13) hi = Math.max(hi, y); lo = Math.min(lo, y); } if (lo < 0) continue; const sc = -(hi - Math.max(0, lo)) * 4 - Math.abs(ver - 22) * 0.5; if (sc > bs) { bs = sc; best = { x, z }; } } return best;
}
function zoekBronnen(e, k) {
  const uit = {}; for (const [id, wat] of Object.entries(BRON_OP)) {
    const n = EILANDEN.indexOf(id) + 1, s = e.eilanden?.[id]?.strand, d = k.dorpen[id] || k.kampen[id], af = k.kampen[id] ? 16 : 22; if (!s) continue; let best = null, bs = -1e9;
    for (let i = 0; i < k.bereik.length; i++) if (k.bereik[i] === n) { const x = k.x(i), z = k.z(i), ver = Math.hypot(x - s.kampX, z - s.kampZ); if (ver < 9 || ver > 34 || (d && Math.hypot(d.x - x, d.z - z) < af)) continue; let lo = 9, hi = -9; for (let a = 0; a < 10; a++) for (const r of [3, 7]) { const y = e.hoogte(x + Math.cos(a * 0.628) * r, z + Math.sin(a * 0.628) * r); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (lo < 0.35) continue; const sc = -(hi - lo) * 10 - Math.abs(ver - 17) * 0.4; if (sc > bs) { bs = sc; best = { id, wat, x, z }; } }
    if (best) uit[id] = best;
  } return uit;
}
function zoekVondsten(e, k) {
  const kx = e.strand.kampX, kz = e.strand.kampZ, plekken = []; for (let i = 0; i < k.nx * k.nz; i++) if (k.bereik[i] === 1) { const x = k.x(i), z = k.z(i); plekken.push({ x, z, y: e.hoogte(x, z), ver: Math.hypot(x - kx, z - kz), hel: Math.max(helling(e, x, z), helling(e, x + 2, z), helling(e, x - 2, z), helling(e, x, z + 3)) }); }
  const kies = (filter, score) => plekken.filter(filter).sort((a, b) => score(b) - score(a))[0], af = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  const bron = kies(p => p.ver > 30 && p.ver < 48 && p.y > 0.9 && p.y < 4 && p.hel < 0.3, p => -p.hel * 20 - Math.abs(p.ver - 38));
  const mijn = kies(p => p.ver > 50 && p.hel < 0.5 && af(p, bron) > 25, p => p.y * 3 - p.hel * 8);
  const wrak = kies(p => p.y < 0.35 && p.y > 0 && p.ver > 60, p => p.ver);
  const sporen = kies(p => p.y > 0.8 && p.hel < 0.35 && p.ver > 55 && af(p, wrak) > 28 && af(p, mijn) > 28 && af(p, bron) > 25, p => p.ver - p.hel * 30);
  const v = { bron, mijn, wrak, sporen }; for (const [id, p] of Object.entries(v)) v[id] = { id, x: p.x, z: p.z, straal: { bron: 2, mijn: 4.6, wrak: 5, sporen: 4 }[id] };
  // drie open plekken waar herten grazen
  v.weides = []; const open = (p) => e.planten.bomen.reduce((t, b) => t + (af(b, p) < 8 ? 1 : 0), 0);
  for (const p of plekken.filter(p => p.y > 0.7 && p.hel < 0.4 && p.ver > 28).map(p => ({ ...p, bomen: open(p) })).sort((a, b) => a.bomen - b.bomen || a.ver - b.ver)) { if (v.weides.length < 3 && !v.weides.some(q => af(p, q) < 32) && ['bron', 'mijn', 'wrak', 'sporen'].every(q => af(p, v[q]) > 12)) v.weides.push({ x: p.x, z: p.z }); }
  return v;
}
// ---------- de mist ----------
export const gezien = (spel, e, x, z) => { const k = kaart(e), i = k.vak(x, z); return i >= 0 && !!spel.gezien[i]; };
export function zie(spel, e, x, z, r) { // alles binnen r meter wordt zichtbaar; geeft aan of er iets nieuws bij zat
  const k = kaart(e); let nieuw = false; const n = Math.ceil(r / CEL);
  for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const i = k.vak(x + a * CEL, z + b * CEL); if (i >= 0 && !spel.gezien[i] && Math.hypot(k.x(i) - x, k.z(i) - z) <= r) { spel.gezien[i] = 1; nieuw = true; } }
  return nieuw;
}
export function beginZicht(spel, e) { // het strand waar je aanspoelt en de zee ervoor
  const k = kaart(e), s = e.strand; spel.gezien = new Array(k.nx * k.nz).fill(0);
  for (let i = 0; i < k.nx * k.nz; i++) if (!k.land[i] && k.z(i) > s.z - 3 && Math.abs(k.x(i)) < 80) spel.gezien[i] = 1;
  for (let x = s.x - 34; x <= s.x + 34; x += 4) { let z = s.z + 6; while (!e.land(x, z) && z > s.z - 25) z -= 1; zie(spel, e, x, z, 12); }
  zie(spel, e, s.kampX, s.kampZ, 17);
}
// Het dichtstbijzijnde onbekende stuk dat je lopend kunt bereiken (liefst in de buurt van waar je heen wees)
export function onbekend(spel, e, x, z, bezet = []) {
  const k = kaart(e), hier = EILANDEN.indexOf(eilandVan(x, z)) + 1; let best = null, bd = 1e9;
  for (let i = 0; i < k.bereik.length; i++) if (k.bereik[i] === hier && !spel.gezien[i]) { const px = k.x(i), pz = k.z(i); let d = Math.hypot(px - x, pz - z); for (const b of bezet) if (Math.hypot(b.x - px, b.z - pz) < 22) d += 60; /* twee verkenners niet dezelfde kant op */ if (d < bd) { bd = d; best = { x: px, z: pz }; } }
  return best;
}
export const deelGezien = (spel, e) => { const k = kaart(e); let a = 0, b = 0; for (let i = 0; i < k.bereik.length; i++) if (k.bereik[i] === 1) { b++; a += spel.gezien[i]; } return a / b; };
// een opgeslagen spel van vóór de andere eilanden: de kaart was kleiner, schuif hem op zijn plek
export function pasGezienAan(spel, e) {
  const k = kaart(e), oud = spel.gezien; if (!oud || oud.length === k.nx * k.nz) return; const rand = RAND_Z / CEL, nzOud = k.nz - 2 * rand, nieuw = new Array(k.nx * k.nz).fill(0);
  const [breed, schuif] = oud.length === 64 * nzOud ? [64, 50] : [k.nx, 0]; // tot 0.11: alleen ons eiland; 0.12: drie eilanden naast elkaar
  if (oud.length === breed * nzOud) for (let j = 0; j < nzOud; j++) for (let i = 0; i < breed; i++) nieuw[(j + rand) * k.nx + i + schuif] = oud[j * breed + i];
  for (let i = 0; i < nieuw.length; i++) if (!k.land[i] && k.z(i) > e.strand.z - 3 && Math.abs(k.x(i)) < 80) nieuw[i] = 1; // de zee voor het strand
  spel.gezien = nieuw;
}

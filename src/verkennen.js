// Verkennen: wat ligt waar op het eiland, wat heeft de groep al gezien, en hoe loop je om het water heen. Zonder three.js (ook voor node).
import { helling, ZEE } from './terrein.js';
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
  k.vondsten = zoekVondsten(e, k); cache.set(e, k);
  // geen bomen, struiken of rotsen dwars door een vondst heen
  const vrij = (p) => !Object.values(k.vondsten).some(v => v.id && Math.hypot(v.x - p.x, v.z - p.z) < v.straal + 1.2 || (v.id && p.z > v.z && p.z < v.z + v.straal + 8 && Math.abs(p.x - v.x) < v.straal)); // en vrij zicht vanaf de voorkant
  e.planten.bomen = e.planten.bomen.filter(vrij); e.planten.klein = e.planten.klein.filter(vrij); e.rotsen = e.rotsen.filter(vrij); return k;
}
function zoekVondsten(e, k) {
  const kx = e.strand.kampX, kz = e.strand.kampZ, plekken = []; for (let i = 0; i < k.nx * k.nz; i++) if (k.bereik[i]) { const x = k.x(i), z = k.z(i); plekken.push({ x, z, y: e.hoogte(x, z), ver: Math.hypot(x - kx, z - kz), hel: Math.max(helling(e, x, z), helling(e, x + 2, z), helling(e, x - 2, z), helling(e, x, z + 3)) }); }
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
  for (let i = 0; i < k.nx * k.nz; i++) if (!k.land[i] && k.z(i) > s.z - 3) spel.gezien[i] = 1;
  for (let x = s.x - 34; x <= s.x + 34; x += 4) { let z = s.z + 6; while (!e.land(x, z) && z > s.z - 25) z -= 1; zie(spel, e, x, z, 12); }
  zie(spel, e, s.kampX, s.kampZ, 17);
}
// Het dichtstbijzijnde onbekende stuk dat je lopend kunt bereiken (liefst in de buurt van waar je heen wees)
export function onbekend(spel, e, x, z, bezet = []) {
  const k = kaart(e); let best = null, bd = 1e9;
  for (let i = 0; i < k.bereik.length; i++) if (k.bereik[i] && !spel.gezien[i]) { const px = k.x(i), pz = k.z(i); let d = Math.hypot(px - x, pz - z); for (const b of bezet) if (Math.hypot(b.x - px, b.z - pz) < 22) d += 60; /* twee verkenners niet dezelfde kant op */ if (d < bd) { bd = d; best = { x: px, z: pz }; } }
  return best;
}
export const deelGezien = (spel, e) => { const k = kaart(e); let a = 0, b = 0; for (let i = 0; i < k.bereik.length; i++) if (k.bereik[i]) { b++; a += spel.gezien[i]; } return a / b; };
// ---------- om het water heen lopen ----------
export function vrijeLijn(e, x, z, x2, z2) { const l = Math.hypot(x2 - x, z2 - z); for (let d = 1; d < l; d += 1) if (e.hoogte(x + (x2 - x) * d / l, z + (z2 - z) * d / l) < ZEE - 0.45) return false; return true; }
export function zoekPad(e, x, z, x2, z2) { // A* over de vakjes; null = geen weg nodig of gevonden
  const k = kaart(e), dicht = (px, pz) => { let b = -1, bd = 12; for (let i = 0; i < k.bereik.length; i++) if (k.bereik[i]) { const d = Math.hypot(k.x(i) - px, k.z(i) - pz); if (d < bd) { bd = d; b = i; } } return b; };
  const van = dicht(x, z), naar = dicht(x2, z2); if (van < 0 || naar < 0) return null;
  const g = new Map([[van, 0]]), uit = new Map(), open = new Map([[van, 0]]), h = (i) => Math.hypot(k.x(i) - k.x(naar), k.z(i) - k.z(naar));
  while (open.size) {
    let i = -1, bd = 1e9; for (const [a, f] of open) if (f < bd) { bd = f; i = a; } open.delete(i);
    if (i === naar) { const p = []; while (i !== undefined) { p.unshift({ x: k.x(i), z: k.z(i) }); i = uit.get(i); }
      // rechttrekken: sla punten over zolang de lijn over land blijft
      const r = []; let a = { x, z }, n = 0; while (n < p.length) { let v = n; while (v + 1 < p.length && vrijeLijn(e, a.x, a.z, p[v + 1].x, p[v + 1].z)) v++; r.push(p[v]); a = p[v]; n = v + 1; } return r; }
    for (const b of k.buren(i)) { const n = g.get(i) + Math.hypot(k.x(b) - k.x(i), k.z(b) - k.z(i)); if (n < (g.get(b) ?? 1e9)) { g.set(b, n); uit.set(b, i); open.set(b, n + h(b)); } }
  }
  return null;
}

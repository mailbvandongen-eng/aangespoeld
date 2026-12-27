// Alles is hard (Bob 25-12): mensen en herten lopen om gebouwen, bomen, rotsen, kisten en elkaar heen. Zonder three.js.
// Vormen: cirkel { x, z, r } of rechthoek { x, z, hx, hz } (halve maten in meters, uit de echte modellen gemeten).
import { kaart } from './verkennen.js';
import { ZEE } from './terrein.js';
import { dorp } from './stammen.js';
import { kampPlek } from './kampen.js';
import { plekken } from './archipel.js';
const VORM = { hut: { hx: 3.2, hz: 2.6 }, schuilplek: { hx: 1.8, hz: 2.5 }, zagerij: { hx: 3.2, hz: 3.65, dz: 1.05 }, smidse: { hx: 2.95, hz: 2.9, dz: 0.3 }, werkbank: { hx: 0.75, hz: 0.7 }, regenton: { r: 0.6 }, kampvuur: { r: 0.6 }, akker: { hx: 2.7, hz: 2.2, wie: 'akker' }, hok: { hx: 4.5, hz: 3 }, toren: { r: 1.9 }, dorpshuis: { hx: 3.4, hz: 3 }, steenhuis: { hx: 2.2, hz: 2.2 }, post: { hx: 1.7, hz: 1.2 } };
const HUISMAAT = { k_markt: { hx: 4.4, hz: 3.2 }, k_huisA: { hx: 2.1, hz: 2.1 }, k_huisB: { hx: 2.1, hz: 2.4 }, k_put: { r: 1.1 }, k_tent: { hx: 2.3, hz: 2.3 } };
const BOOM = { den: 0.6, boom: 0.6, palm: 0.35, groep: 0.3, rond: 0.35, scherm: 0.35 }, VAK = 4, vast = new WeakMap(), sleutel = (x, z) => Math.floor(x / VAK) * 1000 + Math.floor(z / VAK);
export function vlotPlek(e) { const x = e.strand.x + 9; let z = e.strand.z + 8; while (e.hoogte(x, z) < ZEE + 0.02 && z > e.strand.z - 20) z -= 0.25; return { x, z: z - 0.5 }; }
function vasteDingen(e) { // wat op het eiland staat: één keer uitrekenen
  if (vast.has(e)) return vast.get(e);
  if (e.eilanden) plekken(e); const v = kaart(e).vondsten, klein = new Map(), zet = (o) => { const k = sleutel(o.x, o.z); (klein.get(k) || klein.set(k, []).get(k)).push(o); };
  for (const b of e.planten.bomen) zet({ x: b.x, z: b.z, r: BOOM[b.soort] || 0.35, boom: b.id, klein: true });
  for (const r of e.rotsen) zet({ x: r.x, z: r.z, r: 0.75 * r.schaal, rots: r.id, klein: true });
  const wx = Math.sin(0.9) * 3, wz = Math.cos(0.9) * 3, vl = vlotPlek(e);
  const groot = [{ x: v.mijn.x, z: v.mijn.z - 0.3, hx: 4.1, hz: 5 }, { x: v.bron.x, z: v.bron.z, r: 1.95 }, ...[-1, 0, 1].map(i => ({ x: v.wrak.x + wx * i, z: v.wrak.z + wz * i, r: 2.4 })),
    { x: v.sporen.x, z: v.sporen.z - 2.6, r: 1 }, ...[[-3.3, -0.6], [3.2, -0.9], [2.4, 2.4], [0, 0.8]].map(([a, b]) => ({ x: v.sporen.x + a, z: v.sporen.z + b, r: 0.5 })), { x: vl.x, z: vl.z, r: 1.1 }];
  if (e.eilanden) for (const id of ['oost', 'west']) { const d = dorp(e, id); for (const h of d.huizen) groot.push({ x: h.x, z: h.z, ...HUISMAAT[h.model] }); for (const m of d.mensen) groot.push({ x: m.x, z: m.z, r: 0.35 }); if (id === 'west') for (const [x, z, r] of [[-4.3, 1, 0.8], [4, -0.5, 0.9], [1.6, -1.6, 0.6], [0, 1, 0.6], [-8, 2.4, 0.8], [8.4, 0.5, 0.5]]) groot.push({ x: d.x + x, z: d.z + z, r }); }
  for (const id of Object.keys(kaart(e).kampen)) for (const o of kampPlek(e, kaart(e), id).dingen) groot.push({ x: o.x, z: o.z, ...o.vorm });
  for (const b of Object.values(kaart(e).bronnen)) groot.push({ x: b.x, z: b.z, r: b.wat === 'eten' ? 0.9 : 1.7 });
  const d = { klein, groot }; vast.set(e, d); return d;
}
let nu = { groot: [], klein: new Map(), gekapt: new Set(), aantal: -1, spel: null, gemijnd: {} };
export function zetHindernissen(spel, e, opslag, steenPerRots) { // elke tik van het spel
  const v = vasteDingen(e); if (nu.spel !== spel || nu.aantal !== spel.gekapt.length) { nu.spel = spel; nu.aantal = spel.gekapt.length; nu.gekapt = new Set(spel.gekapt); }
  nu.klein = v.klein; nu.gemijnd = spel.gemijnd; nu.steen = steenPerRots;
  nu.groot = v.groot.slice(); for (const g of spel.gebouwen) { const f = VORM[g.type]; if (f) nu.groot.push(f.r ? { x: g.x, z: g.z, r: f.r } : { x: g.x, z: g.z + (f.dz || 0), hx: f.hx, hz: f.hz, wie: f.wie }); }
  for (const k of spel.kisten) nu.groot.push({ x: k.x, z: k.z, r: 0.5 });
  // de stapels hout en steen naast de opslag
  const n = Math.min(12, Math.floor((spel.voorraad.hout || 0) / 4)), s = Math.min(8, Math.floor((spel.voorraad.steen || 0) / 4));
  if (n) nu.groot.push({ x: opslag.x + 2.8 + Math.min(n - 1, 2) * 0.65, z: opslag.z - 1.2 + Math.floor((n - 1) / 3) * 0.45, hx: 0.5 + Math.min(n - 1, 2) * 0.65, hz: 0.5 + Math.floor((n - 1) / 3) * 0.45 });
  if (s) nu.groot.push({ x: opslag.x - 3.2 - Math.min(s - 1, 2) * 0.65, z: opslag.z - 1.2 + Math.floor((s - 1) / 3) * 0.45, hx: 0.4 + Math.min(s - 1, 2) * 0.65, hz: 0.4 + Math.floor((s - 1) / 3) * 0.45 });
}
function* rond(x, z, m) { // alles in de buurt (m.spook: heel even door kleine dingen heen, als iemand echt klem zit)
  if (!(m?.spook > 0 && m.klem >= 4)) for (const o of nu.groot) if (!o.wie || o.wie !== m?.taak?.soort) yield o; // de boer mag wél de akker op
  if (m?.spook > 0) return;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const o of nu.klein.get(sleutel(x + a * VAK, z + b * VAK)) || []) if (o.boom !== undefined ? !nu.gekapt.has(o.boom) : (nu.gemijnd[o.rots] || 0) < nu.steen) yield o;
}
// langs een stam of rots mag je rakelings
const raakt = (o, x, z, mg) => o.klein ? Math.hypot(x - o.x, z - o.z) < o.r + mg * 0.4 : o.r ? Math.hypot(x - o.x, z - o.z) < o.r + mg : Math.abs(x - o.x) < o.hx + mg && Math.abs(z - o.z) < o.hz + mg;
function rand(o, x, z, mg, vx, vz) {
  if (o.klein) mg *= 0.4; // dichtstbijzijnde punt op de rand, gezien vanaf (vx, vz)
  if (o.r) { let dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz); if (d < 0.05) { dx = vx - o.x; dz = vz - o.z; d = Math.hypot(dx, dz) || 1; } const R = o.r + mg + 0.01; return { x: o.x + dx / d * R, z: o.z + dz / d * R }; }
  const hx = o.hx + mg + 0.01, hz = o.hz + mg + 0.01, dx = x - o.x, dz = z - o.z;
  return hx - Math.abs(dx) < hz - Math.abs(dz) ? { x: o.x + (dx >= 0 ? hx : -hx), z } : { x, z: o.z + (dz >= 0 ? hz : -hz) };
}
export const MARGE = 0.3, MARGE_DIER = 1.05;
export function inIets(x, z, mg = 0, m = null) { for (const o of rond(x, z, m && { taak: m.taak })) if (raakt(o, x, z, mg)) return true; return false; }
// Een doel dat in iets hards ligt: ga ernaast staan
export function vrijDoel(m, x, z, mg = MARGE) { for (let i = 0; i < 3; i++) { let ok = true; for (const o of rond(x, z, m)) if (raakt(o, x, z, mg)) { ({ x, z } = o.r ? rand(o, o.x, o.z, mg, m.x, m.z) : rand(o, x, z, mg, m.x, m.z)); ok = false; } if (ok) break; } return { x, z }; }
// Eén stap van v meter richting (x, z), langs alles wat hard is
export function zetStap(m, x, z, v, mg = MARGE) {
  const dx = x - m.x, dz = z - m.z, l = Math.hypot(dx, dz) || 1; v = Math.min(v, l); let nx = m.x + dx / l * v, nz = m.z + dz / l * v;
  for (const o of rond(m.x, m.z, m)) {
    if (!raakt(o, nx, nz, mg)) continue;
    if (raakt(o, m.x, m.z, mg - 0.03)) { const p = rand(o, m.x, m.z, mg, x, z), a = Math.hypot(p.x - m.x, p.z - m.z) || 1, w = Math.min(a, v * 1.5); nx = m.x + (p.x - m.x) / a * w; nz = m.z + (p.z - m.z) / a * w; continue; } // stond er al in (bv. net gebouwd): eruit lopen
    if (o.r) { // langs de buitenkant glijden, naar de kant van het doel
      const R = o.r + (o.klein ? mg * 0.4 : mg) + 0.01, ox = m.x - o.x, oz = m.z - o.z, kant = ox * (z - o.z) - oz * (x - o.x) >= 0 ? 1 : -1, b = Math.atan2(oz, ox) + kant * v / R; nx = o.x + Math.cos(b) * R; nz = o.z + Math.sin(b) * R;
    } else { // langs de muur naar de hoek die het kortst om is
      const hx = o.hx + mg + 0.02, hz = o.hz + mg + 0.02, opX = Math.abs(m.x - o.x) >= o.hx + mg - 0.03;
      if (opX) { const kant = [1, -1].sort((p, q) => Math.abs(o.z + p * hz - m.z) + Math.hypot(x - m.x, z - o.z - p * hz) - Math.abs(o.z + q * hz - m.z) - Math.hypot(x - m.x, z - o.z - q * hz))[0], vrij = Math.abs(z - o.z) < hz && Math.sign(x - o.x) === Math.sign(m.x - o.x); nx = o.x + Math.sign(m.x - o.x) * hx; nz = m.z + (vrij ? Math.max(-v, Math.min(v, z - m.z)) : kant * v); }
      else { const kant = [1, -1].sort((p, q) => Math.abs(o.x + p * hx - m.x) + Math.hypot(z - m.z, x - o.x - p * hx) - Math.abs(o.x + q * hx - m.x) - Math.hypot(z - m.z, x - o.x - q * hx))[0], vrij = Math.abs(x - o.x) < hx && Math.sign(z - o.z) === Math.sign(m.z - o.z); nz = o.z + Math.sign(m.z - o.z) * hz; nx = m.x + (vrij ? Math.max(-v, Math.min(v, x - m.x)) : kant * v); }
    }
  }
  // na het uitwijken in iets anders terechtgekomen? dan deze tik niet verder
  for (const o of rond(nx, nz, m)) if (raakt(o, nx, nz, mg - 0.05) && !raakt(o, m.x, m.z, mg - 0.03)) { nx = m.x; nz = m.z; break; }
  return { x: nx, z: nz };
}
// Vangnet: staat iemand toch stil, dan plant hij opnieuw; helpt dat niet, dan mag hij heel even tussen kleine dingen door
export function kijkKlem(m, dt) {
  if (m.spook > 0) m.spook -= dt; const k = (m.kp ||= { t: 0, x: m.x, z: m.z }); k.t += dt; if (k.t < 1.2) return;
  if (Math.hypot(m.x - k.x, m.z - k.z) < 0.3) { m.klem = (m.klem || 0) + 1; if (m.klem % 2) delete m.padNaar; else m.spook = 1; } else m.klem = 0;
  m.kp = { t: 0, x: m.x, z: m.z };
}
export function klaarMetLopen(m) { delete m.kp; delete m.klem; delete m.spook; }
// Wie stilstaat of loopt, gaat een beetje voor een ander opzij
export function duwUitElkaar(lijst, dt) {
  for (let i = 0; i < lijst.length; i++) for (let j = i + 1; j < lijst.length; j++) {
    const a = lijst[i], b = lijst[j], r = (a.thuisX !== undefined ? 0.95 : 0.35) + (b.thuisX !== undefined ? 0.95 : 0.35); let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= r) continue;
    if (d < 0.01) { dx = Math.cos(i * 2.4 + j); dz = Math.sin(i * 2.4 + j); d = 1; } const s = Math.min((r - d) / 2, dt * 1.4);
    for (const [p, k] of [[a, -1], [b, 1]]) { const nx = p.x + dx / d * s * k, nz = p.z + dz / d * s * k; if (!p.staatVast && !inIets(nx, nz, p.thuisX !== undefined ? 0.95 : 0.2)) { p.x = nx; p.z = nz; } }
  }
}

// ---------- een route plannen, om alles heen (A* op een raster van 1 meter) ----------
// Grote dingen en diep water zijn dicht; een plek vlak naast een boom kan wel, maar kost meer.
let R = null;
function raster(e) {
  if (R?.e !== e) {
    const nx = e.nx, nz = e.nz, n = nx * nz; R = { e, nx, nz, water: new Uint8Array(n), boom: new Uint8Array(n), dicht: new Uint8Array(n), g: new Float32Array(n), uit: new Int32Array(n), stempel: new Int32Array(n), beurt: 0, versie: 0, teken: '', spel: null, aantal: 0 };
    for (let i = 0; i < n; i++) R.water[i] = e.hoogte(e.x0 + i % nx, e.z0 + Math.floor(i / nx)) < ZEE - 0.45 ? 1 : 0;
  }
  return R;
}
const veeg = (r, o, mg, doe) => { const a = (o.r || o.hx) + mg, b = (o.r || o.hz) + mg, e = r.e; for (let x = Math.ceil(o.x - a - e.x0); x <= o.x + a - e.x0; x++) for (let z = Math.ceil(o.z - b - e.z0); z <= o.z + b - e.z0; z++) if (x >= 0 && z >= 0 && x < r.nx && z < r.nz && raakt(o, e.x0 + x, e.z0 + z, mg)) doe(z * r.nx + x); };
function werkRaster(e) {
  const r = raster(e), t = nu.groot.map(o => o.x.toFixed(1) + (o.hx || o.r).toFixed(1) + o.z.toFixed(1)).join();
  if (r.spel !== nu.spel || r.aantal !== nu.aantal) { r.spel = nu.spel; r.aantal = nu.aantal; r.boom.fill(0); for (const l of nu.klein.values()) for (const o of l) if (o.boom !== undefined ? !nu.gekapt.has(o.boom) : (nu.gemijnd[o.rots] || 0) < nu.steen) veeg(r, o, MARGE, i => { r.boom[i] = 1; }); }
  if (r.teken !== t) { r.teken = t; r.versie++; r.dicht.set(r.water); for (const o of nu.groot) veeg(r, o, MARGE + 0.05, i => { r.dicht[i] = 1; }); }
  return r;
}
export const padVersie = () => R?.versie || 0;
export function lijnVrij(e, x, z, x2, z2, mg = MARGE, m = null) { // kun je hier in een rechte lijn lopen?
  const l = Math.hypot(x2 - x, z2 - z), n = Math.ceil(l / 0.35); for (let i = 1; i < n; i++) { const px = x + (x2 - x) * i / n, pz = z + (z2 - z) * i / n; if (e.hoogte(px, pz) < ZEE - 0.45 || inIets(px, pz, mg - 0.02, m)) return false; } return true;
}
export function planRoute(e, x, z, x2, z2, m = null) {
  const r = werkRaster(e), { nx, nz, dicht, boom, g, uit, stempel } = r, vrij = (px, pz) => { const ci = Math.round(px - e.x0), cj = Math.round(pz - e.z0); let b = -1, bd = 1e9; for (let s = 0; s <= 9; s++) { for (let a = -s; a <= s; a++) for (let c = -s; c <= s; c++) { if (Math.max(Math.abs(a), Math.abs(c)) !== s) continue; const i = ci + a, j = cj + c; if (i < 0 || j < 0 || i >= nx || j >= nz || dicht[j * nx + i]) continue; const d = Math.hypot(e.x0 + i - px, e.z0 + j - pz) + boom[j * nx + i]; if (d < bd) { bd = d; b = j * nx + i; } } if (b >= 0 && bd < s) break; } return b; };
  const van = vrij(x, z), naar = vrij(x2, z2); if (van < 0 || naar < 0 || van === naar) return null;
  const nxa = naar % nx, nza = Math.floor(naar / nx), h = (i) => { const a = Math.abs(i % nx - nxa), b = Math.abs(Math.floor(i / nx) - nza); return Math.max(a, b) + 0.414 * Math.min(a, b); };
  const beurt = ++r.beurt, hi = [van], hf = [h(van)]; g[van] = 0; uit[van] = -1; stempel[van] = beurt;
  const op = (i, f) => { let k = hi.length; hi.push(i); hf.push(f); while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= f) break; hi[k] = hi[p]; hf[k] = hf[p]; k = p; } hi[k] = i; hf[k] = f; };
  const af = () => { const i = hi[0], li = hi.pop(), lf = hf.pop(), n = hi.length; if (n) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= lf) break; hi[k] = hi[c]; hf[k] = hf[c]; k = c; } hi[k] = li; hf[k] = lf; } return i; };
  let klaar = false; while (hi.length) {
    const i = af(); if (i === naar) { klaar = true; break; } const cx = i % nx, cz = Math.floor(i / nx);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const px = cx + a, pz = cz + b; if (px < 0 || pz < 0 || px >= nx || pz >= nz) continue; const q = pz * nx + px; if (dicht[q] || (a && b && (dicht[cz * nx + px] || dicht[pz * nx + cx]))) continue; const n = g[i] + (a && b ? 1.414 : 1) * (boom[q] ? 7 : 1); if (stempel[q] !== beurt || n < g[q] - 1e-4) { stempel[q] = beurt; g[q] = n; uit[q] = i; op(q, n + h(q)); } }
  }
  if (!klaar) return null;
  const p = [{ x: x2, z: z2 }]; for (let i = naar; i !== van; i = uit[i]) p.push({ x: e.x0 + i % nx, z: e.z0 + Math.floor(i / nx) }); p.reverse();
  // rechttrekken: zo ver mogelijk vooruit in een rechte lijn
  const uitk = []; let a = { x, z }, n = 0; while (n < p.length) { let v = n; for (const st of [60, 42, 30, 21, 15, 10, 7, 5, 3, 2, 1]) { const k = Math.min(p.length - 1, n + st); if (k > n && lijnVrij(e, a.x, a.z, p[k].x, p[k].z, MARGE, m)) { v = k; break; } } uitk.push(p[v]); a = p[v]; n = v + 1; } return uitk;
}

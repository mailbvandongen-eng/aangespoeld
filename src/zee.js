// De boot en de zee (Bob 26-12). Regels zonder three.js. Een boot vaart met hoogstens vier mensen tussen de drie eilanden.
import { ZEE, eilandBij } from './terrein.js';
import { zie } from './verkennen.js';
import { kampVan, voorKust } from './landen.js';
import { niveau } from './posten.js';
export const BOOT_MAX = 4, VAART = 7, VAART_ZEIL = 10, bootMax = (spel) => niveau(spel) >= 3 ? 6 : BOOT_MAX; // bij het kasteel hoort een groter schip
// Een plek aan de kust voor de steiger: waar is het dichtstbijzijnde diepe water?
export function zeeRichting(e, x, z) {
  let best = null; for (let a = 0; a < 24; a++) { const h = a / 24 * 6.283, dx = Math.sin(h), dz = Math.cos(h); for (let r = 4; r <= 15; r += 0.5) if (e.hoogte(x + dx * r, z + dz * r) < ZEE - 1) { if (!best || r < best.r) best = { r, h, x: x + dx * Math.max(r + 2.5, 11.5), z: z + dz * Math.max(r + 2.5, 11.5) }; break; } }
  return best;
}
// Route over diep water (A* op 5 meter), daarna rechtgetrokken
const diep = (e, x, z) => e.hoogte(x, z) < ZEE - 0.75;
const lijn = (e, a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z); for (let d = 2; d < l; d += 2) if (!diep(e, a.x + (b.x - a.x) * d / l, a.z + (b.z - a.z) * d / l)) return false; return true; };
const rasters = new WeakMap();
function zeeRaster(e) { // één keer: waar is het diep genoeg? Ook 60 m ten zuiden van de kaart
  if (rasters.has(e)) return rasters.get(e); const C = 5, nx = Math.floor(e.nx / C), nz = Math.floor((e.nz + 60) / C), ok = new Uint8Array(nx * nz), r = { C, nx, nz, ok, px: (i) => e.x0 + (i % nx + 0.5) * C, pz: (i) => e.z0 + (Math.floor(i / nx) + 0.5) * C };
  for (let i = 0; i < nx * nz; i++) { let o = 1; for (const [a, b] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) if (!diep(e, r.px(i) + a, r.pz(i) + b)) o = 0; ok[i] = o; } rasters.set(e, r); return r;
}
export function zeeRoute(e, van, naar) {
  const { C, nx, nz, ok, px, pz } = zeeRaster(e);
  const dicht = (p) => { let b = -1, bd = 1e9; for (let i = 0; i < nx * nz; i++) if (ok[i]) { const d = Math.hypot(px(i) - p.x, pz(i) - p.z); if (d < bd) { bd = d; b = i; } } return b; };
  const s = dicht(van), t = dicht(naar), g = new Map([[s, 0]]), uit = new Map(), open = new Map([[s, 0]]);
  while (open.size) { let i = -1, f = 1e9; for (const [a, v] of open) if (v < f) { f = v; i = a; } open.delete(i); if (i === t) break; const cx = i % nx, cz = Math.floor(i / nx);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = cx + a, z = cz + b, q = z * nx + x; if ((!a && !b) || x < 0 || z < 0 || x >= nx || z >= nz || !ok[q]) continue; const n = g.get(i) + Math.hypot(a, b); if (n < (g.get(q) ?? 1e9)) { g.set(q, n); uit.set(q, i); open.set(q, n + Math.hypot(px(q) - px(t), pz(q) - pz(t)) / C); } } }
  const p = [naar]; for (let i = t; i !== undefined && i !== s; i = uit.get(i)) p.unshift({ x: px(i), z: pz(i) });
  const r = []; let a = van, n = 0; while (n < p.length) { let v = n; for (let k = p.length - 1; k > n; k--) if (lijn(e, a, p[k])) { v = k; break; } r.push(p[v]); a = p[v]; n = v + 1; } return r;
}
export function vaarNaar(b, doel, snel, dt) { // b vaart langs b.route; true = er
  const p = b.route[0]; if (!p) return true; const dx = p.x - b.x, dz = p.z - b.z, l = Math.hypot(dx, dz), v = Math.min(l, snel * dt * Math.min(1, 0.35 + (b.gang = (b.gang || 0) + dt) * 0.4));
  if (l < 0.4) { b.route.shift(); return !b.route.length; } b.x += dx / l * v; b.z += dz / l * v; let d = Math.atan2(dx, dz) - b.kijk; d = Math.atan2(Math.sin(d), Math.cos(d)); b.kijk += d * Math.min(1, dt * 1.6); return false;
}
// Waar je aan land staat bij de boot
export const instap = (spel, e, plaats) => { const w = plaats === 'thuis' && spel.gebouwen.find(g => g.type === 'werf'); if (w) return { x: w.x, z: w.z }; const s = e.eilanden[plaats].strand; return { x: s.x, z: s.z - 1.2 }; };
export const ligplek = (spel, e, plaats) => { const w = plaats === 'thuis' && spel.gebouwen.find(g => g.type === 'werf'); return w ? w.zee : e.eilanden[plaats].haven; };
export function nieuweBoot(spel, e) { const w = spel.gebouwen.find(g => g.type === 'werf'); spel.boot = { x: w.zee.x, z: w.zee.z, kijk: w.draai + Math.PI / 2, plaats: 'thuis', fase: 'ligt', aan: [], naar: null, route: [], klok: 0 }; }
// Iemand stuurt de boot weg: de bemanning loopt eerst naar de steiger
export function vaar(spel, e, naar, ids, zetTaak) {
  const b = spel.boot; if (!b || b.fase !== 'ligt') return { fout: 'weg' }; if (naar === b.plaats) return { fout: 'hier' };
  const ploeg = spel.mensen.filter(m => ids.includes(m.id) && !m.vaart && eilandBij(m) === b.plaats).slice(0, bootMax(spel)); if (!ploeg.length && ids.length) return { fout: 'niemand' }; // zonder mensen mag ook: zo roep je de boot terug
  const p = instap(spel, e, b.plaats); for (const m of ploeg) zetTaak(spel, m, { soort: 'aanboord', x: p.x, z: p.z }); Object.assign(b, { fase: 'laadt', naar, ploeg: ploeg.map(m => m.id), klok: 0 }); return { ploeg };
}
// de boot ligt voor een eiland (landen, zie landen.js) en vaart toch weer weg
export function vertrek(spel, e, naar) { const b = spel.boot; Object.assign(b, { fase: 'vaart', naar, gang: 0, route: zeeRoute(e, b, ligplek(spel, e, naar)) }); }
export function stapBoot(spel, e, dt, ev) {
  const b = spel.boot; if (!b) return;
  if (b.fase === 'laadt') { b.klok += dt; const onderweg = spel.mensen.filter(m => m.taak?.soort === 'aanboord').length; b.aan = spel.mensen.filter(m => m.vaart === true).map(m => m.id); if (onderweg && b.klok < 90) return; for (const m of spel.mensen) if (m.taak?.soort === 'aanboord') m.taak = null; if (!b.aan.length && b.ploeg?.length) { b.fase = 'ligt'; return; } b.fase = 'vaart'; b.gang = 0; b.route = zeeRoute(e, b, ligplek(spel, e, b.naar)); ev.push({ t: 'afvaart', naar: b.naar }); return; }
  if (b.fase !== 'vaart') return;
  const er = vaarNaar(b, null, spel.zeil ? VAART_ZEIL : VAART, dt); b.zie = (b.zie || 0) - dt; if (b.zie <= 0) { b.zie = 0.3; if (zie(spel, e, b.x, b.z, 17)) ev.push({ t: 'zicht' }); }
  for (const m of spel.mensen) if (m.vaart === true) { m.x = b.x; m.z = b.z; }
  if (er && kampVan(spel, b.naar) === 'west') { b.fase = 'voor'; b.plaats = b.naar; voorKust(spel, e, b.naar); b.naar = null; ev.push({ t: 'zicht' }, { t: 'voorKust', id: b.plaats }); return; }
  if (er) { b.fase = 'ligt'; b.plaats = b.naar; b.naar = null; const p = instap(spel, e, b.plaats); spel.mensen.filter(m => m.vaart === true).forEach((m, i) => { delete m.vaart; m.x = p.x + (i % 2 ? 1 : -1) * (0.5 + i * 0.25); m.z = p.z - 0.6 - (i >> 1) * 0.8; m.taak = null; }); b.aan = []; ev.push({ t: 'geland', plaats: b.plaats, x: p.x, z: p.z }); }
}

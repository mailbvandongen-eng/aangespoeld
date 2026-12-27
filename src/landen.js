// Landen bij een kamp van de Wreckers (Bob 27-12, naar Boom Beach): eerst kijken vanaf de boot, dan kiezen waar je landt,
// en de groep met een lichtkogel langs de wachters sturen. Rook, een hoorn en eten helpen. Bij de vlag komen = het eiland is van jou.
// Gezien worden = terug naar de boot, met verlies van wat spullen. Niemand gaat dood. Regels zonder three.js.
import { ZEE, eilandBij } from './terrein.js';
import { kaart, zie } from './verkennen.js';
import { zeeRoute, vaarNaar, vertrek } from './zee.js';
import { inIets } from './botsing.js';
import { KAMPEN, kampPlek, VLAG_R } from './kampen.js';
import { niveau } from './posten.js';
export const WACHTER = { ver: 8.5, half: 0.62 }, TOREN = { ver: 12, half: 0.34, draai: 0.55 }, SLUIP = 2.7;
export const HULP = { rook: { kracht: 3, r: 3.7, t: 8 }, hoorn: { kracht: 1, r: 20, t: 7 }, eten: { kracht: 1, r: 12, t: 13, eten: 4 } }, WORP = 18, VLAG_S = 7;
export const krachtVan = (spel) => 3 + 2 * niveau(spel);
export const kampVan = (spel, id) => KAMPEN[id] ? (spel.kampen?.[id]?.van || 'west') : null; // 'west' = Wreckers, 'jij' = met de vlag gewonnen, 'vriend' = met een geschenk
export const plekVan = (e, id) => kampPlek(e, kaart(e), id);
const hoekVerschil = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
function wachters(spel, e, id) { const k = ((spel.kampen ||= {})[id] ||= { van: 'west' }), p = plekVan(e, id); k.wacht ||= p.rond.map((r, i) => ({ id: 'w' + i, x: r[0].x, z: r[0].z, kijk: 0, punt: 1 % r.length, fase: 'ronde', klok: i })); k.torens ||= p.torens.map(t => ({ x: t.x, z: t.z, kijk: t.h })); return k; }
// ---------- zien ----------
// hoe ver kan iemand op (x, z) kijken in richting h? Tot iets hards of rook
export function zicht(spel, x, z, h, ver, begin = 0.5) {
  const dx = Math.sin(h), dz = Math.cos(h), rook = spel.landing?.rook || [];
  for (let d = begin; d < ver; d += 0.45) { const px = x + dx * d, pz = z + dz * d; if (inIets(px, pz, -0.05)) return d; for (const r of rook) if (Math.hypot(r.x - px, r.z - pz) < r.r) return d; } return ver;
}
export function kijkers(spel, id) { // iedereen die kijkt: waar, welke kant op, hoe ver, hoe breed
  const k = spel.kampen?.[id]; if (!k?.wacht || k.van !== 'west') return [];
  return [...k.wacht.filter(w => !['eet', 'bang', 'weg'].includes(w.fase)).map(w => ({ w, x: w.x, z: w.z, kijk: w.kijk, ...WACHTER, begin: 0.4 })), ...k.torens.map(t => ({ w: t, x: t.x, z: t.z, kijk: t.kijk, ...TOREN, begin: 1.6 }))];
}
export function ziet(spel, q, p) { const d = Math.hypot(p.x - q.x, p.z - q.z), h = Math.atan2(p.x - q.x, p.z - q.z); return d < q.ver && (d < 1.4 || hoekVerschil(h, q.kijk) < q.half) && zicht(spel, q.x, q.z, h, d, q.begin) >= d - 0.1; }
// ---------- vanaf de boot ----------
export function voorKust(spel, e, id) { // de boot ligt voor het eiland: vanaf hier zie je het hele kamp
  const p = plekVan(e, id); wachters(spel, e, id); zie(spel, e, p.x, p.z, 34); spel.landing = { id, fase: 'voor', kracht: krachtVan(spel), rook: [], aas: [], oog: 0, vlag: 0 };
}
export function kiesLanding(spel, e, x, z) { // tik op de kust: het dichtstbijzijnde diepe water en het strand daar
  const l = spel.landing, b = spel.boot; if (l?.fase !== 'voor') return { fout: 'fase' }; let best = null;
  for (let a = 0; a < 40; a++) { const h = a / 40 * 6.283, dx = Math.sin(h), dz = Math.cos(h); for (let r = 0; r <= 30; r += 0.5) { const px = x + dx * r, pz = z + dz * r; if (e.hoogte(px, pz) < ZEE - 0.95) { if (!best || r < best.r) best = { r, h, x: px + dx * 1.5, z: pz + dz * 1.5 }; break; } } }
  if (!best) return { fout: 'plek' }; let r = 0; while (r < 26 && !e.land(best.x - Math.sin(best.h) * r, best.z - Math.cos(best.h) * r)) r += 0.3; if (r >= 26) return { fout: 'plek' };
  l.strand = { x: best.x - Math.sin(best.h) * (r + 0.8), z: best.z - Math.cos(best.h) * (r + 0.8) }; if (eilandBij(l.strand) !== l.id) return { fout: 'plek' };
  l.fase = 'varen'; b.gang = 0; b.route = zeeRoute(e, b, { x: best.x, z: best.z }); return { ok: true, ...l.strand };
}
export function geefGeschenk(spel, e, ev) { // de andere manier: een geschenk, en het eiland staat voor je open
  const l = spel.landing; if (l?.fase !== 'voor') return { fout: 'fase' }; const g = KAMPEN[l.id].geschenk; for (const [k, v] of Object.entries(g)) if ((spel.voorraad[k] || 0) < v) return { fout: 'geld' };
  for (const [k, v] of Object.entries(g)) spel.voorraad[k] -= v; spel.kampen[l.id].van = 'vriend'; ev.push({ t: 'kampVan', id: l.id, van: 'vriend' }); naarHaven(spel, e, l.id); return { ok: true };
}
function naarHaven(spel, e, id) { const b = spel.boot; spel.landing = null; b.naar = id; b.fase = 'vaart'; b.gang = 0; b.route = zeeRoute(e, b, e.eilanden[id].haven); }
export function vaarWeg(spel, e, naar = 'thuis') { const l = spel.landing; if (l?.fase !== 'voor') return { fout: 'fase' }; spel.landing = null; vertrek(spel, e, naar); return { ok: true }; }
// ---------- aan land ----------
export const ploeg = (spel) => spel.mensen.filter(m => m.taak?.landt || (!m.vaart && spel.landing && spel.landing.mee?.includes(m.id)));
const stuurPloeg = (spel, x, z, soort) => ploeg(spel).forEach((m, i) => { const a = i * 2.4, r = i ? 0.75 + Math.floor(i / 5) * 0.5 : 0; m.taak = { soort, x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, landt: true }; m.draagt = null; });
export function lichtkogel(spel, e, x, z) { const l = spel.landing; if (l?.fase !== 'land') return { fout: 'fase' }; if (!e.land(x, z)) return { fout: 'plek' }; l.doel = { x, z }; stuurPloeg(spel, x, z, 'sluip'); return { ok: true }; }
export function gebruik(spel, e, soort, x, z, ev) {
  const l = spel.landing, h = HULP[soort]; if (l?.fase !== 'land' || !h) return { fout: 'fase' }; if (l.kracht < h.kracht) return { fout: 'kracht' }; if (h.eten && (spel.voorraad.eten || 0) < h.eten) return { fout: 'geld' };
  if (!ploeg(spel).some(m => Math.hypot(m.x - x, m.z - z) < WORP)) return { fout: 'ver' }; if (!e.land(x, z)) return { fout: 'plek' };
  l.kracht -= h.kracht; if (h.eten) spel.voorraad.eten -= h.eten; ev.push({ t: 'hulp', soort, x, z });
  if (soort === 'rook') l.rook.push({ x, z, r: h.r, t: h.t }); if (soort === 'eten') l.aas.push({ x, z, t: h.t });
  if (soort === 'hoorn') for (const w of spel.kampen[l.id].wacht) if (!['bang', 'weg', 'eet'].includes(w.fase) && Math.hypot(w.x - x, w.z - z) < h.r) Object.assign(w, { fase: 'zoek', zx: x, zz: z, klok: h.t });
  return { ok: true };
}
export function terugtrekken(spel, ev) { const l = spel.landing; if (l?.fase !== 'land') return { fout: 'fase' }; vlucht(spel, ev, false); return { ok: true }; }
function vlucht(spel, ev, betrapt) {
  const l = spel.landing; l.fase = 'vlucht'; l.klok = 0; stuurPloeg(spel, l.strand.x, l.strand.z, 'vlucht'); if (!betrapt) return;
  for (const w of spel.kampen[l.id].wacht) w.fase = 'jaag'; const kwijt = {}; let n = ploeg(spel).length * 3; // wie rent laat wat vallen
  for (const g of ['eten', 'planken', 'hout']) { const v = Math.min(n, Math.floor((spel.voorraad[g] || 0) / 4)); if (v > 0) { kwijt[g] = v; spel.voorraad[g] -= v; n -= v; } } ev.push({ t: 'betrapt', id: l.id, kwijt });
}
// ---------- elke tik ----------
export function stapLanding(spel, e, dt, ev, loopNaar) {
  const l = spel.landing; if (!l) return; const b = spel.boot, k = wachters(spel, e, l.id), p = plekVan(e, l.id);
  for (const r of l.rook) r.t -= dt; l.rook = l.rook.filter(r => r.t > 0); for (const a of l.aas) a.t -= dt; l.aas = l.aas.filter(a => a.t > 0);
  stapWacht(spel, e, k, p, l, dt, loopNaar);
  if (l.fase === 'varen') {
    for (const m of spel.mensen) if (m.vaart === true) { m.x = b.x; m.z = b.z; }
    if (vaarNaar(b, null, 7, dt)) { l.fase = 'land'; l.mee = []; spel.mensen.filter(m => m.vaart === true).forEach((m, i) => { delete m.vaart; l.mee.push(m.id); m.x = l.strand.x + (i % 3 - 1) * 0.8; m.z = l.strand.z + Math.floor(i / 3) * 0.8; if (!e.land(m.x, m.z)) { m.x = l.strand.x; m.z = l.strand.z; } m.taak = { soort: 'sluip', x: m.x, z: m.z, landt: true }; }); b.aan = []; ev.push({ t: 'aanLand', id: l.id, x: l.strand.x, z: l.strand.z }); } return;
  }
  const mee = ploeg(spel);
  if (l.fase === 'land') {
    let oog = 0; const kijk = kijkers(spel, l.id); l.door = null; for (const q of kijk) for (const m of mee) if (ziet(spel, q, m)) { const v = 1.9 - Math.hypot(m.x - q.x, m.z - q.z) / q.ver; if (v > oog) { oog = v; l.door = q.w; } }
    l.oog = Math.max(0, l.oog + (oog ? oog * dt * 1.1 : -dt * 0.45)); if (l.oog >= 1) { l.oog = 1; vlucht(spel, ev, true); return; }
    const bij = mee.filter(m => Math.hypot(m.x - p.x, m.z - p.z) < VLAG_R + 0.6).length; l.vlag = bij ? l.vlag + dt / VLAG_S * (0.7 + bij * 0.3) : Math.max(0, l.vlag - dt / VLAG_S);
    // vlak bij gezien worden of aan de vlag morrelen: de dichtste wachter komt kijken
    const kom = (x, z, max) => { const w = k.wacht.filter(w => ['ronde', 'kijk'].includes(w.fase) && Math.hypot(w.x - x, w.z - z) < max).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; if (w) { Object.assign(w, { fase: 'zoek', zx: x, zz: z, klok: 6 }); ev.push({ t: 'hoortIets', x: w.x, z: w.z }); } };
    if (l.oog > 0.45 && !l.onrust) { l.onrust = true; kom(mee[0].x, mee[0].z, 14); } else if (l.oog < 0.1) l.onrust = false;
    if (l.vlag > 0.4 && !l.gerucht) { l.gerucht = true; kom(p.x, p.z, 13); } else if (!l.vlag) l.gerucht = false;
    if (l.vlag >= 1) gewonnen(spel, e, l.id, ev);
  } else if (l.fase === 'vlucht') {
    l.klok += dt; for (const m of mee) if (l.klok > 14 || Math.hypot(m.x - l.strand.x, m.z - l.strand.z) < 2) { m.vaart = true; m.taak = null; m.x = b.x; m.z = b.z; l.mee = l.mee.filter(i => i !== m.id); }
    if (!spel.mensen.some(m => l.mee.includes(m.id) && !m.vaart)) { Object.assign(l, { fase: 'terug', oog: 0, vlag: 0, rook: [], aas: [] }); b.gang = 0; b.route = zeeRoute(e, b, e.eilanden[l.id].haven); }
  } else if (l.fase === 'terug') {
    for (const m of spel.mensen) if (m.vaart === true) { m.x = b.x; m.z = b.z; }
    if (vaarNaar(b, null, 7, dt)) { l.fase = 'voor'; l.kracht = krachtVan(spel); ev.push({ t: 'voorKust', id: l.id }); }
  }
}
export function gewonnen(spel, e, id, ev) {
  const k = spel.kampen[id]; k.van = 'jij'; for (const w of k.wacht) w.fase = 'bang'; if (!k.leeg) { k.leeg = true; for (const [g, v] of Object.entries(KAMPEN[id].buit)) spel.voorraad[g] = (spel.voorraad[g] || 0) + v; ev.push({ t: 'kampVan', id, van: 'jij', buit: KAMPEN[id].buit }); } else ev.push({ t: 'kampVan', id, van: 'jij' });
  for (const m of ploeg(spel)) m.taak = null; naarHaven(spel, e, id);
}
export const herstelKamp = (spel, e, id) => { delete spel.kampen[id]; wachters(spel, e, id); };
// wachters lopen hun ronde, gaan kijken bij lawaai, eten wat er ligt, en rennen achter indringers aan
function stapWacht(spel, e, k, p, l, dt, loopNaar) {
  for (const t of k.torens) if (k.van === 'west') { t.kijk += TOREN.draai * dt; if (t.kijk > Math.PI) t.kijk -= 6.2832; }
  k.wacht.forEach((w, i) => {
    w.actie = 'staat'; const ronde = p.rond[i]; w.klok = (w.klok || 0) - dt;
    if (w.fase === 'jaag') { const m = ploeg(spel).filter(m => !m.vaart).sort((a, b) => Math.hypot(a.x - w.x, a.z - w.z) - Math.hypot(b.x - w.x, b.z - w.z))[0]; if (!m || l.fase !== 'vlucht') { w.fase = 'ronde'; return; } if (Math.hypot(m.x - w.x, m.z - w.z) > 1.4) loopNaar(w, m.x, m.z, 2.5, dt); w.actie = 'rent'; return; }
    if (w.fase === 'zoek') { if (loopNaar(w, w.zx, w.zz, 2.1, dt) || Math.hypot(w.zx - w.x, w.zz - w.z) < 1.5) w.kijk += dt * 1.6; else w.actie = 'loopt'; if (w.klok <= 0) w.fase = 'ronde'; return; }
    const aas = l.aas.find(a => Math.hypot(a.x - w.x, a.z - w.z) < HULP.eten.r); if (aas) { if (Math.hypot(aas.x - w.x, aas.z - w.z) < 1.3) { w.fase = 'eet'; w.actie = 'pakt'; } else { w.fase = 'ronde'; loopNaar(w, aas.x, aas.z, 1.7, dt); w.actie = 'loopt'; } return; }
    if (w.fase === 'eet') w.fase = 'ronde';
    if (w.fase === 'kijk') { w.kijk = w.midden + Math.sin((2.6 - w.klok) * 2.1) * 0.9; if (w.klok <= 0) w.fase = 'ronde'; return; }
    const d = ronde[w.punt % ronde.length]; if (loopNaar(w, d.x, d.z, 1.25, dt)) { w.punt = (w.punt + 1) % ronde.length; w.fase = 'kijk'; w.klok = 2.6; w.midden = w.kijk; } else w.actie = 'loopt';
  });
}

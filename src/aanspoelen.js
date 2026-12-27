// Af en toe spoelt er iets aan (Bob 27-12): tik erop en kies wat je ermee doet. Regels zonder three.js.
// Eén ding tegelijk. Laat je het liggen, dan neemt de zee het na anderhalve dag weer mee.
import { ZEE, toeval, helling } from './terrein.js';
import { kaart } from './verkennen.js';
export const STRAND = {
  rum:       { model: 'a_rum', maat: 1.0, keuzes: ['feest', 'bewaar'] },
  fles:      { model: 'bottle', maat: 0.75, lig: true, keuzes: ['lees'] },
  schildpad: { model: 'a_schildpad', maat: 1.5, keuzes: ['help', 'kook'] },
  net:       { model: 'a_net', maat: 1.9, keuzes: ['vang'] },
  strandkist:{ model: 'b_kist', maat: 1.0, keuzes: ['open'] },
};
const VOLGORDE = ['rum', 'fles', 'schildpad', 'strandkist', 'net'], KIST = [{ planken: 16, ijzer: 4 }, { eten: 16, water: 10 }, { steen: 16, ijzer: 6 }, { hout: 20, verband: 1 }], KRUIS = [{ ijzer: 12, planken: 12 }, { klei: 16, steen: 12 }, { ijzer: 8, eten: 20 }];
export const FEEST_S = 38, VROLIJK = 1.25, NET_VIS = 14, KOOK = 14, DREEF_S = 9;
export const nu = (spel) => spel.dag * 14 + spel.uur - 6; // eilanduren sinds het begin
export const vrolijk = (spel) => (spel.vrolijk || 0) > nu(spel);
export const geluk = (spel) => (spel.geluk || 0) > nu(spel);      // de schildpad brengt vis
export const vuurThuis = (spel) => spel.gebouwen.find(g => g.type === 'kampvuur' && g.klaar && Math.abs(g.x) < 100 && Math.abs(g.z) < 92);
const loot = (spel, lijst) => lijst[Math.floor(toeval(spel.dag * 31 + (spel.stranding || 0) * 977)() * lijst.length)];
function plek(spel, e) { // een vrij stuk strand, niet te ver van het kamp
  const r = toeval(e.zaad + (spel.stranding || 0) * 7717 + spel.dag), s = e.strand; for (let p = 0; p < 60; p++) {
    const x = s.x + (r() - 0.5) * 34; let z = s.z + 9; while (e.hoogte(x, z) < ZEE + 0.12 && z > s.z - 22) z -= 0.25; z -= 1.1; if (!e.land(x, z)) continue;
    if ([...spel.kisten.filter(k => !k.open), ...spel.gebouwen].some(o => Math.hypot(o.x - x, o.z - z) < (o.straal || 1) + 2.2)) continue; let zee = z + 2; while (e.hoogte(x, zee) > ZEE - 1.6 && zee < z + 26) zee += 0.5; return { x, z, zeeZ: zee };
  } return null;
}
export function stapStrand(spel, e, dt, ev) {
  const v = spel.strand; spel.stranding ||= 0;
  if (!v) { spel.strandOm ??= nu(spel) + 2.5; if (nu(spel) < spel.strandOm || spel.landing) return; const p = plek(spel, e); if (!p) { spel.strandOm = nu(spel) + 2; return; } const soort = VOLGORDE[spel.stranding % VOLGORDE.length]; spel.stranding++; spel.strand = { id: 'a' + spel.stranding, soort, ...p, fase: 'drijft', klok: 0, sinds: nu(spel), draai: (spel.stranding * 2.4) % 6.28 }; return; }
  if (v.fase === 'drijft') { v.klok += dt; if (v.klok >= DREEF_S) { v.fase = 'ligt'; ev.push({ t: 'aangespoeld', soort: v.soort, x: v.x, z: v.z }); } }
  else if (v.fase === 'weg') { v.klok += dt; if (v.klok >= DREEF_S) klaar(spel); }
  else if (v.fase === 'ligt' && nu(spel) - v.sinds > 21 && !spel.mensen.some(m => m.taak?.soort === 'strand')) { v.fase = 'weg'; v.klok = 0; }
}
export function klaar(spel) { spel.strand = null; spel.strandOm = nu(spel) + 7 + toeval(spel.stranding * 131 + spel.dag)() * 7; } // elke zeven tot veertien uur, dus ongeveer één keer per dag
export const plekStrand = (v) => { const f = v.fase === 'drijft' ? 1 - v.klok / DREEF_S : v.fase === 'weg' ? v.klok / DREEF_S : 0; return { x: v.x, z: v.z + (v.zeeZ - v.z) * f * (2 - f), nat: f }; };
export const openKist = (spel) => loot(spel, KIST);
export const openKruis = (spel) => loot(spel, KRUIS);
export function zetKruis(spel, e) { // de kaart uit de fles: een plek op ons eiland waar je al geweest bent
  const k = kaart(e), r = toeval(spel.dag * 97 + spel.stranding), s = e.strand, v = Object.values(k.vondsten).filter(v => v.id); let best = null, bs = -1;
  for (let i = 0; i < k.bereik.length; i++) if (k.bereik[i] === 1 && spel.gezien[i]) { const x = k.x(i), z = k.z(i), ver = Math.hypot(x - s.kampX, z - s.kampZ); if (ver < 16 || ver > 60 || e.hoogte(x, z) < 0.6 || helling(e, x, z) > 0.4 || spel.gebouwen.some(g => Math.hypot(g.x - x, g.z - z) < g.straal + 3) || v.some(q => Math.hypot(q.x - x, q.z - z) < q.straal + 4) || e.planten.bomen.some(b => Math.hypot(b.x - x, b.z - z) < 1.8 && !spel.gekapt.includes(b.id)) || e.rotsen.some(b => Math.hypot(b.x - x, b.z - z) < 2.2)) continue; const sc = r(); if (sc > bs) { bs = sc; best = { x, z }; } }
  spel.kruis = best; return best;
}

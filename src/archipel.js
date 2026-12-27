// De zeekaart en de kleine eilanden (Bob 27-12): wat weet je al, wie woont er, wat ligt er. Regels zonder three.js.
import { EILANDEN, KLEIN, eilandBij, toeval, helling } from './terrein.js';
import { kaart } from './verkennen.js';
import { stapVan } from './posten.js';
import { kampVan } from './landen.js';
// hoe hoger de hoogste uitkijktoren, hoe verder je ziet
export const WOLKEN = { palm: 0, schat: 1, rif: 2, tuin: 2, ijzer: 3, rots: 3 };
export const torenHoog = (spel) => spel.gebouwen.reduce((t, g) => g.type === 'toren' && g.klaar ? Math.max(t, stapVan(g)) : t, 0);
export const bekend = (spel, id) => (WOLKEN[id] ?? 0) <= torenHoog(spel) || spel.boot?.plaats === id;
export const bekendeEilanden = (spel) => EILANDEN.filter(id => bekend(spel, id));
// vaste plekken op de eilandjes: de schat, en waar iemand op je wacht
const cache = new WeakMap();
export function plekken(e) {
  if (cache.has(e)) return cache.get(e); const k = kaart(e), uit = {};
  const zoek = (id, min, max) => { const n = EILANDEN.indexOf(id) + 1, s = e.eilanden[id].strand, c = k.kampen[id]; let best = null, bs = -1e9; for (let i = 0; i < k.bereik.length; i++) if (k.bereik[i] === n) { const x = k.x(i), z = k.z(i), ver = Math.hypot(x - s.kampX, z - s.kampZ); if (ver < min || ver > max || e.hoogte(x, z) < 0.6 || (c && Math.hypot(c.x - x, c.z - z) < 12)) continue; const boom = e.planten.bomen.reduce((t, b) => Math.min(t, Math.hypot(b.x - x, b.z - z)), 9), sc = boom * 1.5 - helling(e, x, z) * 8 + ver * 0.1; if (sc > bs) { bs = sc; best = { x, z }; } } return best; };
  uit.schat = zoek('schat', 20, 45); uit.rif = zoek('rif', 8, 18); uit.rots = zoek('rots', 14, 32); cache.set(e, uit);
  for (const p of Object.values(uit)) { const v = (q) => Math.hypot(q.x - p.x, q.z - p.z) > 5 && !(q.z > p.z && q.z < p.z + 9 && Math.abs(q.x - p.x) < 3.5); e.planten.bomen = e.planten.bomen.filter(v); e.rotsen = e.rotsen.filter(v); e.planten.klein = e.planten.klein.filter(q => Math.hypot(q.x - p.x, q.z - p.z) > 2); } return uit; // vrij zicht erop
}
export const SCHAT = { ijzer: 15, klei: 20, planken: 20 }; // en een zeil: de boot vaart sneller
// Elke ochtend kan er op een eilandje dat je kent een kist aanspoelen
const INHOUD = [{ planken: 14, eten: 10 }, { ijzer: 8, hout: 12 }, { klei: 14, eten: 8 }, { eten: 30 }, { ijzer: 5, planken: 10 }];
export function spoelAan(spel, e) {
  spel.kisten = spel.kisten.filter(k => !(k.zee && k.open)); if (!spel.boot || spel.kisten.some(k => k.zee) || spel.dag < (spel.zeekist || 0)) return null;
  const kan = KLEIN.map(k => k.id).filter(id => bekend(spel, id) && kampVan(spel, id) !== 'west'); if (!kan.length) return null;
  const r = toeval(spel.dag * 7919 + 13), id = kan[Math.floor(r() * kan.length)], s = e.eilanden[id].strand; let x = s.x + (r() - 0.5) * 14, z = s.z + 6; while (!e.land(x, z) && z > s.z - 14) z -= 0.4; if (!e.land(x, z - 1)) { x = s.x + 3; z = s.z; }
  const k = { id: 'z' + spel.dag, x, z: z - 1, inhoud: { ...INHOUD[Math.floor(r() * INHOUD.length)] }, soort: 'kist', open: false, zee: id }; spel.kisten.push(k); spel.zeekist = spel.dag + 2; return k;
}
export const kistOp = (spel, id) => spel.kisten.find(k => !k.open && k.zee && eilandBij(k) === id);

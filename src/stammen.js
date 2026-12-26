// De andere mensen (Bob 26-12): nazaten van het oude schip, in twee verzonnen groepen. Regels zonder three.js.
// Oost, de Gardeners: vriendelijk. Ruilen levert vriendschap op (hartjes) en na een tijd komen er mensen bij je wonen.
// West, de Wreckers: komen spullen stelen. Verjagen kan, een uitkijktoren helpt, en met drie geschenken sluit je vrede. Niemand gaat dood.
import { kaart, zie, gezien } from './verkennen.js';
import { zeeRoute, vaarNaar } from './zee.js';
import { kelder, niveau } from './posten.js';
export const GASTEN = [
  { id: 'noor', naam: 'Noor', beroep: 'Gardener', model: 'm_Worker_Female', huid: 0xd8a884, stem: 'c', van: 'oost', hart: 5, vak: 'akker' },
  { id: 'otis', naam: 'Otis', beroep: 'Shipwright', model: 'm_Casual2_Male', huid: 0x8d5a3b, stem: 'a', van: 'oost', hart: 9, vak: 'bouw' },
  { id: 'rook', naam: 'Rook', beroep: 'Hunter', model: 'm_Pirate_Female', huid: 0xf0c8a8, stem: 'c', van: 'west', hart: 4, vak: 'vis' },
];
export const RUIL = {
  oost: [[{ eten: 20 }, { ijzer: 5 }], [{ planken: 12 }, { steen: 14 }], [{ hout: 24 }, { eten: 22 }], [{ ijzer: 4 }, { water: 30 }]],
  west: [[{ eten: 24 }, { ijzer: 8 }], [{ planken: 16 }, { steen: 24 }]],
};
export const GESCHENK = [{ eten: 30 }, { planken: 30 }, { ijzer: 8 }]; // zo sluit je vrede met de Wreckers
export const HART_MAX = 10, TOREN_ZICHT = 15, BUIT = 10;
const HUIZEN = { oost: [['k_markt', 0, -1.5, 5, 0], ['k_huisA', -7, -4.5, 4.6, 0.5], ['k_huisB', 7, -4.5, 4.4, -0.5], ['k_huisA', -2.5, -9, 4.6, 0], ['k_put', 5, 2.5, 3.4, 0]], west: [['k_tent', 0, -2.5, 8, 0], ['k_tent', -6.5, -3, 8, 0.4], ['k_tent', 6.5, -3.5, 8, -0.4], ['k_huisB', 0, -9, 4.4, 0]] };
export const dorp = (e, id) => { const d = kaart(e).dorpen[id]; return { x: d.x, z: d.z, plein: { x: d.x, z: d.z + 3.4 }, huizen: HUIZEN[id].map(([m, x, z, s, r]) => ({ model: m, x: d.x + x, z: d.z + z, schaal: s, draai: r })), mensen: (id === 'oost' ? [[-2.6, 2.4], [3, 1], [-5, 1.2], [1.4, -6]] : [[-2.4, 2.4], [2.6, 2], [5, 0.5]]).map(([x, z]) => ({ x: d.x + x, z: d.z + z })) }; };
export const nieuweStammen = () => ({ oost: { hart: 0 }, west: { hart: 0, gaf: [], vrede: false, volgende: null }, over: null });
const betaal = (spel, k) => { for (const [g, v] of Object.entries(k)) if ((spel.voorraad[g] || 0) < v) return false; for (const [g, v] of Object.entries(k)) spel.voorraad[g] -= v; return true; };
export const aanbod = (spel, id) => id === 'west' && !spel.stam.west.vrede ? GESCHENK.map((k, i) => ({ geef: k, krijg: null, op: spel.stam.west.gaf.includes(i) })) : RUIL[id].map(([geef, krijg]) => ({ geef, krijg }));
export const bijDorp = (spel, e, id) => { const d = dorp(e, id).plein; return spel.mensen.find(m => !m.vaart && Math.hypot(m.x - d.x, m.z - d.z) < 6); };
export function ruil(spel, e, id, i, ev) {
  const s = spel.stam[id], a = aanbod(spel, id)[i]; if (!a || a.op) return { fout: 'op' }; if (!bijDorp(spel, e, id)) return { fout: 'ver' }; if (!betaal(spel, a.geef)) return { fout: 'geld' };
  if (a.krijg) for (const [g, v] of Object.entries(a.krijg)) spel.voorraad[g] = (spel.voorraad[g] || 0) + v; else s.gaf.push(i);
  s.hart = Math.min(HART_MAX, s.hart + 1); ev.push({ t: 'geruild', stam: id });
  { const b = id === 'oost' && kaart(e).bronnen.oost; if (b && !gezien(spel, e, b.x, b.z)) { zie(spel, e, b.x, b.z, 12); (spel.gevonden ||= {}).oost_bron = spel.dag; ev.push({ t: 'zicht' }, { t: 'gevonden', wat: b.wat, x: b.x, z: b.z }); } } // wie ruilt, hoort waar de klei ligt
  if (id === 'west' && !s.vrede && s.gaf.length === GESCHENK.length) { s.vrede = true; ev.push({ t: 'vrede' }); }
  return { ok: true };
}
export const BEDDEN = { hut: 2, schuilplek: 4, steenhuis: 4 }; // en in het dorpshuis twee per stap
// Wie mee wil: genoeg vriendschap én een vrij bed
export const bedden = (spel) => spel.gebouwen.reduce((t, g) => t + (g.klaar ? BEDDEN[g.type] || 0 : 0), 2 * niveau(spel));
export function stapGasten(spel, e, ev) {
  for (const g of GASTEN) if (!spel.mensen.some(m => m.id === g.id) && spel.stam[g.van].hart >= g.hart && (g.van !== 'west' || spel.stam.west.vrede) && bedden(spel) > spel.mensen.length && bijDorp(spel, e, g.van)) {
    const p = dorp(e, g.van).plein; spel.mensen.push({ id: g.id, x: p.x + 1.5, z: p.z + 0.8, taak: null, draagt: null, bijl: true, houweel: false, hamer: g.vak === 'bouw', slaap: null }); ev.push({ t: 'erbij', id: g.id, x: p.x, z: p.z }); return; }
}
// ---------- de overval ----------
export function planOverval(spel) { // elke ochtend: komen ze vandaag?
  const w = spel.stam.west; if (!spel.boot || w.vrede || spel.stam.over) return; w.volgende ??= spel.dag + 1; if (spel.dag >= w.volgende) { w.vandaag = true; }
}
export function begin(spel, e, ev) {
  const h = e.eilanden.west.haven, s = e.strand, w = spel.stam.west; w.vandaag = false; w.volgende = spel.dag + 3; w.keer = (w.keer || 0) + 1;
  const doel = { x: s.x - 12, z: e.eilanden.thuis.haven.z }; while (e.hoogte(doel.x, doel.z) > -1.1 && doel.z < 90) doel.z += 0.5;
  spel.stam.over = { fase: 'komt', x: h.x, z: h.z, kijk: 0, thuis: { ...h }, doel, route: zeeRoute(e, h, doel), rovers: [], aantal: Math.min(4, 1 + w.keer) }; ev.push({ t: 'overval', x: doel.x, z: doel.z });
}
export function jaagWeg(spel, r, ev) { // laat vallen wat hij heeft en maakt dat hij wegkomt
  if (r.fase === 'bang' || r.fase === 'weg') return; if (r.buit) { for (const [g, v] of Object.entries(r.buit)) spel.voorraad[g] = (spel.voorraad[g] || 0) + v; ev.push({ t: 'terug', id: r.id, x: r.x, z: r.z, buit: r.buit }); r.buit = null; } r.fase = 'bang'; ev.push({ t: 'verjaagd', id: r.id, x: r.x, z: r.z });
}
export function stapOverval(spel, e, dt, ev, loopNaar, opslag) {
  const w = spel.stam.west, o = spel.stam.over; if (w.vandaag && spel.uur > 9.5 && !o && !w.vrede) { begin(spel, e, ev); return; } if (!o) return;
  if (o.fase === 'komt') { if (!vaarNaar(o, null, 8, dt)) return; o.fase = 'land'; let z = o.doel.z; while (!e.land(o.doel.x, z) && z > e.strand.z - 25) z -= 0.5; o.wal = { x: o.doel.x, z: z - 0.8 }; for (let i = 0; i < o.aantal; i++) o.rovers.push({ id: 'rover' + i, x: o.wal.x + i * 0.9 - 1, z: o.wal.z, fase: 'heen', klok: -i * 1.5, actie: 'staat', kijk: Math.PI }); ev.push({ t: 'aanland', x: o.wal.x, z: o.wal.z }); return; }
  if (o.fase === 'land') {
    const p = opslag(spel);
    for (const r of o.rovers) {
      r.actie = 'staat'; if (r.fase === 'weg') continue; r.klok += dt;
      for (const g of spel.gebouwen) if (g.klaar && g.type === 'toren' && r.fase !== 'bang' && Math.hypot(g.x - r.x, g.z - r.z) < TOREN_ZICHT) { g.klok = (g.klok || 0) + dt; if (g.klok > 2.5) { g.klok = 0; ev.push({ t: 'torenschot', x: g.x, z: g.z, naarX: r.x, naarZ: r.z }); jaagWeg(spel, r, ev); } }
      if (r.fase === 'heen') { if (r.klok < 0) continue; const i = +r.id.slice(5); if (loopNaar(r, p.x + Math.cos(i * 1.7 + 2.6) * 2.3, p.z + Math.sin(i * 1.7 + 2.6) * 2.3, 2.1, dt)) { r.fase = 'pak'; r.klok = 0; } else r.actie = 'loopt'; }
      else if (r.fase === 'pak') { r.actie = 'pakt'; r.kijk = Math.atan2(p.x - r.x, p.z - r.z); if (r.klok > 3.5) { const kan = ['eten', 'planken', 'ijzer', 'hout', 'klei'].filter(g => (spel.voorraad[g] || 0) >= 4 + kelder(spel)), g = kan[(+r.id.slice(5) + spel.dag) % (kan.length || 1)]; if (g) { const n = Math.min(BUIT, Math.floor((spel.voorraad[g] - kelder(spel)) / 2)); spel.voorraad[g] -= n; r.buit = { [g]: n }; ev.push({ t: 'gestolen', id: r.id, buit: r.buit, x: r.x, z: r.z }); } r.fase = 'terug'; } }
      else if (loopNaar(r, o.wal.x + (+r.id.slice(5) - 1) * 0.8, o.wal.z, r.fase === 'bang' ? 3.3 : 1.7, dt)) r.fase = 'weg'; else r.actie = r.fase === 'bang' ? 'rent' : 'draagt';
    }
    if (o.rovers.every(r => r.fase === 'weg')) { o.fase = 'gaat'; o.gang = 0; o.route = zeeRoute(e, o, o.thuis); ev.push({ t: 'overvalKlaar', kwijt: o.rovers.some(r => r.buit) }); } return;
  }
  if (vaarNaar(o, null, 9, dt)) spel.stam.over = null;
}

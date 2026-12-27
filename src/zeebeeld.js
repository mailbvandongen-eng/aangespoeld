// De boot, het schip van de Wreckers, de dorpen met hun bewoners en de dieven, in beeld.
import { THREE } from './wereld.js';
import { dorp } from './stammen.js';
import { niveau } from './posten.js';
import { gezien, kaart } from './verkennen.js';
import { ZEE, eilandBij } from './terrein.js';
const DEK = [[[0, 0.9], [0.45, -0.2], [-0.45, -0.3], [0, -1.2]], [[0.45, 1.15], [-0.45, 1.1], [0.7, 0], [-0.7, -0.05], [0.5, -1.05], [-0.5, -1.1]]], DEKHOOG = [1.05, 1.24], SCH = 0.55, SCH2 = 0.64; // de gewone boot, en het grote schip bij het kasteel
const BEWONERS = { oost: [['m_Worker_Female', 0xd8a884, 'noor'], ['m_Casual2_Male', 0x8d5a3b, 'otis'], ['m_Doctor_Male_Old', 0xf0cfae], ['m_Casual3_Female', 0xb57c55]], west: [['m_Pirate_Female', 0xf0c8a8, 'rook'], ['m_Pirate_Male', 0xe0ac84], ['m_Pirate_Male', 0x7a4a2e]] };
export class ZeeBeeld {
  constructor(w, e, api) {
    this.w = w; this.e = e; this.a = api; this.groep = new THREE.Group(); w.groep.add(this.groep); this.bewoners = []; this.rovers = new Map(); this.schoten = [];
    this.sloepen = new Map(); for (const b of Object.values(kaart(e).bronnen)) if (b.wat === 'klei') { const o = w.kloon('o_kleiput'); o.scale.setScalar(2.3); const h = (x, z) => e.hoogte(b.x + x, b.z + z); o.position.set(b.x, (h(1.5, 0) + h(-1.5, 0) + h(0, 1.5) + h(0, -1.5)) / 4 + 0.02, b.z); o.rotation.set(-Math.atan2(h(0, 1.5) - h(0, -1.5), 3), 0, Math.atan2(h(1.5, 0) - h(-1.5, 0), 3)); o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); this.groep.add(o); }
    for (const id of ['oost', 'west']) { const d = dorp(e, id);
      for (const h of d.huizen) { const o = w.kloon(h.model); o.scale.setScalar(h.schaal); o.position.set(h.x, e.hoogte(h.x, h.z) - 0.08, h.z); o.rotation.y = h.draai; o.traverse(m => { if (m.isMesh) m.castShadow = true; }); this.groep.add(o); }
      if (id === 'west') { const v = w.kloon('b_vlag'); v.scale.setScalar(2); v.position.set(d.x + 3.4, e.hoogte(d.x + 3.4, d.z + 4), d.z + 4); this.groep.add(v);
        for (const [n, x, z, s, r] of [['z_ton', -4, 1.5, 1.2, 0], ['z_ton', -4.6, 0.4, 1.3, 1], ['box-large', 4.4, -0.6, 2.6, 0.5], ['box', 3.4, -0.4, 2.2, 1.2], ['b_kist', 1.6, -1.6, 0.8, -0.4], ['campfire-pit', 0, 1, 2.6, 0], ['log_stack', -8, 2.4, 2, 0.4], ['z_ton', 8.4, 0.5, 1.3, 2], ['boat-row-large', -9.5, 6, 1, 0.7]]) if (w.mod[n]) { const o = w.kloon(n); o.scale.setScalar(s); o.position.set(d.x + x, e.hoogte(d.x + x, d.z + z), d.z + z); o.rotation.y = r; o.traverse(m => { if (m.isMesh) m.castShadow = true; }); this.groep.add(o); } this.vuur = { x: d.x, y: e.hoogte(d.x, d.z + 1) + 0.35, z: d.z + 1 }; } else for (let i = 0; i < 10; i++) { const p = w.kloon(i % 2 ? 'f_pompoen' : 'f_mais'); p.scale.setScalar(i % 2 ? 0.6 : 0.95); const x = d.x - 9.5 + (i % 5) * 1.1, z = d.z + 4.5 + Math.floor(i / 5) * 1.3; p.position.set(x, e.hoogte(x, z), z); this.groep.add(p); }
      d.mensen.forEach((p, i) => { const b = BEWONERS[id][i]; if (!b) return; const f = api.figuur(b[0], b[1]); f.groep.position.set(p.x, e.hoogte(p.x, p.z), p.z); f.groep.rotation.y = Math.atan2(d.x - p.x, d.z + 4 - p.z); this.groep.add(f.groep); api.speel(f, 'Idle', { snel: 0.9 + i * 0.07 }); this.bewoners.push({ f, p, gast: b[2] }); });
    }
  }
  schip(naam) { const o = this.w.kloon(naam); o.scale.setScalar(naam === 'b_schip2' ? SCH2 : SCH); o.traverse(m => { if (m.isMesh) m.castShadow = true; }); const g = new THREE.Group(); g.add(o); this.groep.add(g); return g; }
  zetSchip(g, b, dt) { const t = performance.now() / 1000; g.position.x += (b.x - g.position.x) * Math.min(1, dt * 8); g.position.z += (b.z - g.position.z) * Math.min(1, dt * 8); g.position.y = ZEE - 0.35 + Math.sin(t * 1.3) * 0.07; let d = b.kijk - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * Math.min(1, dt * 4); g.children[0].rotation.set(Math.sin(t * 0.9) * 0.025, 0, Math.sin(t * 1.1) * 0.045);
    if (b.route?.length && ['voor', 'vaart'].includes(b.fase) || b.fase === 'komt' || b.fase === 'gaat') if (Math.random() < dt * 16) this.w.stof.zet({ x: b.x - Math.sin(b.kijk) * 2 + (Math.random() - 0.5) * 1.4, y: ZEE - 0.02, z: b.z - Math.cos(b.kijk) * 2 + (Math.random() - 0.5) * 1.4, vy: 0, maat: 0.28, groei: 0.9, vervaag: true, duur: 1.4, r: 0.95, g: 0.98, b: 1 }); }
  // de vrachtbootjes van de buitenposten: een roeiboot met de lading erin
  stapSloepen(spel, dt) {
    const LAST = { klei: ['z_klei', 1.9], ijzer: ['z_erts', 1.2], eten: ['f_pompoen', 0.6], steen: ['resource-stone', 2.4] };
    for (const g of spel.gebouwen) if (g.type === 'post' && g.sloep) {
      const s = g.sloep; let o = this.sloepen.get(g.id); if (!o) { o = new THREE.Group(); const b = this.w.kloon('boat-row-large'); b.traverse(m => { if (m.isMesh) m.castShadow = true; }); o.add(b); o.position.set(s.x, 0, s.z); const wat = kaart(this.e).bronnen[eilandBij(g)]?.wat, [n, m] = LAST[wat] || LAST.klei; o.userData.last = [0.35, -0.35, -1].map((z, i) => { const l = this.w.kloon(n); l.scale.setScalar(m); l.position.set((i % 2) * 0.1, 0.35, z); l.rotation.y = i * 1.4; o.add(l); return l; }); this.groep.add(o); this.sloepen.set(g.id, o); }
      const t = performance.now() / 1000 + g.x, k = Math.min(1, dt * 8); o.position.x += (s.x - o.position.x) * k; o.position.z += (s.z - o.position.z) * k; o.position.y = ZEE - 0.12 + Math.sin(t * 1.5) * 0.05; let d = s.kijk - o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.rotation.y += d * Math.min(1, dt * 4); o.rotation.z = Math.sin(t * 1.2) * 0.05;
      const vol = s.fase === 'laadt' ? Math.min(3, Math.floor((g.voor || 0) / 5)) : s.n ? 3 : 0; o.userData.last.forEach((l, i) => { l.visible = i < vol; });
      if (['heen', 'terug', 'evac'].includes(s.fase) && Math.random() < dt * 7) this.w.stof.zet({ x: s.x - Math.sin(s.kijk) * 1.4 + (Math.random() - 0.5) * 0.7, y: ZEE - 0.02, z: s.z - Math.cos(s.kijk) * 1.4 + (Math.random() - 0.5) * 0.7, vy: 0, maat: 0.2, groei: 0.7, vervaag: true, duur: 1.2, r: 0.95, g: 0.98, b: 1 });
    }
  }
  // waar staat nummer i aan boord?
  dek(i) { const g = this.boot, n = this.groot ? 1 : 0, [x, z] = DEK[n][i % DEK[n].length], c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); return { x: g.position.x + x * c + z * s, y: g.position.y + DEKHOOG[n], z: g.position.z - x * s + z * c, kijk: g.rotation.y }; }
  stap(spel, dt) {
    this.stapSloepen(spel, dt);
    if (spel.boot) { const groot = niveau(spel) >= 3; if (this.boot && groot !== this.groot) { this.groep.remove(this.boot); this.boot = null; } this.groot = groot; if (!this.boot) { this.boot = this.schip(groot ? 'b_schip2' : 'b_schip'); this.boot.position.set(spel.boot.x, 0, spel.boot.z); this.boot.rotation.y = spel.boot.kijk; } this.zetSchip(this.boot, spel.boot, dt); }
    const k = this.w.kijk; for (const b of this.bewoners) { const v = Math.hypot(b.p.x - k.x, b.p.z - k.z) < 75 && gezien(spel, this.e, b.p.x, b.p.z) && !(b.gast && spel.mensen.some(m => m.id === b.gast)); b.f.groep.visible = v; if (!v) continue; const m = spel.mensen.find(m => Math.hypot(m.x - b.p.x, m.z - b.p.z) < 7); if (m) { let d = Math.atan2(m.x - b.p.x, m.z - b.p.z) - b.f.groep.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); b.f.groep.rotation.y += d * Math.min(1, dt * 3); } }
    if (this.vuur && Math.hypot(this.vuur.x - k.x, this.vuur.z - k.z) < 60 && Math.random() < dt * 14) this.w.vlam.zet({ x: this.vuur.x + (Math.random() - 0.5) * 0.5, y: this.vuur.y, z: this.vuur.z + (Math.random() - 0.5) * 0.5, vy: 1, maat: 0.65, hoog: 1.5, krimp: true, duur: 0.6, r: 1, g: 0.6, b: 0.1 });
    const o = spel.stam.over; if (o) { if (!this.rover) { this.rover = this.schip('b_rover'); this.rover.position.set(o.x, 0, o.z); } this.rover.visible = true; this.zetSchip(this.rover, o, dt); } else if (this.rover) { this.groep.remove(this.rover); this.rover = null; }
    for (const r of o?.rovers || []) {
      let f = this.rovers.get(r.id); if (!f) { f = this.a.figuur('m_Pirate_Male', [0xe0ac84, 0x7a4a2e, 0xc68a62, 0xf0c8a8][+r.id.slice(5) % 4]); f.groep.position.set(r.x, this.e.hoogte(r.x, r.z), r.z); this.groep.add(f.groep); this.rovers.set(r.id, f); }
      f.groep.visible = r.fase !== 'weg' && o.fase === 'land'; if (!f.groep.visible) continue; const p = f.groep.position, t = Math.min(1, dt * 12); p.x += (r.x - p.x) * t; p.z += (r.z - p.z) * t; p.y = this.e.hoogte(p.x, p.z); let d = r.kijk - f.groep.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.groep.rotation.y += d * Math.min(1, dt * 10);
      const [n, s] = { loopt: ['Walk', 1.2], rent: ['Run', 1.2], pakt: ['PickUp', 1.2], draagt: ['Walk_Carry', 1.1] }[r.actie] || ['Idle', 1]; this.a.speel(f, n, { snel: s });
      const wat = r.buit && Object.keys(r.buit)[0]; if (wat && !f.wolk) { f.wolk = new THREE.Sprite(this.a.wolkje(wat, true)); f.wolk.center.set(0.5, 0); f.wolk.position.y = 2.1; f.wolk.scale.set(0.95, 0.95, 1); f.wolk.renderOrder = 9; f.groep.add(f.wolk); } if (f.wolk) { f.wolk.visible = !!wat; if (wat) f.wolk.material = this.a.wolkje(wat, true); }
    }
    if (!o && this.rovers.size) { for (const f of this.rovers.values()) { this.groep.remove(f.groep); this.w.mixers.delete(f.mixer); } this.rovers.clear(); }
    for (const s of [...this.schoten]) { s.t += dt * 1.8; const q = Math.min(1, s.t); s.o.position.lerpVectors(s.van, s.naar, q); s.o.position.y += Math.sin(q * Math.PI) * 2; if (s.t >= 1) { this.groep.remove(s.o); this.schoten.splice(this.schoten.indexOf(s), 1); } }
  }
  torenschot(ev) { const o = this.w.kloon('k_rock_single_A'); o.scale.setScalar(1.1); this.groep.add(o); this.schoten.push({ o, t: 0, van: new THREE.Vector3(ev.x, this.e.hoogte(ev.x, ev.z) + 5, ev.z), naar: new THREE.Vector3(ev.naarX, this.e.hoogte(ev.naarX, ev.naarZ) + 0.4, ev.naarZ) }); }
}

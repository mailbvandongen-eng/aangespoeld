// Alles wat je buiten het strand vindt, in beeld: bron, mijn, wrak, sporen, herten, en de speer bij de jacht.
import { THREE, SkeletonUtils } from './wereld.js';
import { gezien, kaart } from './verkennen.js';
import { ZEE } from './terrein.js';
export class OntdekBeeld {
  constructor(w, e, api) { this.w = w; this.e = e; this.a = api; this.dieren = new Map(); this.speren = []; this.groep = new THREE.Group(); w.groep.add(this.groep); this.maak(); }
  zet(naam, x, z, schaal, draai = 0, dy = 0) { const o = this.w.kloon(naam); o.scale.setScalar(schaal); o.position.set(x, this.e.hoogte(x, z) + dy, z); o.rotation.y = draai; this.groep.add(o); return o; }
  maak() {
    const v = kaart(this.e).vondsten, e = this.e;
    this.zet('k_mijn', v.mijn.x, v.mijn.z, 5.2, 0, -0.35);
    // de bron: een poeltje tussen stenen, met waterlelies
    const b = v.bron, y = e.hoogte(b.x, b.z); const poel = new THREE.Mesh(new THREE.CircleGeometry(1.75, 32), new THREE.MeshStandardMaterial({ color: 0x3fa9c4, roughness: 0.12, metalness: 0 })); poel.rotation.x = -Math.PI / 2; poel.position.set(b.x, y + 0.2, b.z); poel.receiveShadow = true; this.groep.add(poel); this.poel = poel;
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283, r = 1.85 + (i % 3) * 0.08, s = this.zet(['k_rock_single_A', 'k_rock_single_C', 'k_rock_single_E'][i % 3], b.x + Math.cos(a) * r, b.z + Math.sin(a) * r, 1.5 + (i % 4) * 0.35, i * 1.7, -0.05); s.traverse(m => { if (m.isMesh) m.castShadow = true; }); }
    for (const [dx, dz] of [[0.7, 0.5], [-0.8, -0.3]]) { const l = this.zet('lily_large', b.x + dx, b.z + dz, 1.6, dx * 9); l.position.y = y + 0.21; }
    // het oude wrak, scheef op het strand
    const wr = this.zet('o_wrak', v.wrak.x, v.wrak.z, 0.95, 0.9, -0.7); wr.rotation.z = 0.16; wr.rotation.x = -0.06;
    // sporen van anderen: een oude stenen kring en een vuurplaats die nog rookt
    const s = v.sporen; this.zet('o_ring', s.x, s.z - 2.6, 3.4); [[-3.3, -0.6, 2.6], [3.2, -0.9, 2.9], [2.4, 2.4, 2.2]].forEach(([dx, dz, m], i) => { const o = this.zet('o_zuil', s.x + dx, s.z + dz, m, i * 2); if (i === 2) { o.rotation.z = 1.35; o.position.y += 0.35; } });
    this.zet('campfire-pit', s.x, s.z + 0.8, 2.3); this.rook = { x: s.x, y: e.hoogte(s.x, s.z + 0.8) + 0.4, z: s.z + 0.8 };
    this.groep.traverse(o => { if (o.isMesh) o.castShadow = o !== poel; });
  }
  dier(d) {
    let f = this.dieren.get(d.id); if (f) return f;
    const g = this.w.mod[d.soort === 'bok' ? 'a_bok' : 'a_hert'], model = SkeletonUtils.clone(g.scene); model.scale.setScalar(d.soort === 'bok' ? 0.4 : 0.36); model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    const groep = new THREE.Group(); groep.add(model); this.groep.add(groep); const mixer = new THREE.AnimationMixer(model); this.w.mixers.add(mixer);
    f = { groep, mixer, clips: Object.fromEntries(g.animations.map(a => [a.name, a])), acties: {}, huidig: null }; groep.position.set(d.x, this.e.hoogte(d.x, d.z), d.z); this.dieren.set(d.id, f); return f;
  }
  stap(spel, dt) {
    for (const d of spel.dieren) {
      const f = this.dier(d); if (d.weg && !d.dood) d.weg = false; f.groep.visible = !d.weg && gezien(spel, this.e, d.x, d.z); if (!f.groep.visible) { f.groep.position.set(d.x, this.e.hoogte(d.x, d.z), d.z); continue; }
      if (d.jong !== undefined) f.groep.scale.setScalar(0.5 + 0.5 * d.jong); // een kalfje groeit
      const p = f.groep.position, t = Math.min(1, dt * 9); p.x += (d.x - p.x) * t; p.z += (d.z - p.z) * t; p.y = this.e.hoogte(p.x, p.z);
      let a = d.kijk - f.groep.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); f.groep.rotation.y += a * Math.min(1, dt * 5);
      const [naam, snel] = { graast: ['Eating', 1], kijkt: ['Idle', 1], loopt: ['Walk', 1], vlucht: ['Gallop', 1.1], stoot: ['Attack_Headbutt', 1.1], dood: ['Death', 1.2] }[d.actie] || ['Idle', 1];
      this.a.speel(f, naam, { snel, eenmaal: naam === 'Death' || naam === 'Attack_Headbutt' });
    }
    // de speer in de lucht
    for (const s of [...this.speren]) {
      s.t += dt; const q = Math.min(1, s.t / 0.45), pos = (u) => new THREE.Vector3().lerpVectors(s.van, s.naar, u).add(new THREE.Vector3(0, Math.sin(u * Math.PI) * 0.7, 0));
      if (s.t < 0.5) { const p = pos(q), r = pos(Math.min(1, q + 0.03)).sub(pos(Math.max(0, q - 0.03))).normalize(); s.o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), r); s.o.position.copy(p).addScaledVector(r, -1.7); }
      if (s.t > 2.4) { this.w.groep.remove(s.o); this.speren.splice(this.speren.indexOf(s), 1); }
    }
    if (this.rook && gezien(spel, this.e, this.rook.x, this.rook.z) && Math.random() < dt * 1.6) this.w.rook.zet({ ...this.rook, vx: 0.15, vy: 0.6, maat: 0.5, groei: 1.6, vervaag: true, duur: 4, r: 0.72, g: 0.72, b: 0.72 });
    this.poel.position.y += Math.sin(performance.now() / 900) * 0.0003;
  }
  worp(m, ev) {
    const o = this.a.speer(); this.w.groep.add(o); const y = this.e.hoogte(ev.x, ev.z), mis = ev.raak ? 0 : 1.3, h = Math.atan2(ev.z - m.z, ev.x - m.x) + (ev.raak ? 0 : 0.35);
    this.speren.push({ o, t: 0, van: new THREE.Vector3(m.x, Math.max(ZEE, this.e.hoogte(m.x, m.z)) + 1.5, m.z), naar: new THREE.Vector3(ev.x + Math.cos(h) * mis, y + (ev.raak ? 0.9 : 0.1), ev.z + Math.sin(h) * mis) });
  }
}

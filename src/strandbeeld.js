// Wat er aanspoelt in beeld: het drijft binnen, ligt op het strand met een wolkje erboven, of gaat weer de zee op. En het feest rond het vuur.
import { THREE } from './wereld.js';
import { ZEE } from './terrein.js';
import { STRAND, plekStrand, FEEST_S } from './aanspoelen.js';
const KLEUR = [[1, 0.3, 0.2], [1, 0.8, 0.15], [0.25, 0.7, 1], [0.4, 0.9, 0.35], [1, 0.45, 0.85]];
export class StrandBeeld {
  constructor(w, e, api) { this.w = w; this.e = e; this.a = api; this.groep = new THREE.Group(); w.groep.add(this.groep); this.kruis = new THREE.Group(); for (const h of [0.785, -0.785]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 0.28), new THREE.MeshStandardMaterial({ color: 0xc8321f, roughness: 0.9 })); m.rotation.y = h; this.kruis.add(m); } this.kruis.visible = false; this.groep.add(this.kruis); this.netten = []; }
  stap(spel, dt) {
    const v = spel.strand, t = performance.now() / 1000;
    if (this.ding && this.id !== v?.id) { this.groep.remove(this.ding); this.ding = null; }
    if (v && !this.ding) { const d = STRAND[v.soort], o = this.w.kloon(d.model), h = new THREE.Group(); o.updateMatrixWorld(true); const m = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); o.scale.multiplyScalar(d.maat / Math.max(m.x, m.y, m.z)); if (d.lig) o.rotation.z = 1.35; const b = new THREE.Box3().setFromObject(o); o.position.y -= b.min.y; o.traverse(x => { if (x.isMesh) { x.castShadow = x.receiveShadow = true; } }); h.add(o); const s = new THREE.Sprite(this.a.wolkje('s_' + v.soort)); s.center.set(0.5, 0); s.renderOrder = 9; h.add(s); this.ding = h; this.wolk = s; this.id = v.id; this.groep.add(h); }
    if (this.ding) {
      const p = plekStrand(v), g = this.e.hoogte(p.x, p.z), drijft = g < ZEE - 0.1, d = this.ding; d.position.set(p.x, drijft ? ZEE - 0.12 + Math.sin(t * 1.8) * 0.06 : g - 0.04, p.z); const zwemt = v.soort === 'schildpad';
      d.rotation.y = zwemt ? (v.fase === 'weg' ? 0 : v.fase === 'drijft' ? Math.PI : v.draai) : v.draai; d.children[0].rotation.x = drijft ? Math.sin(t * 1.3) * 0.12 : 0; if (zwemt && v.fase !== 'ligt') d.children[0].rotation.y = Math.sin(t * 5) * 0.12;
      const ligt = v.fase === 'ligt' && !spel.mensen.some(m => m.taak?.soort === 'strand') && document.getElementById('ring').classList.contains('verborgen'); this.wolk.visible = ligt; if (ligt) { const s = 1.15 + Math.sin(t * 3) * 0.06; this.wolk.scale.set(s, s, 1); this.wolk.position.y = STRAND[v.soort].maat * 0.6 + 0.5 + Math.abs(Math.sin(t * 2.4)) * 0.16; }
    }
    this.kruis.visible = !!spel.kruis; if (spel.kruis) this.kruis.position.set(spel.kruis.x, this.e.hoogte(spel.kruis.x, spel.kruis.z) + 0.06, spel.kruis.z);
    for (const n of [...this.netten]) { n.t += dt; const q = Math.min(1, n.t / 0.7); n.o.scale.setScalar(0.4 + q * 1.1); n.o.position.set(n.x, ZEE + 0.02 + Math.sin(q * Math.PI) * 1.4 - (n.t > 1.2 ? Math.min(0.2, (n.t - 1.2) * 0.2) : 0), n.z - 2.2 * (1 - q)); if (n.t > 5.4) { this.groep.remove(n.o); this.netten.splice(this.netten.indexOf(n), 1); } }
    // het feest: gekleurde snippers boven het vuur
    const f = spel.feest; if (f && f.klok < FEEST_S - 2 && Math.random() < dt * 26) { const k = KLEUR[Math.floor(Math.random() * 5)], h = Math.random() * 6.28, s = 1 + Math.random() * 2.2; this.w.stof.zet({ x: f.x, y: this.e.hoogte(f.x, f.z) + 1.4, z: f.z, vx: Math.cos(h) * s, vy: 4 + Math.random() * 2.5, vz: Math.sin(h) * s, zw: 4.5, wrijving: 0.8, maat: 0.21, duur: 2.2, r: k[0], g: k[1], b: k[2] }); }
  }
  net(x, z) { const o = this.w.kloon('a_net'); this.groep.add(o); this.netten.push({ o, x, z, t: 0 }); }
}

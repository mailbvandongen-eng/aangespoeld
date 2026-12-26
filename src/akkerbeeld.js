// Akkers in beeld: rijen gewas die zichtbaar groeien, en een wolkje als er iets moet gebeuren. Drie gewassen om en om.
import { THREE } from './wereld.js';
import { akkerWerk } from './regels.js';
const GEWAS = [ // per gewas: [vanaf welke groei, model, schaal bij begin, schaal bij eind]
  [[0, 'f_blad1', 0.5, 1.6], [0.3, 'f_mais', 0.3, 0.95]],
  [[0, 'f_blad1', 0.5, 1.7], [0.55, 'f_pompoen', 0.12, 0.62]],
  [[0, 'f_blad1', 0.4, 1.3], [0.45, 'f_wortel', 0.7, 1.5]],
];
export const OOGSTBEELD = ['f_mais', 'f_pompoen', 'f_wortel'];
export class AkkerBeeld {
  constructor(w, e, wolkje) { this.w = w; this.e = e; this.wolkje = wolkje; this.velden = new Map(); this.klok = 0; }
  stap(spel, dt) {
    this.klok -= dt; const nu = this.klok <= 0; if (nu) this.klok = 0.4;
    for (const g of spel.gebouwen) if (g.type === 'akker' && g.klaar) {
      let v = this.velden.get(g.id); if (!v) { v = { planten: [], stand: -1, groep: new THREE.Group() }; this.w.groep.add(v.groep); this.velden.set(g.id, v); }
      if (nu) this.teken(g, v);
      const werk = akkerWerk(spel, g), bezig = spel.mensen.some(m => m.taak?.soort === 'akker'), wat = !bezig && werk ? { zaai: 'akker', giet: 'water', oogst: 'oogst' }[werk] : null;
      if (!wat) { if (v.wolk) v.wolk.visible = false; continue; }
      if (!v.wolk) { v.wolk = new THREE.Sprite(); v.wolk.renderOrder = 9; v.wolk.center.set(0.5, 0); this.w.groep.add(v.wolk); }
      v.wolk.visible = true; v.wolk.material = this.wolkje(wat, werk === 'giet'); v.wolk.scale.set(1.3, 1.3, 1); v.wolk.position.set(g.x, this.e.hoogte(g.x, g.z) + 1.9 + Math.sin(performance.now() / 500) * 0.06, g.z);
    }
  }
  teken(g, v) {
    const w = g.gewas, lijst = GEWAS[g.nr ?? 0], i = w ? (w.groei >= lijst[1][0] ? 1 : 0) : -1;
    if (i !== v.stand) { for (const p of v.planten) { v.groep.remove(p.im); p.im.dispose(); } v.planten = []; v.stand = i;
      if (i >= 0) { const bron = this.w.mod[lijst[i][1]].scene; bron.updateMatrixWorld(true); bron.traverse(o => { if (o.isMesh) { const im = new THREE.InstancedMesh(o.geometry, o.material, 20); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; v.groep.add(im); v.planten.push({ im, lokaal: o.matrixWorld.clone() }); } }); } }
    if (!w) return; const [van, , s0, s1] = lijst[i], tot = lijst[i + 1]?.[0] ?? 1, f = Math.min(1, (w.groei - van) / (tot - van)), q = new THREE.Quaternion(), as = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4();
    for (const p of v.planten) { for (let n = 0; n < 20; n++) { const r = Math.abs(Math.sin(n * 12.9 + g.x) * 4375.5) % 1, x = g.x - 2 + (n % 5) + (r - 0.5) * 0.25, z = g.z - 1.4 + Math.floor(n / 5) * 0.95, s = (s0 + (s1 - s0) * f) * (0.85 + r * 0.3); M.compose(new THREE.Vector3(x, this.e.hoogte(x, z) + 0.06, z), q.setFromAxisAngle(as, r * 6.28), new THREE.Vector3(s, s, s)).multiply(p.lokaal); p.im.setMatrixAt(n, M); } p.im.instanceMatrix.needsUpdate = true; }
  }
}

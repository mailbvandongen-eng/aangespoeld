// Knipt de KayKit-bosjes (k_trees_*) in losse bomen: elke boom een eigen model (k_los_<bron>_<n>), voet op (0,0,0).
// Zo blijft het bos er hetzelfde uitzien, maar valt bij kappen maar één boom om. node tools/bomen.mjs
import { NodeIO } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { prune, weld, meshopt, dedup } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder, MeshoptDecoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import fs from 'fs';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const MAP = new URL('../assets/modellen/', import.meta.url).pathname;
const BRONNEN = ['k_trees_A_medium', 'k_trees_A_large', 'k_trees_B_medium', 'k_trees_B_large'];
const uit = {};
for (const bron of BRONNEN) {
  const doc = await io.read(MAP + bron + '.glb');
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const node = doc.getRoot().listNodes().find(n => n.getMesh());
  const pos = prim.getAttribute('POSITION'), idx = prim.getIndices();
  const nv = pos.getCount(), P = [], tmp = [];
  for (let i = 0; i < nv; i++) P.push(pos.getElement(i, []));
  // losse delen: hoekpunten verbinden via driehoeken én via gelijke positie
  const ouder = new Int32Array(nv).map((_, i) => i), vind = (a) => { while (ouder[a] !== a) a = ouder[a] = ouder[ouder[a]]; return a; }, een = (a, b) => { a = vind(a); b = vind(b); if (a !== b) ouder[a] = b; };
  const tri = []; for (let i = 0; i < idx.getCount(); i += 3) { const t = [idx.getScalar(i), idx.getScalar(i + 1), idx.getScalar(i + 2)]; tri.push(t); een(t[0], t[1]); een(t[1], t[2]); }
  const sleutel = new Map(); P.forEach((p, i) => { const k = p.map(v => Math.round(v * 1e4)).join(','); if (sleutel.has(k)) een(i, sleutel.get(k)); else sleutel.set(k, i); });
  const delen = new Map(); P.forEach((p, i) => { const r = vind(i); let d = delen.get(r); if (!d) delen.set(r, d = { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9], n: 0, cx: 0, cz: 0 }); for (let a = 0; a < 3; a++) { d.min[a] = Math.min(d.min[a], p[a]); d.max[a] = Math.max(d.max[a], p[a]); } d.n++; d.cx += p[0]; d.cz += p[2]; });
  const lijst = [...delen.entries()].map(([r, d]) => ({ r, ...d, cx: d.cx / d.n, cz: d.cz / d.n }));
  const laagste = Math.min(...lijst.map(d => d.min[1]));
  // stammen: staan op de grond
  const stammen = lijst.filter(d => d.min[1] < laagste + 0.05 * (Math.max(...lijst.map(d => d.max[1])) - laagste));
  if (lijst.length !== stammen.length) throw new Error(bron + ': niet elk deel staat op de grond');
  console.log(bron, 'delen', lijst.length, 'stammen', stammen.length, stammen.map(s => `(${s.cx.toFixed(2)},${s.cz.toFixed(2)} h${(s.max[1]-s.min[1]).toFixed(2)})`).join(' '));
  const bij = new Map(); for (const d of lijst) { let best = stammen[0], bd = 1e9; for (const s of stammen) { const dd = Math.hypot(d.cx - s.cx, d.cz - s.cz); if (dd < bd) { bd = dd; best = s; } } bij.set(d.r, best); }
  uit[bron] = [];
  stammen.forEach((s, n) => {
    const naam = `k_los_${bron.slice(8)}_${n}`;
    const d2 = io.readBinary ? null : null;
    const t = node.getTranslation(), sc = node.getScale()[0];
    uit[bron].push({ naam, x: +(t[0] + sc * s.cx).toFixed(4), y: +(t[1] + sc * laagste).toFixed(4), z: +(t[2] + sc * s.cz).toFixed(4) });
    tmp.push({ s, naam });
  });
  for (const { s, naam } of tmp) {
    const kopie = await io.readBinary(await io.writeBinary(doc));
    const pr = kopie.getRoot().listMeshes()[0].listPrimitives()[0];
    const nieuweIdx = []; for (const t of tri) if (bij.get(vind(t[0])) === s) nieuweIdx.push(...t);
    pr.getIndices().setArray(new Uint32Array(nieuweIdx));
    // voet naar (0,0,0)
    const ps = pr.getAttribute('POSITION'), a = new Float32Array(ps.getCount() * 3);
    for (let i = 0; i < ps.getCount(); i++) { const p = P[i]; a[i * 3] = p[0] - s.cx; a[i * 3 + 1] = p[1] - laagste; a[i * 3 + 2] = p[2] - s.cz; }
    ps.setArray(a).setNormalized(false); if (ps.getComponentType && ps.getComponentType() !== 5126) {}
    const nd = kopie.getRoot().listNodes().find(n => n.getMesh()); nd.setTranslation([0, 0, 0]).setName(naam);
    await kopie.transform(prune({ keepAttributes: true }), dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    await io.write(MAP + naam + '.glb', kopie);
  }
  tmp.length = 0;
}
fs.writeFileSync(new URL('../src/bosjes.js', import.meta.url).pathname, '// Gemaakt door tools/bomen.mjs: waar elke losse boom in een KayKit-bosje staat (in meters van het bosje, vóór schalen).\nexport const BOSJES = ' + JSON.stringify(uit, null, 0).replace(/\],/g, '],\n  ') + ';\n');
fs.writeFileSync(new URL('../assets/modellen.json', import.meta.url).pathname, JSON.stringify(fs.readdirSync(MAP).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).sort()));

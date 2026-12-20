// Tropisch bos (Bob 21-12: "fix het en hou je niet in"): ronde cartoonbomen en cartoonpalmen van Quaternius (CC0, via Poly Pizza),
// plus varen en grote bladplant uit Quaternius' Stylized Nature MegaKit. Vereenvoudigd voor de iPhone, voet op (0,0,0),
// frissere bladkleur. Een groepje bomen wordt geknipt in losse bomen (elke boom apart te kappen).
// Bronnen ophalen: python3 tools/pizza.py werkt met poly.pizza; ids staan hieronder. node tools/tropisch.mjs
import { NodeIO } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { prune, dedup, weld, meshopt, simplify, clearNodeTransform, flatten, textureCompress } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import fs from 'fs';
import sharp from '/root/tools/homo-assets/node_modules/sharp/dist/index.cjs';
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const KAND = '/root/aang-test/kand/', MEGA = '/tmp/aang-dl/glb/', UIT = new URL('../assets/modellen/', import.meta.url).pathname;
// [bron, naam, vereenvoudig tot (fractie), splitsen?]
const LIJST = [
  [KAND + 'pz_i4QMw4L64D.glb', 't_rond', 0.7],       // Quaternius "Tree" (Poly Pizza i4QMw4L64D): ronde kruin
  [KAND + 'pz_9nvGuZlbpE.glb', 't_scherm', 0.4],      // Quaternius "Tree" (9nvGuZlbpE): schermboom
  [KAND + 'pz_jUzojhHoYR.glb', 't_groep', 0.7, true], // Quaternius "Trees" (jUzojhHoYR): groepje schermbomen → losse bomen
  [KAND + 'pz_DsrrAYmucG.glb', 't_palm_1', 0.3],      // Quaternius "Palm Tree" (DsrrAYmucG)
  [KAND + 'pz_P0tgwyXBgr.glb', 't_palm_2', 0.3],      // Quaternius "Palm Tree" (P0tgwyXBgr)
  [KAND + 'pz_A6cKJYFsIb.glb', 't_palm_3', 0.3],      // Quaternius "Palm Tree" (A6cKJYFsIb)
  [MEGA + 'Styliz_Fern.glb', 't_varen', 1],
  [KAND + 'pz_fH1zmvjPNx.glb', 'z_speer', 0.6],          // Quaternius "Spear" (Poly Pizza fH1zmvjPNx): visspeer           // Stylized Nature MegaKit
  [MEGA + 'Styliz_Plant_Big.glb', 't_blad', 1],
];
// tropisch groen in plaats van olijf
const KLEUR = { Tree_Green: [0.13, 0.42, 0.07], Green: [0.13, 0.42, 0.07], Tree_Wood: [0.22, 0.12, 0.05], Wood: [0.25, 0.14, 0.06], Brown: [0.28, 0.14, 0.06] };
const uit = {};
async function klaarmaken(doc, fractie) {
  for (const n of doc.getRoot().listNodes()) if (n.getMesh()) clearNodeTransform(n);
  for (const m of doc.getRoot().listMaterials()) { const k = KLEUR[m.getName()]; if (k) m.setBaseColorFactor([...k, 1]); m.setMetallicFactor(0); m.setRoughnessFactor(0.85); }
  await doc.transform(flatten(), weld());
  await doc.transform(textureCompress({ encoder: sharp, resize: [512, 512] }));
  if (fractie < 1) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: fractie, error: 0.008, lockBorder: false }));
}
function punten(doc) { // alle hoekpunten (na clearNodeTransform: wereld = lokaal)
  const lijst = [];
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i++) lijst.push(a.getElement(i, [])); }
  return lijst;
}
function verschuif(doc, dx, dy, dz) {
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'), arr = new Float32Array(a.getCount() * 3); for (let i = 0; i < a.getCount(); i++) { const v = a.getElement(i, []); arr[i * 3] = v[0] + dx; arr[i * 3 + 1] = v[1] + dy; arr[i * 3 + 2] = v[2] + dz; } a.setArray(arr).setNormalized(false); }
}
function maat(doc) { const ps = punten(doc); const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const p of ps) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], p[a]); mx[a] = Math.max(mx[a], p[a]); } return { mn, mx }; }
let tris = (doc) => doc.getRoot().listMeshes().reduce((t, m) => t + m.listPrimitives().reduce((s, p) => s + (p.getIndices()?.getCount() || 0) / 3, 0), 0);
for (const [bron, naam, fractie, splits] of LIJST) {
  const doc = await io.read(bron); await klaarmaken(doc, fractie);
  if (!splits) {
    // voet in het midden van de stam op (0,0,0): stam = laagste 10% van de hoogte
    const ps = punten(doc), { mn, mx } = maat(doc), voet = ps.filter(p => p[1] < mn[1] + (mx[1] - mn[1]) * 0.1);
    const cx = voet.reduce((s, p) => s + p[0], 0) / voet.length, cz = voet.reduce((s, p) => s + p[2], 0) / voet.length;
    verschuif(doc, -cx, -mn[1], -cz);
    await doc.transform(dedup(), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    await io.write(UIT + naam + '.glb', doc); console.log(naam, Math.round(tris(doc)), 'driehoeken, hoogte', (mx[1] - mn[1]).toFixed(2));
    continue;
  }
  // groepje: losse delen zoeken (per primitive), stammen = delen die de grond raken, kruinen bij de dichtste stam
  const delen = [], { mn, mx } = maat(doc), H = mx[1] - mn[1];
  for (const m of doc.getRoot().listMeshes()) for (const [pi, p] of m.listPrimitives().entries()) {
    const a = p.getAttribute('POSITION'), idx = p.getIndices(), n = a.getCount();
    const ouder = new Int32Array(n).map((_, i) => i), vind = (x) => { while (ouder[x] !== x) x = ouder[x] = ouder[ouder[x]]; return x; };
    const tri = []; for (let i = 0; i < idx.getCount(); i += 3) { const t = [idx.getScalar(i), idx.getScalar(i + 1), idx.getScalar(i + 2)]; tri.push(t); ouder[vind(t[0])] = vind(t[1]); ouder[vind(t[1])] = vind(t[2]); }
    const per = new Map(); for (const t of tri) { const r = vind(t[0]); (per.get(r) || per.set(r, []).get(r)).push(t); }
    for (const ts of per.values()) { let sx = 0, sz = 0, k = 0, lo = 1e9; for (const t of ts) for (const v of t) { const q = a.getElement(v, []); sx += q[0]; sz += q[2]; k++; lo = Math.min(lo, q[1]); } delen.push({ p, pi, ts, cx: sx / k, cz: sz / k, lo }); }
  }
  const stammen = delen.filter(d => d.lo < mn[1] + H * 0.04);
  for (const d of delen) { let b = null, bd = 1e9; for (const s of stammen) { const dd = Math.hypot(d.cx - s.cx, d.cz - s.cz); if (dd < bd) { bd = dd; b = s; } } d.stam = b; }
  uit[naam] = [];
  for (const [n, s] of stammen.entries()) {
    const kopie = await io.readBinary(await io.writeBinary(doc));
    const prims = kopie.getRoot().listMeshes().flatMap(m => m.listPrimitives());
    const origPrims = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives());
    prims.forEach((p, i) => { const eigen = delen.filter(d => d.stam === s && d.p === origPrims[i]).flatMap(d => d.ts.flat()); p.getIndices().setArray(new Uint32Array(eigen.length ? eigen : [0, 0, 0])); });
    verschuif(kopie, -s.cx, -mn[1], -s.cz);
    await kopie.transform(prune({ keepAttributes: true }), dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    const nm = `${naam}_${n}`; await io.write(UIT + nm + '.glb', kopie); uit[naam].push({ naam: nm, x: +s.cx.toFixed(3), z: +s.cz.toFixed(3) });
  }
  console.log(naam, stammen.length, 'losse bomen, groepbreedte', (mx[0] - mn[0]).toFixed(2), 'hoogte', H.toFixed(2));
}
fs.writeFileSync(new URL('../src/tropisch.js', import.meta.url).pathname, '// Gemaakt door tools/tropisch.mjs: waar elke losse boom in een groepje staat (modeleenheden).\nexport const GROEPEN = ' + JSON.stringify(uit) + ';\n');
fs.writeFileSync(new URL('../assets/modellen.json', import.meta.url).pathname, JSON.stringify(fs.readdirSync(UIT).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).sort()));

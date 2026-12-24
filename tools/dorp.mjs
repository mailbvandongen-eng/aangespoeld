// Gebouwen voor het dorp: Quaternius (CC0, via Poly Pizza; ids hieronder, ophalen met tools/pizza.py) en de zaagbok uit zijn Pirate Kit.
// Geraamte en eindgebouw hebben hetzelfde grondvlak: zo bouwen ze zichtbaar in fases. Warmer hout, midden op (0,0). node tools/dorp.mjs
import { NodeIO, getBounds } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { prune, dedup, weld, meshopt, clearNodeTransform, textureCompress } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import sharp from '/root/tools/homo-assets/node_modules/sharp/dist/index.cjs';
import fs from 'fs';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const K = '/root/aang-test/kand/', UIT = new URL('../assets/modellen/', import.meta.url).pathname;
const KLEUR = { Wood: [0.36, 0.19, 0.08], Wood_Light: [0.62, 0.38, 0.17], Stone: [0.42, 0.40, 0.36] };
// [bron, naam, midden x] – hut, zagerij en hun geraamte delen hetzelfde midden
for (const [bron, naam, mx] of [['pz_wxi3kAu5ey', 'd_hut', 0.3], ['pz_dlMcSexDWI', 'd_hut_geraamte', 0.3], ['pz_HuzLJcbUd2', 'd_loods', 0.3], ['pz_4MJWbyd6vw', 'd_schuil', 0], ['pz_I0IzdnH2iN', 'd_schuil_geraamte', 0], ['Pirate_Sawmill', 'd_zaagbok', 0.68]]) {
  const doc = await io.read(K + bron + '.glb');
  for (const n of doc.getRoot().listNodes()) if (n.getMesh()) clearNodeTransform(n);
  for (const m of doc.getRoot().listMaterials()) { const k = KLEUR[m.getName()]; if (k) m.setBaseColorFactor([...k, 1]); m.setMetallicFactor(0).setRoughnessFactor(0.9); }
  for (const n of doc.getRoot().listScenes()[0].listChildren()) { const t = n.getTranslation(); n.setTranslation([t[0] - mx, t[1], t[2]]); }
  await doc.transform(dedup(), prune({ keepAttributes: true }), weld(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 88 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(UIT + naam + '.glb', doc); const b = getBounds(doc.getRoot().listScenes()[0]);
  console.log(naam, Math.round(fs.statSync(UIT + naam + '.glb').size / 1024), 'kB', b.min.map(v => v.toFixed(2)).join(','), b.max.map(v => v.toFixed(2)).join(','));
}

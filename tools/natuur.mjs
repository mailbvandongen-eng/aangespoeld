// Splitst de Quaternius Ultimate Stylized Nature Pack-groepen (Poly Pizza) in losse modellen: q_<groep>_<n>.glb
// node tools/natuur.mjs   (bron: /root/aang-test/dl/g/*.glb)
import { NodeIO } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { prune, dedup, weld, meshopt } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import fs from 'fs';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const BRON = '/root/aang-test/dl/g/', UIT = new URL('../assets/modellen/', import.meta.url).pathname;
const GROEPEN = { Trees: 'boom', Palm_Trees: 'palm', Bushes: 'struik', Flower_Bushes: 'bloemstruik', Flowers: 'bloem', Rocks: 'rots', Grass: 'gras', Birch_Trees: 'berk', Maple_Trees: 'esdoorn', Pine_Trees: 'den', Dead_Trees: 'dood' };
for (const [groep, naam] of Object.entries(GROEPEN)) {
  const n = (await io.read(BRON + groep + '.glb')).getRoot().listScenes()[0].listChildren()[0].listChildren().length;
  for (let i = 0; i < n; i++) {
    const doc = await io.read(BRON + groep + '.glb');
    const wortel = doc.getRoot().listScenes()[0].listChildren()[0];
    wortel.listChildren().forEach((k, j) => { if (j !== i) k.dispose(); else { const t = k.getTranslation(); k.setTranslation([0, t[1], 0]); } });
    await doc.transform(dedup(), prune({ keepAttributes: true }), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
    await io.write(`${UIT}q_${naam}_${i}.glb`, doc);
  }
  console.log(groep, n);
}

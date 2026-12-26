// Gewassen, akkergrond en hek (CC0): Quaternius via Poly Pizza (8BQFbUMOeC akkergrond, IhhB7kGaAQ maïs, bvLvqnU1jX pompoen, lPspzfC8Pu tarwe),
// Kenney Nature Kit (blad, wortel) en Survival Kit (hek, poort, schoffel). Frissere kleuren. node tools/akker.mjs
import { NodeIO } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { prune, dedup, weld, meshopt, simplify, textureCompress } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder, MeshoptSimplifier } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import sharp from '/root/tools/homo-assets/node_modules/sharp/dist/index.cjs';
import fs from 'fs';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const K = '/root/aang-test/kand/', UIT = new URL('../assets/modellen/', import.meta.url).pathname;
const KLEUR = { Dirt: [0.17, 0.085, 0.035], Green: [0.13, 0.36, 0.06], Yellow: [0.85, 0.55, 0.08], Brown: [0.2, 0.28, 0.06], Orange: [0.85, 0.26, 0.03], grass: [0.14, 0.42, 0.07], leafsFall: [0.9, 0.3, 0.05] };
for (const [bron, naam, f] of [['pz_8BQFbUMOeC', 'f_aarde', 0.5], ['pz_IhhB7kGaAQ', 'f_mais', 0.6], ['pz_bvLvqnU1jX', 'f_pompoen', 0.6], ['pz_lPspzfC8Pu', 'f_tarwe', 1], ['crops_leafsStageA', 'f_blad1', 1], ['crops_leafsStageB', 'f_blad2', 1], ['crop_carrot', 'f_wortel', 1], ['sv_fence', 'f_hek', 1], ['sv_poort', 'f_poort', 1], ['tool-hoe', 'tool-hoe', 1]]) {
  const doc = await io.read(K + bron + '.glb');
  for (const m of doc.getRoot().listMaterials()) { const k = KLEUR[m.getName()]; if (k) m.setBaseColorFactor([...k, 1]); m.setMetallicFactor(0).setRoughnessFactor(0.9); }
  await doc.transform(dedup(), prune({ keepAttributes: true }), weld()); if (f < 1) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: f, error: 0.01 }));
  await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 90 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(UIT + naam + '.glb', doc); console.log(naam, Math.round(fs.statSync(UIT + naam + '.glb').size / 1024), 'kB');
}

// Pakt de modellen uit tools/blender/gebouwen.py klein in voor de telefoon. node tools/gebouwen.mjs
import { NodeIO, getBounds } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { prune, dedup, weld, meshopt, textureCompress, join, flatten } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import sharp from '/root/tools/homo-assets/node_modules/sharp/dist/index.cjs';
import fs from 'fs';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const BRON = '/root/data/aang-bron/uit/', UIT = new URL('../assets/modellen/', import.meta.url).pathname;
for (const f of fs.readdirSync(BRON).filter(f => f.endsWith('.glb') && (process.argv.length < 3 || process.argv.includes(f.slice(0, -4))))) {
  const doc = await io.read(BRON + f); for (const m of doc.getRoot().listMaterials()) { m.setMetallicFactor(0).setRoughnessFactor(0.9); if (/^hexagons/.test(m.getName()) && m.getBaseColorTexture()) m.setBaseColorTexture(null).setName('atlas'); } // KayKit: het spel heeft die kleurenkaart al, één keer voor alles
  await doc.transform(dedup(), flatten(), join(), prune({ keepAttributes: true }), weld(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 90 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(UIT + f, doc); const b = getBounds(doc.getRoot().listScenes()[0]);
  console.log(f, Math.round(fs.statSync(UIT + f).size / 1024), 'kB', doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).length, 'delen', b.min.map(v => v.toFixed(2)).join(','), b.max.map(v => v.toFixed(2)).join(','));
}

// Plaatjes in de modellen verkleinen: 512 px WebP (van 37 naar een paar MB, op telefoon geen zichtbaar verschil). node tools/textuur.mjs
import { NodeIO } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { textureCompress, meshopt } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder, MeshoptDecoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import sharp from '/root/tools/homo-assets/node_modules/sharp/dist/index.cjs';
import fs from 'fs';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const MAP = new URL('../assets/modellen/', import.meta.url).pathname;
for (const f of fs.readdirSync(MAP).filter(f => /^[qtz]_.*glb$/.test(f))) {
  const voor = fs.statSync(MAP + f).size; if (voor < 60000) continue;
  const doc = await io.read(MAP + f); if (doc.getRoot().listTextures().every(t => t.getMimeType() === 'image/webp')) continue;
  await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 88 }));
  await io.write(MAP + f, doc); console.log(f, Math.round(voor / 1024), '→', Math.round(fs.statSync(MAP + f).size / 1024), 'kB');
}

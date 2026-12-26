// Boten, steiger, dorpen en uitkijktoren. Kenney Pirate Kit (schepen, steiger, vlag), KayKit Medieval Hexagon Pack (huizen, markt, tent, put, toren). CC0.
// De extra mensen (m_*) komen uit Quaternius' Ultimate Animated Character Pack, zie tools/mensen.mjs. node tools/eilanden.mjs
import { NodeIO, getBounds } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { prune, dedup, weld, meshopt, textureCompress } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder, MeshoptDecoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import sharp from '/root/tools/homo-assets/node_modules/sharp/dist/index.cjs';
import fs from 'fs';
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const K = '/root/aang-test/kand/', UIT = new URL('../assets/modellen/', import.meta.url).pathname;
for (const [bron, naam] of [['ship-small', 'b_schip'], ['ship-pirate-small', 'b_rover'], ['structure-platform-dock', 'b_steiger'], ['flag-pirate', 'b_vlag'], ['chest', 'b_kist'], ['boat-row-large', 'boat-row-large'], ['home_A_blue', 'k_huisA'], ['home_B_red', 'k_huisB'], ['market_red', 'k_markt'], ['tent', 'k_tent'], ['well_red', 'k_put'], ['tower_A_blue', 'k_toren']]) {
  const doc = await io.read(K + bron + '.glb'), b = getBounds(doc.getRoot().listScenes()[0]);
  await doc.transform(dedup(), prune({ keepAttributes: true }), weld(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 90 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(UIT + naam + '.glb', doc); console.log(naam, Math.round(fs.statSync(UIT + naam + '.glb').size / 1024), 'kB', b.min.map(v => v.toFixed(2)).join(','), b.max.map(v => v.toFixed(2)).join(','));
}

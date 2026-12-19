// Maakt de modellen klein voor het spel (meshopt). Bronnen in /tmp/aang-dl (zie README: "Bronnen opnieuw ophalen").
// node tools/modellen.mjs
import { NodeIO } from '/root/tools/homo-assets/node_modules/@gltf-transform/core/dist/index.js';
import { prune, dedup, weld, meshopt } from '/root/tools/homo-assets/node_modules/@gltf-transform/functions/dist/index.js';
import { ALL_EXTENSIONS } from '/root/tools/homo-assets/node_modules/@gltf-transform/extensions/dist/index.js';
import { MeshoptEncoder } from '/root/tools/homo-assets/node_modules/meshoptimizer/index.js';
import fs from 'fs';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const K = '/tmp/aang-dl/kenney', UIT = new URL('../assets/modellen/', import.meta.url).pathname; fs.mkdirSync(UIT, { recursive: true });
export const LIJST = {
  [`${K}/mini-characters/Models/GLB format`]: [...'abcdefg'].map(l => 'character-male-' + l).concat([...'abcdef'].map(l => 'character-female-' + l), ['character-worker']),
  [`${K}/survival-kit/Models/GLB format`]: ['tool-axe', 'tool-hammer', 'tool-pickaxe', 'tool-shovel', 'campfire-pit', 'campfire-stand', 'campfire-fishing-stand', 'tent-canvas', 'tent', 'bedroll', 'bedroll-packed', 'box-large', 'box-large-open', 'box', 'box-open', 'barrel', 'chest', 'bucket', 'bottle', 'resource-wood', 'resource-planks', 'resource-stone', 'workbench', 'structure-canvas', 'fish', 'fish-large', 'signpost'],
  [`${K}/nature-kit/Models/GLTF format`]: ['tree_default', 'tree_oak', 'tree_fat', 'tree_detailed', 'tree_palmTall', 'tree_palmBend', 'tree_palm', 'tree_pineDefaultA', 'tree_pineRoundC', 'tree_plateau', 'tree_simple', 'plant_bushLarge', 'plant_bush', 'plant_bushDetailed', 'flower_redA', 'flower_yellowB', 'flower_purpleC', 'flower_redC', 'flower_yellowA', 'flower_purpleA', 'grass', 'grass_large', 'grass_leafsLarge', 'mushroom_redGroup', 'mushroom_tanGroup', 'rock_largeA', 'rock_largeC', 'rock_smallA', 'rock_smallC', 'stone_tallA', 'stone_largeB', 'stump_roundDetailed', 'stump_round', 'log', 'log_large', 'log_stack', 'log_stackLarge', 'campfire_logs', 'canoe', 'canoe_paddle', 'tent_detailedOpen', 'lily_large'],
  [`${K}/watercraft-kit/Models/GLB format`]: ['ship-ocean-liner', 'boat-row-large', 'boat-row-small', 'cargo-container-a', 'cargo-container-b', 'buoy'],
};
let tot = 0;
for (const [map, namen] of Object.entries(LIJST)) for (const naam of namen) {
  const doc = await io.read(`${map}/${naam}.glb`);
  await doc.transform(dedup(), prune({ keepAttributes: true }), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(UIT + naam + '.glb', doc); tot += fs.statSync(UIT + naam + '.glb').size;
}
console.log(fs.readdirSync(UIT).length, 'modellen,', Math.round(tot / 1024), 'kB');
fs.writeFileSync(new URL('../assets/modellen.json', import.meta.url).pathname, JSON.stringify(fs.readdirSync(UIT).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).sort()));

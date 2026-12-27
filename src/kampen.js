// De kampen van de Wreckers op de kleine eilanden (Bob 27-12): waar staat wat, waar lopen de wachters. Zonder three.js.
// Alles is hard en breekt ook het zicht: achter een muur, tent of stapel kisten ben je veilig.
export const KAMPEN = {
  // rond = looprondes van de wachters (meters vanaf de vlag), torens = [x, z, beginhoek]
  palm:  { buit: { ijzer: 8, planken: 16, eten: 20 }, geschenk: { eten: 40, planken: 20 }, torens: [[-7.5, -4, 0.5]], rond: [[[6, 6], [6, -6], [-3, -9]], [[-9, 6], [1, 4], [-6, 10]]],
    muren: [[-3.6, 7.2, 0], [4.6, 8.4, 0], [9, 1.5, 1], [-10.5, 1.5, 1], [2.5, -5.6, 0]], tenten: [[5, -2.6], [-2.6, -4.4]], spullen: [['box-large', -4.6, 3.4, 2.6], ['barrel', 3.4, 3.2, 2.2], ['log_stack', 7.4, 11.4, 2.2], ['barrel', -8.8, 9.6, 2.2]] },
  ijzer: { buit: { ijzer: 16, planken: 24, eten: 20 }, geschenk: { eten: 60, klei: 30 }, torens: [[8, 3.5, 2.5]], rond: [[[-7, 7], [-8, -5], [-1, -4]], [[3, 9], [10, 8], [9, -4], [2, 3]], [[-13, 1], [-4, 12]]],
    muren: [[-5, 6.4, 0], [1.4, 6.4, 0], [-6.4, 0.5, 1], [5.6, -1, 1], [0, -8, 0], [-11, 8, 1], [11.6, 0, 1]], tenten: [[-3, -4.6], [3.4, -5]], spullen: [['box-large', 3, 2.6, 2.6], ['barrel', -3.4, 2.6, 2.2], ['z_ton', 7, 10.4, 1.3], ['log_stack', -8.2, 11.4, 2.2]] },
  rots:  { buit: { ijzer: 24, planken: 30, eten: 30, klei: 20 }, geschenk: { eten: 80, ijzer: 30 }, torens: [[-8.5, 4, 0.2], [8.5, -3, 3.4]], rond: [[[-3, 9], [8, 9], [8, 3]], [[-4, -3], [4, -4], [3, 4], [-4, 4]], [[-13, -2], [-6, -9]], [[12, 5], [5, 13], [-5, 13]]],
    muren: [[-5.4, 6.6, 0], [-1.8, 6.6, 0], [5, 6.6, 0], [-6.4, 0, 1], [6, 1.5, 1], [-2, -7, 0], [2, -7, 0], [-12, 8.5, 1], [12, 0.5, 1]], tenten: [[-2.8, -4], [3.2, 9.6]], spullen: [['box-large', -3.4, 2.4, 2.6], ['barrel', 2.6, -2.4, 2.2], ['z_ton', 9.6, 7, 1.3], ['box-large', -8.6, 10.6, 2.6], ['barrel', -1, 11.4, 2.2]] },
};
export const VLAG_R = 1.9;
const cache = new Map();
export function kampPlek(e, k, id) { // k.kampen wordt één keer bepaald in verkennen.js
  if (cache.get(id)?.e === e) return cache.get(id); const d = KAMPEN[id], c = k.kampen[id], dingen = [], bij = (model, x, z, s, draai, vorm) => dingen.push({ model, x: c.x + x, z: c.z + z, s, draai, vorm });
  for (const [x, z, dwars] of d.muren) bij('r_muur', x, z, 3.1, dwars ? 0 : Math.PI / 2, dwars ? { hx: 0.2, hz: 1.75 } : { hx: 1.75, hz: 0.2 });
  for (const [x, z] of d.tenten) bij('k_tent', x, z, 7, x * 0.06, { hx: 2, hz: 2 });
  for (const [m, x, z, s] of d.spullen) bij(m, x, z, s, x, { r: m === 'log_stack' ? 0.9 : m === 'box-large' ? 0.85 : 0.6 });
  const torens = d.torens.map(([x, z, h]) => { bij('r_toren', x, z, 3.4, 0, { r: 1.35 }); return { x: c.x + x, z: c.z + z, h }; });
  const p = { e, id, x: c.x, z: c.z, dingen, torens, rond: d.rond.map(r => r.map(([x, z]) => ({ x: c.x + x, z: c.z + z }))), buit: d.buit, geschenk: d.geschenk }; cache.set(id, p); return p;
}

// Spelregels zonder beeld: de schipbreukelingen, hun taken, de voorraad en de tijd. Draait ook in node (tools/test.mjs).
import { toeval } from './terrein.js';

// De overlevenden. Ieder een eigen vak (later: vaardigheden die tellen).
export const MENSEN = [
  { id: 'henk', naam: 'Henk', beroep: 'Kapitein', model: 'character-male-c' },
  { id: 'fatima', naam: 'Fatima', beroep: 'Kok', model: 'character-female-b' },
  { id: 'joost', naam: 'Joost', beroep: 'Timmerman', model: 'character-worker' },
  { id: 'lisa', naam: 'Lisa', beroep: 'Verpleegkundige', model: 'character-female-e' },
  { id: 'kees', naam: 'Kees', beroep: 'Monteur', model: 'character-male-e' },
  { id: 'mei', naam: 'Mei', beroep: 'Bioloog', model: 'character-female-c' },
  { id: 'ali', naam: 'Ali', beroep: 'Visser', model: 'character-male-a' },
  { id: 'sam', naam: 'Sam', beroep: 'Scholier', model: 'character-female-d', kind: true },
];
export const UUR_S = 30;               // één uur op het eiland = 30 seconden
export const KAP_SLAGEN = 6;           // zoveel bijlslagen voor één boom
export const HOUT_PER_BOOM = 4;
export const LOOP = 2.2;               // meter per seconde
export const DRAAG = 1.6;              // met een stam op de schouder

// Wat er van het schip aanspoelt
const INHOUD = [
  { bijl: 1, eten: 6 }, { water: 8 }, { eten: 10 }, { bijl: 1, water: 4 }, { hamer: 1, eten: 4 }, { water: 6, eten: 4 }, { touw: 1 },
];
export function nieuwSpel(eiland, nu = Date.now()) {
  const s = eiland.strand, rnd = toeval(eiland.zaad + 99);
  const kamp = { x: s.kampX, z: s.kampZ };
  const mensen = MENSEN.map((m, i) => {
    const a = i / MENSEN.length * Math.PI * 2;
    return { id: m.id, x: kamp.x + Math.cos(a) * 3.2, z: kamp.z + Math.sin(a) * 2.6 + 1, taak: null, draagt: null, bijl: i === 0 || i === 2 };
  });
  // kisten en containers liggen verspreid over het strand
  const kisten = [];
  for (let i = 0; i < INHOUD.length; i++) {
    const x = s.x + (i - (INHOUD.length - 1) / 2) * 7 + (rnd() - 0.5) * 3;
    let z = s.z + 0.5; while (!eiland.land(x, z) && z > s.z - 12) z -= 0.5;
    kisten.push({ id: 'k' + i, x, z: z - 1.2, inhoud: INHOUD[i], soort: i % 3 === 2 ? 'container' : 'kist', open: false });
  }
  return {
    versie: 1, dag: 1, uur: 7, gemaakt: nu,
    kamp, voorraad: { hout: 0, eten: 8, water: 6, bijl: 0, hamer: 0, touw: 0 },
    mensen, kisten, gekapt: [], stammen: [], stats: { bomen: 0 },
  };
}
export const persoon = (id) => MENSEN.find(m => m.id === id);
export const bijlen = (spel) => spel.mensen.filter(m => m.bijl).length;

// ---------- opdrachten geven ----------
// Kies wie een klus doet: wie het dichtst bij is en niets doet (of de gekozen persoon)
export function kiesPersoon(spel, x, z, { nodigBijl = false, wie = null } = {}) {
  if (wie) { const m = spel.mensen.find(p => p.id === wie); if (m && (!nodigBijl || m.bijl)) return m; }
  let best = null, bd = 1e9;
  for (const m of spel.mensen) {
    if (nodigBijl && !m.bijl) continue;
    const bezig = m.taak && m.taak.soort !== 'loop' ? 50 : 0;
    const d = Math.hypot(m.x - x, m.z - z) + bezig; if (d < bd) { bd = d; best = m; }
  }
  return best;
}
export function geefKapklus(spel, boom, wie = null) {
  if (spel.gekapt.includes(boom.id)) return { fout: 'weg' };
  if (spel.mensen.some(m => m.taak?.boom === boom.id)) return { fout: 'bezig' };
  const m = kiesPersoon(spel, boom.x, boom.z, { nodigBijl: true, wie });
  if (!m) return { fout: 'bijl' };
  m.taak = { soort: 'kap', boom: boom.id, x: boom.x, z: boom.z, fase: 'heen', slagen: 0, klok: 0 }; m.draagt = null;
  return { persoon: m };
}
export function geefHaalklus(spel, kist, wie = null) {
  if (kist.open) return { fout: 'weg' };
  if (spel.mensen.some(m => m.taak?.kist === kist.id)) return { fout: 'bezig' };
  const m = kiesPersoon(spel, kist.x, kist.z, { wie }); if (!m) return { fout: 'niemand' };
  m.taak = { soort: 'haal', kist: kist.id, x: kist.x, z: kist.z, fase: 'heen', klok: 0 }; m.draagt = null;
  return { persoon: m };
}
export function stuur(spel, id, x, z) {
  const m = spel.mensen.find(p => p.id === id); if (!m) return null;
  m.taak = { soort: 'loop', x, z }; return m;
}

// ---------- de tijd loopt ----------
// stap(spel, eiland, dt) → lijst gebeurtenissen voor het beeld en het geluid
export function stap(spel, eiland, dt) {
  const ev = [];
  // klok
  spel.uur += dt / UUR_S; if (spel.uur >= 24) { spel.uur -= 24; spel.dag++; ev.push({ t: 'dag', dag: spel.dag }); }
  for (const m of spel.mensen) stapPersoon(spel, eiland, m, dt, ev);
  return ev;
}
function loopNaar(m, x, z, snel, dt) {
  const dx = x - m.x, dz = z - m.z, l = Math.hypot(dx, dz);
  if (l < 0.25) return true;
  const v = Math.min(l, snel * dt); m.x += dx / l * v; m.z += dz / l * v; m.kijk = Math.atan2(dx, dz); return false;
}
function stapPersoon(spel, e, m, dt, ev) {
  const t = m.taak; m.actie = 'staat';
  if (!t) { // 's avonds naar het kampvuur
    if (spel.uur > 19 || spel.uur < 6) { const a = MENSEN.findIndex(p => p.id === m.id) / MENSEN.length * Math.PI * 2; if (!loopNaar(m, spel.kamp.x + Math.cos(a) * 2.2, spel.kamp.z + Math.sin(a) * 2.2, LOOP * 0.7, dt)) m.actie = 'loopt'; else { m.actie = 'zit'; m.kijk = Math.atan2(spel.kamp.x - m.x, spel.kamp.z - m.z); } }
    return;
  }
  if (t.soort === 'loop') { if (loopNaar(m, t.x, t.z, LOOP, dt)) m.taak = null; else m.actie = 'loopt'; return; }
  if (t.soort === 'kap') {
    if (t.fase === 'heen') {
      // naast de boom gaan staan
      const a = Math.atan2(m.z - t.z, m.x - t.x), px = t.x + Math.cos(a) * 1.1, pz = t.z + Math.sin(a) * 1.1;
      if (loopNaar(m, px, pz, LOOP, dt)) { t.fase = 'hakken'; t.klok = 0; t.valRichting = a + Math.PI; } else m.actie = 'loopt';
      return;
    }
    if (t.fase === 'hakken') {
      m.kijk = Math.atan2(t.x - m.x, t.z - m.z); m.actie = 'hakt'; t.klok += dt;
      if (t.klok >= 0.9) { t.klok = 0; t.slagen++; ev.push({ t: 'slag', id: m.id, boom: t.boom, x: t.x, z: t.z }); }
      if (t.slagen >= KAP_SLAGEN) {
        spel.gekapt.push(t.boom); spel.stats.bomen++;
        ev.push({ t: 'valt', boom: t.boom, x: t.x, z: t.z, richting: t.valRichting });
        t.fase = 'wacht'; t.klok = 0;
      }
      return;
    }
    if (t.fase === 'wacht') { t.klok += dt; m.actie = 'staat'; if (t.klok > 1.4) { t.fase = 'terug'; m.draagt = 'stam'; ev.push({ t: 'pakt', id: m.id, wat: 'stam' }); } return; }
    if (t.fase === 'terug') {
      if (loopNaar(m, spel.kamp.x + 2.6, spel.kamp.z - 1.2, DRAAG, dt)) {
        m.draagt = null; spel.voorraad.hout += HOUT_PER_BOOM; m.taak = null; ev.push({ t: 'hout', id: m.id, n: HOUT_PER_BOOM });
      } else m.actie = 'draagt';
      return;
    }
  }
  if (t.soort === 'haal') {
    const kist = spel.kisten.find(k => k.id === t.kist);
    if (t.fase === 'heen') { if (loopNaar(m, kist.x, kist.z + 0.9, LOOP, dt)) { t.fase = 'open'; t.klok = 0; } else m.actie = 'loopt'; return; }
    if (t.fase === 'open') { m.kijk = Math.atan2(kist.x - m.x, kist.z - m.z); m.actie = 'pakt'; t.klok += dt; if (t.klok > 1.2) { kist.open = true; t.fase = 'terug'; m.draagt = 'kist'; ev.push({ t: 'open', kist: kist.id, id: m.id }); } return; }
    if (t.fase === 'terug') {
      if (loopNaar(m, spel.kamp.x - 2.4, spel.kamp.z - 1, DRAAG, dt)) {
        m.draagt = null; m.taak = null;
        for (const [k, v] of Object.entries(kist.inhoud)) {
          if (k === 'bijl') { // een bijl erbij: wie nog geen bijl had, krijgt hem
            const zonder = spel.mensen.find(p => !p.bijl && !MENSEN.find(q => q.id === p.id).kind); if (zonder) zonder.bijl = true; else spel.voorraad.bijl += v;
          } else spel.voorraad[k] = (spel.voorraad[k] || 0) + v;
        }
        ev.push({ t: 'uitgepakt', kist: kist.id, inhoud: kist.inhoud, id: m.id });
      } else m.actie = 'draagt';
    }
  }
}
// Dag of nacht? 0 = middag, 1 = middernacht
export const donker = (uur) => { const u = (uur + 24) % 24; return u >= 20 || u < 5 ? 1 : u >= 18 ? (u - 18) / 2 : u < 7 ? 1 - (u - 5) / 2 : 0; };

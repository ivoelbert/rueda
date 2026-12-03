// You: your dancer and how far you've got (the moves you've learned, the
// ones you've seen called in a rueda, whether the profe has welcomed you,
// your best score in each rueda), kept in the browser (localStorage) so the
// game goes on where you left it.

import { BAND, DRESS, FLOWER, HAIR, HAT, HEELS, PANTS, SHIRT, SHOES, SKIN } from './body.js';
import { tr } from './lang.js';

const KEY = 'rueda.profile';
const FRESH = { role: 'lead', skin: 0, hair: 0, shirt: 1, pants: 0, hat: 1, dress: 0, flower: 1, learned: [], seen: [], welcomed: false, best: {} };

// What you can change about your dancer, row by row as the dancer screen
// shows it: [label, the profile's field, its options, colors or names]. A
// hat is a straw hat with one of the bands (BAND), or none; a flower is one
// of FLOWER.
export const LOOKS = {
  lead: [
    [tr('SKIN', 'PIEL'), 'skin', SKIN], [tr('HAIR', 'PELO'), 'hair', HAIR], [tr('SHIRT', 'CAMISA'), 'shirt', SHIRT], [tr('PANTS', 'PANTALÓN'), 'pants', PANTS],
    [tr('HAT', 'SOMBRERO'), 'hat', tr(['NONE', 'RED BAND', 'BLACK BAND', 'BLUE BAND', 'PLUM BAND'], ['NINGUNO', 'CINTA ROJA', 'CINTA NEGRA', 'CINTA AZUL', 'CINTA MORADA'])],
  ],
  follow: [[tr('SKIN', 'PIEL'), 'skin', SKIN], [tr('HAIR', 'PELO'), 'hair', HAIR], [tr('DRESS', 'VESTIDO'), 'dress', DRESS], [tr('FLOWER', 'FLOR'), 'flower', tr(['WHITE', 'RED'], ['BLANCA', 'ROJA'])]],
};
export const lookOf = (p) => (p.role === 'lead'
  ? { skin: SKIN[p.skin], hair: HAIR[p.hair], shirt: SHIRT[p.shirt], pants: PANTS[p.pants], shoes: SHOES, hat: p.hat ? HAT : null, band: BAND[Math.max(0, p.hat - 1)] }
  : { skin: SKIN[p.skin], hair: HAIR[p.hair], dress: DRESS[p.dress], shoes: HEELS, flower: FLOWER[p.flower] });

// A move seen in a rueda and not learned yet: the class has it as new.
export const isNew = (id) => profile.seen.includes(id) && !profile.learned.includes(id);

export const saved = () => localStorage.getItem(KEY) !== null;
export let profile = load();
function load() {
  try {
    return { ...structuredClone(FRESH), ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return structuredClone(FRESH);
  }
}
export function save() { localStorage.setItem(KEY, JSON.stringify(profile)); }
export function reset() {
  localStorage.removeItem(KEY);
  profile = structuredClone(FRESH);
}

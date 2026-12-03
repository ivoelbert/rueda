// You: your dancer and how far you've got (the moves you've learned, whether
// the profe has welcomed you, your best rueda), kept in the browser
// (localStorage) so the game goes on where you left it.

import { BAND, DRESS, FLOWER, HAIR, HAT, HEELS, PANTS, SHIRT, SHOES, SKIN } from './body.js';

const KEY = 'rueda.profile';
const FRESH = { role: 'lead', skin: 0, hair: 0, shirt: 1, pants: 0, hat: 1, dress: 0, flower: 1, learned: [], welcomed: false, best: {} };

// What you can change about your dancer, row by row as the dancer screen
// shows it: [label, the profile's field, its options, colors or names]. A
// hat is a straw hat with one of the bands (BAND), or none; a flower is one
// of FLOWER.
export const LOOKS = {
  lead: [['SKIN', 'skin', SKIN], ['HAIR', 'hair', HAIR], ['SHIRT', 'shirt', SHIRT], ['PANTS', 'pants', PANTS], ['HAT', 'hat', ['NONE', 'RED BAND', 'BLACK BAND', 'BLUE BAND', 'PLUM BAND']]],
  follow: [['SKIN', 'skin', SKIN], ['HAIR', 'hair', HAIR], ['DRESS', 'dress', DRESS], ['FLOWER', 'flower', ['WHITE', 'RED']]],
};
export const lookOf = (p) => (p.role === 'lead'
  ? { skin: SKIN[p.skin], hair: HAIR[p.hair], shirt: SHIRT[p.shirt], pants: PANTS[p.pants], shoes: SHOES, hat: p.hat ? HAT : null, band: BAND[Math.max(0, p.hat - 1)] }
  : { skin: SKIN[p.skin], hair: HAIR[p.hair], dress: DRESS[p.dress], shoes: HEELS, flower: FLOWER[p.flower] });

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

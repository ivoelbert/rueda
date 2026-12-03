// What's on stage, for the game and the moves library alike: which of the
// two this page is, the band and the beat clock, the scene (the plaza, or the
// class at the dance school), the caller's voice, and you.

import { build, follows, leads } from './body.js';
import { P, q } from './knobs.js';
import { Music } from './music.js';
import { buildPlaza } from './plaza.js';
import { lookOf, profile } from './profile.js';

// The moves library is ?library, and its URL options (?call, ?beat, ?move,
// ?play, ?role) open it too, so their links and the tools land in it. Otherwise
// this page is the game.
export const LIBRARY = ['library', 'call', 'beat', 'move', 'play', 'role'].some((k) => q.has(k));
export const CLASS_COUPLES = 4;

export const music = new Music(P.bpm);
export const state = {
  role: LIBRARY ? (q.get('role') === 'follow' ? 'follow' : 'lead') : profile.role,
  scene: 'plaza', // or 'class'
  half: false, muted: false,
};
export const player = () => (state.role === 'lead' ? leads : follows)[0];

// ------------------------------------------------------------ the clock
// The beat everything dances to: the band's. Between dances in the game the
// band is quiet and the clock holds at IDLE, the 8 of the guapea, every
// couple holding hands waiting for it; on the title it runs on silently.
// ?beat freezes it at a beat, and so does the tools' seek.
export const IDLE = 7;
let frozen = q.has('beat') ? +q.get('beat') : null, held = null;
export const beatNow = () => frozen ?? held ?? music.beat();
export const frozenBeat = () => frozen;
export const seek = (b) => { frozen = b; };
// Audio can only start from a key press or a click; muted (M) stays muted.
export function unlockAudio() {
  music.unlock();
  music.out.gain.value = state.muted ? 0 : 0.7;
}
export function startMusic() {
  unlockAudio();
  music.play(held ?? music.beat());
  held = null;
}
// hold: the beat the clock holds at, or null to run on silently.
export function stopMusic(hold = IDLE) {
  music.stop();
  held = hold;
}

// ------------------------------------------------------------ the scene
export function setScene(scene) {
  state.scene = scene;
  rebuild();
}
// The plaza has the tune panel's couples; the class, four in the studio. In
// the game you're dressed as your profile says.
export function rebuild() {
  build(state.scene === 'class' ? CLASS_COUPLES : P.couples);
  buildPlaza(state.scene === 'class');
  if (!LIBRARY) player().look = lookOf(profile);
}

// The caller shouts the move.
export function shout(text) {
  if (state.muted || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  const voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith('es'));
  if (voice) u.voice = voice;
  u.lang = 'es-ES';
  u.rate = 1.25;
  u.pitch = 1.1;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

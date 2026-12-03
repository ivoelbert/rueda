// The game's language: English, or Spanish with ?lang=es. Every text the game
// shows goes through tr(english, spanish). The moves library stays in English.

import { q } from './knobs.js';

export const LANG = q.get('lang') === 'es' ? 'es' : 'en';
export const tr = (en, es) => (LANG === 'es' ? es : en);

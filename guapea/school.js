// The dance school: a class of four couples, with the profe (the teacher)
// across the circle from you. He talks you through the rueda, has the band
// start, and teaches you its moves one at a time: he calls a move and the
// class dances it while its keys play themselves, then you dance it with its
// keys showing, then from memory. Miss and he shows it to you again.
//
// screens.js sets the class up and passes it SPACE, the move you pick and
// the moves danced; this file runs the lesson and draws what the profe says.

import { OUTLINE, leads } from './body.js';
import { drawText, textWidth } from './font.js';
import { LEVEL, teach } from './game.js';
import { W, clamp } from './math.js';
import { MOVES } from './moves.js';
import { CREAM, GOLD } from './plaza.js';
import { profile, save } from './profile.js';
import { CLASS_COUPLES, music, startMusic } from './stage.js';

export const profe = () => leads[CLASS_COUPLES / 2];

// The lesson: steps, each something the profe says (say, until you press
// SPACE) or a move he calls (dance, as a demo, with its keys, or from
// memory); i, the step now, and at, when it started (ms). What he says may
// start the band (music), mark part of the count strip (mark), or lead on to
// a rueda or to you picking a move (then).
export let lesson = null;

const names = (ids) => { const n = ids.map((id) => MOVES[id].name); return n.length > 1 ? `${n.slice(0, -1).join(', ')} AND ${n.at(-1)}` : n[0]; };
const MUSIC = { say: '¡MÚSICA, MAESTRO!', music: true };
const WELCOME = [
  { say: "¡BIENVENIDO! I'M YOUR PROFE, AND THIS IS YOUR FIRST CLASS." },
  { say: 'THIS IS A RUEDA: COUPLES DANCING IN A CIRCLE, ALL TOGETHER.' },
  { say: 'WE DANCE THE GUAPEA UNTIL THE CALLER CALLS A MOVE. THEN WE ALL DANCE IT.' },
  MUSIC,
  { say: 'DOWN THERE ARE THE COUNTS: 1 TO 8, OVER AND OVER, WITH THE MUSIC.', mark: 'counts' },
  { say: 'A MOVE IS CALLED ON THE 5, AND WE DANCE IT FROM THE NEXT 1.', mark: 'call' },
  { say: 'EVERY MOVE HAS ITS KEYS: THE ARROWS, AND SPACE FOR A CLAP, EACH ON ITS COUNT.' },
];
const lessonOf = (id) => [
  { say: `THIS IS THE ${MOVES[id].name}. WATCH ITS KEYS. I CALL IT ON THE 5.` },
  { dance: id, as: 'demo' },
  { say: `YOUR TURN! THE ${MOVES[id].name}, WITH THE KEYS.` },
  { dance: id, as: 'keys' },
  { say: '¡ESO! NOW FROM MEMORY: NO KEYS THIS TIME.' },
  { dance: id, as: 'memory' },
  { say: `¡ESO! NOW YOU KNOW THE ${MOVES[id].name}.` },
];
// After a miss: the move again, then the same try.
const again = (s) => [
  { say: '¡UY! WATCH IT AGAIN.' },
  { dance: s.dance, as: 'demo' },
  { say: s.as === 'keys' ? 'AGAIN, WITH THE KEYS.' : 'AGAIN, FROM MEMORY.' },
  { dance: s.dance, as: s.as },
];
const PICK = { say: 'WELCOME BACK! WHAT SHALL WE PRACTICE?', then: 'pick' };
const MORE = { say: 'ANOTHER ONE? OR ESC TO LEAVE THE CLASS.', then: 'pick' };

// The first class welcomes you and teaches the beginner moves, then takes
// you to a rueda; after that you pick what to practice.
export function startLesson() {
  const todo = LEVEL.moves.filter((id) => !profile.learned.includes(id)), steps = [];
  if (!profile.welcomed) steps.push(...WELCOME, { say: `LET'S LEARN THE ${names(todo)}.` });
  else if (todo.length) steps.push({ say: `WELCOME BACK! LET'S GO ON WITH THE ${names(todo)}.` }, MUSIC);
  if (todo.length) steps.push(...todo.flatMap(lessonOf), { say: `¡MUY BIEN! YOU KNOW THE ${names(LEVEL.moves)}. NOW, A REAL RUEDA!`, then: 'rueda' });
  else steps.push(PICK);
  profile.welcomed = true;
  save();
  lesson = { steps, i: 0, at: performance.now() };
}
export function stopLesson() { lesson = null; }

const step = () => lesson?.steps[lesson.i];
export const talking = () => !!step()?.say;
// Whether the arrows and SPACE are yours to dance with now.
export const dancing = () => step()?.dance && step().as !== 'demo';

function next(b) {
  lesson.i++;
  lesson.at = performance.now();
  const s = step();
  if (s.music && !music.playing) startMusic();
  if (s.dance) teach(s.dance, b, { demo: s.as === 'demo', show: s.as !== 'memory' });
}

// He types out what he says at CPS characters a second; said() is how much
// of it is out.
const CPS = 45, typed = () => Math.floor(((performance.now() - lesson.at) / 1000) * CPS);
export const said = () => (step()?.say ? Math.min(typed(), step().say.length) : 0);

// SPACE: shows all of what he's saying, or goes on. picked: the move you've
// picked, when he asks. Returns 'rueda' when it's time for one, and whether
// anything happened.
export function advance(b, picked) {
  const s = step();
  if (!s?.say) return null;
  if (typed() < s.say.length) { lesson.at = performance.now() - (s.say.length / CPS) * 1000; return 'shown'; }
  if (s.then === 'rueda') return 'rueda';
  if (s.then === 'pick') lesson.steps.splice(lesson.i + 1, 0, ...(music.playing ? [] : [MUSIC]), ...lessonOf(picked), MORE);
  next(b);
  return 'next';
}

// A move he called has been danced, or shown.
export function judged(c, b) {
  const s = step();
  if (!s?.dance || c.id !== s.dance) return;
  if (s.as === 'memory' && c.ok && !profile.learned.includes(s.dance)) { profile.learned.push(s.dance); save(); }
  if (s.as !== 'demo' && !c.ok) lesson.steps.splice(lesson.i + 1, 0, ...again(s));
  next(b);
}

// ------------------------------------------------------------ drawing
const DOING = { demo: 'WATCH THE KEYS', keys: 'YOUR TURN: WITH THE KEYS', memory: 'YOUR TURN: FROM MEMORY' };
const BUBBLE = '#f2e6cc', COLS = 34;
// On the wall clock, since the beat holds still until the band plays.
const blink = () => Math.floor(performance.now() / 400) % 2 === 0;

function wrap(text) {
  const lines = [''];
  for (const word of text.split(' ')) {
    if (lines.at(-1) && lines.at(-1).length + 1 + word.length > COLS) lines.push('');
    lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + word;
  }
  return lines;
}

// What he says, in a bubble over the circle with its tail on him (head: his
// head on screen), typed out, with SPACE ▼ once it's all there; when he asks
// you to pick a move, the one picked (picked). While he calls a move, what
// it's for, under the move's name.
export function drawLesson(ctx, head, picked) {
  const s = step();
  if (!s) return;
  if (s.dance) return drawText(ctx, DOING[s.as], 9, 34, s.as === 'demo' ? GOLD[2] : CREAM, 1, OUTLINE);
  // The last row: the move picked, and SPACE ▼.
  const lines = wrap(s.say), pick = s.then === 'pick' ? `▲ ▼ ${MOVES[picked].name}` : '', go = 'SPACE ▼';
  const w = Math.max(...lines.map((l) => textWidth(l)), textWidth(pick) + textWidth(go) + 12) + 14, h = (lines.length + 1) * 10 + 8;
  const x0 = Math.round(W / 2 - w / 2), y0 = 4;
  ctx.fillStyle = OUTLINE; ctx.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
  ctx.fillStyle = BUBBLE; ctx.fillRect(x0, y0, w, h);
  // The tail, down to just over his head.
  const tx = clamp(Math.round(head.x), x0 + 8, x0 + w - 12), bottom = y0 + h + 1, tip = Math.max(bottom + 4, Math.round(head.y) - 6);
  for (let y = bottom - 1; y < tip; y++) {
    const half = Math.max(0, Math.round(3 * (1 - (y - bottom) / (tip - bottom))));
    ctx.fillStyle = OUTLINE; ctx.fillRect(tx - half - 1, y, half * 2 + 3, 1);
    ctx.fillStyle = BUBBLE; if (y < tip - 1) ctx.fillRect(tx - half, y, half * 2 + 1, 1);
  }
  let left = typed();
  lines.forEach((line, i) => {
    if (left > 0) drawText(ctx, line.slice(0, left), x0 + 7, y0 + 5 + i * 10, OUTLINE, 1, null);
    left -= line.length + 1;
  });
  if (left < 0) return;
  const y = y0 + 5 + lines.length * 10;
  drawText(ctx, pick, x0 + 7, y, '#9a3c0c', 1, null);
  if (blink()) drawText(ctx, go, x0 + w - 7 - textWidth(go), y, '#9a3c0c', 1, null);
}

// The counts he's talking about, on the count strip (8 boxes cw px apart
// from x0, top y0): all of them, or the 5 and the 1.
export function drawMarks(ctx, x0, y0, cw) {
  const mark = step()?.mark;
  if (!mark || !blink()) return;
  const frame = (x, y, w, h) => {
    ctx.fillStyle = GOLD[1];
    ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y + h - 2, w, 2); ctx.fillRect(x, y, 2, h); ctx.fillRect(x + w - 2, y, 2, h);
  };
  if (mark === 'counts') frame(x0 - 4, y0 - 6, cw * 8 + 6, 27);
  else for (const n of [0, 4]) frame(x0 + n * cw - 4, y0 - 6, cw + 6, 27);
}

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
import { LEVELS, teach } from './game.js';
import { tr } from './lang.js';
import { W, clamp } from './math.js';
import { MOVES } from './moves.js';
import { CREAM, GOLD } from './plaza.js';
import { isNew, profile, save } from './profile.js';
import { CLASS_COUPLES, music, startMusic } from './stage.js';

export const profe = () => leads[CLASS_COUPLES / 2];

// The lesson: steps, each something the profe says (say, until you press
// SPACE) or a move he calls (dance, as a demo, with its keys, or from
// memory); i, the step now, and at, when it started (ms). What he says may
// start the band (music), mark part of the count strip (mark), or lead on to
// a rueda or to you picking a move (then).
export let lesson = null;

const names = (ids) => { const n = ids.map((id) => MOVES[id].name); return n.length > 1 ? `${n.slice(0, -1).join(', ')}${tr(' AND ', ' Y ')}${n.at(-1)}` : n[0]; };
const MUSIC = { say: '¡MÚSICA, MAESTRO!', music: true };
// Bienvenido, or bienvenida.
const welcome = () => [
  { say: tr("¡BIENVENIDO! I'M YOUR PROFE, AND THIS IS YOUR FIRST CLASS.", `${profile.role === 'lead' ? '¡BIENVENIDO!' : '¡BIENVENIDA!'} SOY TU PROFE, Y ESTA ES TU PRIMERA CLASE.`) },
  { say: tr('THIS IS A RUEDA: COUPLES DANCING IN A CIRCLE, ALL TOGETHER.', 'ESTO ES UNA RUEDA: PAREJAS BAILANDO EN UN CÍRCULO, TODAS JUNTAS.') },
  { say: tr('WE DANCE THE GUAPEA UNTIL THE CALLER CALLS A MOVE. THEN WE ALL DANCE IT.', 'BAILAMOS LA GUAPEA HASTA QUE EL CANTANTE CANTE UNA FIGURA. ENTONCES TODOS LA BAILAMOS.') },
  MUSIC,
  { say: tr('DOWN THERE ARE THE COUNTS: 1 TO 8, OVER AND OVER, WITH THE MUSIC.', 'AHÍ ABAJO ESTÁN LOS TIEMPOS: DEL 1 AL 8, UNA Y OTRA VEZ, CON LA MÚSICA.'), mark: 'counts' },
  { say: tr('A MOVE IS CALLED ON THE 5, AND WE DANCE IT FROM THE NEXT 1.', 'LAS FIGURAS SE CANTAN EN EL 5, Y LAS BAILAMOS DESDE EL 1 SIGUIENTE.'), mark: 'call' },
  { say: tr('EVERY MOVE HAS ITS KEYS: THE ARROWS, AND SPACE FOR A CLAP, EACH ON ITS COUNT.', 'CADA FIGURA TIENE SUS TECLAS: LAS FLECHAS, Y ESPACIO PARA UN APLAUSO, CADA UNA EN SU TIEMPO.') },
];
const lessonOf = (id) => [
  { say: tr(`THIS IS THE ${MOVES[id].name}. WATCH ITS KEYS. I CALL IT ON THE 5.`, `AHORA, ${MOVES[id].name}. MIRÁ SUS TECLAS: LA CANTO EN EL 5.`) },
  { dance: id, as: 'demo' },
  { say: tr(`YOUR TURN! THE ${MOVES[id].name}, WITH THE KEYS.`, `¡DALE, TE TOCA! ${MOVES[id].name}, CON LAS TECLAS.`) },
  { dance: id, as: 'keys' },
  { say: tr('¡ESO! NOW FROM MEMORY: NO KEYS THIS TIME.', '¡ESO! AHORA DE MEMORIA: ESTA VEZ SIN TECLAS.') },
  { dance: id, as: 'memory' },
  { say: tr(`¡ESO! NOW YOU KNOW THE ${MOVES[id].name}.`, `¡ESO! YA SABÉS BAILAR ${MOVES[id].name}.`) },
];
// After a miss: the move again, then the same try.
const again = (s) => [
  { say: tr('¡UY! WATCH IT AGAIN.', '¡UY! MIRALA OTRA VEZ.') },
  { dance: s.dance, as: 'demo' },
  { say: s.as === 'keys' ? tr('AGAIN, WITH THE KEYS.', 'OTRA VEZ, CON LAS TECLAS.') : tr('AGAIN, FROM MEMORY.', 'OTRA VEZ, DE MEMORIA.') },
  { dance: s.dance, as: s.as },
];
const PICK = () => (Object.keys(MOVES).some(isNew)
  ? { say: tr('WELCOME BACK! YOU SAW NEW MOVES IN THE RUEDA. WHICH ONE SHALL WE LEARN?', '¡QUÉ BUENO VERTE! VISTE FIGURAS NUEVAS EN LA RUEDA. ¿CUÁL APRENDEMOS?'), then: 'pick' }
  : { say: tr('WELCOME BACK! WHAT SHALL WE PRACTICE?', '¡QUÉ BUENO VERTE! ¿QUÉ PRACTICAMOS?'), then: 'pick' });
const MORE = { say: tr('ANOTHER ONE? OR ESC TO LEAVE THE CLASS.', '¿OTRA? O ESC PARA SALIR DE LA CLASE.'), then: 'pick' };

// The first class welcomes you and teaches the beginner moves, then takes
// you to a rueda; after that you pick what to practice, or to learn: the
// moves you've seen in a rueda.
export function startLesson() {
  const first = LEVELS[0].moves, todo = first.filter((id) => !profile.learned.includes(id)), steps = [];
  if (!profile.welcomed) steps.push(...welcome(), { say: tr(`LET'S LEARN THE ${names(todo)}.`, `VAMOS A APRENDER: ${names(todo)}.`) });
  else if (todo.length) steps.push({ say: tr(`WELCOME BACK! LET'S GO ON WITH THE ${names(todo)}.`, `¡QUÉ BUENO VERTE! SIGAMOS CON ${names(todo)}.`) }, MUSIC);
  if (todo.length) steps.push(...todo.flatMap(lessonOf), { say: tr(`¡MUY BIEN! YOU KNOW THE ${names(first)}. NOW, A REAL RUEDA!`, `¡MUY BIEN! YA SABÉS ${names(first)}. ¡AHORA, UNA RUEDA DE VERDAD!`), then: 'rueda' });
  else steps.push(PICK());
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
const DOING = { demo: tr('WATCH THE KEYS', 'MIRÁ LAS TECLAS'), keys: tr('YOUR TURN: WITH THE KEYS', 'TE TOCA: CON LAS TECLAS'), memory: tr('YOUR TURN: FROM MEMORY', 'TE TOCA: DE MEMORIA') };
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
// you to pick a move, the one picked (picked), with a badge if it's new.
// While he calls a move, what it's for, under the move's name.
export function drawLesson(ctx, head, picked) {
  const s = step();
  if (!s) return;
  if (s.dance) return drawText(ctx, DOING[s.as], 9, 34, s.as === 'demo' ? GOLD[2] : CREAM, 1, OUTLINE);
  // The last row: the move picked, and SPACE ▼.
  const lines = wrap(s.say), pick = s.then === 'pick' ? `▲ ▼ ${MOVES[picked].name}` : '', go = tr('SPACE ▼', 'ESPACIO ▼');
  const badge = pick && isNew(picked) ? tr('NEW!', '¡NUEVA!') : '', bw = badge ? textWidth(badge) + 10 : 0;
  const w = Math.max(...lines.map((l) => textWidth(l)), textWidth(pick) + bw + textWidth(go) + 12) + 14, h = (lines.length + 1) * 10 + 8;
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
  if (badge) {
    const bx = x0 + 7 + textWidth(pick) + 6;
    ctx.fillStyle = '#b8202c'; ctx.fillRect(bx, y - 2, bw - 6, 11);
    drawText(ctx, badge, bx + 2, y, BUBBLE, 1, null);
  }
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

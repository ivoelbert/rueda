// The game, screen by screen: the title, your dancer, the menu, the class at
// the dance school (school.js) and the rueda at the plaza (game.js). Each one
// draws itself over the scene and takes the keys. The band plays only while
// you dance; around that the dancers hold still, waiting for it.
//
// The first time, the title takes you to your dancer, then to your first
// class, then to a rueda; after that, to the menu. Your dancer and how far
// you've got are in profile.js.

import { OUTLINE } from './body.js';
import { drawDancer, spr } from './draw.js';
import { centerText, drawText } from './font.js';
import { tr } from './lang.js';
import { KEY, LEVEL, pressKey, run, score, startClass, startRueda, stopRueda } from './game.js';
import { H, W, mod, proj, v3 } from './math.js';
import { MOVES } from './moves.js';
import { CREAM, GOLD } from './plaza.js';
import { LOOKS, lookOf, profile, reset, save, saved } from './profile.js';
import { advance, dancing, drawLesson, drawMarks, lesson, profe, said, startLesson, stopLesson, talking } from './school.js';
import { beatNow, music, player, rebuild, setScene, startMusic, state, stopMusic, unlockAudio } from './stage.js';

// title, dancer, menu, class or rueda; row, the row or item picked on the
// dancer screen and the menu; pick, the move picked in class.
let screen = 'title', row = 0, pick = 0;
export const screenNow = () => screen;
let startedAt = null; // the beat the rueda started on
const DIM = '#c0a888';
// Menus animate on the wall clock, since the beat holds still between dances.
const blink = (ms = 400) => Math.floor(performance.now() / ms) % 2 === 0;
const PICKABLE = Object.values(MOVES).filter((mv) => mv.keys).map((mv) => mv.id);
const learnedAll = () => LEVEL.moves.every((id) => profile.learned.includes(id));
const yourDancer = () => tr('YOUR DANCER', profile.role === 'lead' ? 'TU BAILARÍN' : 'TU BAILARINA');

function go(to) {
  screen = to;
  row = 0;
  stopLesson();
  stopRueda();
  stopMusic();
  setScene(to === 'class' ? 'class' : 'plaza');
  if (to === 'class') { startClass(); startLesson(); }
  if (to === 'rueda') startedAt = null;
  music.sfx('select');
}

// What main.js's HUD shows: in class and in the rueda, where you are and
// your marker, and while the band plays, the move dancing, the counts and
// the calls.
export const screenShows = () => {
  const on = screen === 'class' || screen === 'rueda';
  return { label: on ? (screen === 'class' ? tr('CLASS', 'CLASE') : 'RUEDA') : null, name: on && music.playing, marker: on, dance: on && music.playing };
};

// Each frame: the profe's voice as he types, and your best rueda once one
// is over.
let blipped = 0, best = null;
export function updateScreens() {
  const n = said();
  if (Math.floor(n / 3) !== Math.floor(blipped / 3) && n - blipped < 3) music.sfx('talk');
  blipped = n;
  if (run?.kind === 'rueda' && run.over && best !== run) {
    best = run;
    profile.best[LEVEL.id] = Math.max(profile.best[LEVEL.id] ?? 0, score());
    save();
  }
}

// ------------------------------------------------------------ keys
const isGo = (k) => k === 'Space' || k === 'Enter';
export function screenKey(e) {
  const k = e.code;
  if (KEY[k] || k === 'Enter') e.preventDefault();
  KEYS[screen](k, e);
}
// A click or a tap is SPACE.
export function screenPointer() { screenKey({ code: 'Space', timeStamp: performance.now(), preventDefault() {} }); }

const KEYS = {
  title(k) {
    if (isGo(k)) { unlockAudio(); go(saved() ? 'menu' : 'dancer'); }
    else if (k === 'KeyN' && saved()) { unlockAudio(); reset(); state.role = profile.role; go('dancer'); }
  },
  dancer(k) {
    const rows = LOOKS[profile.role];
    if (k === 'ArrowUp' || k === 'ArrowDown') { row = mod(row + (k === 'ArrowUp' ? -1 : 1), rows.length + 1); music.sfx('select'); }
    else if (k === 'ArrowLeft' || k === 'ArrowRight') {
      const by = k === 'ArrowLeft' ? -1 : 1;
      if (row === 0) {
        profile.role = state.role = profile.role === 'lead' ? 'follow' : 'lead';
        row = 0;
        rebuild();
      } else {
        const [, field, options] = rows[row - 1];
        profile[field] = mod(profile[field] + by, options.length);
        player().look = lookOf(profile);
      }
      music.sfx('select');
    } else if (isGo(k)) {
      save();
      go(learnedAll() ? 'menu' : 'class');
    } else if (k === 'Escape') go(saved() ? 'menu' : 'title');
  },
  menu(k) {
    const items = menuItems();
    if (k === 'ArrowUp' || k === 'ArrowDown') { row = mod(row + (k === 'ArrowUp' ? -1 : 1), items.length); music.sfx('select'); }
    else if (isGo(k)) items[row].locked ? music.sfx('nope') : go(items[row].to);
    else if (k === 'Escape') { go('title'); stopMusic(null); }
  },
  class(k, e) {
    if (k === 'Escape') return go('menu');
    if (KEY[k] && dancing()) return press(k, e);
    if (isGo(k)) {
      const r = advance(beatNow(), PICKABLE[pick]);
      if (r === 'rueda') go('rueda');
      else if (r) music.sfx('select');
    } else if ((k === 'ArrowUp' || k === 'ArrowDown') && lesson.steps[lesson.i].then === 'pick') {
      pick = mod(pick + (k === 'ArrowUp' ? -1 : 1), PICKABLE.length);
      music.sfx('select');
    }
  },
  rueda(k, e) {
    if (k === 'Escape') return go('menu');
    if (!run) {
      if (isGo(k)) { startMusic(); startRueda(beatNow()); startedAt = beatNow(); music.sfx('select'); }
    } else if (run.over) {
      if (k === 'KeyR') { startRueda(beatNow()); startedAt = beatNow(); music.sfx('select'); }
      else if (isGo(k)) go('menu');
    } else if (KEY[k]) press(k, e);
  },
};
// A dance key, at the beat it was pressed, which may be a little before
// this runs.
function press(k, e) {
  pressKey(KEY[k], music.beat() - ((performance.now() - e.timeStamp) / 1000) * (music.bpm / 60), 60 / music.bpm);
}

function menuItems() {
  const top = profile.best[LEVEL.id], best = top === undefined ? '' : tr(` · BEST ${top} OF ${LEVEL.calls}`, ` · RÉCORD ${top} DE ${LEVEL.calls}`);
  return [
    { to: 'rueda', label: tr('DANCE A RUEDA', 'BAILAR UNA RUEDA'), sub: !learnedAll() ? tr('LEARN ITS MOVES IN CLASS FIRST', 'APRENDÉ SUS FIGURAS EN CLASE') : LEVEL.name + best, locked: !learnedAll() },
    { to: 'class', label: tr('GO TO CLASS', 'IR A CLASE'), sub: tr('LEARN AND PRACTICE THE MOVES', 'APRENDÉ Y PRACTICÁ LAS FIGURAS') },
    { to: 'dancer', label: yourDancer(), sub: tr('CHANGE HOW YOU LOOK', 'CAMBIÁ CÓMO TE VES') },
  ];
}

// ------------------------------------------------------------ drawing
// geom: the count strip (8 boxes cw px apart from x0, top y0).
export function drawScreen(ctx, b, geom) {
  DRAW[screen](ctx, b, geom);
}

function panel(ctx, x0, y0, w, h) {
  ctx.fillStyle = OUTLINE; ctx.fillRect(x0 - 3, y0 - 3, w + 6, h + 6);
  ctx.fillStyle = '#1c1016'; ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = '#e8b048'; ctx.fillRect(x0, y0, w, 2); ctx.fillRect(x0, y0 + h - 2, w, 2);
}
const dim = (ctx, a) => { ctx.fillStyle = `rgba(14, 8, 11, ${a})`; ctx.fillRect(0, 0, W, H); };
// Under CLASS or RUEDA, until the band plays.
const leave = (ctx) => drawText(ctx, tr('ESC: LEAVE', 'ESC: SALIR'), 9, 24, DIM, 1, OUTLINE);

const DRAW = {
  title(ctx) {
    centerText(ctx, 'RUEDA', 4, GOLD, 5, OUTLINE, { shadow: OUTLINE });
    centerText(ctx, 'DE CASINO', H - 62, CREAM, 2, OUTLINE);
    if (blink(500)) centerText(ctx, saved() ? tr('PRESS SPACE TO GO ON', 'APRETÁ ESPACIO PARA SEGUIR') : tr('PRESS SPACE', 'APRETÁ ESPACIO'), H - 38, GOLD, 2, OUTLINE);
    if (saved()) centerText(ctx, tr('N: NEW GAME', 'N: PARTIDA NUEVA'), H - 14, DIM, 1, OUTLINE);
  },

  dancer(ctx) {
    dim(ctx, 0.78);
    centerText(ctx, yourDancer(), 8, GOLD, 2, OUTLINE, { shadow: OUTLINE });
    panel(ctx, 34, 34, 132, 160);
    portrait(ctx, 100, 116 + (blink(500) ? 0 : 3), 3);
    panel(ctx, 180, 34, 186, 160);
    // A color, or a name (the dancer, the hat).
    const rows = [[tr('DANCER', 'ROL'), profile.role === 'lead' ? tr('LEAD', 'LÍDER') : tr('FOLLOW', 'SEGUIDORA')], ...LOOKS[profile.role].map(([label, field, options]) => [label, options[profile[field]]])];
    rows.forEach(([label, value], i) => {
      const y = 46 + i * 24, on = i === row, x = 260;
      drawText(ctx, label, 192, y, on ? GOLD[2] : CREAM, 1, OUTLINE);
      if (on) { drawText(ctx, '◄', x - 12, y, GOLD[2], 1, OUTLINE); drawText(ctx, '►', x + 74, y, GOLD[2], 1, OUTLINE); }
      if (typeof value === 'string') drawText(ctx, value, x, y, on ? GOLD[2] : CREAM, 1, OUTLINE);
      else swatch(ctx, x, y - 1, value);
    });
    centerText(ctx, tr('▲ ▼ PICK · ◄ ► CHANGE · SPACE: ¡VAMOS!', '▲ ▼ ELEGIR · ◄ ► CAMBIAR · ESPACIO: ¡VAMOS!'), H - 14, DIM, 1, OUTLINE);
  },

  menu(ctx) {
    dim(ctx, 0.5);
    const items = menuItems(), w = 236, h = 52 + items.length * 30, x0 = (W - w) / 2, y0 = Math.round((H - h) / 2) - 6;
    panel(ctx, x0, y0, w, h);
    centerText(ctx, '¿QUÉ BAILAMOS?', y0 + 10, GOLD, 2, OUTLINE);
    items.forEach((it, i) => {
      const y = y0 + 34 + i * 30, on = i === row;
      if (on) drawText(ctx, '►', x0 + 14, y, GOLD[2], 2, OUTLINE);
      drawText(ctx, it.label, x0 + 32, y, it.locked ? '#7a6a60' : on ? GOLD[2] : CREAM, 2, OUTLINE);
      drawText(ctx, it.sub, x0 + 32, y + 16, it.locked ? '#7a6a60' : DIM, 1, OUTLINE);
    });
    centerText(ctx, tr('▲ ▼ PICK · SPACE: GO · ESC: TITLE', '▲ ▼ ELEGIR · ESPACIO: IR · ESC: TÍTULO'), y0 + h + 10, DIM, 1, OUTLINE);
  },

  class(ctx, b, { x0, y0, cw }) {
    if (!music.playing) leave(ctx);
    // The profe, marked over his head unless his bubble points at him.
    const pb = profe().pose, ph = proj(v3(pb.head.x, pb.head.y, pb.head.z + 13)), bob = mod(b, 1) < 0.2 ? 1 : 0;
    if (!talking()) drawText(ctx, 'PROFE ▼', Math.round(ph.x) - 17, Math.round(ph.y) - 9 + bob, CREAM, 1, OUTLINE);
    if (music.playing) drawMarks(ctx, x0, y0, cw);
    drawLesson(ctx, ph, PICKABLE[pick]);
  },

  rueda(ctx, b) {
    if (!run) {
      leave(ctx);
      const top = profile.best[LEVEL.id], w = 250, h = 108, x0 = (W - w) / 2, y0 = 40;
      panel(ctx, x0, y0, w, h);
      centerText(ctx, `RUEDA · ${LEVEL.name}`, y0 + 10, GOLD, 2, OUTLINE);
      centerText(ctx, tr(`THE CALLER CALLS ${LEVEL.calls} MOVES, ON THE 5:`, `EL CANTANTE CANTA ${LEVEL.calls} FIGURAS, EN EL 5:`), y0 + 32, CREAM, 1, OUTLINE);
      centerText(ctx, LEVEL.moves.map((id) => MOVES[id].name).join(' · '), y0 + 44, GOLD[2], 1, OUTLINE);
      centerText(ctx, tr('DANCE EACH ONE FROM ITS 1, FROM MEMORY:', 'BAILÁ CADA UNA DESDE SU 1, DE MEMORIA:'), y0 + 58, CREAM, 1, OUTLINE);
      const best = top === undefined ? '' : tr(` · BEST ${top} OF ${LEVEL.calls}`, ` · RÉCORD ${top} DE ${LEVEL.calls}`);
      centerText(ctx, tr('NO KEYS ON SCREEN', 'SIN TECLAS EN PANTALLA') + best, y0 + 70, DIM, 1, OUTLINE);
      if (blink(500)) centerText(ctx, tr('SPACE: ¡A BAILAR!', 'ESPACIO: ¡A BAILAR!'), y0 + 88, GOLD, 2, OUTLINE);
    } else if (b - startedAt < 4) centerText(ctx, '¡A BAILAR!', 12, GOLD, 4, OUTLINE, { shadow: OUTLINE });
  },
};

// A color to pick: its tones side by side.
function swatch(ctx, x, y, tones) {
  ctx.fillStyle = '#7a6a60'; ctx.fillRect(x - 1, y - 1, 66, 11);
  tones.forEach((t, i) => { ctx.fillStyle = t; ctx.fillRect(x + (i * 64) / tones.length, y, 64 / tones.length, 9); });
}

// You, s times as big, centered on (cx, cy): drawn alone on a layer of your
// own, then scaled up pixel for pixel.
const layer = document.createElement('canvas');
layer.width = W; layer.height = H;
const lctx = layer.getContext('2d'), img = lctx.createImageData(W, H), buf = new Uint32Array(img.data.buffer);
function portrait(ctx, cx, cy, s) {
  const me = player(), B = me.pose, c = proj(B.pelvis), sw = 40, sh = 52;
  buf.fill(0);
  spr.clear();
  drawDancer(me, B, B.arms);
  spr.commit(buf);
  lctx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(layer, Math.round(c.x - sw / 2), Math.round(c.y - sh * 0.62), sw, sh, Math.round(cx - (sw * s) / 2), Math.round(cy - (sh * s) / 2), sw * s, sh * s);
}

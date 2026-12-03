// The moves library (?library), for trying the moves out: pick a move in the
// list and press SPACE, and the whole rueda dances it from the next 1, then
// goes back to the guapea, or on into what it leads to (arriba, adentro y
// afuera) until the next call. Its title picks lead or follow.

import { OUTLINE } from './body.js';
import { centerText, drawText, textWidth } from './font.js';
import { P, q } from './knobs.js';
import { H, W, mod } from './math.js';
import { MOVES } from './moves.js';
import { CREAM, GOLD } from './plaza.js';
import { beatNow, frozenBeat, music, shout, startMusic, state } from './stage.js';
import { callAt, callableFrom, nextState, stateAt, timeline } from './timeline.js';

// mode: 'title' or 'play'; move: the move picked; when the band started and
// when the last call was made (beats).
const lib = { mode: q.has('play') || frozenBeat() !== null ? 'play' : 'title', move: MOVES[q.get('move')] ? q.get('move') : 'dame', startedAt: -99, calledAt: -99 };

// ?call=enchufla, or several calls: ?call=arriba,dilequeno@5 (each one from
// the given measure, or right after the one before).
export function initLibrary() {
  if (q.has('call')) {
    let at = 1;
    for (const c of q.get('call').split(',')) {
      const [id, from] = c.split('@'), mv = MOVES[id] ? id : lib.move;
      if (from) at = +from;
      timeline.set(at, mv);
      at += MOVES[mv].bars.length;
    }
  }
  buildList(nextState(beatNow()));
}

function start() {
  startMusic();
  lib.mode = 'play';
  lib.startedAt = music.beat();
}

// SPACE: the rueda dances the picked move from the next 1.
export function call() {
  if (lib.mode === 'title') return start();
  // Moves are called on 5. A call once the move's preparation has started
  // (on 7) is too late; it waits for the 1 after. A call during a longer
  // move waits for it to end.
  // Out of adentro y afuera the couples head on from the 7 to wherever the
  // next move needs them, so a call must come by the 5.
  const mv = MOVES[lib.move], first = mv.bars[0], b = music.beat();
  const early = Math.max(-Math.min(0, first.lead.root[0][0], first.follow.root[0][0]), nextState(b) === 'adentro' ? 3 : 0);
  let m = Math.floor((b + early) / 8) + 1;
  const running = callAt(m);
  if (running?.bar > 0 && !running.loop) m += MOVES[running.id].bars.length - running.bar;
  // A loop (arriba) goes on only until the next call.
  if (mv.bars.some((_, j) => callAt(m + j) && !callAt(m + j).loop) || !callableFrom(mv, stateAt(m))) return music.sfx('nope');
  timeline.set(m, lib.move);
  lib.calledAt = b;
  music.sfx('select');
  shout(mv.say);
}

// ------------------------------------------------------------ drawing
// What main.js's HUD shows: RUEDA and the move dancing, and your marker,
// always; the counts and the calls once past the title.
export const libraryShows = () => ({ label: 'RUEDA', name: true, marker: true, dance: lib.mode === 'play' });

export function drawLibrary(ctx, b) {
  if (lib.mode === 'title') return title(ctx, b);
  const m = Math.floor(b / 8), now = callAt(m), next = timeline.get(m + 1);
  drawText(ctx, `1P ${state.role === 'lead' ? 'LEAD' : 'FOLLOW'}`, 8, H - 20, GOLD[2], 1, OUTLINE);
  drawText(ctx, state.half ? '½× PRÁCTICA' : '', 8, H - 10, '#a8e878', 1, OUTLINE);
  const idle = !next && (!now || now.loop) && b - Math.max(lib.calledAt, lib.startedAt) > 12;
  if (idle && Math.floor(b * 2) % 2 === 0) centerText(ctx, `SPACE: CALL ¡${MOVES[lib.move].name}!`, H - 33, CREAM, 1, OUTLINE);
  if (b - lib.startedAt < 4 && b - lib.startedAt >= 0) centerText(ctx, '¡A BAILAR!', 12, GOLD, 4, OUTLINE, { shadow: OUTLINE });
}

const ROLE_HIT = { lead: [W / 2 - 92, W / 2 - 28], follow: [W / 2 + 22, W / 2 + 96] };
function title(ctx, b) {
  // Above and below the circle, so the dancers show.
  centerText(ctx, 'RUEDA', 4, GOLD, 5, OUTLINE, { shadow: OUTLINE });
  centerText(ctx, 'MOVES LIBRARY', H - 56, CREAM, 2, OUTLINE);
  const blink = Math.floor(b) % 2 === 0;
  const sel = (role, text, x) => drawText(ctx, text, x, H - 34, state.role === role ? (blink ? GOLD : '#f8d040') : '#7a6a60', 2, OUTLINE);
  sel('lead', '◄ LEAD', ROLE_HIT.lead[0]);
  sel('follow', 'FOLLOW ►', ROLE_HIT.follow[0]);
  if (blink) centerText(ctx, 'SPACE: DANCE', H - 12, CREAM, 1, OUTLINE);
  drawText(ctx, 'T: TUNE THE FEEL', W - 8 - textWidth('T: TUNE THE FEEL'), 8, '#c0a888', 1, OUTLINE);
}

// ------------------------------------------------------------ the list
const aside = document.getElementById('moves');
let listKey = '', listMove = '', listState = '';
// The list shows only the moves that can be called next: from the guapea,
// from arriba or from adentro y afuera. Each keeps its own pick, so after a
// dile que no the pick from before arriba is back.
const picks = {};

const available = (st) => Object.values(MOVES).filter((mv) => callableFrom(mv, st)).map((mv) => mv.id);
const STATE_NAME = { guapea: 'Guapea', arriba: 'Arriba', adentro: 'Adentro y afuera' };

function buildList(st) {
  if (listState) picks[listState] = lib.move;
  listState = st;
  const ids = available(st);
  lib.move = ids.includes(picks[st]) ? picks[st] : ids.includes(lib.move) ? lib.move : ids[0];
  aside.querySelector('#avail').textContent = `${STATE_NAME[st]} – available moves`;
  const list = aside.querySelector('ol');
  list.innerHTML = '';
  ids.map((id) => MOVES[id]).forEach((mv, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" data-move="${mv.id}"><kbd${i < 10 ? '' : ' class="none"'}>${i < 10 ? (i + 1) % 10 : '&nbsp;'}</kbd><b>${mv.name}</b><i></i>${mv.keys ? `<code>${mv.keys}</code>` : ''}<small>${mv.blurb}</small></button>`;
    li.querySelector('button').addEventListener('click', (e) => { e.currentTarget.blur(); select(mv.id); });
    list.appendChild(li);
  });
  listKey = ''; listMove = '';
}
function select(id) {
  if (id !== lib.move) music.sfx('select');
  lib.move = id;
}
// Each frame: the list for what can be called next, with the picked move
// marked, and the one dancing now or next.
export function updateLibrary(b) {
  const st = nextState(b);
  if (st !== listState) buildList(st);
  const m = Math.floor(b / 8), now = callAt(m)?.id, next = timeline.get(m + 1), key = `${lib.move}|${now}|${next}`;
  if (key === listKey) return;
  listKey = key;
  // A move picked with a key may be below the fold of the list.
  if (lib.move !== listMove) aside.querySelector(`button[data-move="${(listMove = lib.move)}"]`)?.scrollIntoView({ block: 'nearest' });
  for (const btn of aside.querySelectorAll('button[data-move]')) {
    const id = btn.dataset.move;
    btn.classList.toggle('on', id === lib.move);
    btn.querySelector('i').textContent = id === now ? 'NOW' : id === next ? 'NEXT' : '';
  }
}

// ------------------------------------------------------------ input
export function libraryKey(e) {
  const k = e.code, ids = available(listState);
  if (k === 'Space' || k === 'Enter' || k === 'KeyZ') { e.preventDefault(); call(); }
  else if (k === 'ArrowLeft' || k === 'KeyA') state.role = 'lead';
  else if (k === 'ArrowRight' || k === 'KeyD') state.role = 'follow';
  else if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); select(ids[mod(ids.indexOf(lib.move) + (k === 'ArrowUp' ? -1 : 1), ids.length)]); }
  else if (/^Digit[0-9]$/.test(k) && ids[(+k.slice(5) + 9) % 10]) select(ids[(+k.slice(5) + 9) % 10]); // 0 is the tenth
  else if (k === 'KeyS') { state.half = !state.half; music.setBpm(P.bpm * (state.half ? 0.5 : 1)); }
}
// A click on the title's lead or follow picks it; anywhere else it calls.
export function libraryPointer(x, y) {
  if (lib.mode === 'title' && y > H - 48) {
    for (const [role, [x0, x1]] of Object.entries(ROLE_HIT)) if (x >= x0 && x <= x1) return (state.role = role);
  }
  call();
}

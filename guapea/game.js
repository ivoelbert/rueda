// The rueda game: you are one of the dancers. A caller calls moves on 5, and
// you dance each one with its keys (moves.js): an arrow or SPACE (a clap) on
// each of its counts from its 1. A key counts within WINDOW seconds of its
// count; a move is right when every key is on its count and nothing is
// pressed between them or on a count with nothing to press. Keys pressed in
// the guapea between moves don't count.
//
// Two ways to dance: a rueda (startRueda), where the caller calls the level's
// moves, you dance them from memory and you get a score at the end; and the
// class (school.js), where the teacher calls one
// move at a time (teach) to show it to you and have you dance it. The
// screens around them are in screens.js.

import { OUTLINE } from './body.js';
import { centerText, drawText, textWidth } from './font.js';
import { tr } from './lang.js';
import { H, W } from './math.js';
import { MOVES } from './moves.js';
import { CREAM, GOLD } from './plaza.js';
import { stateAt, timeline } from './timeline.js';

export const WINDOW = 0.15; // seconds either side of the count: at 200 BPM, up to halfway to the next
// The caller calls a little before the 5, so the voice lands on it.
const CALL_AT = 3.75;
// The ruedas, easiest first. Each adds moves to the ones before (moves: all
// of them) and calls more of them (calls); a perfect one opens the next.
// id: the level's name in your saved best scores; name: as it shows, after
// RUEDA (so in Spanish it agrees with it).
export const LEVELS = [
  { id: 'BEGINNER', name: tr('BEGINNER', 'PRINCIPIANTE'), adds: ['dame', 'enchufla', 'pelota1'], calls: 6 },
  { id: 'EASY', name: tr('EASY', 'FÁCIL'), adds: ['pelota2', 'pelota3', 'dobleplay'], calls: 8 },
  { id: 'INTERMEDIATE', name: tr('INTERMEDIATE', 'INTERMEDIA'), adds: ['sombrero', 'doble', 'pelota4', 'festival'], calls: 10 },
  { id: 'ADVANCED', name: tr('ADVANCED', 'AVANZADA'), adds: ['setenta', 'setentacorrido', 'uno', 'pelota'], calls: 12 },
].map((lv, i, all) => ({ ...lv, moves: all.slice(0, i + 1).flatMap((l) => l.adds) }));
export const KEY = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: '*' };

// A move's keys as [count from its first 1, sign].
export const keysOf = (id) => [...(MOVES[id].keys ?? '').replace(/ /g, '')].flatMap((s, c) => (s === '·' ? [] : [[c, s]]));

// What's being danced: kind, 'rueda' or 'class'; calls, the moves called so
// far, each with its keys (targets) as you've danced them (got: hit, wrong
// or miss, or shown in a demo, where they play themselves) and the keys
// pressed out of place (wrong); next, the call to make on the 5 before its
// measure (m). A call's keys show before you dance them only if its show
// says so, as in class; a rueda's never do. A rueda also has its level, and
// plan, the moves the caller will call, and notes, lines the results add.
export let run = null;

// The moves the caller will call: random ones from the level's, never the
// same twice in a row, with every move the level adds at least once.
function plan({ moves, adds, calls }) {
  const out = [], due = new Set(adds), any = (ids) => ids[Math.floor(Math.random() * ids.length)];
  while (out.length < calls) {
    const from = due.size >= calls - out.length ? [...due] : moves, ok = from.filter((id) => id !== out.at(-1));
    const id = any(ok.length ? ok : from);
    out.push(id);
    due.delete(id);
  }
  return out;
}

// Starts a rueda at beat b. Calls not danced yet are dropped; a move already
// under way finishes, and out of arriba or adentro y afuera the rueda goes
// back to the guapea with a dile que no. The first call comes on the 5 of
// the guapea bar after.
export function startRueda(b, level) {
  const m = Math.floor(b / 8), from = m + (b - m * 8 >= 4 ? 2 : 1);
  for (const k of [...timeline.keys()]) if (k >= from) timeline.delete(k);
  let at = from;
  for (const [k, id] of timeline) if (!MOVES[id].loop) at = Math.max(at, k + MOVES[id].bars.length);
  if (stateAt(at) !== 'guapea') timeline.set(at++, 'dilequeno');
  const p = plan(level);
  run = { kind: 'rueda', level, plan: p, notes: [], calls: [], next: { id: p[0], m: at + 1 }, over: false };
}
export function startClass() { run = { kind: 'class', calls: [], next: null, over: false }; }
export function stopRueda() { run = null; }

// The class's next call: move id, on the first 5 still to come once the
// moves called before it are done. demo: its keys play themselves; show:
// whether its keys show before you dance them.
export function teach(id, b, { demo = false, show = true } = {}) {
  const m = Math.floor(b / 8);
  let at = m + (b - m * 8 < CALL_AT ? 1 : 2);
  for (const c of run.calls) at = Math.max(at, c.m + MOVES[c.id].bars.length);
  run.next = { id, m: at, demo, show };
}

// Moves the game on to beat b (secPerBeat: the tempo). Returns what happened,
// for the sounds: { call: id }, { judged: call } and { over: true }.
export function updateRueda(b, secPerBeat) {
  if (!run || run.over) return [];
  const ev = [], m = Math.floor(b / 8), t = b - m * 8, w = WINDOW / secPerBeat, nx = run.next;
  if (nx) {
    if (m >= nx.m) nx.m = m + 1; // too late for that one (the page was in the background)
    if (m + 1 === nx.m && t >= CALL_AT) {
      timeline.set(nx.m, nx.id);
      run.calls.push({ id: nx.id, m: nx.m, demo: nx.demo, show: nx.show, targets: keysOf(nx.id).map(([c, sign]) => ({ beat: nx.m * 8 + c, sign, got: null })), wrong: [], ok: null });
      // In a rueda, a bar of guapea between moves.
      run.next = run.plan && run.calls.length < run.plan.length ? { id: run.plan[run.calls.length], m: nx.m + MOVES[nx.id].bars.length + 1 } : null;
      ev.push({ call: nx.id });
    }
  }
  // A key whose count has gone by is missed (in a demo, shown); a move is
  // judged once its keys are.
  for (const c of run.calls) {
    if (c.ok !== null) continue;
    for (const tg of c.targets) if (tg.got === null && (c.demo ? b >= tg.beat : b > tg.beat + w)) tg.got = c.demo ? 'shown' : 'miss';
    if (c.targets.every((tg) => tg.got)) {
      c.ok = c.targets.every((tg) => tg.got === 'hit' || tg.got === 'shown') && !c.wrong.length;
      ev.push({ judged: c });
    }
  }
  // A rueda is over once the last move has danced its last bar.
  const last = run.calls.at(-1);
  if (run.plan && run.calls.length === run.plan.length && last.ok !== null && m >= last.m + MOVES[last.id].bars.length) {
    run.over = true;
    ev.push({ over: true });
  }
  return ev;
}

// A key pressed at beat pb: it takes the nearest key still to dance within
// the window, right or wrong. Anywhere else within a move's keys it's a
// mistake. A demo's keys aren't yours to dance. Returns 'hit', 'wrong' or
// null (it didn't count).
export function pressKey(sign, pb, secPerBeat) {
  if (!run || run.over) return null;
  const w = WINDOW / secPerBeat;
  let best = null;
  for (const c of run.calls) if (c.ok === null && !c.demo) for (const tg of c.targets) {
    if (tg.got === null && Math.abs(pb - tg.beat) <= w && (!best || Math.abs(pb - tg.beat) < Math.abs(pb - best.beat))) best = tg;
  }
  if (best) {
    best.got = best.sign === sign ? 'hit' : 'wrong';
    best.pressed = sign;
    return best.got;
  }
  const c = run.calls.find((c) => c.ok === null && !c.demo && c.targets.length && pb >= c.targets[0].beat - w && pb <= c.targets.at(-1).beat + w);
  if (!c) return null;
  c.wrong.push({ beat: pb, sign });
  return 'wrong';
}

export const score = () => run.calls.filter((c) => c.ok).length;

// ------------------------------------------------------------ drawing
const HIT = ['#1c4a1c', '#a8e878'], BAD = ['#5a1418', '#ff7a6a'], TODO = ['#2e1c20', '#f2e6cc'], SHOWN = ['#6a4410', '#ffe890'];

// The keys over the count strip (8 boxes cw px apart from x0, top y). Box n
// shows count n of the bar that has it within the 2 counts behind b and the
// 6 ahead, so the next move's keys show up behind the cursor once it's
// called; with no key there, what you danced on that count in the bar before
// stays. Keys still to dance show only if their call says so (show); what
// you pressed always shows, green if it was right
// and red if not, and a missed key is a red ×. A demo's keys light up gold
// as they play.
export function drawKeys(ctx, b, x0, y, cw) {
  if (!run) return;
  const targets = new Map(), wrong = new Map(), owner = new Map();
  for (const c of run.calls) {
    for (const tg of c.targets) { targets.set(tg.beat, tg); owner.set(tg.beat, c); }
    for (const p of c.wrong) wrong.set(Math.round(p.beat), p);
  }
  const has = (beat) => targets.has(beat) || wrong.has(beat);
  for (let n = 0; n < 8; n++) {
    const ahead = n + 8 * Math.ceil((b - 2 - n) / 8), beat = has(ahead) ? ahead : ahead - 8, tg = targets.get(beat), x = x0 + n * cw;
    let look = null, sign = null;
    if (wrong.has(beat) && (!tg || tg.got === 'hit')) { look = BAD; sign = wrong.get(beat).sign; }
    else if (tg?.got === 'hit') { look = HIT; sign = tg.sign; }
    else if (tg?.got === 'wrong') { look = BAD; sign = tg.pressed; }
    else if (tg?.got === 'miss') { look = BAD; sign = '×'; }
    else if (tg?.got === 'shown') { look = SHOWN; sign = tg.sign; }
    else if (tg && owner.get(beat).show) { look = TODO; sign = tg.sign; }
    if (!look) continue;
    ctx.fillStyle = OUTLINE; ctx.fillRect(x, y, cw - 2, 19);
    ctx.fillStyle = look[0]; ctx.fillRect(x + 1, y + 1, cw - 4, 17);
    drawText(ctx, sign, x + 3, y + 3, look[1], 2, null);
  }
}

// How it's going, under the move's name.
export function drawProgress(ctx) {
  if (run?.kind !== 'rueda' || run.over) return;
  const n = Math.max(1, run.calls.length), of = run.plan.length;
  drawText(ctx, tr(`${run.level.name} · MOVE ${n}/${of} · ${score()} RIGHT`, `${run.level.name} · FIGURA ${n}/${of} · ${score()} BIEN`), 9, 34, '#c0a888', 1, OUTLINE);
}

// The score at the end, over the circle.
export function drawResults(ctx) {
  if (!run?.over) return;
  const rows = run.calls, h = 58 + rows.length * 10 + run.notes.length * 10, y0 = Math.round((H - h) / 2) - 8, w = 240, x0 = (W - w) / 2;
  ctx.fillStyle = OUTLINE; ctx.fillRect(x0 - 3, y0 - 3, w + 6, h + 6);
  ctx.fillStyle = '#1c1016'; ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = '#e8b048'; ctx.fillRect(x0, y0, w, 2); ctx.fillRect(x0, y0 + h - 2, w, 2);
  const all = score() === rows.length;
  centerText(ctx, `RUEDA · ${run.level.name}`, y0 + 8, GOLD, 1, OUTLINE);
  centerText(ctx, all ? '¡PERFECTA!' : tr(`${score()} OF ${rows.length} RIGHT`, `${score()} DE ${rows.length} BIEN`), y0 + 20, all ? GOLD : CREAM, 2, OUTLINE);
  rows.forEach((c, i) => {
    const yy = y0 + 40 + i * 10, mark = c.ok ? tr('RIGHT', 'BIEN') : tr('MISSED', 'MAL');
    drawText(ctx, MOVES[c.id].name, x0 + 24, yy, CREAM, 1, OUTLINE);
    drawText(ctx, mark, x0 + w - 24 - textWidth(mark), yy, c.ok ? '#a8e878' : '#ff7a6a', 1, OUTLINE);
  });
  run.notes.forEach((note, i) => centerText(ctx, note, y0 + 44 + rows.length * 10 + i * 10, GOLD[2], 1, OUTLINE));
  centerText(ctx, tr('SPACE: GO ON · R: AGAIN', 'ESPACIO: SEGUIR · R: OTRA VEZ'), y0 + h - 12, '#c0a888', 1, OUTLINE);
}

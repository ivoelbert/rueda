// RUEDA. An isometric pixel rueda de casino, and a rhythm and memory game in
// it: you're a dancer learning the rueda, in class at the dance school and
// then at the plaza.
//
// Tuned for feel rather than accuracy: feet land on the beat, the weight and
// hips settle just after, knees dip on every step and lift on 4 and 8, skirts
// and hats lag behind, the joined hands swing out on 1, and the whole circle
// presses palms on 5.
//
// This page is the game, or with ?library the moves library (library.js).
// This file runs each frame for both: posing and drawing the dancers, the HUD
// of the dancing (the counts, the calls, the keys), the keyboard and the tune
// panel. What's on stage is in stage.js, the game's screens in screens.js,
// the moves in moves.js and figures/, the bodies in body.js, the hands in
// hands.js, the rueda game in game.js and the class in school.js.

import { OUTLINE, body, dancers, follows, leads } from './body.js';
import { arm, drawDancer, spr, spring } from './draw.js';
import { GUAPEA } from './figures/guapea.js';
import { centerText, drawText, textWidth } from './font.js';
import { drawKeys, drawProgress, drawResults, run, updateRueda } from './game.js';
import { clapHands, crossPrep, hands, palms, reach, shineHands, sparks } from './hands.js';
import { LANG, tr } from './lang.js';
import { P, SPEC } from './knobs.js';
import { call, drawLibrary, initLibrary, libraryKey, libraryPointer, libraryShows, updateLibrary } from './library.js';
import { H, OY, TAU, TO_CAM, W, depth, mod, proj, v3 } from './math.js';
import { MOVES } from './moves.js';
import { CREAM, FLASH, GOLD, bg, pack, ringPixels, strands } from './plaza.js';
import { judged, lesson } from './school.js';
import { drawScreen, screenKey, screenNow, screenPointer, screenShows, updateScreens } from './screens.js';
import { LIBRARY, beatNow, frozenBeat, music, player, rebuild, seek, shout, state } from './stage.js';
import { callAt, figureAt, fold, shiftBefore, timeline } from './timeline.js';

let only = null; // for the tools (window.rueda.only): draw just the dancers it picks
let particles = [];
let shake = 0;
// What the HUD shows now: label, the big word top left; name, the move
// dancing under it; marker, yours; dance, the counts and the calls.
const shows = () => (LIBRARY ? libraryShows() : screenShows());

function puff(p, n, color = '#d8b088', speed = 14) {
  const s = proj(p);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    particles.push({ x: s.x, y: s.y, vx: Math.cos(a) * speed * (0.5 + Math.random()), vy: Math.sin(a) * speed * 0.4 - 4, g: 10, life: 0.35 + Math.random() * 0.2, c: color });
  }
}

// Things that happen on a count: dust under the feet, and in a move, the
// whoosh of its big turn and the landing on the 1 after it.
function onBeat(k) {
  const c = mod(k, 8), m = Math.floor(k / 8), fig = figureAt(m), me = player(), dancing = shows().dance;
  for (const d of dancers()) {
    const mine = d === me && dancing;
    if (c === 0 || c === 4 || (mine && [1, 2, 5, 6].includes(c))) puff(c === 0 || c === 2 || c === 5 ? d.pose.ankleO : d.pose.ankleI, mine ? 4 : 2);
  }
  if (fig.whoosh?.includes(c)) music.sfx('whoosh');
  const done = callAt(m - 1);
  if (c === 0 && done && done.bar === MOVES[done.id].bars.length - 1 && !run) {
    music.sfx('perfect');
    shake = 0.6;
    for (const d of [me, me.lead ? follows[mod(shiftBefore(m), leads.length)] : leads[mod(-shiftBefore(m), leads.length)]]) puff(d.pose.ankleO, 10, '#f0d0a0', 30);
  }
}

// What the rueda game says happened this frame: the caller's calls, each
// move as it's judged, and the end.
let flash = null; // ¡ESO! or ¡UY! over the keys, as a move is judged
function rueda(b) {
  for (const ev of updateRueda(b, 60 / music.bpm)) {
    if (ev.call) shout(MOVES[ev.call].say);
    if (ev.judged && !ev.judged.demo) {
      flash = { ok: ev.judged.ok, at: b };
      music.sfx(ev.judged.ok ? 'perfect' : 'nope');
      if (ev.judged.ok) { shake = 0.6; puff(player().pose.ankleO, 10, '#f0d0a0', 30); }
    }
    if (ev.judged && run.kind === 'class') judged(ev.judged, b);
  }
}

// ------------------------------------------------------------ frame
const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
let last = performance.now(), lastB = null, warmedFor = null;

function poseAll(b, dt) {
  for (const d of dancers()) d.pose = body(d, b);
  hands(b);
  crossPrep(b);
  shineHands(b);
  clapHands(b);
  for (const d of dancers()) { reach(d.pose); spring(d, d.pose, dt); }
}

// The clap sounds are scheduled ahead, like the band's notes, so they are
// heard right on the count: once the listener hears a beat it is too late to
// start a sound for it.
let clapsUpTo = -Infinity;
function scheduleClaps(b) {
  const m = Math.floor(b / 8);
  for (let mm = m; mm <= m + 1; mm++) for (const c of figureAt(mm).claps ?? []) {
    const k = mm * 8 + c, at = music.timeOf(k);
    if (k <= clapsUpTo || at > music.ctx.currentTime + 0.15) continue;
    clapsUpTo = k;
    if (at > music.ctx.currentTime - 0.03) music.sfx('clap', at);
  }
}
// In the class's demo the keys play themselves: a tick on each arrow's count
// (a clap is the class clapping), scheduled ahead the same way.
function scheduleTicks() {
  for (const c of run?.calls ?? []) if (c.demo) for (const tg of c.targets) {
    const at = music.timeOf(tg.beat);
    if (tg.ticked || tg.sign === '*' || at > music.ctx.currentTime + 0.15) continue;
    tg.ticked = true;
    if (at > music.ctx.currentTime - 0.03) music.sfx('key', at);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const b = beatNow(), frozen = frozenBeat();
  if (frozen === null) fold(b);
  else if (warmedFor !== frozen) {
    // Run the springs up to the frozen beat so stills match live play.
    for (let s = frozen - 2; s < frozen; s += (music.bpm / 60) / 60) poseAll(s, 1 / 60);
    warmedFor = frozen;
  }
  poseAll(b, frozen !== null ? 0 : dt);
  // The clock went back: the band stopped, and plays again from the 8.
  if (lastB !== null && b < lastB - 1) clapsUpTo = -Infinity;
  if (frozen === null && lastB !== null && b - lastB < 4) for (let k = Math.floor(lastB) + 1; k <= Math.floor(b); k++) onBeat(k);
  if (frozen === null && music.playing) { scheduleClaps(b); scheduleTicks(); }
  if (frozen === null) rueda(b);
  lastB = b;
  render(b, dt);
  if (LIBRARY) updateLibrary(b);
  else updateScreens();
}

function render(b, dt) {
  const t = mod(b, 8), cnt = Math.floor(t), shown = dancers().filter((d) => !only || only(d));
  ctx.drawImage(bg, 0, 0);
  const img = ctx.getImageData(0, 0, W, H), out = new Uint32Array(img.data.buffer);
  // The ring lights up on every 1.
  if (t < 0.3) for (const [i, idx] of ringPixels.entries()) if (t < 0.15 || (i & 1)) out[idx] = FLASH;
  // Shadows, and a gold ring under you.
  const me = player();
  for (const d of shown) {
    const B = d.pose, c = proj(v3(B.pelvis.x, B.pelvis.y, 0)), rx = 7.5 + B.dp * 0.4, ry = rx * 0.45;
    if (d === me) ellipse(out, c.x, c.y, 12 + (t % 1 < 0.15 ? 1 : 0), 5.5 + (t % 1 < 0.15 ? 0.5 : 0), pack(GOLD[2]));
    for (let y = Math.floor(c.y - ry); y <= c.y + ry; y++) for (let x = Math.floor(c.x - rx); x <= c.x + rx; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H || (x + y) & 1) continue;
      if (((x - c.x) / rx) ** 2 + ((y - c.y) / ry) ** 2 > 1) continue;
      const v = out[y * W + x];
      out[y * W + x] = ((255 << 24) | (((v >> 17) & 0x7f) << 16) | (((v >> 9) & 0x7f) << 8) | ((v >> 1) & 0x7f)) >>> 0;
    }
  }
  spr.clear();
  // A hand on someone's back shows over them when their back is to the
  // camera, and hides behind them when it isn't.
  const around = new Map();
  for (const d of shown) for (const [n, { on, w }] of Object.entries(d.pose.around || {})) {
    if (w <= 0.5) continue;
    const k = on.f.x * TO_CAM.x + on.f.y * TO_CAM.y < 0 ? 'after' : 'before';
    if (!around.has(on)) around.set(on, { before: [], after: [] });
    around.get(on)[k].push(() => arm(d, d.pose.arms[n], 'fore'));
  }
  // In crossed hands, the top pair's forearms show over both partners.
  const drawn = new Set();
  shown.sort((a, c) => depth(c.pose.pelvis) - depth(a.pose.pelvis)).forEach((d) => {
    const w = around.get(d.pose), top = d.pose.top;
    w?.before.forEach((f) => f());
    drawDancer(d, d.pose, d.pose.arms);
    w?.after.forEach((f) => f());
    if (top && drawn.has(top.mate)) for (const B of [d.pose, top.mate]) arm(B.d, B.arms[B.top.n], 'fore');
    drawn.add(d.pose);
  });
  spr.commit(out);
  const sh = shake > 0.05 ? Math.round((Math.random() - 0.5) * 2 * shake) : 0;
  shake *= Math.pow(0.001, dt);
  ctx.putImageData(img, sh, 0);

  // Palms meet on 5: a little spark between every couple. Claps spark too.
  for (const [palm, age] of [...(t >= 4 && t < 4.22 ? palms.map((p) => [p, t - 4]) : []), ...sparks]) {
    const p = proj(palm), r = age < 0.08 ? 2 : 1;
    ctx.fillStyle = '#fff8d0';
    ctx.fillRect(Math.round(p.x) - r, Math.round(p.y), r * 2 + 1, 1);
    ctx.fillRect(Math.round(p.x), Math.round(p.y) - r, 1, r * 2 + 1);
  }
  // Bulbs brighten on 1 and 5.
  const glow = Math.max(0, 1 - (t % 4) / 0.5);
  strands.forEach((bulbs, si) => bulbs.forEach((p, i) => {
    const warm = (i + si) % 3 === 0 ? '#ffd890' : (i + si) % 3 === 1 ? '#ffe8b0' : '#ffc070';
    ctx.fillStyle = glow > 0.3 ? '#fffbe8' : warm;
    ctx.fillRect(p.x - 1, p.y, 2, 2);
    if (glow > 0.6) { ctx.fillStyle = 'rgba(255, 230, 160, 0.35)'; ctx.fillRect(p.x - 2, p.y - 1, 4, 4); }
  }));
  particles = particles.filter((p) => (p.life -= dt) > 0);
  for (const p of particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= 0.92;
    ctx.fillStyle = p.c;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
  }
  hud(b, t, cnt);
}

function ellipse(out, cx, cy, rx, ry, color) {
  for (let a = 0; a < TAU; a += 0.02) {
    const x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry);
    if (x >= 0 && y >= 0 && x < W && y < H) out[y * W + x] = color;
  }
}

// ------------------------------------------------------------ HUD
// The dancing's: the move dancing, your marker, the call coming, the counts
// with their keys, and how the rueda is going. Then the library's or the
// game screen's own.
function hud(b, t, cnt) {
  const sh = shows(), me = player(), B = me.pose, m = Math.floor(b / 8), now = callAt(m), next = timeline.get(m + 1);
  if (sh.label) drawText(ctx, sh.label, 8, 6, GOLD, 2, OUTLINE, { shadow: OUTLINE });
  // The big name over the circle on a move's 1 says it instead.
  if (sh.name && !(now?.bar === 0 && t < 1.2)) drawText(ctx, now ? MOVES[now.id].name : GUAPEA.name, 9, 24, now ? GOLD[2] : CREAM, 1, OUTLINE);

  // Marker over your head, or in the class's small circle, where that's
  // over the dancers across it, under your feet.
  const bob = t % 1 < 0.2 ? 1 : 0;
  if (sh.marker && state.scene === 'class') {
    const fp = proj(v3(B.pelvis.x, B.pelvis.y, 0));
    drawText(ctx, '▲', Math.round(fp.x) - 2, Math.round(fp.y) + 8 - bob, GOLD[2], 1, OUTLINE);
    drawText(ctx, '1P', Math.round(fp.x) - 5, Math.round(fp.y) + 16 - bob, GOLD[2], 1, OUTLINE);
  } else if (sh.marker) {
    const hp = proj(v3(B.head.x, B.head.y, B.head.z + (me.lead ? 13 : 9)));
    drawText(ctx, '1P', Math.round(hp.x) - 5, Math.round(hp.y) - 9 + bob, GOLD[2], 1, OUTLINE);
    drawText(ctx, '▼', Math.round(hp.x) - 2, Math.round(hp.y) - 1 + bob, GOLD[2], 1, OUTLINE);
  }

  const cw = 18, x0 = Math.round(W / 2 - (cw * 8) / 2), y0 = H - 22;
  if (sh.dance) {
    // The call waiting for the next 1.
    if (next) {
      const text = `¡${MOVES[next].name}!`, left = Math.ceil(8 - t), word = tr('NEXT', 'SIGUE'), until = tr(`IN ${left}`, `EN ${left}`);
      drawText(ctx, word, W - 8 - textWidth(text, 2) - textWidth(`${word} `), 10, CREAM, 1, OUTLINE);
      if (left > 1 || Math.floor(b * 4) % 2 === 0) drawText(ctx, text, W - 8 - textWidth(text, 2), 6, GOLD, 2, OUTLINE, { shadow: OUTLINE });
      drawText(ctx, until, W - 8 - textWidth(until), 24, '#c0a888', 1, OUTLINE);
    }

    // The move's name over the circle on its 1; otherwise a big 1 and 5 in
    // the middle of the circle, but not the class's, which the dancers fill.
    if (now?.bar === 0 && t < 1.2) {
      // A long name goes on two lines so it clears the corners of the HUD.
      // Split at the space that leaves the shorter longest line.
      const text = `¡${MOVES[now.id].name}!`, cuts = [...text.matchAll(/ /g)].map((c) => c.index);
      const longest = (cut) => Math.max(cut, text.length - cut - 1), cut = cuts.reduce((a, c) => (longest(c) < longest(a) ? c : a), cuts[0]);
      const lines = textWidth(text, 4) > W - 140 && cut > 0 ? [text.slice(0, cut), text.slice(cut + 1)] : [text];
      const s = t < 0.08 && lines.length === 1 ? 5 : 4;
      if (t < 0.6 || Math.floor(b * 6) % 2 === 0) lines.forEach((line, i) => centerText(ctx, line, 12 - (s - 4) * 2 + i * (7 * s + 4), GOLD, s, OUTLINE, { shadow: OUTLINE }));
    } else if (state.scene === 'plaza' && (cnt === 0 || cnt === 4) && t % 4 < 0.45) {
      const s = t % 4 < 0.08 ? 5 : 4;
      centerText(ctx, String(cnt + 1), OY - 28 - (s - 4) * 3, cnt === 0 ? GOLD : CREAM, s, OUTLINE, { shadow: OUTLINE });
    }

    // The count strip.
    for (let n = 0; n < 8; n++) {
      const x = x0 + n * cw, cur = n === cnt, key = n === 0 || n === 4, pause = n === 3 || n === 7;
      ctx.fillStyle = OUTLINE; ctx.fillRect(x, y0 - (cur ? 2 : 0), cw - 2, 19);
      ctx.fillStyle = cur ? (key ? '#f8d040' : '#f2e6cc') : key ? '#5a3a1a' : '#2e1c20';
      ctx.fillRect(x + 1, y0 + 1 - (cur ? 2 : 0), cw - 4, 17);
      if (key && !cur) { ctx.fillStyle = '#f0b020'; ctx.fillRect(x + 1, y0 + 16, cw - 4, 2); }
      drawText(ctx, String(n + 1), x + 3, y0 + 2 - (cur ? 2 : 0), cur ? OUTLINE : pause ? '#7a6060' : key ? '#f8d040' : CREAM, 2, null);
    }
    drawKeys(ctx, b, x0, y0 - 22, cw);
    if (flash && b >= flash.at && b - flash.at < 1.5) centerText(ctx, flash.ok ? '¡ESO!' : '¡UY!', y0 - 40, flash.ok ? GOLD : '#ff7a6a', 2, OUTLINE);
    drawProgress(ctx);
    drawResults(ctx);
  }
  if (LIBRARY) drawLibrary(ctx, b);
  else drawScreen(ctx, b, { x0, y0, cw });
}

// ------------------------------------------------------------ input
function mute() {
  state.muted = !state.muted;
  if (music.out) music.out.gain.value = state.muted ? 0 : 0.7;
  if (state.muted && 'speechSynthesis' in window) speechSynthesis.cancel();
}
addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.target.tagName === 'INPUT') return;
  if (e.code === 'KeyM') mute();
  else if (!LIBRARY) screenKey(e);
  else if (e.code === 'KeyT') toggleTune();
  else libraryKey(e);
});
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const r = canvas.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
  if (LIBRARY) libraryPointer(x, y);
  else screenPointer();
});

// ------------------------------------------------------------ tune panel
// In the library only.
const panel = document.getElementById('tune');
function toggleTune() { panel.hidden = !panel.hidden; }
document.getElementById('tuneBtn').addEventListener('click', (e) => { e.currentTarget.blur(); toggleTune(); });
function saveUrl() {
  const u = new URLSearchParams();
  for (const [k, [d]] of Object.entries(SPEC)) if (P[k] !== d) u.set(k, P[k]);
  history.replaceState(null, '', `?${['library', ...(u.size ? [u] : [])].join('&')}`);
}
function buildPanel() {
  const rows = panel.querySelector('.rows');
  rows.innerHTML = '';
  for (const [k, [, lo, hi, st, label]] of Object.entries(SPEC)) {
    const row = document.createElement('label');
    row.innerHTML = `<span>${label}</span><b></b><input type="range" min="${lo}" max="${hi}" step="${st}">`;
    const input = row.querySelector('input'), val = row.querySelector('b');
    input.value = P[k]; val.textContent = P[k];
    input.addEventListener('input', () => {
      P[k] = +input.value; val.textContent = P[k];
      if (k === 'bpm') music.setBpm(P.bpm * (state.half ? 0.5 : 1));
      if (k === 'couples') rebuild();
      saveUrl();
    });
    rows.appendChild(row);
  }
}
panel.querySelector('[data-copy]').addEventListener('click', async (e) => {
  await navigator.clipboard.writeText(location.href).catch(() => {});
  e.currentTarget.textContent = 'COPIED ✓';
  setTimeout(() => (e.target.textContent = 'COPY LINK'), 1400);
});
panel.querySelector('[data-reset]').addEventListener('click', () => {
  for (const [k, [d]] of Object.entries(SPEC)) P[k] = d;
  music.setBpm(P.bpm * (state.half ? 0.5 : 1));
  rebuild(); buildPanel(); saveUrl();
});

const stage = document.getElementById('stage');
function fit() {
  const dpr = devicePixelRatio || 1, w = stage.clientWidth - 12, h = stage.clientHeight - 12;
  // Whole device pixels per game pixel when that fills most of the space.
  const fill = Math.min(w / W, h / H), crisp = Math.floor(fill * dpr) / dpr;
  const k = crisp >= fill * 0.8 ? crisp : fill;
  canvas.style.width = `${W * k}px`;
  canvas.style.height = `${H * k}px`;
}
addEventListener('resize', fit);

// The library shows its list and the tune panel; the game is the canvas alone.
document.body.classList.toggle('library', LIBRARY);
if (LIBRARY) document.title = 'RUEDA · Moves library';
else document.documentElement.lang = LANG;
rebuild();
if (LIBRARY) { initLibrary(); buildPanel(); }
fit();
// For the tools (tools/): pose poses everyone for a beat right away, without
// drawing; only picks the dancers to draw; proj is the screen position of a
// point on the floor plan.
window.rueda = { P, state, music, timeline, moves: MOVES, leads: () => leads, follows: () => follows, seek, call, pose: (b) => poseAll(b, 0), only: (f) => { only = f; }, proj, game: () => run, lesson: () => lesson, screen: screenNow };
requestAnimationFrame(frame);

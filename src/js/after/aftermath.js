// STATE 16 — EXECUTION / ONLY EXECUTION  (163.00 – 177.08 s)
// AFTERMATH: the twelve ledger gates become offerings that fly into the ME / YOU
// emblem and lock onto an execution loop. The loop seals, YOU is "owned", then
// briefly returns as a ghost wireframe, the loop re-charges and closes into an
// ouroboros; cage bars / fangs tighten around the pair and the whole loop sinks.
// All lyric / word / cue times come from cues.js.
import {
  W, H, COL, TAU, PI, clamp, lerp, mixHex, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  easeOutQuart, easeOutExpo, win, rgba, FONT, text, mono, fitSize, line, polyline, dot, ring, cross,
  cornerBrackets, readout, measureText, setFont, setTracking, hash1, noise1, arrowHead,
  displayWord, displayWordWidth,
} from '../lib.js';
import { CUE, linesBetween, pulseAt, energyAt, SECTIONS } from './cues.js';
import { RED, base, overline, drawLyric, bandKeyword, ringPair, softGlow, note } from './common.js';

/* ------------------------------------------------------------------ */
/*  cue resolution                                                     */
/* ------------------------------------------------------------------ */
const SEC = SECTIONS.find(s => s.id === '16') || { start: 163, end: 177.08 };
const BA = SEC.start, BB = SEC.end;
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const isExe = l => /^execution(\s|$)/.test(norm(l.text));
const B_LINES = linesBetween(BA, BB);
const B_EXE = B_LINES.filter(isExe);
const B_NON = B_LINES.filter(l => !isExe(l));
const pickL = (re, fallback) => B_NON.find(l => re.test(norm(l.text))) || B_NON[fallback] || null;

const L = {
  ifCan: pickL(/^if i can$/, 0),
  give: pickL(/give them all/, 1),
  thenCan: pickL(/^then i can$/, 2),
  thenOnly: pickL(/be your only/, 3),
  haveBack: pickL(/have you back/, 4),
  runThe: pickL(/will run/, 5),
  though: pickL(/though we are trapped/, 6),
  trappedAh: pickL(/trapped ah/, 7),
};
const E1 = B_EXE[0] || null, E2 = B_EXE[1] || null, E3 = B_EXE[2] || null;

function wstart(ln, word, fallback) {
  if (!ln || !ln.words) return fallback;
  const w = ln.words.find(x => norm(x.text) === word);
  return (w && typeof w.start === 'number') ? w.start : fallback;
}
const T = {
  ifCan: L.ifCan ? L.ifCan.start : BA,
  give: L.give ? L.give.start : BA + 1.06,
  exe1: E1 ? E1.start : BA + 1.86,
  thenCan: L.thenCan ? L.thenCan.start : BA + 2.65,
  thenOnly: L.thenOnly ? L.thenOnly.start : BA + 3.98,
  exe2: E2 ? E2.start : BA + 5.85,
  haveBack: L.haveBack ? L.haveBack.start : BA + 6.92,
  runThe: L.runThe ? L.runThe.start : BA + 8.78,
  exe3: E3 ? E3.start : BA + 9.84,
  though: L.though ? L.though.start : BA + 10.91,
  trappedAh: L.trappedAh ? L.trappedAh.start : BA + 11.98,
};
const T_ONLY = wstart(L.thenOnly, 'only', T.thenOnly);
const T_BACK = wstart(L.haveBack, 'back', T.haveBack);
const T_TRAPPED = wstart(L.though, 'trapped', T.though);
const T_AH = wstart(L.trappedAh, 'ah', T.trappedAh);

/* ------------------------------------------------------------------ */
/*  layout                                                             */
/* ------------------------------------------------------------------ */
const CX = 1312, CY = 444;
const OR = 116, SEP = 64, LR = 214;
const ME_X = CX - SEP, YOU_X = CX + SEP;
const CJK = 'Inter, "Malgun Gothic", "Microsoft YaHei", "Noto Sans CJK SC", "SimSun", sans-serif';

// ledger grid where the twelve chips are picked up from (same geometry as STATE 15)
const GRID = k => ({ x: 884 + (k % 4) * 234 + 109, y: 246 + Math.floor(k / 4) * 142 + 63 });
const NODE_A0 = -PI / 2 + 0.26;
const nodePos = k => {
  const a = NODE_A0 + (k / 12) * TAU;
  return { x: CX + Math.cos(a) * LR, y: CY + Math.sin(a) * LR, a };
};
const FLY0 = BA + 0.10;
const CHIP_DUR = 0.74;
const chipStart = k => FLY0 + k * 0.064;
const chipP = (k, t) => easeInOutCubic(clamp((t - chipStart(k)) / CHIP_DUR));
const chipLocked = (k, t) => t >= chipStart(k) + CHIP_DUR;
const bez = (A, C, B, p) => {
  const u = 1 - p;
  return [u * u * A[0] + 2 * u * p * C[0] + p * p * B[0], u * u * A[1] + 2 * u * p * C[1] + p * p * B[1]];
};
const chipPath = (k, p) => {
  const a = GRID(k), b = nodePos(k);
  const A = [a.x, a.y], B = [b.x, b.y];
  // pull the control point toward the emblem centre so the chips arc through the rings
  const C = [(A[0] + B[0]) * 0.5 * 0.58 + CX * 0.42, (A[1] + B[1]) * 0.5 * 0.58 + CY * 0.42];
  return bez(A, C, B, p);
};

const pad2 = n => String(Math.max(0, n)).padStart(2, '0');

// Correct circular text (local helper: lib.arcText's angular step is unusable for small arcs).
function arcLabel(ctx, str, cx, cy, radius, midAng, o = {}) {
  const { size = 10, tracking = 2.4, color = COL.white, alpha = 1, family = FONT.mono, weight = 500 } = o;
  if (alpha <= 0.002) return;
  const chars = [...str];
  setFont(ctx, { family, size, weight }); setTracking(ctx, tracking);
  const ws = chars.map(ch => ctx.measureText(ch).width + tracking);
  setTracking(ctx, 0);
  const total = ws.reduce((a, b) => a + b, 0) - tracking;
  const span = total / Math.max(1, radius);
  let ang = midAng - span / 2;
  ctx.save();
  ctx.fillStyle = rgba(color, alpha);
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < chars.length; i++) {
    const cw = ws[i] - tracking;
    const a = ang + (cw * 0.5) / radius;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.rotate(a + PI / 2);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
    ang += ws[i] / radius;
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  state curves                                                       */
/* ------------------------------------------------------------------ */
function hopeWin(t) { return win(t, T.haveBack + 0.10, T.runThe - 0.02, 0.5, 0.32); }
function youPresence(t) {
  if (t < T.haveBack || t >= T.runThe) return 1;
  const out = 1 - 0.78 * smooth(clamp((t - T.haveBack) / 0.26));
  const back = 0.78 * easeOutCubic(clamp((t - (T.haveBack + 0.9)) / 0.24));
  return clamp(out + back);
}
function loopClose(t) {
  if (t < T.exe1) return 0;
  const base = easeOutCubic(clamp((t - T.exe1) / 0.5));
  if (t < T.runThe) {
    // the loop opens during the hope beat and stays open until the recharge
    const opened = 1 - 0.86 * smooth(clamp((t - (T.haveBack + 0.12)) / 0.55));
    return clamp(base * opened);
  }
  // recharge: 14 % → 80 % until the 3rd EXECUTION, then snaps shut to 100 %
  let lc = 0.14 + 0.66 * easeInOutCubic(clamp((t - T.runThe) / Math.max(0.12, T.exe3 - T.runThe)));
  if (t >= T.exe3) lc = 0.8 + 0.2 * easeOutCubic(clamp((t - T.exe3) / 0.32));
  return clamp(lc);
}
function trapTight(t) {
  const a = T.though + 0.06, b = T_AH + 0.26;
  return easeInOutCubic(clamp((t - a) / Math.max(0.2, b - a)));
}
function redLevel(t) {
  let r = 0.30 + 0.16 * smooth(clamp((t - BA) / 1.8));
  r += 0.20 * smooth(clamp((t - (T.give + 0.2)) / 0.9));
  r += 0.34 * (t >= T.exe1 ? 0.55 + 0.45 * Math.exp(-(t - T.exe1) / 0.45) : 0);
  const hope = hopeWin(t);
  r *= 1 - 0.72 * hope;
  r += 0.30 * smooth(clamp((t - T.runThe) / 0.85));
  r += 0.36 * (t >= T.exe3 ? 0.62 + 0.38 * Math.exp(-(t - T.exe3) / 0.38) : 0);
  r += 0.10 * smooth(clamp((t - T.though) / 1.6));
  return clamp(r, 0, 1);
}
function exeHit(t) {
  let h = 0;
  for (const tt of [T.exe1, T.exe2, T.exe3]) if (t >= tt) h = Math.max(h, Math.exp(-(t - tt) / 0.16));
  return h;
}
function tetherWord(t) {
  if (t < T.exe1) return 'SEEKING';
  if (t < T_ONLY) return 'BOUND';
  if (t < T.exe2) return 'CLAIMED';
  if (t < T.haveBack) return 'OWNED';
  if (t < T.haveBack + 0.95) return 'RETURNING';
  if (t < T.runThe) return 'RESTORED';
  if (t < T.exe3) return 'RECHARGING';
  if (t < T.though) return 'SEALED';
  return 'TRAPPED';
}

/* ------------------------------------------------------------------ */
/*  chips — the twelve ledger gates become offerings                    */
/* ------------------------------------------------------------------ */
function drawChip(ctx, x, y, w, h, num, color, alpha, hot) {
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = 'rgba(34,13,10,0.94)';
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.strokeStyle = rgba(color, 0.86 + 0.12 * hot);
  ctx.lineWidth = 1.2 + 0.6 * hot;
  ctx.strokeRect(x - w / 2 + 0.5, y - h / 2 + 0.5, w - 1, h - 1);
  if (hot > 0.02) { ctx.fillStyle = rgba('#FFF4F0', 0.32 * hot); ctx.fillRect(x - w / 2, y - h / 2, w, h); }
  const fs = w < 30 ? 8.5 : 12.5;
  mono(ctx, num, x, y + fs * 0.36, { size: fs, color: hot > 0.15 ? '#FFF8F5' : '#FFE9E2', alpha: 0.96, align: 'center', weight: 500, tracking: 0.6 });
  ctx.restore();
}

function drawChips(ctx, t) {
  for (let k = 0; k < 12; k++) {
    const p = chipP(k, t);
    const start = chipStart(k);
    const lockT = start + CHIP_DUR;
    const lockHit = t >= lockT ? Math.exp(-(t - lockT) / 0.2) : 0;
    const exeLock = t >= T.exe1 ? Math.exp(-(t - (T.exe1 + k * 0.012)) / 0.2) : 0;
    const hot = Math.max(lockHit, exeLock);
    const w = lerp(54, 22, p), h = lerp(34, 22, p);
    const num = pad2(k + 1);
    // trail
    if (p > 0 && p < 1) {
      for (let j = 1; j <= 2; j++) {
        const q = clamp(p - 0.045 * j);
        if (q <= 0) continue;
        const pos = chipPath(k, q);
        drawChip(ctx, pos[0], pos[1], w, h, num, RED.mid, 0.22 / j, 0);
      }
    }
    const pos = chipPath(k, p);
    // glow under the tile
    softGlow(ctx, pos[0], pos[1], 30 + 14 * (1 - p), RED.main, 0.18 + 0.22 * hot);
    drawChip(ctx, pos[0], pos[1], w, h, num, p >= 1 ? RED.main : '#F0A497', 1, hot);
  }
}

/* ------------------------------------------------------------------ */
/*  execution loop + cage                                              */
/* ------------------------------------------------------------------ */
function arrowAt(ctx, ang, size, color, alpha) {
  const x = CX + Math.cos(ang) * LR, y = CY + Math.sin(ang) * LR;
  arrowHead(ctx, x, y, ang + PI / 2, size, color, alpha);
}

function drawLoop(ctx, t, lc) {
  const a0 = -PI / 2;
  const closed = lc >= 0.999;
  // the whole loop creeps clockwise from the first stamp on (continuous through opening,
  // recharge and the 3rd stamp — no arrow jump)
  const rot = Math.max(0, t - T.exe1) * 0.11;
  const r0 = a0 + rot;
  const head = closed ? r0 + TAU - 0.075 : r0 + lc * TAU;

  // faint base orbit (always)
  ring(ctx, CX, CY, LR, RED.dim, 0.44, 1, 0, TAU, [2, 9]);

  // 72 ticks around the loop
  for (let k = 0; k < 72; k++) {
    const off = (k / 72) * TAU;
    const a = a0 + off;
    const big = k % 6 === 0;
    const rel = ((a - r0) % TAU + TAU) % TAU;
    const passed = closed || rel <= lc * TAU + 0.0001;
    const len = big ? 13 : 6;
    line(ctx, CX + Math.cos(a) * (LR + 2), CY + Math.sin(a) * (LR + 2), CX + Math.cos(a) * (LR + 2 + len), CY + Math.sin(a) * (LR + 2 + len),
      passed ? RED.main : RED.dim, passed ? (big ? 0.72 : 0.44) : 0.34, big ? 1.5 : 1);
  }

  if (closed) {
    ring(ctx, CX, CY, LR, RED.main, 0.84, 2.4, r0, head);
    ring(ctx, CX, CY, LR, RED.main, 0.2, 8, r0, head);
    ring(ctx, CX, CY, LR, RED.hot, 0.96, 2.8, head - 0.8, head);
    ring(ctx, CX, CY, LR - 13, RED.mid, 0.36, 1, r0, head, [3, 8]);
    arrowAt(ctx, head, 12, '#FFF3EF', 0.98);
    // closing point "bite": small hot ring at the tail start
    const sx = CX + Math.cos(r0) * LR, sy = CY + Math.sin(r0) * LR;
    dot(ctx, sx, sy, 3.4, '#FFF3EF', 0.95);
    softGlow(ctx, sx, sy, 22, RED.hot, 0.35);
  } else if (lc > 0.002) {
    ring(ctx, CX, CY, LR, RED.main, 0.88, 2.4, r0, head);
    ring(ctx, CX, CY, LR, RED.main, 0.22, 8, r0, head);
    ring(ctx, CX, CY, LR, RED.hot, 0.95, 2.8, Math.max(r0, head - 0.5), head);
    arrowAt(ctx, head, 11, '#FFF3EF', 0.98);
  }
}

function drawCage(ctx, t) {
  const p = easeOutCubic(clamp((t - (T.though - 0.04)) / 0.86));
  if (p <= 0.001) return;
  const Rc = LR - 16;
  // vertical bars, growing from top & bottom toward the middle, behind the rings
  for (let k = -5; k <= 5; k++) {
    const dx = k * 30;
    const hh = Math.sqrt(Math.max(0, Rc * Rc - dx * dx));
    const yT = CY - hh, yB = CY + hh;
    const e = easeInOutCubic(clamp((t - (T.though - 0.02) - Math.abs(k) * 0.03) / 0.8));
    if (e <= 0.001) continue;
    const y1 = lerp(yT, CY, e), y2 = lerp(yB, CY, e);
    const col = k % 2 === 0 ? RED.main : '#FFE4DD';
    const al = (k % 2 === 0 ? 0.5 : 0.3) * (0.5 + 0.5 * e);
    line(ctx, CX + dx, yT, CX + dx, y1, col, al, k % 2 === 0 ? 1.6 : 1.1);
    line(ctx, CX + dx, yB, CX + dx, y2, col, al, k % 2 === 0 ? 1.6 : 1.1);
    line(ctx, CX + dx - 4, yT, CX + dx + 4, yT, col, Math.min(1, al * 1.5), 1.3);
    line(ctx, CX + dx - 4, yB, CX + dx + 4, yB, col, Math.min(1, al * 1.5), 1.3);
  }
  // inward fangs on the loop
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * TAU - PI / 2;
    const big = k % 4 === 0;
    const len = (big ? 8 : 4) + (big ? 22 : 10) * p;
    line(ctx, CX + Math.cos(a) * (LR - 2), CY + Math.sin(a) * (LR - 2), CX + Math.cos(a) * (LR - 2 - len), CY + Math.sin(a) * (LR - 2 - len), big ? RED.hot : RED.main, big ? 0.7 : 0.42, big ? 1.6 : 1);
  }
}

/* ------------------------------------------------------------------ */
/*  ownership ring around YOU ("your only")                            */
/* ------------------------------------------------------------------ */
function drawOwnRing(ctx, t) {
  if (t < T_ONLY) return;
  const rad = OR + 19;
  const br = clamp((t - T.haveBack) / 0.62);
  const gap = 0.92 * easeInOutCubic(br);
  const alpha = 1 - smooth(clamp((t - T.haveBack - 0.12) / 0.5));
  if (alpha <= 0.002) return;
  const since = t - T_ONLY;
  const rot = since * 0.34;
  // closure grows at the cue; snaps tighter on exe2
  const pop = easeOutCubic(clamp(since / 0.24));
  const hit = Math.exp(-Math.max(0, since) / 0.16) + (t >= T.exe2 ? 0.9 * Math.exp(-Math.max(0, t - T.exe2) / 0.16) : 0);
  const rNow = rad - 6 * (t >= T.exe2 ? easeOutCubic(clamp((t - T.exe2) / 0.2)) : 0);
  // two arcs that open (break) during the hope beat
  for (const [s, e] of [[gap * 1.15, PI - gap * 0.95], [PI + gap * 1.15, TAU - gap * 0.95]]) {
    if (e <= s) continue;
    ring(ctx, YOU_X, CY, rNow, RED.main, 0.92 * alpha, 2.6, s + rot, e + rot);
    ring(ctx, YOU_X, CY, rNow, RED.main, 0.24 * alpha, 8, s + rot, e + rot);
  }
  if (pop < 1) ring(ctx, YOU_X, CY, rNow, '#FFF4F0', 0.92 * alpha, 2.8, -PI / 2 + rot, -PI / 2 + rot + TAU * pop);
  if (hit > 0.01) {
    ring(ctx, YOU_X, CY, rNow + 9 * (1 - Math.min(1, hit)), RED.hot, 0.55 * hit * alpha, 1.5);
    softGlow(ctx, YOU_X, CY, OR + 70, RED.main, 0.14 * hit);
  }
  // ticks on the ownership ring
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * TAU + rot;
    if (k % 3 === 0) dot(ctx, YOU_X + Math.cos(a) * (rNow + 7), CY + Math.sin(a) * (rNow + 7), 2.0, RED.main, 0.72 * alpha);
  }
  // arc label on top of the ring
  arcLabel(ctx, 'ONLY EXECUTION', YOU_X, CY, rNow + 17, -PI / 2, {
    family: FONT.mono, size: 10.5, weight: 500, tracking: 2.6, color: RED.hot, alpha: 0.96 * alpha,
  });
}

/* ------------------------------------------------------------------ */
/*  the brand / seal between the two rings                             */
/* ------------------------------------------------------------------ */
function drawSeal(ctx, t) {
  if (t < T.exe1) return;
  const hits = [T.exe1, T.exe2, T.exe3];
  let hit = 0;
  for (const h of hits) if (t >= h) hit = Math.max(hit, Math.exp(-(t - h) / 0.17));
  const hope = hopeWin(t);
  const appear = smooth(clamp((t - T.exe1) / 0.1));
  const alpha = (0.97 - 0.7 * hope) * appear;
  if (alpha <= 0.002) return;
  let sc = 1 + 0.26 * hit;
  if (t >= T.exe2) sc *= 1.06;
  if (t >= T.exe3) sc *= 1.1;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(CX, CY);
  ctx.rotate(-0.055);
  ctx.scale(sc, sc);
  // plate
  ctx.fillStyle = 'rgba(42,13,10,0.96)';
  ctx.fillRect(-88, -21, 176, 42);
  const rg = ctx.createRadialGradient(0, 0, 3, 0, 0, 110);
  rg.addColorStop(0, rgba(RED.main, 0.36 + 0.3 * hit)); rg.addColorStop(1, rgba(RED.main, 0));
  ctx.fillStyle = rg; ctx.fillRect(-88, -21, 176, 42);
  ctx.strokeStyle = rgba('#FFE3DC', 0.92); ctx.lineWidth = 1.4; ctx.strokeRect(-88, -21, 176, 42);
  ctx.strokeStyle = rgba(RED.main, 0.78); ctx.lineWidth = 1; ctx.strokeRect(-83, -16, 166, 32);
  // notches
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) line(ctx, sx * 88, sy * 21, sx * 79, sy * 21, '#FFF3EF', 0.9, 1.6);
  const fs = fitSize(ctx, 'EXECUTION', { family: FONT.display, weight: 500, style: 'normal', tracking: 3.2 }, 148, 23);
  text(ctx, 'EXECUTION', 0, fs * 0.34, { family: FONT.display, weight: 500, size: fs, tracking: 3.2, color: '#FFF7F4', alpha: 0.98, align: 'center' });
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  ME / YOU ring pair + returning ghost                               */
/* ------------------------------------------------------------------ */
function drawEmblem(ctx, t) {
  const beat = clamp(pulseAt(t, 0.16, ['kick'], 0.9));
  const exH = exeHit(t);
  const hope = hopeWin(t);
  const pres = youPresence(t);
  // the twin rings are already present on the hard cut from STATE 15 (no dip to an empty frame)
  const inT = 0.62 + 0.38 * smooth(clamp((t - BA) / 0.32));

  // soft halos
  softGlow(ctx, ME_X, CY, 190, COL.green, 0.09 + 0.14 * hope + 0.05 * beat);
  softGlow(ctx, YOU_X, CY, 190, COL.blue, (0.06 + 0.12 * pres) * (1 - 0.4 * hope) + 0.12 * hope);
  softGlow(ctx, CX, CY, 300, RED.main, 0.06 + 0.12 * exH * (1 - 0.7 * hope));
  if (hope > 0.02) softGlow(ctx, CX, CY, 360, '#FFF4EA', 0.05 * hope);

  const meHot = mixHex(COL.greenHot, '#EEFFF4', hope);
  const meCol = mixHex(COL.green, '#B4FFD0', hope);
  const youHot = mixHex(COL.blueDim, COL.blueHot, pres);
  const youCol = mixHex(COL.blueDeep, COL.blue, pres);

  ringPair(ctx, {
    cx: CX, cy: CY, or: OR, sep: SEP, t, alpha: inT, beat: beat * 0.7, pulse: beat * 0.7 + exH * 0.5,
    labels: true, meColor: meCol, meHot, youColor: youCol, youHot,
    core: true, ticks: true, lens: true, orbit: false, ringWidth: 2.4 + 0.5 * hope,
    labelSize: 11,
  });

  // per-ring EXECUTION tags ("double ring each branded")
  const tagA = smooth(clamp((t - T.exe1) / 0.3)) * (1 - 0.55 * hope);
  if (tagA > 0.01) {
    mono(ctx, 'EXECUTION', ME_X - 10, CY - OR - 40, { size: 8.5, color: RED.hot, alpha: 0.8 * tagA, tracking: 2.2, weight: 500 });
    mono(ctx, 'EXECUTION', YOU_X + 12, CY + OR + 48, { size: 8.5, color: RED.hot, alpha: 0.8 * tagA, tracking: 2.2, weight: 500 });
  }

  // returning YOU as ghost wireframe from the right edge, along the old orbit
  if (t >= T.haveBack && t < T.runThe + 0.1) {
    const p = easeOutCubic(clamp((t - (T.haveBack + 0.08)) / 0.95));
    const off = lerp(372, SEP, p);
    const ga = smooth(clamp((t - T.haveBack) / 0.22)) * (1 - smooth(clamp((t - (T.haveBack + 0.9)) / 0.22)));
    // track line
    const trA = ga * 0.7;
    line(ctx, YOU_X + OR + 16, CY, CX + 372, CY, COL.blue, 0.34 * trA, 1, [3, 8]);
    for (let k = 0; k < 9; k++) {
      const tx = YOU_X + OR + 30 + k * 22;
      line(ctx, tx, CY - 4, tx, CY + 4, COL.blue, 0.4 * trA, 1);
    }
    mono(ctx, 'YOU / RETURN', CX + 372, CY - 16, { size: 9, color: COL.blueHot, alpha: 0.8 * trA, align: 'right', tracking: 2.2, weight: 500 });
    // orbit ellipse faint (tether reopening)
    ctx.save();
    ctx.translate(CX, CY); ctx.rotate(-0.2);
    ctx.strokeStyle = rgba(COL.blue, 0.3 * trA); ctx.lineWidth = 1.1; ctx.setLineDash([3, 10]);
    ctx.beginPath(); ctx.ellipse(0, 0, OR * 2.82, OR * 1.18, 0, 0, TAU); ctx.stroke();
    ctx.restore();
    if (ga > 0.01) {
      for (let j = 2; j >= 0; j--) {
        const pp = clamp(p - j * 0.045);
        const oo = lerp(372, SEP, pp);
        const a = ga * (j === 0 ? 0.95 : 0.24 / j);
        ring(ctx, CX + oo, CY, OR, COL.blueHot, a, j === 0 ? 2.2 : 1.2, 0, TAU, [6, 7]);
        ring(ctx, CX + oo, CY, OR - 10, COL.blue, a * 0.7, 1, 0, TAU, [2, 8]);
        if (j === 0) {
          for (let k = 0; k < 16; k++) {
            const an = (k / 16) * TAU + t * 0.5;
            dot(ctx, CX + oo + Math.cos(an) * (OR + 12), CY + Math.sin(an) * (OR + 12), 2.2, COL.blueHot, a * 0.9);
          }
          mono(ctx, 'YOU', CX + oo - 10, CY - OR - 18, { size: 11, color: COL.blueHot, alpha: ga * 0.95, tracking: 2.4, weight: 500 });
        }
      }
    }
    // arrival pulse on the real YOU ring
    const arr = clamp((t - (T.haveBack + 0.92)) / 0.42);
    if (arr > 0.001 && arr < 1) {
      ring(ctx, YOU_X, CY, OR + 8 + 46 * easeOutCubic(arr), COL.blueHot, 0.55 * (1 - arr), 2.0);
      ring(ctx, YOU_X, CY, OR + 4 + 24 * easeOutCubic(arr), COL.white, 0.4 * (1 - arr), 1.2);
    }
    const arr2 = clamp((t - (T.haveBack + 0.92)) / 0.5);
    if (arr2 > 0.001 && arr2 < 1) softGlow(ctx, YOU_X, CY, 200, '#EAF2FF', 0.24 * (1 - arr2));
    // ME lights up (green pulse) as YOU comes back
    if (p > 0.35) {
      const mg = clamp((p - 0.35) / 0.65);
      softGlow(ctx, ME_X, CY, 160, COL.greenHot, 0.16 * mg * ga);
      ring(ctx, ME_X, CY, OR + 12 + 20 * mg, COL.greenHot, 0.42 * mg * ga, 1.6);
    }
  }

  // during the trap the cool rings grow a little red rim
  const trA = smooth(clamp((t - T.exe3) / 0.4));
  if (trA > 0.01) {
    ring(ctx, ME_X, CY, OR + 10, RED.main, 0.34 * trA, 1.4);
    ring(ctx, YOU_X, CY, OR + 10, RED.main, 0.34 * trA, 1.4);
  }
}

/* ------------------------------------------------------------------ */
/*  left column — lyrics                                               */
/* ------------------------------------------------------------------ */
const LY = { hi: '#FFF1EA', rest: COL.white, kw: RED.hot };

function drawLyrics(ctx, t) {
  const groups = [
    { lns: [L.ifCan, L.give], out: T.thenCan - 0.04, colors: [null, { all: '#FFD6CC', the: '#FFD6CC' }] },
    { lns: [L.thenCan, L.thenOnly], out: T.haveBack - 0.04, colors: [null, { only: RED.hot, your: '#FFD6CC' }] },
    { lns: [L.haveBack, L.runThe], out: T.though - 0.04, colors: [{ you: COL.blueHot, back: COL.blueHot }, { run: '#FFD6CC' }] },
    { lns: [L.though, L.trappedAh], out: BB - 0.02, colors: [{ trapped: RED.hot }, { trapped: RED.hot, ah: '#FFE2DB' }] },
  ];
  for (let g = 0; g < groups.length; g++) {
    const grp = groups[g];
    for (let i = 0; i < grp.lns.length; i++) {
      const ln = grp.lns[i];
      if (!ln) continue;
      drawLyric(ctx, t, ln, {
        x: 148, y: i === 0 ? 330 : 430, size: i === 0 ? 92 : 90, maxW: 690, lineH: 90,
        hi: LY.hi, rest: LY.rest, keywordColor: LY.kw,
        colors: grp.colors ? grp.colors[i] : null,
        out: grp.out, outDur: 0.22, wordDur: 0.24, rise: 14, stagger: 0.02,
      });
    }
  }
}

/* ------------------------------------------------------------------ */
/*  left column — tribute tracker / readouts                           */
/* ------------------------------------------------------------------ */
function drawTracker(ctx, t) {
  let locked = 0;
  for (let k = 0; k < 12; k++) if (chipLocked(k, t)) locked++;
  let confirming = -1;
  for (let k = 0; k < 12; k++) { const s = chipStart(k), e = s + CHIP_DUR; if (t >= s && t < e) confirming = k; }
  const lc = loopClose(t);

  line(ctx, 150, 580, 830, 580, RED.dim, 0.42, 1);
  dot(ctx, 143, 600, 2.6, RED.main, 0.9);
  mono(ctx, 'TRIBUTE LEDGER', 154, 604, { size: 10, color: RED.main, alpha: 0.9, tracking: 2.3, weight: 500 });
  mono(ctx, `${pad2(locked)} / 12`, 830, 604, { size: 13, color: locked >= 12 ? RED.hot : COL.white, alpha: 0.94, align: 'right', weight: 500, tracking: 1.8 });

  // 12 pips: fill as each chip locks onto the loop
  const gap = 5.5, sw = (680 - gap * 11) / 12;
  for (let k = 0; k < 12; k++) {
    const px = 150 + k * (sw + gap);
    const on = chipLocked(k, t);
    const flying = t >= chipStart(k) && !on;
    ctx.save();
    if (on) {
      ctx.fillStyle = rgba(RED.main, 0.94); ctx.fillRect(px, 616, sw, 4);
      ctx.fillStyle = rgba('#FFF4F0', 0.7); ctx.fillRect(px, 616, sw, 1.4);
      // little node mark
      dot(ctx, px + sw - 4, 610, 2.0, RED.hot, 0.9);
    } else if (flying) {
      const p = chipP(k, t);
      ctx.fillStyle = rgba(RED.mid, 0.42); ctx.fillRect(px, 616, sw, 4);
      ctx.fillStyle = rgba(RED.hot, 0.95); ctx.fillRect(px, 616, sw * p, 4);
    } else {
      ctx.fillStyle = rgba(RED.dim, 0.42); ctx.fillRect(px, 616, sw, 4);
    }
    ctx.restore();
  }

  // readouts
  readout(ctx, 'TETHER', tetherWord(t), 150, 662, { size: 10.5, color: RED.hot, valueColor: COL.white, labelColor: RED.main });
  readout(ctx, 'LOOP', `${pad2(Math.round(lc * 100))} %`, 384, 662, { size: 10.5, color: RED.hot, valueColor: COL.white, labelColor: RED.main });
  const sealN = 1 + (t >= T.exe2 ? 1 : 0) + (t >= T.exe3 ? 1 : 0);
  readout(ctx, 'SEAL', t < T.exe1 ? '00 / 03' : `0${sealN} / 03`, 600, 662, { size: 10.5, color: RED.hot, valueColor: COL.white, labelColor: RED.main });

  const blink = Math.floor(t * 3.2) % 2 === 0;
  mono(ctx, 'LEDGER → OFFERING → BOND → LOOP', 150, 692, { size: 9, color: COL.whiteDim, alpha: 0.4, tracking: 2.0 });
  mono(ctx, tetherWord(t), 830, 692, { size: 9.5, color: RED.hot, alpha: 0.7, align: 'right', tracking: 2.4, weight: 500 });
  if (blink) { ctx.save(); ctx.fillStyle = rgba(RED.hot, 0.7); ctx.fillRect(430, 684, 6, 9); ctx.restore(); }
  // progress arc mini: a small 12-segment open ring isn't needed here
}

/* ------------------------------------------------------------------ */
/*  right-side instrument annotations                                  */
/* ------------------------------------------------------------------ */
function drawAnnotations(ctx, t) {
  const tagA = smooth(clamp((t - BA) / 0.3));
  mono(ctx, 'EXECUTION LOOP', 1088, 250, { size: 9.5, color: RED.main, alpha: 0.72 * tagA, tracking: 2.3, weight: 500 });
  mono(ctx, '12 NODES', 1536, 250, { size: 9.5, color: COL.whiteDim, alpha: 0.46 * tagA, align: 'right', tracking: 2.1 });
  line(ctx, 1088, 258, 1196, 258, RED.dim, 0.5 * tagA, 1);
  line(ctx, 1428, 258, 1536, 258, RED.dim, 0.5 * tagA, 1);

  const trapA = smooth(clamp((t - T.exe3) / 0.4));
  if (trapA > 0.01) {
    mono(ctx, 'OUROBOROS / 01 TURN', 1088, 654, { size: 9, color: RED.main, alpha: 0.68 * trapA, tracking: 2.2, weight: 500 });
    mono(ctx, 'EXITS 00 / 01', 1536, 654, { size: 9, color: RED.hot, alpha: 0.86 * trapA, align: 'right', tracking: 2.4, weight: 500 });
    // closed-loop bracket
    line(ctx, 1088, 664, 1170, 664, RED.main, 0.5 * trapA, 1);
    line(ctx, 1454, 664, 1536, 664, RED.main, 0.5 * trapA, 1);
  }
}

/* ------------------------------------------------------------------ */
/*  overline / band                                                    */
/* ------------------------------------------------------------------ */
function overlineState(t) {
  if (t < T.give) return ['E.16', 'AFTERMATH — THE OFFERING', 'LEDGER 12 / 12'];
  if (t < T.exe1) return ['E.16', 'IF I CAN GIVE THEM ALL THE', 'OFFERING IN TRANSIT'];
  if (t < T_ONLY) return ['E.16', 'ONLY EXECUTION — THE OFFERING ACCEPTED', 'SEAL 01 / 03'];
  if (t < T.exe2) return ['E.16', 'THEN I CAN BE YOUR ONLY', 'ONLY 01 / 01'];
  if (t < T.exe3 && t >= T.haveBack && t < T.runThe) return ['E.16', 'IF I CAN HAVE YOU BACK — THE RETURN', 'TETHER OPEN'];
  if (t < T.haveBack) return ['E.16', 'ONLY EXECUTION — POSSESSED', 'SEAL 02 / 03'];
  if (t < T.exe3) return ['E.16', 'I WILL RUN THE — RECHARGE', 'CHARGE 06 / 06'];
  if (t < T.though) return ['E.16', 'EXECUTION — LOOP SEALED', 'SEAL 03 / 03'];
  return ['E.16', 'TRAPPED — CLOSED ORBIT', 'NO EXIT'];
}

function drawBand(ctx, t) {
  if (t >= T.exe1 && t < T.thenCan - 0.06) {
    bandKeyword(ctx, t, {
      str: 'EXECUTION', start: T.exe1, out: T.thenCan - 0.06, index: '01 / 03', label: 'OUTPUT',
      color: '#FFE9E2', accent: RED.main, indexColor: RED.hot, labelColor: RED.main, maxSize: 230,
    });
  } else if (t >= T.exe2 && t < T.haveBack - 0.02) {
    bandKeyword(ctx, t, {
      str: 'EXECUTION', start: T.exe2, out: T.haveBack - 0.02, index: '02 / 03', label: 'OUTPUT',
      color: '#FFF0EA', accent: RED.main, indexColor: RED.hot, labelColor: RED.main, maxSize: 230,
    });
  } else if (t >= T_BACK && t < T.exe3 - 0.29) {
    bandKeyword(ctx, t, {
      str: 'BACK', start: T_BACK, out: T.exe3 - 0.29, index: 'RETURN', label: 'OUTPUT',
      color: COL.blueHot, accent: COL.blue, indexColor: COL.blueHot, labelColor: COL.blue, maxSize: 250,
    });
  } else if (t >= T.exe3 && t < T_TRAPPED - 0.29) {
    bandKeyword(ctx, t, {
      str: 'EXECUTION', start: T.exe3, out: T_TRAPPED - 0.29, index: '03 / 03', label: 'OUTPUT',
      color: '#FFF7F4', accent: RED.main, indexColor: RED.hot, labelColor: RED.hot, maxSize: 230,
    });
  } else if (t >= T_TRAPPED) {
    bandKeyword(ctx, t, {
      str: 'TRAPPED', start: T_TRAPPED, out: BB - 0.1, index: 'LOOP CLOSED', label: 'OUTPUT',
      color: '#FFE9E3', accent: RED.main, indexColor: RED.hot, labelColor: RED.main, maxSize: 230,
    });
  }
}

/* ------------------------------------------------------------------ */
/*  public draw                                                        */
/* ------------------------------------------------------------------ */
export function drawAftermath(ctx, t) {
  const rl = redLevel(t);
  base(ctx, t, { grid: 0.42, danger: rl });

  const exH = exeHit(t);
  const hope = hopeWin(t);
  const tight = trapTight(t);
  const sink = 12 * tight;
  const sc = 1 - 0.06 * tight + 0.016 * exH;

  // large atmospheric pools (local)
  softGlow(ctx, CX, CY, 560, RED.main, 0.045 + 0.09 * rl);
  if (hope > 0.01) softGlow(ctx, CX, CY, 520, '#DCEBFF', 0.06 * hope);

  // ---- right assembly (transformed as one mechanism for the final squeeze) ----
  ctx.save();
  ctx.translate(CX, CY + sink); ctx.scale(sc, sc); ctx.translate(-CX, -CY);

  drawCage(ctx, t);          // bars behind the pair

  // orbit glow that appears while the tether is open
  if (hope > 0.02) {
    ctx.save();
    ctx.translate(CX, CY); ctx.rotate(-0.2);
    ctx.strokeStyle = rgba(COL.blue, 0.24 * hope); ctx.lineWidth = 1.1; ctx.setLineDash([3, 10]);
    ctx.beginPath(); ctx.ellipse(0, 0, OR * 2.82, OR * 1.18, 0, 0, TAU); ctx.stroke();
    for (let k = 0; k < 48; k++) {
      if (k % 6 !== 0) continue;
      const a = (k / 48) * TAU + t * 0.05;
      dot(ctx, Math.cos(a) * OR * 2.82, Math.sin(a) * OR * 1.18, 2.0, COL.blue, 0.6 * hope);
    }
    ctx.restore();
  }

  drawEmblem(ctx, t);        // ME/YOU rings + ghost return
  drawOwnRing(ctx, t);       // red collar around YOU ("only")
  drawLoop(ctx, t, loopClose(t)); // the execution loop / ouroboros
  drawChips(ctx, t);         // 12 offerings on the loop
  drawSeal(ctx, t);          // brand between the rings
  ctx.restore();

  drawAnnotations(ctx, t);

  // left column
  drawLyrics(ctx, t);
  drawTracker(ctx, t);

  // overline
  const [code, label, right] = overlineState(t);
  overline(ctx, code, label, 1, RED.main, right);

  // bottom keyword band
  drawBand(ctx, t);

  // tiny local flash only on the three EXECUTION slams (<= 0.04 full-screen, decays fast)
  if (exH > 0.01) { ctx.save(); ctx.fillStyle = rgba(RED.main, 0.04 * exH); ctx.fillRect(0, 0, W, H); ctx.restore(); }
}

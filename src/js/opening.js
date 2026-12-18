// ACT I — BOOT / OBJECT CREATION / INITIALIZATION (0.00 – 14.80 s)
import {
  W, H, COL, TAU, PI, clamp, lerp, remap, smooth, easeInCubic, easeOutCubic, easeOutQuint,
  easeInOutCubic, easeInOutQuint, easeOutExpo, easeOutBack, win, fadeIn, fadeOut, rgba, mixHex,
  FONT, text, mono, sans, textMasked, wordsLine, displayWord, displayWordWidth, fitSize, arcText,
  line, polyline, dot, ring, cross, cornerBrackets, arrowHead, dimLine, ruler, readout,
  setFont, setTracking, measureText, hash1, noise1,
} from './lib.js';
import { CUE, SECTION, pulseAt, energyAt } from './timeline.js';

let BG = null, DOTS = null;
export function initOpening(vignette, dots) { BG = vignette; DOTS = dots; }

function base(ctx, t, gridAlpha = 1) {
  ctx.drawImage(BG, 0, 0);
  if (DOTS) { ctx.save(); ctx.globalAlpha = 0.62 * gridAlpha; ctx.drawImage(DOTS, 0, 0); ctx.restore(); }
  // quiet instrument arcs in the far background
  ctx.save();
  const a = 0.055 + 0.015 * Math.sin(t * 0.6);
  ring(ctx, 1430, 500, 452, COL.greenMid, a, 1);
  ring(ctx, 1430, 500, 486, COL.greenMid, a * 0.55, 1, 0, TAU, [2, 11]);
  for (let i = 0; i < 72; i++) {
    const ang = (i / 72) * TAU;
    const long = i % 6 === 0;
    line(ctx, 1430 + Math.cos(ang) * 452, 500 + Math.sin(ang) * 452, 1430 + Math.cos(ang) * (452 + (long ? 16 : 7)), 500 + Math.sin(ang) * (452 + (long ? 16 : 7)), COL.greenMid, a * 1.6, 1);
  }
  ctx.restore();
}

function overline(ctx, code, label, t, start, end, color = COL.green) {
  const alpha = win(t, start, end, 0.28, 0.26);
  if (alpha <= 0) return;
  const x = 150, y = 202;
  ctx.save(); ctx.globalAlpha = alpha;
  dot(ctx, x + 4, y - 4, 3, color, 0.95);
  ctx.save(); ctx.strokeStyle = rgba(color, 0.32); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + 4, y - 4, 7.5, 0, TAU); ctx.stroke(); ctx.restore();
  mono(ctx, code, x + 20, y, { size: 12, color, weight: 500, tracking: 2.6 });
  const cw = measureText(ctx, code, { family: FONT.mono, size: 12, weight: 500, tracking: 2.6 }).width;
  line(ctx, x + 20 + cw + 14, y - 4, x + 20 + cw + 44, y - 4, color, 0.6, 1);
  mono(ctx, label, x + 20 + cw + 58, y, { size: 11.5, color: COL.whiteDim, alpha: 0.78, tracking: 2.2 });
  ctx.restore();
  // top right micro column
  const a2 = alpha * 0.55;
  mono(ctx, `SIGNAL ${(t).toFixed(2).padStart(5, '0')}`, 1774, y, { size: 10.5, color: COL.whiteDim, alpha: a2, align: 'right', tracking: 1.9 });
}

function bandKeyword(ctx, t, o) {
  const { str, start, out, maxSize = 232, label = '', index = '', color = COL.white, maxW = 1640, tracking = 5, x = 148, y = 956 } = o;
  if (t < start) return 0;
  const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking }, maxW, maxSize);
  const outA = out != null ? 1 - easeInCubic(clamp((t - out) / 0.24)) : 1;
  // rule + labels (placed in the quiet strip above the giant word)
  const a = easeOutCubic(clamp((t - start) / 0.42));
  ctx.save(); ctx.globalAlpha = outA;
  line(ctx, 92, 748, 92 + (1828 - 92) * a, 748, COL.greenDim, 0.5, 1);
  line(ctx, 92, 748, 92 + 72 * a, 748, COL.green, 0.95, 1.8);
  mono(ctx, label || 'OUTPUT', 150, 731, { size: 11.5, color: COL.green, alpha: 0.9, tracking: 2.2, weight: 500 });
  mono(ctx, index, 1828, 731, { size: 10.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 1.9 });
  ctx.restore();
  const w = displayWord(ctx, str, x, y, t, start, { size, tracking, color, weight: 500, tOut: out, outDur: 0.24, stagger: 0.013, dur: 0.3, rise: 26, scale: 0.955 });
  return w;
}

/* ============================================================
   A1. POWER LINE  0.00 – 1.84
   ============================================================ */
function scenePower(ctx, t) {
  const tA = CUE.power.t, tB = CUE.remember.t;
  if (t > tB + 0.2) return;
  const out = 1 - easeInCubic(clamp((t - (tB - 0.2)) / 0.2));
  ctx.save(); ctx.globalAlpha = out;
  overline(ctx, 'A.00', 'POWER LINE', t, 0.05, tB - 0.04);
  // power rail — wakes with the first vocal/music onset at 0.18 s
  const y = 694, xL = 232, xR = 1688, cx = 960;
  const grow = easeOutCubic(clamp((t - (CUE.power.t - 0.07)) / 1.45));
  const beat = clamp(pulseAt(t, 0.14));
  const wake = smooth(clamp((t - (CUE.power.t - 0.06)) / 0.28));
  line(ctx, xL, y, xR, y, COL.greenDim, 0.32, 1);
  // rail ticks
  ruler(ctx, xL, y, xR, y, { count: 24, major: 4, color: COL.greenDim, alpha: 0.52, tick: 5, majorTick: 11, width: 1 });
  // active rail grows both ways from seed
  const xl = cx - (cx - xL) * grow, xr = cx + (xR - cx) * grow;
  line(ctx, xl, y, xr, y, COL.green, 0.72 + beat * 0.25, 2.0);
  line(ctx, xl, y - 1, xr, y - 1, COL.greenHot, 0.26 + beat * 0.25, 1);
  // travelling spark
  if (t > CUE.power.t - 0.04) {
    const sp = (t * 0.55) % 1;
    const sx = xl + (xr - xl) * sp;
    dot(ctx, sx, y, 2.3, COL.greenHot, 0.95);
    dot(ctx, sx, y, 7, COL.green, 0.12);
  }
  // seed node at centre
  const seedA = easeOutCubic(clamp((t - (CUE.power.t - 0.08)) / 0.32));
  dot(ctx, cx, y, 5.5 * wake, COL.greenHot, seedA);
  ring(ctx, cx, y, 13 + 3 * beat, COL.green, 0.6, 1.2);
  ring(ctx, cx, y, 25 + 7 * beat, COL.greenDim, 0.38, 1);
  cross(ctx, cx, y, 38, COL.greenDim, 0.45, 1);
  // live waveform above the rail
  const wa = smooth(clamp((t - (CUE.power.t + 0.22)) / 0.9));
  if (wa > 0.001) {
    const amp = 20 * wa + beat * 7;
    const pts = [];
    for (let i = 0; i <= 200; i++) {
      const u = i / 200;
      const xx = 590 + u * 740;
      const phase = u * 13.5 - t * 5.2;
      pts.push([xx, 592 + Math.sin(phase) * amp * Math.sin(u * PI) ** 0.75]);
    }
    polyline(ctx, pts, COL.green, 0.52, 1.3);
    polyline(ctx, pts.map(([x, yy]) => [x, yy + 0.8]), COL.greenHot, 0.15, 3.0);
    mono(ctx, 'AC / 50.0 Hz', 590, 554, { size: 10, color: COL.greenMid, alpha: 0.7 * wa, tracking: 1.8 });
    mono(ctx, '−', 1336, 554, { size: 11, color: COL.greenMid, alpha: 0.7 * wa });
  }
  // endpoints
  const endA = smooth((grow - 0.82) / 0.18);
  for (const ex of [xL, xR]) {
    line(ctx, ex, y - 18, ex, y + 18, COL.green, 0.72 * endA, 1.5);
    dot(ctx, ex, y, 3.2, COL.greenHot, endA);
    mono(ctx, ex === xL ? 'L−' : 'L+', ex + (ex === xL ? -8 : 8), y - 30, { size: 11, color: COL.green, alpha: 0.8 * endA, align: ex === xL ? 'right' : 'left', tracking: 1.4 });
  }
  // readouts under rail
  const volts = (grow * 240).toFixed(1);
  readout(ctx, 'LINE VOLTAGE', `${volts.padStart(5, '0')} V`, 232, y + 58, { size: 12.5, color: COL.green, alpha: 0.86 * grow, valueColor: COL.white });
  mono(ctx, `LOAD 0x4D45  /  ${(t < 0.6 ? 'DORMANT' : t < 1.45 ? 'ARMING' : 'ACTIVE')}`, 1688, y + 58, { size: 11.5, color: COL.greenMid, alpha: 0.8, align: 'right', tracking: 1.9 });
  // small hash marks left of rail
  for (let i = 0; i < 3; i++) line(ctx, 232 + i * 12, y + 92, 232 + i * 12, y + 100, COL.greenDim, 0.6 * grow, 1);
  mono(ctx, 'PWR / 01', 282, y + 100, { size: 10, color: COL.greenDim, alpha: 0.8 * grow, tracking: 2 });

  // lyric
  const words = [
    { s: 'Switch', t: CUE.power.t, c: COL.white },
    { s: 'on', t: CUE.pOn, c: COL.white },
    { s: 'the', t: CUE.pThe, c: COL.white },
    { s: 'power', t: CUE.pPower, c: COL.green },
    { s: 'line', t: CUE.pLine, c: COL.white },
  ];
  wordsLine(ctx, words, 148, 478, t, { size: 136, style: 'italic', tracking: 0.4, t0: CUE.power.t, duration: 0.3, rise: 22, dur: 0.3, stagger: 0.022 });
  // hairline under the first word
  const uw = easeOutCubic(clamp((t - (CUE.power.t + 0.12)) / 0.8));
  line(ctx, 150, 512, 150 + 210 * uw, 512, COL.green, 0.52, 1.4);
  ctx.restore();
}

/* ============================================================
   A2. PROTECTION  1.84 – 3.95
   ============================================================ */
function sceneProtection(ctx, t) {
  const t0 = CUE.remember.t, tK = CUE.protection.t;
  if (t < t0 - 0.05 || t > CUE.pieces.t + 0.9) return;
  const out = 1 - easeInCubic(clamp((t - (CUE.pieces.t - 0.21)) / 0.2));
  ctx.save(); ctx.globalAlpha = out;
  overline(ctx, 'A.01', 'REMEMBER TO PUT ON', t, t0, CUE.pieces.t - 0.12);
  // lyric
  const words = [
    { s: 'Remember', t: CUE.remember.t, c: COL.white },
    { s: 'to', t: CUE.rTo, c: COL.white },
    { s: 'put', t: CUE.rPut, c: COL.white },
    { s: 'on', t: CUE.rOn, c: COL.green },
  ];
  wordsLine(ctx, words, 148, 458, t, { size: 112, style: 'italic', tracking: 0.3, t0, rise: 20, dur: 0.3, stagger: 0.022 });
  line(ctx, 150, 490, 150 + 160 * easeOutCubic(clamp((t - CUE.rOn) / 0.4)), 490, COL.green, 0.6, 1.4);

  // protection field at right
  const cx = 1412, cy = 468;
  const build = easeOutCubic(clamp((t - (t0 + 0.02)) / 0.72));
  const close = easeOutCubic(clamp((t - (tK - 0.52)) / 0.32));
  const hit = easeOutExpo(clamp((t - tK) / 0.42));
  const beat = clamp(pulseAt(t, 0.17));
  ctx.save();
  // outer bracket square
  const s = 216 - 18 * close + 6 * hit;
  cornerBrackets(ctx, cx - s, cy - s, s * 2, s * 2, 46, COL.green, 0.8 * build, 2);
  // mid octagon
  const r1 = 154 - 12 * close;
  const oct = [];
  for (let i = 0; i < 8; i++) { const a = PI / 8 + i * TAU / 8; oct.push([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]); }
  const seg = Math.floor(clamp(build * 8, 0, 8));
  for (let i = 0; i < seg; i++) {
    const a = oct[i], b = oct[(i + 1) % 8];
    line(ctx, a[0], a[1], b[0], b[1], COL.green, 0.58 + 0.25 * hit, 1.2);
  }
  if (seg === 8 && build < 1) { const a = oct[0], b = oct[1]; line(ctx, a[0], a[1], lerp(a[0], b[0], build * 8 - 8), lerp(a[1], b[1], build * 8 - 8), COL.green, 0.6, 1.2); }
  // inner ring
  ring(ctx, cx, cy, 94, COL.green, 0.62 * build, 1.4);
  ring(ctx, cx, cy, 100 + 22 * hit + 3 * beat, COL.green, 0.28 * build * (1 - hit * 0.6), 1);
  ring(ctx, cx, cy, 76, COL.greenDim, 0.75 * build, 1, 0.15, 0.15 + TAU * 0.76);
  // rotating ticks
  for (let i = 0; i < 48; i++) {
    const ang = i / 48 * TAU + t * 0.15;
    const rIn = 108, rOut = i % 4 === 0 ? 120 : 114;
    line(ctx, cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn, cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut, COL.green, (0.26 + 0.25 * build) * (i % 4 === 0 ? 1 : 0.55), 1);
  }
  // sweeping scan arc
  const scanA = (t * 0.55) % TAU;
  ring(ctx, cx, cy, 134, COL.greenHot, 0.55 * build, 1.6, scanA, scanA + 0.9);
  // corner registration crosses
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    cross(ctx, cx + dx * (s + 28), cy + dy * (s + 28), 8, COL.green, 0.45 * build, 1);
  }
  // core dot
  dot(ctx, cx, cy, 5.5 + 1.6 * hit, COL.greenHot, build);
  dot(ctx, cx, cy, 15 + 6 * hit, COL.green, 0.13 * build);
  // field labels
  mono(ctx, 'SHIELD L1', cx - s, cy - s - 22, { size: 10.5, color: COL.green, alpha: 0.8 * build, tracking: 1.9 });
  mono(ctx, `INTEGRITY ${(build * (0.84 + 0.16 * hit) * 100).toFixed(1)}%`, cx + s, cy - s - 22, { size: 10.5, color: COL.whiteDim, alpha: 0.68 * build, align: 'right', tracking: 1.7 });
  mono(ctx, 'LAYER 02 / ACTIVE', cx - s, cy + s + 34, { size: 10.5, color: hit > 0.2 ? COL.green : COL.greenDim, alpha: 0.8 * build, tracking: 1.8 });
  mono(ctx, 'REMEMBER: PROTECT THE SELF', cx + s, cy + s + 34, { size: 10.5, color: COL.whiteDim, alpha: 0.45 * build, align: 'right', tracking: 1.7 });
  // expanding confirm waves on the keyword
  if (t >= tK) {
    const tt = t - tK;
    for (let i = 0; i < 3; i++) {
      const q = clamp((tt - i * 0.09) / 0.65);
      if (q > 0 && q < 1) ring(ctx, cx, cy, 125 + 150 * easeOutCubic(q), COL.greenHot, 0.32 * (1 - q), 1.2);
    }
  }
  ctx.restore();
  ctx.restore();
  bandKeyword(ctx, t, { str: 'PROTECTION', start: tK, out: CUE.pieces.t + 0.52, maxSize: 242, label: 'OUTPUT 01 / PROTECTION', index: 'FIELD / L2 — ENGAGED', tracking: 5, color: COL.white });
}

/* ============================================================
   A3. PIECES / OBJECT CREATION  3.90 – 7.56
   ============================================================ */
const PIECES = [
  { c: 0, r: 0, k: 'fill' }, { c: 1, r: 0, k: 'ring' }, { c: 2, r: 0, k: 'diag' }, { c: 3, r: 0, k: 'quarter' },
  { c: 0, r: 1, k: 'cross' }, { c: 1, r: 1, k: 'fill' }, { c: 2, r: 1, k: 'ring' }, { c: 3, r: 1, k: 'diag' },
  { c: 0, r: 2, k: 'ring' }, { c: 1, r: 2, k: 'quarter' }, { c: 2, r: 2, k: 'fill' }, { c: 3, r: 2, k: 'cross' },
];
const PIECE_ORDER = [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11];

function drawTile(ctx, x, y, s, kind, color, alpha, fillA = 1) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha;
  const c = color;
  const cx = x + s / 2, cy = y + s / 2, h = s / 2;
  if (kind === 'fill') { ctx.fillStyle = rgba(c, 0.85 * fillA); ctx.fillRect(x + s * 0.14, y + s * 0.14, s * 0.72, s * 0.72); ctx.strokeStyle = rgba(c, 0.9); ctx.lineWidth = 1.4; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1); }
  else if (kind === 'ring') { ctx.strokeStyle = rgba(c, 0.92); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, s * 0.28, 0, TAU); ctx.stroke(); ctx.strokeStyle = rgba(c, 0.5); ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1); }
  else if (kind === 'diag') { ctx.strokeStyle = rgba(c, 0.9); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + s * 0.2, y + s * 0.8); ctx.lineTo(x + s * 0.8, y + s * 0.2); ctx.stroke(); ctx.strokeStyle = rgba(c, 0.45); ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1); }
  else if (kind === 'quarter') { ctx.fillStyle = rgba(c, 0.85 * fillA); ctx.beginPath(); ctx.moveTo(x + s * 0.16, y + s * 0.84); ctx.lineTo(x + s * 0.84, y + s * 0.84); ctx.lineTo(x + s * 0.84, y + s * 0.16); ctx.closePath(); ctx.fill(); ctx.strokeStyle = rgba(c, 0.5); ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1); }
  else if (kind === 'cross') { ctx.strokeStyle = rgba(c, 0.9); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(cx - s * 0.24, cy); ctx.lineTo(cx + s * 0.24, cy); ctx.moveTo(cx, cy - s * 0.24); ctx.lineTo(cx, cy + s * 0.24); ctx.stroke(); ctx.strokeStyle = rgba(c, 0.5); ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1); }
  ctx.restore();
}

function scenePieces(ctx, t) {
  const t0 = CUE.pieces.t, tBegin = CUE.begin.t, tObj = CUE.object.t, tEnd = CUE.fill.t;
  if (t < t0 - 0.08 || t > tEnd + 0.2) return;
  const out = 1 - easeInCubic(clamp((t - (tEnd - 0.19)) / 0.18));
  ctx.save(); ctx.globalAlpha = out;
  overline(ctx, t < tObj - 0.04 ? 'A.02' : 'A.03', t < tObj - 0.04 ? 'LAY DOWN YOUR PIECES' : 'OBJECT CREATION', t, t0, tEnd - 0.05);
  // lyrics
  const outLay = 1 - easeInCubic(clamp((t - (tBegin - 0.09)) / 0.09));
  if (outLay > 0) {
    ctx.save(); ctx.globalAlpha = outLay;
    wordsLine(ctx, [
      { s: 'Lay', t: CUE.pieces.t, c: COL.white }, { s: 'down', t: CUE.layDown, c: COL.white },
      { s: 'your', t: CUE.layYour, c: COL.blue }, { s: 'pieces', t: CUE.layPieces, c: COL.white },
    ], 148, 380, t, { size: 118, style: 'italic', tracking: 0.3, rise: 20, dur: 0.3, stagger: 0.022 });
    ctx.restore();
  }
  if (t >= tBegin - 0.05) {
    wordsLine(ctx, [
      { s: 'And', t: CUE.begin.t, c: COL.white }, { s: "let's", t: CUE.bLets, c: COL.white }, { s: 'begin', t: CUE.bBegin, c: COL.green },
    ], 148, 452, t, { size: 118, style: 'italic', tracking: 0.3, rise: 20, dur: 0.3, stagger: 0.022 });
    line(ctx, 150, 484, 150 + 150 * easeOutCubic(clamp((t - CUE.bBegin) / 0.35)), 484, COL.green, 0.6, 1.4);
  }

  // assembly grid, right
  const ox = 1138, oy = 294, cell = 112, gap = 24;
  const gw = 4 * cell + 3 * gap, gh = 3 * cell + 2 * gap;
  const gx = ox, gy = oy;
  // faint scaffold
  const scA = smooth(clamp((t - t0 + 0.02) / 0.45));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const x = gx + c * (cell + gap), y = gy + r * (cell + gap);
    cornerBrackets(ctx, x, y, cell, cell, 9, COL.greenDim, 0.38 * scA, 1);
  }
  // index labels
  for (let i = 0; i < 12; i++) {
    const col = i % 4, row = Math.floor(i / 4);
    const x = gx + col * (cell + gap), y = gy + row * (cell + gap);
    mono(ctx, String(i).padStart(2, '0'), x, y - 7, { size: 9, color: COL.greenDim, alpha: 0.62 * scA, tracking: 1.5 });
  }
  // falling pieces
  const landed = [];
  let landCount = 0;
  for (let k = 0; k < PIECE_ORDER.length; k++) {
    const idx = PIECE_ORDER[k];
    const piece = PIECES[idx];
    const x = gx + piece.c * (cell + gap), y = gy + piece.r * (cell + gap);
    const startF = CUE.pieces.t + 0.08 + k * 0.092;
    const p = clamp((t - startF) / 0.46);
    if (p <= 0) continue;
    const ep = easeOutQuint(p);
    const dy = -(1 - ep) * 320;
    const rot = (1 - ep) * (piece.c % 2 === 0 ? -0.5 : 0.5);
    const alpha = smooth(clamp(p / 0.22));
    const isLanded = p >= 0.995;
    if (isLanded) { landed.push(idx); landCount++; }
    const yy = y + dy;
    ctx.save();
    ctx.translate(x + cell / 2, yy + cell / 2); ctx.rotate(rot);
    const tileAlpha = 1;
    if (isLanded) {
      // landing highlight, decays 0.35s after landing
      const since = t - (startF + 0.46);
      const fl = Math.max(0, 1 - since / 0.4);
      ctx.save(); ctx.shadowColor = rgba(COL.blue, 0.7 * fl); ctx.shadowBlur = 24 * fl; ctx.restore();
      drawTile(ctx, -cell / 2, -cell / 2, cell, piece.k, COL.blue, alpha * (0.82 + 0.18 * fl), 0.9);
      if (fl > 0.01) {
        line(ctx, -cell / 2 - 10, -cell / 2 - 10, -cell / 2 - 10 + 30 * fl, -cell / 2 - 10, COL.blueHot, 0.8 * fl, 1.2);
        line(ctx, -cell / 2 - 10, -cell / 2 - 10, -cell / 2 - 10, -cell / 2 - 10 + 30 * fl, COL.blueHot, 0.8 * fl, 1.2);
        line(ctx, cell / 2 + 10, cell / 2 + 10, cell / 2 + 10 - 30 * fl, cell / 2 + 10, COL.blueHot, 0.8 * fl, 1.2);
        line(ctx, cell / 2 + 10, cell / 2 + 10, cell / 2 + 10, cell / 2 + 10 - 30 * fl, COL.blueHot, 0.8 * fl, 1.2);
      }
      ctx.restore();
    } else {
      // in flight: wire ghost tile
      ctx.globalAlpha = alpha * 0.72;
      ctx.strokeStyle = rgba(COL.blue, 0.85); ctx.lineWidth = 1.4;
      ctx.strokeRect(-cell / 2 + 16, -cell / 2 + 16, cell - 32, cell - 32);
      ctx.fillStyle = rgba(COL.blue, 0.32); ctx.fillRect(-cell / 2 + 26, -cell / 2 + 26, cell - 52, cell - 52);
      // vertical drop guideline
      line(ctx, 0, -cell / 2 - 30, 0, -cell / 2 - 80, COL.blue, 0.35, 1);
      ctx.restore();
    }
  }
  // connecting construction trace (after "let's begin")
  const traceP = clamp((t - (tBegin + 0.25)) / Math.max(0.45, tObj - tBegin - 0.42));
  if (traceP > 0 && t < tEnd) {
    const pts = [];
    for (let k = 0; k < PIECE_ORDER.length; k++) {
      const idx = PIECE_ORDER[k]; const pc = PIECES[idx];
      pts.push([gx + pc.c * (cell + gap) + cell / 2, gy + pc.r * (cell + gap) + cell / 2]);
    }
    const n = traceP * (pts.length - 1);
    ctx.save(); ctx.beginPath(); ctx.rect(gx - 12, gy - 12, gw + 24, gh + 24); ctx.clip();
    polyline(ctx, pts.slice(0, Math.floor(n) + 1).concat(n % 1 ? [[lerp(pts[Math.floor(n)][0], pts[Math.min(pts.length - 1, Math.floor(n) + 1)][0], n % 1), lerp(pts[Math.floor(n)][1], pts[Math.min(pts.length - 1, Math.floor(n) + 1)][1], n % 1)]] : []), COL.green, 0.83, 1.5);
    ctx.restore();
    // moving trace head
    const hi = Math.min(pts.length - 1, Math.floor(n));
    dot(ctx, pts[hi][0], pts[hi][1], 4, COL.greenHot, traceP < 1 ? 0.95 : 0);
  }
  // object wireframe emerges on OBJECT CREATION
  const objP = easeInOutCubic(clamp((t - tObj) / 0.6));
  if (objP > 0) {
    const ccx = gx + gw / 2, ccy = gy + gh / 2 - 34;
    // dim tiles
    ctx.save(); ctx.fillStyle = rgba(COL.ink, 0.62 * objP); ctx.fillRect(gx - 8, gy - 8, gw + 16, gh + 16); ctx.restore();
    // isometric cube
    const S = 138 * (0.86 + 0.14 * easeOutBack(objP));
    const ang = PI / 6;
    const iso = (x, y, z) => [ccx + (x - z) * Math.cos(ang) * S, ccy + (x + z) * Math.sin(ang) * S - y * S];
    const V = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) V.push(iso(x, y, z));
    // index by bits: xi + 2*yi + 4*zi
    const edges = [[0,1],[0,2],[0,4],[1,3],[1,5],[2,3],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]];
    const nE = objP * edges.length;
    for (let e = 0; e < Math.min(edges.length, Math.ceil(nE)); e++) {
      const [a, b] = edges[e]; const pa = V[a], pb = V[b];
      const local = clamp(nE - e);
      line(ctx, pa[0], pa[1], lerp(pa[0], pb[0], local), lerp(pa[1], pb[1], local), COL.green, 0.92, 1.8);
    }
    for (let i = 0; i < 8; i++) dot(ctx, V[i][0], V[i][1], 3.2, COL.greenHot, objP * 0.95);
    // inner axis + reticle
    ring(ctx, ccx, ccy, 30 + 12 * (1 - objP), COL.green, 0.8 * objP, 1.3);
    cross(ctx, ccx, ccy, 44, COL.green, 0.5 * objP, 1);
    dot(ctx, ccx, ccy, 4.4, COL.greenHot, objP);
    // orbit trace
    ring(ctx, ccx, ccy, 64, COL.green, 0.36 * objP, 1, -t * 0.9, -t * 0.9 + 4.3);
  }
  // readouts
  const ex = 1692, ey = 300;
  ctx.save(); ctx.globalAlpha = scA;
  mono(ctx, 'ASSEMBLY', ex, ey, { size: 10.5, color: COL.green, alpha: 0.88, tracking: 2.1 });
  const pcs = Math.min(12, Math.floor(remap(t, CUE.pieces.t + 0.08, CUE.pieces.t + 1.14, 0, 12.01)));
  mono(ctx, `${String(pcs).padStart(2, '0')} / 12`, ex, ey + 34, { size: 30, color: COL.white, alpha: 0.95, weight: 400, tracking: 1 });
  for (let i = 0; i < 12; i++) {
    const on = i < pcs;
    ctx.fillStyle = on ? rgba(COL.blue, 0.92) : rgba(COL.blueDim, 0.55);
    ctx.fillRect(ex + i * 8, ey + 54, 4, 14);
  }
  mono(ctx, 'ASSEMBLY', ex, ey + 118, { size: 10.5, color: COL.greenMid, alpha: 0.7, tracking: 2.1 });
  mono(ctx, `${Math.round(remap(t, CUE.pieces.t + 0.08, CUE.pieces.t + 1.14, 0, 100))}%`, ex, ey + 144, { size: 16, color: COL.whiteDim, alpha: 0.8 });
  if (t > tObj) {
    line(ctx, ex, ey + 174, ex + 86, ey + 174, COL.greenDim, 0.5 * objP, 1);
    mono(ctx, 'OBJECT_01', ex, ey + 202, { size: 10.5, color: COL.green, alpha: 0.9 * objP, tracking: 2 });
    mono(ctx, 'created', ex, ey + 224, { size: 13, color: COL.white, alpha: 0.9 * objP, family: FONT.serif, style: 'italic', tracking: 0.3 });
  }
  ctx.restore();
  ctx.restore();

  bandKeyword(ctx, t, { str: 'OBJECT CREATION', start: tObj, out: CUE.fill.t - 0.08, maxSize: 196, label: 'OUTPUT 02 / OBJECT CREATION', index: 'OBJECT_01 — DECLARED', tracking: 5, color: COL.white, maxW: 1636 });
}

/* ============================================================
   A4. PARAMETERS / INITIALIZATION  7.56 – 11.20
   ============================================================ */
function slider(ctx, x, y, w, val, color, alpha) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha;
  line(ctx, x, y, x + w, y, COL.whiteDim, 0.2, 1);
  line(ctx, x, y, x + w * val, y, color, 0.92, 1.6);
  for (let i = 0; i <= 10; i++) line(ctx, x + w * i / 10, y - 3, x + w * i / 10, y + 3, COL.whiteDim, 0.26, 1);
  dot(ctx, x + w * val, y, 5, color, 0.95);
  ring(ctx, x + w * val, y, 10, color, 0.35, 1);
  ctx.restore();
}

function sceneParameters(ctx, t) {
  const t0 = CUE.fill.t, tInit = CUE.init.t, tSetup = CUE.setup.t;
  if (t < t0 - 0.08 || t > tInit + 1.7) return;
  // -------- sheet --------
  if (t < tInit + 0.25) {
    const out = 1 - easeInOutCubic(clamp((t - (tInit - 0.14)) / 0.14));
    ctx.save(); ctx.globalAlpha = out;
    overline(ctx, 'A.04', 'FILL IN MY DATA PARAMETERS', t, t0, tInit - 0.14);
    // lyric, two tiers
    wordsLine(ctx, [
      { s: 'Fill', t: CUE.fill.t, c: COL.white }, { s: 'in', t: CUE.fIn, c: COL.white }, { s: 'my', t: CUE.fMy, c: COL.green }, { s: 'data', t: CUE.fData, c: COL.white },
    ], 148, 382, t, { size: 126, style: 'italic', tracking: 0.3, rise: 22, dur: 0.3, stagger: 0.022 });
    wordsLine(ctx, [{ s: 'parameters', t: CUE.fParameters, c: COL.white }], 148, 540, t, { size: 152, style: 'italic', tracking: 0.2, rise: 24, dur: 0.32 });
    // underline sweep
    const uw = easeOutCubic(clamp((t - (CUE.fParameters + 0.04)) / 0.62));
    line(ctx, 152, 574, 152 + 610 * uw, 574, COL.green, 0.62, 1.6);
    mono(ctx, 'FIELD  /  DATA IN', 152, 610, { size: 10.5, color: COL.greenMid, alpha: 0.72 * uw, tracking: 2.2 });
    // identity seal lower-left
    const sealA = smooth(clamp((t - (CUE.fill.t + 0.3)) / 0.45));
    ctx.save(); ctx.globalAlpha = sealA;
    const sx = 286, sy = 772, sr = 66;
    ring(ctx, sx, sy, sr, COL.green, 0.5, 1.2);
    ring(ctx, sx, sy, sr + 10, COL.greenDim, 0.6, 1, 0.2 + t * 0.3, 0.2 + t * 0.3 + 1.3);
    for (let i = 0; i < 36; i++) {
      const a = i / 36 * TAU + t * 0.08;
      line(ctx, sx + Math.cos(a) * (sr + 16), sy + Math.sin(a) * (sr + 16), sx + Math.cos(a) * (sr + 22 + (i % 3 === 0 ? 6 : 0)), sy + Math.sin(a) * (sr + 22 + (i % 3 === 0 ? 6 : 0)), COL.green, 0.42, 1);
    }
    text(ctx, 'ME', sx, sy + 2, { family: FONT.display, size: 50, weight: 500, color: COL.white, align: 'center', baseline: 'middle', tracking: 3 });
    dot(ctx, sx - 43, sy - 34, 4, COL.green, 0.95);
    mono(ctx, 'ENTITY_01', sx, sy + 102, { size: 10.5, color: COL.green, alpha: 0.84, align: 'center', tracking: 2.1 });
    mono(ctx, '0x4D45', sx, sy + 122, { size: 10, color: COL.whiteDim, alpha: 0.48, align: 'center', tracking: 1.6 });
    ctx.restore();

    // parameter sheet, right
    const px = 1010, py = 246, pw = 768, ph = 548;
    const pa = smooth(clamp((t - (CUE.fill.t + 0.08)) / 0.5));
    ctx.save(); ctx.globalAlpha = pa;
    ctx.fillStyle = rgba('#08130F', 0.72); ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = rgba(COL.greenDim, 0.6); ctx.lineWidth = 1; ctx.strokeRect(px + 0.5, py + 0.5, pw, ph);
    cornerBrackets(ctx, px, py, pw, ph, 18, COL.green, 0.85, 1.5);
    // header
    const hy = py + 38;
    mono(ctx, 'PARAMETER SHEET', px + 28, hy, { size: 11.5, color: COL.green, alpha: 0.9, tracking: 2.2, weight: 500 });
    mono(ctx, 'ME / REV.01', px + pw - 28, hy, { size: 10.5, color: COL.whiteDim, alpha: 0.55, align: 'right', tracking: 1.9 });
    line(ctx, px + 28, py + 56, px + pw - 28, py + 56, COL.greenDim, 0.55, 1);
    // rows
    const rowY = [py + 112, py + 196, py + 280, py + 364, py + 448];
    const rStart = [CUE.fill.t + 0.14, CUE.fill.t + 0.52, CUE.fill.t + 0.92, CUE.fill.t + 1.32, CUE.fill.t + 1.70];
    const rows = [
      { k: 'DESIGNATION', type: 'text', val: 'ME', c: COL.green },
      { k: 'AFFECTION', type: 'slider', target: 0.982, c: COL.green },
      { k: 'MEMORY', type: 'count', target: 65536, fmt: (v) => Math.round(v).toLocaleString('en-US'), c: COL.white },
      { k: 'LONELINESS', type: 'slider', target: 0.870, c: COL.blue },
      { k: 'PURPOSE', type: 'text', val: 'YOU', c: COL.blue },
    ];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const a = easeOutCubic(clamp((t - rStart[i]) / 0.26));
      if (a <= 0) continue;
      const y = rowY[i];
      ctx.save(); ctx.globalAlpha = a;
      sans(ctx, r.k, px + 30, y - 14, { size: 13, weight: 500, color: COL.whiteDim, alpha: 0.66, tracking: 2.2 });
      if (r.type === 'slider') {
        const pr = easeOutCubic(clamp((t - rStart[i] - 0.08) / 0.62));
        const val = r.target * pr;
        slider(ctx, px + 232, y + 6, 346, val, r.c, 0.95);
        mono(ctx, val.toFixed(3), px + pw - 28, y + 8, { size: 24, color: COL.white, alpha: 0.95, align: 'right', weight: 400, tracking: 1 });
        mono(ctx, i === 3 ? 'target 0.870 / raw' : 'target 0.982 / raw', px + 232, y + 28, { size: 9.5, color: COL.whiteDim, alpha: 0.4, tracking: 1.4 });
      } else if (r.type === 'count') {
        const pr = easeOutCubic(clamp((t - rStart[i] - 0.06) / 0.75));
        const val = Math.round(r.target * pr);
        mono(ctx, r.fmt(val), px + pw - 28, y + 10, { size: 28, color: COL.white, alpha: 0.96, align: 'right', weight: 400, tracking: 1.6 });
        mono(ctx, 'addressable units', px + 232, y + 12, { size: 11, color: COL.greenMid, alpha: 0.62, tracking: 1.5 });
      } else {
        mono(ctx, r.val, px + pw - 28, y + 10, { size: 28, color: r.c, alpha: 0.96, align: 'right', weight: 500, tracking: 2.2 });
        if (r.val === 'YOU') {
          ctx.save(); ctx.strokeStyle = rgba(COL.blue, 0.9); ctx.lineWidth = 1.4; ctx.strokeRect(px + 232, y - 6, 11, 11); ctx.restore();
          mono(ctx, '0x594F55', px + 252, y + 4, { size: 10.5, color: COL.blueMid, alpha: 0.7, tracking: 1.5 });
        } else {
          mono(ctx, '0x4D45', px + 232, y + 4, { size: 10.5, color: COL.greenMid, alpha: 0.7, tracking: 1.5 });
        }
      }
      line(ctx, px + 28, y + 44, px + pw - 28, y + 44, COL.greenDim, 0.32, 1);
      ctx.restore();
    }
    // footer status
    const doneA = smooth(clamp((t - (CUE.fill.t + 2.05)) / 0.35));
    if (doneA > 0) {
      ctx.save(); ctx.globalAlpha = doneA;
      line(ctx, px + 28, py + ph - 56, px + pw - 28, py + ph - 56, COL.greenDim, 0.44, 1);
      dot(ctx, px + 36, py + ph - 30, 3.2, COL.green, 0.95);
      mono(ctx, 'PARAMETERS SET', px + 50, py + ph - 25, { size: 11, color: COL.green, alpha: 0.92, tracking: 2.1, weight: 500 });
      mono(ctx, '05 / 05  —  READY', px + pw - 28, py + ph - 25, { size: 11, color: COL.white, alpha: 0.75, align: 'right', tracking: 1.8 });
      ctx.restore();
    }
    // live mini-trace below the identity seal: 32 values
    const trA = smooth(clamp((t - (CUE.fill.t + 0.62)) / 0.6));
    if (trA > 0) {
      ctx.save(); ctx.globalAlpha = trA * 0.82;
      const bx = 152, by = 938, bw = 468;
      line(ctx, bx, by, bx + bw, by, COL.greenDim, 0.55, 1);
      for (let i = 0; i < 32; i++) {
        const v = 0.2 + 0.6 * noise1(i * 0.61 + 3.2) * (0.55 + 0.45 * Math.sin(t * 1.3 + i * 0.28));
        const hh = 6 + v * 25;
        const on = t > (CUE.fill.t + 0.62) + i * 0.04;
        line(ctx, bx + i * 14.4, by - hh * (on ? 1 : 0.1), bx + i * 14.4, by, on ? COL.green : COL.greenDim, on ? 0.62 : 0.25, 1.6);
      }
      mono(ctx, 'DATA IN / 32ch', bx, by + 20, { size: 9.5, color: COL.greenMid, alpha: 0.7, tracking: 1.8 });
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();
  }

  // -------- initialization ring + result word --------
  if (t >= tInit - 0.04 && t < tSetup + 0.85) {
    const tt = t - tInit;
    const fade = 1 - easeInCubic(clamp((t - (tSetup - 0.16)) / 0.16));
    const ringOn = t < tSetup + 0.06;
    if (ringOn) {
    ctx.save(); ctx.globalAlpha = fade;
    const cx = 960, cy = 486;
    const p = easeOutCubic(clamp(tt / 0.56));
    const hit = easeOutExpo(clamp((tt - 0.54) / 0.38));
    // radial spokes
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * TAU - PI / 2;
      const r1 = 238, r2 = i % 5 === 0 ? 274 : 256;
      const on = clamp(p * 60 - i) / 1;
      line(ctx, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * lerp(r1, r2, on), cy + Math.sin(a) * lerp(r1, r2, on), on > 0.5 ? COL.green : COL.greenDim, 0.45 + 0.4 * on, 1);
    }
    ring(ctx, cx, cy, 226, COL.greenDim, 0.58, 1.4);
    ring(ctx, cx, cy, 226, COL.green, 0.95, 3.2, -PI / 2, -PI / 2 + TAU * p);
    ring(ctx, cx, cy, 210, COL.green, 0.44 + 0.3 * hit, 1.2);
    ring(ctx, cx, cy, 184 + 16 * hit, COL.greenDim, 0.75, 1, 0.4 + tt * 0.7, 0.4 + tt * 0.7 + 3.4);
    ring(ctx, cx, cy, 152, COL.green, 0.35, 1, -tt * 0.9, -tt * 0.9 + 2.4);
    // inner rotating arcs
    for (let i = 0; i < 8; i++) {
      const a0 = i / 8 * TAU + tt * 0.7;
      ring(ctx, cx, cy, 122, COL.green, 0.5, 2.2, a0, a0 + 0.28);
    }
    const pct = Math.round(p * 100);
    text(ctx, String(pct).padStart(3, '0'), cx, cy + 20, { family: FONT.mono, size: 76, weight: 300, color: COL.white, align: 'center', baseline: 'middle', tracking: 2 });
    mono(ctx, 'INITIALIZING', cx, cy - 54, { size: 11, color: COL.green, alpha: 0.85, align: 'center', tracking: 3.2 });
    mono(ctx, pct >= 100 ? 'COMPLETE' : 'LOADING PARAMETERS', cx, cy + 82, { size: 10.5, color: pct >= 100 ? COL.green : COL.greenMid, alpha: 0.78, align: 'center', tracking: 2.4 });
    // horizontal load rule
    line(ctx, 690, cy + 126, 1230, cy + 126, COL.greenDim, 0.5, 1);
    line(ctx, 690, cy + 126, 690 + 540 * p, cy + 126, COL.green, 0.9, 1.6);
    for (let i = 0; i <= 12; i++) line(ctx, 690 + i * 45, cy + 122, 690 + i * 45, cy + 130, COL.greenDim, 0.62, 1);
    // flash wave
    if (hit > 0.01) {
      for (let i = 0; i < 3; i++) {
        const q = clamp((tt - 0.52 - i * 0.06) / 0.55);
        if (q > 0 && q < 1) ring(ctx, cx, cy, 250 + 320 * easeOutCubic(q), COL.greenHot, 0.34 * (1 - q), 1.4);
      }
    }
    ctx.restore();
    } // ringOn
    bandKeyword(ctx, t, { str: 'INITIALIZATION', start: tInit, out: CUE.setup.t + 0.42, maxSize: 212, label: 'OUTPUT 03 / INITIALIZATION', index: '', tracking: 5, color: COL.white, maxW: 1640 });
  }
}

/* ============================================================
   A5. NEW WORLD / SIMULATION  11.16 – 14.80 (+ iris)
   ============================================================ */
function drawArmillary(ctx, cx, cy, R, t, build, alpha, showMarkers = true, zoomBoost = 0) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha;
  // outer dial
  ring(ctx, cx, cy, R, COL.green, 0.84, 1.8);
  ring(ctx, cx, cy, R + 18, COL.greenDim, 0.6, 1, 0, TAU, [3, 8]);
  ring(ctx, cx, cy, R + 34, COL.greenDim, 0.42, 1);
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * TAU + t * 0.035;
    const big = i % 6 === 0;
    line(ctx, cx + Math.cos(a) * R, cy + Math.sin(a) * R, cx + Math.cos(a) * (R + (big ? 18 : 8)), cy + Math.sin(a) * (R + (big ? 18 : 8)), COL.green, big ? 0.62 : 0.32, 1);
  }
  // globe lat / long
  for (let k = 1; k <= 5; k++) {
    const lat = -PI / 2 + k * PI / 6;
    const ry = R * 0.2 * Math.cos(lat) + 2, rx = R * Math.cos(lat);
    if (rx < 4) continue;
    ctx.save(); ctx.globalAlpha = alpha * 0.34;
    ctx.strokeStyle = rgba(COL.green, 0.9); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx, cy + Math.sin(lat) * R, rx, Math.abs(ry), 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  for (let k = 1; k <= 4; k++) {
    const phi = k * PI / 5;
    const rx = Math.abs(Math.cos(phi)) * R;
    ctx.save(); ctx.globalAlpha = alpha * 0.28;
    ctx.strokeStyle = rgba(COL.green, 0.9); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(1, rx), R, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // equator highlight
  ctx.save(); ctx.globalAlpha = alpha * 0.62; ctx.strokeStyle = rgba(COL.green, 0.95); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(cx, cy, R, R * 0.2, 0, 0, TAU); ctx.stroke(); ctx.restore();
  // tilted blue orbit
  const rot = -0.34;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.strokeStyle = rgba(COL.blue, 0.62 * build); ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(0, 0, R * 1.35, R * 0.36, 0, 0, TAU); ctx.stroke();
  // second orbit dashed
  ctx.strokeStyle = rgba(COL.blue, 0.28 * build); ctx.lineWidth = 1; ctx.setLineDash([4, 9]);
  ctx.beginPath(); ctx.ellipse(0, 0, R * 1.5, R * 0.5, 0.4, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  if (showMarkers) {
    // markers orbit slowly
    const a = t * 0.42 + 0.5;
    const me = [Math.cos(a) * R * 1.35, Math.sin(a) * R * 0.36];
    const yo = [Math.cos(a + 2.6) * R * 1.35, Math.sin(a + 2.6) * R * 0.36];
    // labels (unrotated)
    ctx.restore();
    const rot2 = rot;
    const P = (p) => [cx + p[0] * Math.cos(rot2) - p[1] * Math.sin(rot2), cy + p[0] * Math.sin(rot2) + p[1] * Math.cos(rot2)];
    const pm = P(me), py = P(yo);
    // chord
    ctx.save(); ctx.globalAlpha = alpha * 0.55 * build; ctx.setLineDash([3, 7]); ctx.strokeStyle = rgba(COL.whiteDim, 0.9); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pm[0], pm[1]); ctx.lineTo(py[0], py[1]); ctx.stroke(); ctx.restore();
    const mOn = build > 0.35, yOn = build > 0.58;
    if (mOn) {
      dot(ctx, pm[0], pm[1], 5.5, COL.greenHot, 0.98);
      dot(ctx, pm[0], pm[1], 15, COL.green, 0.16);
      ring(ctx, pm[0], pm[1], 12, COL.green, 0.65, 1.2);
      mono(ctx, 'ME', pm[0] + 22, pm[1] - 14, { size: 11, color: COL.green, alpha: 0.95, tracking: 2, weight: 500 });
    }
    if (yOn) {
      ctx.save(); ctx.translate(py[0], py[1]); ctx.rotate(PI / 4); ctx.strokeStyle = rgba(COL.blue, 0.96); ctx.lineWidth = 2; ctx.strokeRect(-5.5, -5.5, 11, 11); ctx.restore();
      dot(ctx, py[0], py[1], 15, COL.blue, 0.14);
      mono(ctx, 'YOU', py[0] + 22, py[1] - 14, { size: 11, color: COL.blue, alpha: 0.95, tracking: 2, weight: 500 });
    }
  } else {
    ctx.restore();
  }
  // core
  dot(ctx, cx, cy, 4.4 + 1.2 * Math.sin(t * 2.1), COL.greenHot, 0.96);
  dot(ctx, cx, cy, 16, COL.green, 0.11);
  cross(ctx, cx, cy, 30, COL.greenDim, 0.55, 1);
  // scan arc
  const sa = (t * 0.6) % TAU;
  ring(ctx, cx, cy, R * 0.72, COL.greenHot, 0.48, 1.5, sa, sa + 0.8);
  ctx.restore();
}

function sceneWorldSetup(ctx, t) {
  const t0 = CUE.setup.t, tSim = CUE.simulation.t, tBeginThe = CUE.beginThe.t;
  if (t < t0 - 0.08 || t > 15.2) return;
  const out = 1 - easeInCubic(clamp((t - (SECTION.world - 0.37)) / 0.28));
  ctx.save(); ctx.globalAlpha = out;
  overline(ctx, t < tSim ? 'A.05' : 'A.06', t < tSim ? 'SET UP OUR NEW WORLD' : 'SIMULATION / START', t, t0, SECTION.world - 0.35);

  // world window + zoom
  const zoom = easeInOutCubic(clamp((t - (tSim - 0.04)) / 0.82));
  const card = { x: 1040, y: 236, w: 740, h: 500 };
  const ccx = 1410, ccy = 486;
  const S = lerp(1, 2.38, zoom);
  const tx = lerp(ccx, 960, zoom), ty = lerp(ccy, 500, zoom);

  // lyrics left; fade as zoom fills screen
  const lyA = 1 - easeInOutCubic(clamp((t - (tSim - 0.26)) / 0.28));
  if (lyA > 0) {
    ctx.save(); ctx.globalAlpha = lyA;
    const outSetup = 1 - easeInCubic(clamp((t - (tBeginThe - 0.15)) / 0.15));
    if (outSetup > 0) {
      ctx.save(); ctx.globalAlpha = outSetup;
      wordsLine(ctx, [
        { s: 'Set', t: CUE.setup.t, c: COL.white }, { s: 'up', t: CUE.sUp, c: COL.white }, { s: 'our', t: CUE.sOur, c: COL.green },
        { s: 'new', t: CUE.sNew, c: COL.white }, { s: 'world', t: CUE.sWorld, c: COL.white },
      ], 148, 390, t, { size: 110, style: 'italic', tracking: 0.3, rise: 22, dur: 0.3, stagger: 0.022 });
      line(ctx, 150, 422, 150 + 145 * easeOutCubic(clamp((t - CUE.sWorld) / 0.36)), 422, COL.green, 0.6, 1.4);
      // mini note under lyric
      const na = smooth(clamp((t - (CUE.setup.t + 0.64)) / 0.6));
      mono(ctx, 'OBJECTS: 02   /   WORLD: 01', 150, 494, { size: 11, color: COL.greenMid, alpha: 0.75 * na, tracking: 2.1 });
      mono(ctx, 'RULE: ONLY YOU', 150, 518, { size: 11, color: COL.whiteDim, alpha: 0.42 * na, tracking: 2.1 });
      ctx.restore();
    }
    if (t >= tBeginThe - 0.05 && t < tSim + 0.24) {
      wordsLine(ctx, [
        { s: 'And', t: CUE.beginThe.t, c: COL.white }, { s: "let's", t: CUE.btLets, c: COL.white }, { s: 'begin', t: CUE.btBegin, c: COL.green }, { s: 'the', t: CUE.btThe, c: COL.white },
      ], 148, 566, t, { size: 98, style: 'italic', tracking: 0.3, rise: 18, dur: 0.28, stagger: 0.022, alpha: lyA });
    }
    ctx.restore();
  }

  // scaled world card
  ctx.save();
  ctx.translate(tx, ty); ctx.scale(S, S); ctx.translate(-ccx, -ccy);
  // panel bg
  ctx.save();
  ctx.fillStyle = '#07110D'; ctx.fillRect(card.x, card.y, card.w, card.h);
  const grad = ctx.createRadialGradient(ccx, ccy, 20, ccx, ccy, 420);
  grad.addColorStop(0, 'rgba(20,54,43,0.55)'); grad.addColorStop(0.55, 'rgba(8,20,16,0.5)'); grad.addColorStop(1, 'rgba(4,9,7,0.95)');
  ctx.fillStyle = grad; ctx.fillRect(card.x, card.y, card.w, card.h);
  ctx.restore();
  // frame
  ctx.save(); ctx.globalAlpha = 1 - zoom * 0.85;
  ctx.strokeStyle = rgba(COL.greenDim, 0.9); ctx.lineWidth = 1; ctx.strokeRect(card.x + 0.5, card.y + 0.5, card.w, card.h);
  cornerBrackets(ctx, card.x, card.y, card.w, card.h, 26, COL.green, 0.88, 1.7);
  ctx.restore();
  // card header / footer: fade out as the window zooms to full-bleed
  const chromeA = 1 - smooth(clamp(zoom * 1.7));
  ctx.save(); ctx.globalAlpha = chromeA;
  mono(ctx, 'WORLD_01', card.x + 26, card.y + 34, { size: 11.5, color: COL.green, alpha: 0.92, tracking: 2.4, weight: 500 });
  mono(ctx, 'new World(5)', card.x + card.w - 26, card.y + 34, { size: 10.5, color: COL.whiteDim, alpha: 0.55, align: 'right', tracking: 1.6 });
  line(ctx, card.x + 26, card.y + 50, card.x + card.w - 26, card.y + 50, COL.greenDim, 0.5, 1);
  ctx.restore();
  // grid floor
  const floorY = 622;
  ctx.save(); ctx.globalAlpha = 1 - 0.55 * zoom;
  for (let i = 0; i <= 16; i++) {
    const xx = card.x + 46 + i * (card.w - 92) / 16;
    line(ctx, xx, floorY, ccx + (xx - ccx) * 1.5, 686, COL.greenDim, 0.32, 1);
  }
  for (let j = 0; j < 5; j++) {
    const u = j / 4; const yy = lerp(floorY, 686, u * u);
    line(ctx, card.x + 50, yy, card.x + card.w - 50, yy, COL.greenDim, 0.26 + 0.1 * u, 1);
  }
  ctx.restore();
  // faint stars
  const sb = smooth(clamp((t - (CUE.setup.t - 0.1)) / 0.8));
  for (let i = 0; i < 34; i++) {
    const sx = card.x + 36 + hash1(i * 2.3 + 1) * (card.w - 72);
    const sy = card.y + 68 + hash1(i * 5.7 + 4) * 300;
    dot(ctx, sx, sy, i % 7 === 0 ? 1.6 : 1, i % 5 === 0 ? COL.blue : COL.green, (0.2 + 0.4 * hash1(i + 8)) * sb * (0.75 + 0.25 * Math.sin(t * 1.3 + i)));
  }
  // armillary
  drawArmillary(ctx, ccx, ccy - 14, 150, t, smooth(clamp((t - (CUE.setup.t - 0.05)) / 0.85)), smooth(clamp((t - (CUE.setup.t - 0.12)) / 0.5)));
  // code lines bottom, typed as the new world is assembled
  const codeA = smooth(clamp((t - (CUE.setup.t + 0.35)) / 0.35)) * chromeA;
  if (codeA > 0.001) {
    ctx.save(); ctx.globalAlpha = codeA;
    const s1 = 'world.addThing(me);';
    const s2 = 'world.addThing(you);';
    const yb = card.y + card.h - 42;
    const w1 = measureText(ctx, s1, { family: FONT.mono, size: 13, weight: 400, tracking: 0.4 }).width;
    const p1 = easeOutCubic(clamp((t - (CUE.setup.t + 0.4)) / 0.36));
    const p2 = easeOutCubic(clamp((t - (CUE.sWorld + 0.12)) / 0.36));
    ctx.save(); ctx.beginPath(); ctx.rect(card.x + 26, yb - 22, 370 * p1, 36); ctx.clip();
    mono(ctx, s1, card.x + 30, yb, { size: 13, color: COL.green, alpha: 0.9, tracking: 0.3 });
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(card.x + 26 + w1 + 28, yb - 22, 330 * p2, 36); ctx.clip();
    mono(ctx, s2, card.x + 26 + w1 + 30, yb, { size: 13, color: COL.blue, alpha: 0.9, tracking: 0.3 });
    ctx.restore();
    ctx.restore();
  }
  // window readouts on right top
  ctx.save(); ctx.globalAlpha = chromeA;
  mono(ctx, 'ENTITIES', card.x + card.w - 26, card.y + 84, { size: 9.5, color: COL.whiteDim, alpha: 0.45, align: 'right', tracking: 1.8 });
  mono(ctx, '02', card.x + card.w - 26, card.y + 112, { size: 30, color: COL.white, alpha: 0.9, align: 'right', weight: 300, tracking: 1 });
  ctx.restore();
  ctx.restore();

  // zoom overlay bloom and rings
  if (zoom > 0) {
    const zr = 160 + 440 * zoom;
    ring(ctx, 960, 500, zr, COL.green, 0.55 * Math.sin(PI * zoom), 2);
    ring(ctx, 960, 500, zr + 30, COL.greenHot, 0.25 * Math.sin(PI * zoom), 1);
  }
  ctx.restore();

  // keyword band outside zoomed card (so it remains steady)
  if (t >= tSim && t < SECTION.world + 0.01) {
    bandKeyword(ctx, t, { str: 'SIMULATION', start: tSim, out: SECTION.world - 0.37, maxSize: 240, label: 'OUTPUT 04 / SIMULATION', index: 'WORLD_01  —  RUNNING', tracking: 6, color: COL.white, maxW: 1632 });
  }
}

export function drawOpening(ctx, t) {
  base(ctx, t);
  scenePower(ctx, t);
  sceneProtection(ctx, t);
  scenePieces(ctx, t);
  sceneParameters(ctx, t);
  sceneWorldSetup(ctx, t);
}

export function getOpeningIris(t) {
  // iris center / radius for the handoff into the simulation world
  const start = SECTION.world - 0.47, end = SECTION.world - 0.01;
  if (t < start || t > end + 0.02) return null;
  const p = easeInOutCubic(clamp((t - start) / (end - start)));
  return { cx: 960, cy: 500, r: p * 1240 + 2 };
}

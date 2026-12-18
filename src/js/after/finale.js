// STATES 18–19 — EXECUTION / END OF LINE → PROCESS TERMINATED / HOLD (206.36 – 211.900 s)
// The final EXECUTION lands at 206.42; music ends at ~207.3, then the film settles into
// a clear, stable terminal state and holds to the last frame (no fade to black).
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  easeOutExpo, rgba, FONT, text, mono, displayWord, fitSize, line, polyline, dot, ring,
  cross, measureText, setFont, setTracking,
} from '../lib.js';
import { CUE, SECTIONS, pulseAt, energyAt, linesWith } from './cues.js';
import {
  base, overline, drawLyric, bandKeyword, softGlow, ringPair, RED, note, lyricBacking,
} from './common.js';

const SEC18 = SECTIONS.find(s => s.id === '18') || { start: 206.36, end: 207.45 };
const SEC19 = SECTIONS.find(s => s.id === '19') || { start: 207.45, end: 211.9 };
const T0 = SEC18.start;
const T_FINAL_HIT = CUE.finalExe || 206.42;
const T_CLEAR = CUE.musicEnd || 207.2; // hard cut to the terminal state as the music ends
const T_END = SEC19.end;
const FINAL_LINE = (linesWith('EXECUTION', 200)[0]) || { text: 'EXECUTION', start: 206.42, end: 207.2, words: [{ text: 'EXECUTION', start: 206.42, end: 207.2 }], keywords: [] };

// ---------------------------------------------------------------------------
// Final execution: the two bodies, now red / white, at the moment of termination.
// ---------------------------------------------------------------------------
function drawFinalHit(ctx, t) {
  const dt = Math.max(0, t - T_FINAL_HIT);
  const pre = clamp((t - T0) / Math.max(0.01, T_FINAL_HIT - T0));
  const hit = dt < 0.6 ? Math.exp(-dt / 0.16) : 0;
  const ringA = smooth(clamp(dt / 0.08));
  const cx = 960, cy = 414;
  const beat = clamp(pulseAt(t, 0.12, ['kick'], 0.7));
  base(ctx, t, { grid: 0.44, danger: 0.55 + 0.25 * hit });
  // controlled exposure accent — never a full white frame
  if (dt >= 0 && dt < 0.5) {
    ctx.save(); ctx.fillStyle = rgba(RED.main, 0.085 * Math.exp(-dt / 0.11)); ctx.fillRect(0, 0, W, H); ctx.restore();
    ctx.save(); ctx.fillStyle = rgba(COL.white, 0.045 * Math.exp(-dt / 0.07)); ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  softGlow(ctx, cx, cy, 760, RED.main, 0.11 + 0.1 * hit);
  softGlow(ctx, cx, cy, 300, COL.white, 0.06 + 0.09 * hit);

  // hairline horizon
  line(ctx, 260, cy, 1660, cy, RED.dim, 0.32, 1);
  for (let i = 0; i < 12; i++) line(ctx, 260 + i * 127, cy - 4, 260 + i * 127, cy + 4, RED.main, 0.3, 1);

  // a vertical "cut" through the pair; grows through the hit, then settles
  const cutY0 = cy - 330, cutY1 = cy + 300;
  const cutP = easeOutCubic(clamp(dt / 0.28));
  line(ctx, cx, cutY0, cx, cutY0 + (cutY1 - cutY0) * cutP, RED.hot, 0.7 * clamp(dt / 0.06), 1.5);
  for (let i = 0; i < 15; i++) {
    const yy = cutY0 + i * 44;
    if (yy < cutY0 + (cutY1 - cutY0) * cutP) line(ctx, cx - 7, yy, cx + 7, yy, RED.hot, 0.34, 1);
  }

  // the emblem: red ME / white YOU, briefly overflowing with a ring pulse
  const emA = ringA * (0.4 + 0.6 * smooth(clamp(1 - (dt - 0.95) / 0.35)));
  ringPair(ctx, {
    cx, cy, or: 138, sep: 69, scale: 1.04 + 0.06 * hit, alpha: emA, beat, pulse: hit,
    meColor: RED.main, meHot: RED.hot, youColor: COL.white, youHot: COL.white,
    meLabel: 'ME', youLabel: 'YOU', labelSize: 11.5, orbit: true, ringWidth: 2.8, core: true,
  });
  // two heavy execution brackets around the pair
  const ba = smooth(clamp(dt / 0.14));
  if (ba > 0.001) {
    ctx.save(); ctx.globalAlpha *= ba;
    for (const sx of [-1, 1]) {
      const xx = cx + sx * 360;
      line(ctx, xx, cy - 230, xx, cy + 230, RED.main, 0.5, 1.6);
      for (let i = 0; i < 9; i++) line(ctx, xx - 8, cy - 200 + i * 50, xx + 8, cy - 200 + i * 50, RED.hot, 0.38, 1);
    }
    ctx.restore();
  }

  // small readouts, left / right (kept well clear of the lyric column and giant band)
  const ra = smooth(clamp(dt / 0.2));
  if (ra > 0.001) {
    ctx.save(); ctx.globalAlpha *= ra;
    mono(ctx, 'CALL', 150, 640, { size: 10, color: RED.main, alpha: 0.9, tracking: 2.2, weight: 500 });
    mono(ctx, 'world.execute(me);', 150, 664, { size: 13, color: COL.white, alpha: 0.86, tracking: 0.6 });
    mono(ctx, 'EXECUTIONS', 150, 696, { size: 10, color: RED.main, alpha: 0.9, tracking: 2.2, weight: 500 });
    mono(ctx, '13 / 13', 150, 720, { size: 13, color: COL.white, alpha: 0.88, tracking: 1.2 });
    mono(ctx, 'LOVE', 1774, 640, { size: 10, color: RED.main, alpha: 0.9, align: 'right', tracking: 2.2, weight: 500 });
    mono(ctx, 'PROVEN  /  UNRESOLVED', 1774, 664, { size: 12, color: COL.amberHot, alpha: 0.84, align: 'right', tracking: 1.2 });
    mono(ctx, 'THREAD 011', 1774, 696, { size: 10, color: RED.main, alpha: 0.9, align: 'right', tracking: 2.2, weight: 500 });
    mono(ctx, 'CLOSING', 1774, 720, { size: 13, color: COL.white, alpha: 0.86, align: 'right', tracking: 1.6 });
    ctx.restore();
  }

  // lyric (left) + giant final EXECUTION
  drawLyric(ctx, t, FINAL_LINE, {
    x: 148, y: 318, size: 92, maxW: 640, wordDur: 0.2, rise: 16,
    colors: { 0: RED.hot }, keywordColor: RED.hot, out: T_FINAL_HIT + 0.58, outDur: 0.16,
  });
  bandKeyword(ctx, t, {
    str: 'EXECUTION', start: T_FINAL_HIT, out: T_CLEAR - 0.1, maxSize: 252, maxW: 1620,
    label: 'OUTPUT 13 / EXECUTION', index: 'FINAL  /  13 OF 13  /  world.execute(me);', tracking: 11,
    color: RED.hot, accent: RED.main, labelColor: RED.main, indexColor: RED.hot,
  });
  overline(ctx, 'AFTER / 18', 'END OF LINE', smooth(clamp((t - (T0 + 0.04)) / 0.16)), RED.main, 'TERMINATION / FINAL CALL');

  // pre-hit: a red cursor line rushing in before the word lands
  if (t < T_FINAL_HIT) {
    line(ctx, cx - 330 * pre, cy, cx + 330 * pre, cy, RED.main, 0.72, 1.8);
    dot(ctx, cx, cy, 4 + 4 * pre, RED.hot, 0.95);
    mono(ctx, 'CALL ACCEPTED', cx, cy - 24, { size: 11, color: RED.hot, alpha: 0.8 * pre, align: 'center', tracking: 3.2, weight: 500 });
  }
}

// ---------------------------------------------------------------------------
// Final held state — one finished line. No fade to black; hold to 211.900.
// ---------------------------------------------------------------------------
function drawEndCard(ctx, t) {
  const T = t - T_CLEAR;
  const inP = easeOutCubic(clamp(T / 0.55));
  const cx = 960, cy = 386;
  const beat = clamp(pulseAt(t, 0.22, ['kick'], 0.7));
  const breathe = 0.5 + 0.5 * Math.sin((t - T_CLEAR) * 0.9);
  base(ctx, t, { grid: 0.44, warm: 0.22 });
  overline(ctx, 'AFTER / 19', 'PROCESS TERMINATED', smooth(clamp((T - 0.06) / 0.35)), COL.green, 'SESSION 011 / CLOSED');
  softGlow(ctx, cx, cy, 620, COL.green, 0.09 + 0.025 * breathe);
  softGlow(ctx, cx, cy, 270, COL.white, 0.06 + 0.02 * breathe);
  // horizontal grounding hairline
  line(ctx, 260, cy, 1660, cy, COL.greenDim, 0.22, 1);
  for (let i = 0; i < 12; i++) line(ctx, 260 + i * 127, cy - 4, 260 + i * 127, cy + 4, COL.greenDim, 0.34, 1);

  ctx.save();
  ctx.translate(cx, cy); ctx.globalAlpha *= inP;
  // wide orbit — dashed, with YOU now outside the closed ring
  const rx = 336, ry = 132, rot = -0.16;
  ctx.save(); ctx.rotate(rot);
  ctx.strokeStyle = rgba(COL.blue, 0.24); ctx.lineWidth = 1.1; ctx.setLineDash([3, 10]);
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.stroke(); ctx.restore();
  // outer dial (complete, calm)
  const R = 196;
  ring(ctx, 0, 0, R, COL.green, 0.55, 1.5);
  ring(ctx, 0, 0, R + 14, COL.greenDim, 0.58, 1, 0, TAU, [3, 9]);
  ring(ctx, 0, 0, R + 46, COL.greenDim, 0.32, 1);
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * TAU + t * 0.018;
    const big = i % 6 === 0;
    line(ctx, Math.cos(a) * R, Math.sin(a) * R, Math.cos(a) * (R + (big ? 19 : 8)), Math.sin(a) * (R + (big ? 19 : 8)), COL.green, big ? 0.66 : 0.32, big ? 1.5 : 1);
    if (i % 12 === 0) mono(ctx, String(Math.round(i / 12 * 30)).padStart(3, '0'), Math.cos(a) * (R + 34), Math.sin(a) * (R + 34) + 3.5, { size: 8.5, color: COL.greenMid, alpha: 0.5, align: 'center', tracking: 1.0 });
  }
  ring(ctx, 0, 0, R, COL.greenHot, 0.8, 2.4, -PI / 2 + t * 0.08, -PI / 2 + t * 0.08 + 0.56);
  ring(ctx, 0, 0, R, COL.blueHot, 0.52, 1.8, PI / 2 + t * 0.08, PI / 2 + t * 0.08 + 0.34);

  // one complete ring — the two bodies have become one finished line
  ring(ctx, 0, 0, 140, COL.green, 0.16, 9);
  ring(ctx, 0, 0, 140, COL.greenHot, 0.95, 2.8);
  // the right arc keeps YOU's blue, joined seamlessly into the same ring
  ring(ctx, 0, 0, 140, COL.blueHot, 0.92, 2.8, -0.46 * PI, 0.46 * PI);
  for (let k = 0; k < 36; k++) {
    const a = k / 36 * TAU + t * 0.06;
    const rr = 150;
    if (k % 3 === 0) dot(ctx, Math.cos(a) * rr, Math.sin(a) * rr, 1.8, a > 0 && a < PI ? COL.blue : COL.green, 0.66);
  }
  // inner core
  ring(ctx, 0, 0, 44 + 2 * breathe, COL.white, 0.34, 1);
  ring(ctx, 0, 0, 26, COL.white, 0.7, 1.4);
  cross(ctx, 0, 0, 70, COL.whiteDim, 0.32, 1);
  dot(ctx, 0, 0, 7, COL.white, 1);
  dot(ctx, 0, 0, 24 + 4 * breathe, COL.white, 0.1);
  // labels
  mono(ctx, 'ME / EXECUTED', -162, -168, { size: 10.5, color: COL.greenHot, alpha: 0.86, align: 'right', tracking: 2.1, weight: 500 });
  line(ctx, -154, -171, -118, -171, COL.green, 0.45, 1);
  // YOU: the blue square has left the ring and rests on the outer orbit, free
  const pa = 0.28; // angle on the ellipse
  const ex = Math.cos(pa) * rx, ey = Math.sin(pa) * ry;
  const px = ex * Math.cos(rot) - ey * Math.sin(rot), py = ex * Math.sin(rot) + ey * Math.cos(rot);
  ctx.save(); ctx.translate(px, py); ctx.rotate(PI / 4); ctx.fillStyle = rgba(COL.blueHot, 0.95); ctx.fillRect(-5.5, -5.5, 11, 11); ctx.restore();
  ring(ctx, px, py, 17, COL.blue, 0.42, 1.1);
  dot(ctx, px, py, 28, COL.blue, 0.09);
  mono(ctx, 'YOU / FREE', px + 20, py + 6, { size: 10.5, color: COL.blueHot, alpha: 0.9, tracking: 2.1, weight: 500 });
  ctx.restore();

  // prompt — complete, steady; process has finished
  const prA = smooth(clamp((T - 0.08) / 0.35));
  if (prA > 0.001) {
    ctx.save(); ctx.globalAlpha *= prA;
    const cmd = 'world.execute(me);';
    const size = 29;
    setFont(ctx, { family: FONT.mono, size, weight: 400, tracking: 1.2 });
    const cw = measureText(ctx, cmd, { family: FONT.mono, size, weight: 400, tracking: 1.2 }).width;
    const total = cw + 48;
    const x0 = 960 - total / 2, y = 650;
    mono(ctx, '>', x0, y, { size, color: COL.greenHot, alpha: 0.95, weight: 500, tracking: 1 });
    const p = clamp((T - 0.12) / 0.42);
    ctx.save(); ctx.beginPath(); ctx.rect(x0 + 34, y - 32, cw * p + 2, 44); ctx.clip();
    mono(ctx, cmd, x0 + 36, y, { size, color: COL.white, alpha: 0.96, weight: 400, tracking: 1.2 });
    ctx.restore();
    // solid block cursor = stopped, not waiting; follows the typing, then rests at the end
    const curX = p < 1 ? x0 + 36 + cw * p + 2 : x0 + 36 + cw + 8;
    ctx.save(); ctx.fillStyle = rgba(p < 1 ? COL.greenHot : COL.green, p < 1 ? 0.92 : 0.86); ctx.fillRect(curX, y - 24, 14, 29); ctx.restore();
    line(ctx, x0 - 42, y, x0 - 90, y, COL.greenDim, 0.52, 1);
    line(ctx, x0 + total + 16, y, x0 + total + 64, y, COL.greenDim, 0.52, 1);
    for (let i = 0; i < 4; i++) line(ctx, x0 - 90 + i * 14, y - 4, x0 - 90 + i * 14, y + 4, COL.greenDim, 0.38, 1);
    ctx.restore();
  }

  // epitaph — mirrors the unfinished line of 60.000 with a finished one
  const epA = smooth(clamp((T - 0.38) / 0.45));
  if (epA > 0.001) {
    ctx.save(); ctx.globalAlpha *= epA;
    text(ctx, 'one world.  two bodies.  one finished line.', 960, 716, { family: FONT.serif, style: 'italic', size: 44, color: COL.white, alpha: 0.9, align: 'center', tracking: 0.35 });
    line(ctx, 858, 744, 1062, 744, COL.green, 0.34, 1);
    ctx.restore();
  }

  // final display verdict
  if (t >= 207.78) {
    const sz = fitSize(ctx, 'EXECUTION COMPLETE', { family: FONT.display, weight: 500, style: 'normal', tracking: 4.5 }, 1300, 102);
    displayWord(ctx, 'EXECUTION COMPLETE', 960, 868, t, 207.78, {
      size: sz, tracking: 4.5, color: COL.white, weight: 500, align: 'center',
      stagger: 0.014, dur: 0.34, rise: 18, scale: 0.965, shadow: 'rgba(139,240,174,0.22)',
    });
  }
  // small telemetry line under the verdict
  const teA = smooth(clamp((T - 1.0) / 0.45));
  if (teA > 0.001) {
    ctx.save(); ctx.globalAlpha *= teA;
    mono(ctx, 'EXECUTION 13 / 13   ·   LOVE: PROVEN   ·   EXIT CODE 0x011   ·   SESSION CLOSED', 960, 934, { size: 10.5, color: COL.greenMid, alpha: 0.82, align: 'center', tracking: 2.5, weight: 500 });
    line(ctx, 870, 950, 1050, 950, COL.green, 0.28, 1);
    ctx.restore();
  }
}

export function drawFinale(ctx, t) {
  if (t < T_CLEAR) {
    drawFinalHit(ctx, t);
  } else {
    drawEndCard(ctx, t);
  }
}

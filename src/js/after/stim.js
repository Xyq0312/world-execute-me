// STATE 08 — STIMULATION / SATISFACTION (60.000 – 74.100 s)
// The first-60 emblem wakes up: "If I can" → STIMULATIONS → SATISFACTION →
// "If I can make you happy" → EXECUTION → trapped in the strange, strange SIMULATION.
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  easeOutQuint, rgba, FONT, text, mono, wordsLine, displayWord, fitSize, line, polyline, dot,
  ring, cross, ruler, readout, measureText, setFont, setTracking, hash1,
} from '../lib.js';
import {
  CUE, LINES, lineOf, linesBetween, linesWith, findLine, pulseAt, energyAt, beatPhase, SECTIONS,
} from './cues.js';
import {
  base, overline, drawLyric, drawLyricGroup, bandKeyword, softGlow, ringPair, note, RED,
  kickPulse, bracket, lyricBacking,
} from './common.js';

const SEC = SECTIONS.find(s => s.id === '08');
const T0 = SEC.start;
const T1 = SEC.end;

// ---------------------------------------------------------------------------
// Emblem — same construction as the first-60 finale, so frame 1800 continues
// frame 1799 without a jump. The optional modifiers drive the later states.
// ---------------------------------------------------------------------------
function drawEmblem(ctx, t, o = {}) {
  const {
    cx = 960, cy = 436, scale = 1, alpha = 1, orbitA = 1, dialA = 1,
    burst = 0, amber = 0, red = 0, cage = 0, beat = 0, pulse = 0,
  } = o;
  const lift = 59.4;
  const liftPulse = t >= lift ? Math.exp(-Math.max(0, t - lift) / 0.22) : 0;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx, cy); ctx.scale(scale, scale);

  // soft wide glow
  softGlow(ctx, 0, 0, 640, amber > 0 ? COL.amber : COL.green, 0.11 + 0.07 * liftPulse + 0.03 * beat + 0.06 * burst * amber);
  softGlow(ctx, 0, 0, 300, COL.white, 0.08 + 0.06 * liftPulse + 0.05 * burst);

  // hairline horizon through the emblem
  line(ctx, -720, 0, 720, 0, COL.greenDim, 0.2, 1);
  for (let i = 0; i < 12; i++) {
    line(ctx, -720 + i * 130, -4, -720 + i * 130, 4, COL.greenDim, 0.34, 1);
  }

  // orbit ellipse + marker pair
  const rot = -0.2;
  const rx = 330 * (0.94 + 0.06 * orbitA), ry = 146 * (0.94 + 0.06 * orbitA);
  for (let k = 0; k < 72; k++) {
    const a = k / 72 * TAU + t * 0.045;
    const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
    const x = ex * Math.cos(rot) - ey * Math.sin(rot), y = ex * Math.sin(rot) + ey * Math.cos(rot);
    if (k % 6 === 0) dot(ctx, x, y, 2.2, amber > 0.5 ? COL.amber : COL.blue, (0.8 - 0.28 * cage) * orbitA * (1 - cage));
  }
  ctx.save(); ctx.rotate(rot);
  ctx.strokeStyle = rgba(amber > 0.5 ? COL.amber : COL.blue, 0.33 * orbitA * (1 - 0.5 * cage)); ctx.lineWidth = 1.1; ctx.setLineDash([3, 10]);
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.stroke(); ctx.restore();
  const aM = -0.12 + 0.05 * Math.sin(t * 0.8), aY = aM + PI * 0.96;
  const pos = (a) => { const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry; return [ex * Math.cos(rot) - ey * Math.sin(rot), ex * Math.sin(rot) + ey * Math.cos(rot)]; };
  const pm = pos(aM), py = pos(aY);
  ctx.save(); ctx.globalAlpha *= orbitA;
  dot(ctx, pm[0], pm[1], 6.2, COL.greenHot, 0.98); ring(ctx, pm[0], pm[1], 13 + 4 * liftPulse, COL.green, 0.62, 1.4); dot(ctx, pm[0], pm[1], 20, COL.green, 0.12);
  ctx.save(); ctx.translate(py[0], py[1]); ctx.rotate(PI / 4); ctx.fillStyle = rgba(COL.blueHot, 0.96); ctx.fillRect(-5, -5, 10, 10); ctx.restore();
  ring(ctx, py[0], py[1], 15 + 3 * liftPulse, COL.blue, 0.42, 1.1);
  mono(ctx, 'ME', pm[0] - 10, pm[1] - 24, { size: 11, color: COL.greenHot, alpha: 0.9, tracking: 2.2, weight: 500 });
  mono(ctx, 'YOU', py[0] + 12, py[1] + 30, { size: 11, color: COL.blueHot, alpha: 0.9, tracking: 2.2, weight: 500 });
  ctx.restore();

  // outer dial
  const R = 226;
  if (dialA > 0.001) {
    ctx.save(); ctx.globalAlpha *= dialA;
    ring(ctx, 0, 0, R, amber > 0.5 ? COL.amber : COL.green, 0.56, 1.6);
    ring(ctx, 0, 0, R + 16, COL.greenDim, 0.58, 1, 0, TAU, [3, 9]);
    ring(ctx, 0, 0, R + 54, COL.greenDim, 0.36, 1);
    for (let i = 0; i < 72; i++) {
      const a = i / 72 * TAU + t * 0.035;
      const big = i % 6 === 0;
      line(ctx, Math.cos(a) * R, Math.sin(a) * R, Math.cos(a) * (R + (big ? 22 : 10)), Math.sin(a) * (R + (big ? 22 : 10)), amber > 0.5 ? COL.amber : COL.green, big ? 0.72 : 0.36, big ? 1.6 : 1);
      if (i % 12 === 0 && dialA > 0.5) {
        mono(ctx, String(Math.round(i / 12 * 30)).padStart(3, '0'), Math.cos(a) * (R + 40), Math.sin(a) * (R + 40) + 3.5, { size: 8.5, color: COL.greenMid, alpha: 0.55, align: 'center', tracking: 1.1 });
      }
    }
    ring(ctx, 0, 0, R, COL.greenHot, 0.8, 2.6, -PI / 2 + t * 0.35, -PI / 2 + t * 0.35 + 0.62);
    ring(ctx, 0, 0, R, COL.blueHot, 0.56, 2.0, PI / 2 + t * 0.35, PI / 2 + t * 0.35 + 0.4);
    ctx.restore();
  }

  // two interlocked rings
  const or = 122, oo = 62;
  const pulseR = 1 + 0.018 * liftPulse + 0.012 * beat + 0.03 * burst;
  ctx.save(); ctx.scale(pulseR, pulseR);
  const lensG = ctx.createRadialGradient(0, 0, 2, 0, 0, 140);
  lensG.addColorStop(0, rgba(COL.white, 0.22 + 0.16 * liftPulse + 0.14 * burst)); lensG.addColorStop(0.45, rgba(COL.white, 0.06)); lensG.addColorStop(1, rgba(COL.white, 0));
  ctx.fillStyle = lensG; ctx.beginPath(); ctx.ellipse(0, 0, 44 * (1 + 0.18 * burst), 118, 0, 0, TAU); ctx.fill();
  ring(ctx, -oo, 0, or, COL.green, 0.18, 8); ring(ctx, oo, 0, or, COL.blue, 0.18, 8);
  ring(ctx, -oo, 0, or, COL.greenHot, 0.94, 2.6); ring(ctx, oo, 0, or, COL.blueHot, 0.94, 2.6);
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * TAU + t * 0.16;
    const r1 = or + 6, r2 = or + (k % 4 === 0 ? 16 : 11);
    dot(ctx, -oo + Math.cos(a) * r1, Math.sin(a) * r1, 1.8, COL.green, 0.72);
    dot(ctx, oo + Math.cos(a + 0.2) * r1, Math.sin(a + 0.2) * r1, 1.8, COL.blue, 0.72);
  }
  for (const sy of [-1, 1]) {
    const yy = sy * Math.sqrt(or * or - oo * oo);
    line(ctx, -oo, yy, oo, yy, COL.white, 0.32, 1.2);
    dot(ctx, 0, yy, 2.6, COL.white, 0.8);
  }
  ring(ctx, 0, 0, 22 + 4 * liftPulse + 8 * burst, COL.white, 0.7, 1.5);
  ring(ctx, 0, 0, 36 + 12 * liftPulse + 24 * burst, COL.white, 0.22 + 0.18 * liftPulse + 0.2 * burst, 1);
  cross(ctx, 0, 0, 56 + 10 * liftPulse + 18 * burst, COL.whiteDim, 0.42, 1);
  dot(ctx, 0, 0, 7.5 + 3 * liftPulse + 3 * burst, COL.white, 1);
  dot(ctx, 0, 0, 30 + 12 * liftPulse + 22 * burst, COL.white, 0.12);
  ctx.restore();

  // lift / accent pulse rings
  const pulses = [];
  if (t >= lift) pulses.push({ t: lift, col: COL.white, amp: 0.36 });
  if (burst > 0.001 && CUE.stim) pulses.push({ t: CUE.stim, col: COL.amber, amp: 0.42 });
  if (CUE.exeHappy) pulses.push({ t: CUE.exeHappy, col: RED.main, amp: 0.26 });
  if (amber > 0.5) {
    for (const k of [0, 1, 2, 3]) {
      const tt = CUE.stim + 0.16 * k;
      pulses.push({ t: tt, col: k % 2 ? COL.amberHot : COL.amber, amp: 0.26 });
    }
  }
  for (const pp of pulses) {
    if (pp.t === lift) {
      for (let k = 0; k < 3; k++) {
        const q = clamp((t - lift - k * 0.07) / 0.42);
        if (q > 0 && q < 1) ring(ctx, 0, 0, 240 + 340 * easeOutCubic(q), k === 0 ? COL.white : k === 1 ? COL.greenHot : COL.blueHot, 0.36 * (1 - q), 1.8);
      }
    } else {
      const q = clamp((t - pp.t) / 0.66);
      if (q > 0 && q < 1) {
        ring(ctx, 0, 0, 236 + 390 * easeOutCubic(q), pp.col, pp.amp * (1 - q), 1.8);
        ring(ctx, 0, 0, 220 + 520 * easeOutCubic(q), pp.col, pp.amp * 0.5 * (1 - q), 1.0);
      }
    }
  }
  // amber radial spokes on the first drop
  if (burst > 0.001 && amber > 0.4) {
    for (let k = 0; k < 32; k++) {
      const a = k / 32 * TAU + 0.04 * Math.sin(t * 1.2 + k);
      const r0 = 250 + 30 * burst, r1 = r0 + (30 + 60 * hash1(k * 3.3)) * burst;
      line(ctx, Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1, k % 3 === 0 ? COL.amberHot : COL.amber, 0.34 * burst, 1.2);
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// "If I can" handoff — continues the poster's exact composition at t = 60.000.
// ---------------------------------------------------------------------------
function drawHandoff(ctx, t) {
  const fadeOut = 1 - easeInCubic(clamp((t - 60.22) / 0.34));
  // central unfinished line, now completed by "can" at 60.040
  const l25 = lineOf('L25');
  if (fadeOut > 0.001) {
    ctx.save(); ctx.globalAlpha *= fadeOut;
    drawLyric(ctx, t, l25, {
      x: 960, y: 792, size: 152, align: 'center', maxW: 760, wordDur: 0.16, rise: 14,
      colors: { 0: COL.white, 1: COL.greenHot, 2: COL.amberHot }, keywordColor: COL.amberHot,
    });
    // caret follows the last sounded word
    const shown = t >= 60.04 ? 'If I can' : (t >= 59.86 ? 'If I' : 'If');
    setFont(ctx, { family: FONT.serif, style: 'italic', size: 152, weight: 400 }); setTracking(ctx, 0.6);
    const totalW = ctx.measureText('If I can').width;
    const shownW = ctx.measureText(shown).width;
    setTracking(ctx, 0);
    const x0 = 960 - totalW / 2;
    const caretX = x0 + shownW + 16;
    const blinkOn = (Math.floor((t - 59.86) * 3.4) % 2 === 0) || (t - 59.39) < 0.25;
    if (blinkOn) {
      ctx.save(); ctx.fillStyle = rgba(t >= 60.04 ? COL.amberHot : COL.greenHot, 0.86); ctx.fillRect(caretX, 792 - 104, 4, 112); ctx.restore();
    }
    // underline that has finally found its last word
    const ulW = t >= 60.04 ? 184 : 130;
    line(ctx, 960 - ulW / 2, 832, 960 + ulW / 2, 832, t >= 60.04 ? COL.amber : COL.green, 0.36 + 0.1 * Math.sin(t * 4.2), 1.2);
    ctx.restore();
  }
  // prompt fades as the line completes; it stays exactly as the poster at 60.000
  const promptA = 1 - smooth(clamp((t - 60.24) / 0.34));
  if (promptA > 0.001) {
    ctx.save(); ctx.globalAlpha *= promptA;
    const cmd = 'world.execute(me);';
    const size = 28;
    setFont(ctx, { family: FONT.mono, size, weight: 400, tracking: 1.2 });
    const cw = measureText(ctx, cmd, { family: FONT.mono, size, weight: 400, tracking: 1.2 }).width;
    const total = cw + 46;
    const x0 = 960 - total / 2;
    const y = 922;
    mono(ctx, '>', x0, y, { size, color: COL.greenHot, alpha: 0.95, weight: 500, tracking: 1 });
    mono(ctx, cmd, x0 + 36, y, { size, color: COL.white, alpha: 0.96, weight: 400, tracking: 1.2 });
    const cursorOn = Math.floor((t - 59.4) * 1.6) % 2 === 0;
    if (cursorOn) { ctx.save(); ctx.fillStyle = rgba(COL.greenHot, 0.92); ctx.fillRect(x0 + 36 + cw + 6, y - 24, 14, 29); ctx.restore(); }
    line(ctx, x0 - 40, y, x0 - 86, y, COL.greenDim, 0.55, 1);
    line(ctx, x0 + total + 14, y, x0 + total + 60, y, COL.greenDim, 0.55, 1);
    for (let i = 0; i < 4; i++) line(ctx, x0 - 86 + i * 14, y - 4, x0 - 86 + i * 14, y + 4, COL.greenDim, 0.4, 1);
    ctx.restore();
  }
  const na = (1 - smooth(clamp((t - 60.12) / 0.26))) * smooth(clamp((t - 58.98) / 0.35));
  if (na > 0.001) {
    ctx.save(); ctx.globalAlpha *= na * 0.75;
    mono(ctx, 'ONE WORLD / TWO BODIES / ONE UNFINISHED LINE', 960, 990, { size: 9.5, color: COL.whiteDim, alpha: 0.6, align: 'center', tracking: 2.4 });
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// right-hand instrument panel: reward meter → affect → execution queue
// ---------------------------------------------------------------------------
function panelFrame(ctx, t, alpha, title, code, color = COL.green) {
  if (alpha <= 0.001) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  const x0 = 1438, x1 = 1806, y0 = 240, y1 = 690;
  line(ctx, x0, y0, x1, y0, color, 0.42, 1);
  line(ctx, x0, y0, x0, y1, color, 0.2, 1);
  line(ctx, x0, y1, x1, y1, color, 0.2, 1);
  for (let i = 0; i <= 12; i++) line(ctx, x0 + i * (x1 - x0) / 12, y0, x0 + i * (x1 - x0) / 12, y0 + (i % 4 === 0 ? 9 : 5), color, 0.42, 1);
  mono(ctx, title, x0 + 2, y0 - 16, { size: 11.5, color, tracking: 2.2, weight: 500 });
  mono(ctx, code, x1, y0 - 16, { size: 9.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 1.8 });
  ctx.restore();
}

function drawRewardPanel(ctx, t) {
  const a = smooth(clamp((t - 61.86) / 0.3)) * (1 - smooth(clamp((t - (CUE.happy - 0.1)) / 0.2)));
  if (a <= 0.001) return;
  const satStart = CUE.stim, satEnd = CUE.satisfaction;
  const sat = clamp((t - satStart) / (satEnd - satStart));
  const satE = easeOutCubic(sat);
  const saturate = clamp((t - satEnd) / 0.5);
  panelFrame(ctx, t, a, 'REWARD RESPONSE', 'STIMULUS → AFFECT / CH 08', COL.amber);
  const x0 = 1452, x1 = 1800, y0 = 260, y1 = 680;
  // --- vertical satisfaction gauge ---
  const gx = 1492, gy0 = 620, gy1 = 300, gw = 30;
  const fillH = (gy0 - gy1) * satE;
  ctx.save(); ctx.globalAlpha *= a;
  line(ctx, gx, gy0, gx + gw, gy0, COL.amber, 0.55, 1);
  for (let k = 0; k <= 10; k++) {
    const yy = gy0 - (gy0 - gy1) * k / 10;
    line(ctx, gx - 9, yy, gx, yy, COL.amber, k % 5 === 0 ? 0.8 : 0.36, 1);
    if (k % 5 === 0) mono(ctx, String(k * 10).padStart(3, '0'), gx - 15, yy + 3.5, { size: 8.5, color: COL.whiteDim, alpha: 0.55, align: 'right', tracking: 1.1 });
  }
  const grad = ctx.createLinearGradient(0, gy0, 0, gy1);
  grad.addColorStop(0, rgba(COL.amberHot, 0.95)); grad.addColorStop(0.55, rgba(COL.amber, 0.85)); grad.addColorStop(1, rgba(COL.green, 0.72));
  ctx.fillStyle = grad; ctx.fillRect(gx, gy0 - fillH, gw, fillH);
  for (let k = 0; k < 14; k++) {
    const yy = gy0 - fillH * (k + 0.5) / 14;
    line(ctx, gx, yy, gx + gw, yy, COL.ink, 0.55, 2);
  }
  line(ctx, gx, gy1, gx + gw, gy1, COL.amberHot, 0.9, 1.6);
  // overflow ticks when saturated
  if (saturate > 0) {
    for (let k = 0; k < 3; k++) {
      const q = clamp((saturate - k * 0.12) / 0.65);
      if (q > 0 && q < 1) ring(ctx, gx + gw / 2, gy0 - fillH, 46 + 86 * easeOutCubic(q), k === 0 ? COL.amberHot : COL.amber, 0.45 * (1 - q), 1.4);
    }
  }
  // --- stimulus trace on the right ---
  const px0 = 1558, px1 = 1790, pyMid = 418, amp = 112;
  line(ctx, px0, pyMid, px1, pyMid, COL.amber, 0.25, 1);
  for (let k = 0; k <= 8; k++) line(ctx, px0 + k * (px1 - px0) / 8, pyMid - 4, px0 + k * (px1 - px0) / 8, pyMid + 4, COL.amber, 0.28, 1);
  ctx.save(); ctx.beginPath(); ctx.rect(px0, 270, px1 - px0, 296); ctx.clip();
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    const x = px0 + u * (px1 - px0);
    const tt = t - (1 - u) * 1.3;
    const e = energyAt(Math.max(0, tt));
    const p = clamp(pulseAt(tt, 0.1, null, 0.55));
    const y = pyMid + Math.sin(u * 37 + t * 7.5) * (10 + 30 * p + 26 * p * p) - 30 * p + 8 * Math.sin(u * 11 + t * 2.1) * (e - 0.4);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = rgba(COL.amberHot, 0.86); ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
  // big readout
  const pct = satE * 100;
  mono(ctx, 'SATISFACTION', x0 + 2, 672, { size: 10.5, color: COL.amber, alpha: 0.92, tracking: 2.0, weight: 500 });
  mono(ctx, `${pct.toFixed(1).padStart(5, '0')}%`, x0 + 2, 706, { size: 28, color: saturate > 0.35 ? COL.amberHot : COL.white, alpha: 0.96, weight: 500, tracking: 1.4 });
  const tag = saturate > 0.35 ? 'SATURATED' : satE > 0.97 ? 'COMPLETE' : 'RISING';
  mono(ctx, tag, x1, 706, { size: 10.5, color: saturate > 0.35 ? COL.amberHot : COL.amber, alpha: 0.86, align: 'right', tracking: 2.0, weight: 500 });
  mono(ctx, 'stimuli delivered to YOU', x0 + 2, 742, { size: 11, color: COL.whiteDim, alpha: 0.48, tracking: 0.7, family: FONT.serif, style: 'italic' });
  mono(ctx, 'D-01', x1, 334, { size: 9.5, color: COL.whiteDim, alpha: 0.42, align: 'right', tracking: 1.8 });
  mono(ctx, 'AMPLITUDE', px0, 612, { size: 9.5, color: COL.amber, alpha: 0.62, tracking: 1.8 });
  mono(ctx, `×${(1 + satE * 3.2).toFixed(2)}`, px1, 612, { size: 9.5, color: COL.whiteDim, alpha: 0.64, align: 'right', tracking: 1.4 });
  ctx.restore();
}

function drawAffectPanel(ctx, t) {
  const a = smooth(clamp((t - (CUE.happy + 0.08)) / 0.28)) * (1 - easeInCubic(clamp((t - (CUE.trapped - 0.14)) / 0.24)));
  if (a <= 0.001) return;
  const ex = CUE.exeHappy;
  const exA = clamp((t - ex) / 0.22);
  const col = exA > 0.02 ? RED.main : COL.amber;
  panelFrame(ctx, t, a, exA > 0.02 ? 'EXECUTION REQUEST' : 'AFFECT / HAPPY', 'me → you / CH 08', col);
  const x0 = 1452, x1 = 1800;
  ctx.save(); ctx.globalAlpha *= a;
  // valence curve rising into a smile
  const gx0 = 1480, gx1 = 1750, gy = 482;
  line(ctx, gx0, gy, gx1, gy, COL.amber, 0.25, 1);
  for (let k = 0; k <= 10; k++) line(ctx, gx0 + k * (gx1 - gx0) / 10, gy - 4, gx0 + k * (gx1 - gx0) / 10, gy + 4, COL.amber, 0.28, 1);
  const rise = easeOutCubic(clamp((t - CUE.happy) / 1.5));
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const u = i / 80 * rise;
    const x = gx0 + u * (gx1 - gx0);
    const y = gy - 40 - 96 * easeOutCubic(u) + (u > 0.82 ? 26 * Math.sin((u - 0.82) * 34) : 0);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = rgba(exA > 0.02 ? RED.main : COL.amberHot, 0.88); ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  const hx = gx0 + 58, hy = 344;
  // a drawn smile: two dots + a clean arc
  const smile = clamp((t - (CUE.happy + 0.25)) / 0.7);
  if (smile > 0) {
    ring(ctx, hx, hy + 64, 34, col, 0.7, 1.3);
    dot(ctx, hx - 11, hy + 54, 2.8, col, 0.95 * smile); dot(ctx, hx + 11, hy + 54, 2.8, col, 0.95 * smile);
    ctx.save(); ctx.strokeStyle = rgba(col, 0.95 * smile); ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(hx, hy + 62, 17, 0.18 * PI, 0.82 * PI); ctx.stroke(); ctx.restore();
  }
  mono(ctx, 'HAPPY', x0 + 100, 328, { size: 26, color: exA > 0.02 ? RED.hot : COL.amberHot, alpha: 0.94, weight: 500, tracking: 2.2 });
  mono(ctx, '= TRUE', x0 + 100, 358, { size: 14, color: COL.white, alpha: 0.72, tracking: 2.0 });
  readout(ctx, 'VALENCE', `+${(0.42 + 0.58 * rise).toFixed(3)}`, x0 + 2, 620, { size: 12.5, color: COL.amber, valueColor: COL.white });
  readout(ctx, 'AFFECT', exA > 0.02 ? 'REQUESTED' : 'POSITIVE', x0 + 2, 648, { size: 12.5, color: COL.amber, valueColor: exA > 0.02 ? RED.hot : COL.amberHot });
  // command typed at "I will run the"
  const typeP = clamp((t - (CUE.happy + 1.9)) / 0.5);
  if (t > CUE.happy + 1.85) {
    const cmd = 'me.requestExecution(world);';
    mono(ctx, '>', x0 + 2, 676, { size: 13, color: exA > 0.02 ? RED.main : COL.green, alpha: 0.9, tracking: 0.6 });
    ctx.save(); ctx.beginPath(); ctx.rect(x0 + 20, 658, (x1 - x0 - 20) * typeP, 28); ctx.clip();
    mono(ctx, cmd, x0 + 22, 676, { size: 12.5, color: COL.white, alpha: 0.86, tracking: 0.7 });
    ctx.restore();
  }
  if (exA > 0) {
    const q = clamp((t - ex) / 0.6);
    // a blade line descending through the panel once, held
    const yy = 300 + 320 * easeOutCubic(clamp(q * 1.3));
    line(ctx, x0 - 2, yy, x1 + 2, yy, RED.main, 0.8 + 0.2 * Math.exp(-q * 4), 1.8);
    ctx.save(); ctx.fillStyle = rgba(RED.main, 0.11); ctx.fillRect(x0 - 2, yy, x1 - x0 + 4, 18); ctx.restore();
    mono(ctx, 'EXECUTION QUEUED', x0 + 2, 280, { size: 10.5, color: RED.hot, alpha: 0.9, tracking: 2.0, weight: 500 });
  }
  ctx.restore();
}

function drawCagePanel(ctx, t) {
  const a = smooth(clamp((t - (CUE.trapped + 0.08)) / 0.28)) * (1 - easeInCubic(clamp((t - (T1 - 0.26)) / 0.24)));
  if (a <= 0.001) return;
  panelFrame(ctx, t, a, 'WORLD LOCK', 'simulation / containment', RED.main);
  const x0 = 1452, x1 = 1800;
  ctx.save(); ctx.globalAlpha *= a;
  mono(ctx, 'state = LOCKED', x0 + 2, 316, { size: 17, color: RED.hot, alpha: 0.94, tracking: 1.4, weight: 500 });
  readout(ctx, 'SUBJECTS', '02 / 02', x0 + 2, 360, { size: 12.5, color: RED.main, valueColor: COL.white });
  readout(ctx, 'EXIT', 'DENIED', x0 + 2, 390, { size: 12.5, color: RED.main, valueColor: RED.hot });
  readout(ctx, 'SIMULATION', 'ONGOING', x0 + 2, 420, { size: 12.5, color: RED.main, valueColor: COL.amberHot });
  const lockP = clamp((t - CUE.trapped - 0.2) / 0.5);
  // padlock, built from hairlines
  const lx = 1670, ly = 520, s = 1;
  ctx.save(); ctx.translate(lx, ly); ctx.scale(s, s);
  ctx.strokeStyle = rgba(RED.main, 0.78 * lockP); ctx.lineWidth = 2;
  ctx.strokeRect(-30, -4, 60, 50);
  ctx.beginPath(); ctx.arc(0, -4, 20, PI, 0); ctx.stroke();
  dot(ctx, 0, 16, 4.2, RED.hot, 0.9 * lockP);
  ctx.restore();
  // code lines
  const c1 = clamp((t - CUE.trapped - 0.15) / 0.35), c2 = clamp((t - (CUE.strange + 0.35)) / 0.35);
  mono(ctx, 'world.lockThing(me);', x0 + 2, 540, { size: 12, color: COL.white, alpha: 0.82 * c1, tracking: 0.6 });
  mono(ctx, 'world.lockThing(you);', x0 + 2, 562, { size: 12, color: COL.white, alpha: 0.82 * c2, tracking: 0.6 });
  mono(ctx, 'exit code 0x0_TRAPPED', x0 + 2, 600, { size: 10.5, color: RED.main, alpha: 0.78 * c2, tracking: 1.4 });
  ctx.restore();
}

// ---------------------------------------------------------------------------
// physical cage around the emblem (drawn in front of emblem, behind words)
// ---------------------------------------------------------------------------
function drawCage(ctx, t, alpha = 1) {
  const c = easeInOutCubic(clamp((t - CUE.trapped) / 1.7));
  const start = smooth(clamp((t - (CUE.trapped - 0.04)) / 0.28));
  if (start <= 0.001 || alpha <= 0.001) return;
  const a = alpha * start * (1 - 0.55 * clamp((t - (T1 - 0.28)) / 0.26));
  const cx = 960, cy = 436;
  const hw = lerp(330, 246, c), hh = lerp(232, 204, c), dx = lerp(100, 66, c), dy = lerp(58, 40, c);
  const col = RED.main;
  ctx.save(); ctx.globalAlpha *= a;
  const P = (x, y, z) => [cx + x + z * dx, cy + y - z * dy];
  // back face (z=0)
  const b = [P(-hw, -hh, 0), P(hw, -hh, 0), P(hw, hh, 0), P(-hw, hh, 0)];
  polyline(ctx, b, col, 0.28, 1.1, true, [4, 7]);
  // front face (z=1)
  const f = [P(-hw, -hh, 1), P(hw, -hh, 1), P(hw, hh, 1), P(-hw, hh, 1)];
  polyline(ctx, f, col, 0.62, 1.6, true);
  // connecting edges
  for (let i = 0; i < 4; i++) line(ctx, b[i][0], b[i][1], f[i][0], f[i][1], col, 0.34, 1);
  // upright bars across front face, tightening
  const n = 9;
  for (let i = 1; i < n; i++) {
    const xx = -hw + (2 * hw) * i / n;
    line(ctx, ...P(xx, -hh, 1), ...P(xx, hh, 1), i % 3 === 0 ? COL.amberHot : col, i % 3 === 0 ? 0.42 : 0.25, 1);
  }
  for (let i = 1; i < 4; i++) {
    const yy = -hh + 2 * hh * i / 4;
    line(ctx, ...P(-hw, yy, 1), ...P(hw, yy, 1), col, 0.18, 1);
  }
  // corner brackets + status
  mono(ctx, 'LOCK 01 / 02', f[0][0] + 8, f[0][1] - 12, { size: 9.5, color: RED.hot, alpha: 0.78, tracking: 1.8 });
  mono(ctx, 'EXIT: SEALED', f[2][0] - 8, f[2][1] + 22, { size: 9.5, color: RED.main, alpha: 0.72, align: 'right', tracking: 1.8 });
  ctx.restore();
}

// ---------------------------------------------------------------------------
// main draw
// ---------------------------------------------------------------------------
export function drawStim(ctx, t) {
  const outA = 1 - easeInCubic(clamp((t - (T1 - 0.24)) / 0.22));
  ctx.save(); ctx.globalAlpha = outA;
  base(ctx, t, { grid: 0.42, warm: t >= CUE.stim ? 0.55 : 0.1 });

  overline(ctx, 'AFTER / 08', 'STIMULATION FIELD', smooth(clamp((t - 60.12) / 0.3)), t >= CUE.exeHappy ? COL.amber : COL.green, 'REWARD / AFFECT / CNT 01');

  // --- emblem (behind text) ---
  const burst = t >= CUE.stim ? clamp((t - CUE.stim) / 0.55) * (1 - 0.0) : 0;
  const beat = clamp(pulseAt(t, 0.14, ['kick'], 0.8));
  const exRed = t >= CUE.exeHappy ? 0.2 + 0.2 * Math.exp(-(t - CUE.exeHappy) / 0.3) : 0;
  const cageOn = t >= CUE.trapped;
  // during the trapped section the orbit/dial recede while the cage comes forward
  const recede = cageOn ? smooth(clamp((t - CUE.trapped) / 1.1)) : 0;
  drawEmblem(ctx, t, {
    cx: 960, cy: 436, scale: 1 + 0.025 * burst, alpha: 1,
    orbitA: 1 - 0.6 * recede, dialA: 1 - 0.82 * recede,
    burst, amber: t >= CUE.stim ? 1 : 0, red: exRed, beat, pulse: burst,
  });

  // --- overline / section microcopy for the handoff ---
  if (t < 60.42) {
    const a = 1 - smooth(clamp((t - 60.2) / 0.22));
    if (a > 0.001) {
      ctx.save(); ctx.globalAlpha *= a;
      // match the "awaiting execution" note of the previous frame in the same place
      ctx.restore();
    }
  }

  // --- first line: handoff at 60.000, then the lyric column takes over ---
  if (t < 60.62) drawHandoff(ctx, t);

  // lyric groups (after the central handoff)
  lyricBacking(ctx, smooth(clamp((t - 60.28) / 0.3)) * (1 - smooth(clamp((t - (T1 - 0.32)) / 0.25))), 262, 552, 900);
  {
    const g1 = [findLine('If I can', 60.2), findLine('give you all the', 60.5)];
    const o1 = CUE.stim + 0.25;
    drawLyric(ctx, t, g1[0], { x: 148, y: 318, size: 84, out: o1, hideBefore: 60.3, keywordColor: COL.amberHot });
    drawLyric(ctx, t, g1[1], { x: 148, y: 400, size: 68, out: o1, keywordColor: COL.amberHot, colors: { 0: COL.amberHot, 1: COL.white, 2: COL.white, 3: COL.amberHot } });
  }
  {
    const g2 = [findLine('Then I can', 62.6), linesWith('be your only', 62.6)[0] || findLine('Then I can be your only', 62.6)];
    const o2 = CUE.satisfaction + 0.18;
    drawLyric(ctx, t, g2[0], { x: 148, y: 318, size: 84, out: o2, keywordColor: COL.amberHot });
    drawLyric(ctx, t, g2[1], { x: 148, y: 400, size: 68, maxW: 640, out: o2, keywordColor: COL.amberHot, colors: { 0: COL.amberHot, 1: COL.amberHot, 2: COL.white, 3: COL.white, 4: COL.white, 5: COL.white } });
  }
  {
    const g3 = [findLine('make you happy'), findLine('I will run the')];
    const o3 = CUE.exeHappy + 0.16;
    drawLyric(ctx, t, g3[0], { x: 148, y: 318, size: 78, maxW: 640, out: o3, keywordColor: COL.amberHot, colors: { 0: COL.greenHot, 1: COL.greenHot, 2: COL.amberHot, 3: COL.amberHot, 4: COL.amberHot, 5: COL.amberHot } });
    drawLyric(ctx, t, g3[1], { x: 148, y: 400, size: 76, out: o3, keywordColor: RED.main, colors: { 1: COL.white, 2: COL.white, 3: RED.hot } });
    // small happy/affect note under the lyric column (kept above the rule)
    const na = smooth(clamp((t - (CUE.happy + 0.9)) / 0.4)) * (1 - smooth(clamp((t - CUE.trapped + 0.12) / 0.2)));
    if (na > 0.001) {
      ctx.save(); ctx.globalAlpha *= na;
      mono(ctx, 'AFFECT TEST  /  HAPPY = TRUE', 150, 486, { size: 11, color: COL.amber, alpha: 0.8, tracking: 2.2, weight: 500 });
      line(ctx, 150, 500, 150 + 320 * na, 500, COL.amber, 0.4, 1);
      text(ctx, 'the shortest route to execution.', 150, 534, { family: FONT.serif, style: 'italic', size: 21, color: COL.whiteDim, alpha: 0.6, tracking: 0.2 });
      ctx.restore();
    }
  }
  {
    const g4 = [findLine('Though we are trapped', 70.0), findLine('strange strange', 70.0)];
    const o4 = CUE.sim2 + 0.2;
    drawLyric(ctx, t, g4[0], { x: 148, y: 318, size: 76, out: o4, keywordColor: COL.white, colors: { 0: COL.greenHot, 1: COL.white, 2: COL.white, 3: RED.hot } });
    drawLyric(ctx, t, g4[1], { x: 148, y: 398, size: 70, out: o4, keywordColor: COL.white, colors: { 0: COL.white, 1: COL.white, 2: COL.greenHot, 3: COL.greenHot } });
  }

  // --- right-hand panel ---
  if (t >= CUE.stim && t < CUE.happy + 0.02) drawRewardPanel(ctx, t);
  if (t >= CUE.happy + 0.04 && t < CUE.trapped + 0.12) drawAffectPanel(ctx, t);
  if (t >= CUE.trapped + 0.06) drawCagePanel(ctx, t);

  // --- cage in front of the emblem, behind text ---
  if (t >= CUE.trapped - 0.04) {
    // dim the emblem slightly once trapped
    ctx.save(); ctx.globalAlpha = 1; drawCage(ctx, t, 1); ctx.restore();
  }

  // --- big output keywords ---
  bandKeyword(ctx, t, {
    str: 'STIMULATIONS', start: CUE.stim, out: CUE.satisfaction - 0.26, maxSize: 214, maxW: 1600,
    label: 'OUTPUT 09 / STIMULATIONS', index: 'IF I CAN  ×2  /  ALL THAT YOU NEED', tracking: 6,
    color: COL.amberHot, accent: COL.amber, labelColor: COL.amber,
  });
  bandKeyword(ctx, t, {
    str: 'SATISFACTION', start: CUE.satisfaction, out: CUE.happy - 0.2, maxSize: 238, maxW: 1600,
    label: 'OUTPUT 10 / SATISFACTION', index: 'SET SATISFACTION = 100.000%', tracking: 6,
    color: COL.white, accent: COL.amber, labelColor: COL.amber,
  });
  bandKeyword(ctx, t, {
    str: 'EXECUTION', start: CUE.exeHappy, out: CUE.trapped - 0.16, maxSize: 244, maxW: 1600,
    label: 'OUTPUT 11 / EXECUTION', index: 'me.requestExecution(world)  →  QUEUED', tracking: 9,
    color: RED.hot, accent: RED.main, labelColor: RED.main, indexColor: RED.hot,
  });
  bandKeyword(ctx, t, {
    str: 'SIMULATION', start: CUE.sim2, out: T1 - 0.12, maxSize: 232, maxW: 1600,
    label: 'OUTPUT 12 / SIMULATION', index: 'STRANGE ×2  /  CONTAINMENT CLOSED', tracking: 6,
    color: COL.white, accent: RED.main, labelColor: RED.main,
  });

  ctx.restore();
}

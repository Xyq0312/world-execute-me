// ACT V — TIME TRAVEL / UNION / SO DEEPLY / IF I CAN (51.32 – 60.00 s)
import {
  W, H, COL, TAU, PI, clamp, lerp, remap, smooth, easeInCubic, easeOutCubic, easeOutQuart, easeOutQuint,
  easeInOutCubic, easeInOutQuint, easeOutExpo, easeOutBack, win, fadeIn, fadeOut, rgba, mixHex,
  FONT, text, mono, sans, wordsLine, displayWord, displayWordWidth, fitSize, line, polyline, dot, ring, cross, cornerBrackets,
  arrowHead, readout, ruler, measureText, setFont, setTracking, hash1, noise1,
} from './lib.js';
import { CUE, SECTION, pulseAt, energyAt, ACCENTS_SORTED, DURATION } from './timeline.js';

let VIG = null, DOTS = null;
export function initUnion(vignette, dots) { VIG = vignette; DOTS = dots; }

function base(ctx, t, grid = 0.5, warm = 0) {
  ctx.save();
  if (VIG) ctx.drawImage(VIG, 0, 0); else { ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, W, H); }
  if (DOTS) { ctx.save(); ctx.globalAlpha = grid; ctx.drawImage(DOTS, 0, 0); ctx.restore(); }
  ctx.restore();
}

function overline(ctx, code, label, alpha, color = COL.green) {
  if (alpha <= 0) return;
  const x = 150, y = 202;
  ctx.save(); ctx.globalAlpha = alpha;
  dot(ctx, x + 4, y - 4, 3, color, 0.95);
  ctx.save(); ctx.strokeStyle = rgba(color, 0.32); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + 4, y - 4, 7.5, 0, TAU); ctx.stroke(); ctx.restore();
  mono(ctx, code, x + 20, y, { size: 12, color, weight: 500, tracking: 2.6 });
  const cw = measureText(ctx, code, { family: FONT.mono, size: 12, weight: 500, tracking: 2.6 }).width;
  line(ctx, x + 20 + cw + 14, y - 4, x + 20 + cw + 44, y - 4, color, 0.6, 1);
  mono(ctx, label, x + 20 + cw + 58, y, { size: 11.5, color: COL.whiteDim, alpha: 0.78, tracking: 2.2 });
  mono(ctx, 'ME + YOU', 1774, y, { size: 10.5, color: COL.whiteDim, alpha: 0.46, align: 'right', tracking: 2.0 });
  ctx.restore();
}

function softGlow(ctx, x, y, r, col = COL.green, a = 0.22) {
  const g = ctx.createRadialGradient(x, y, 4, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.45, rgba(col, a * 0.45)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

/* ============================================================
   TIME RING — "Oh we can travel / To A.D. to B.C."
   ============================================================ */
const TIME_LABELS = [
  'A.D. 2026', 'A.D. 1800', 'A.D. 1400', 'A.D. 1000', 'A.D. 617', 'A.D. 300',
  '0000', 'B.C. 369', 'B.C. 1000', 'B.C. 1800', 'B.C. 2600', 'B.C. 3691',
];

function drawTravel(ctx, t) {
  const tT = CUE.travel.t, tADBC = CUE.adbc.t, tAD = CUE.ad.t, tBC = CUE.bc.t, tU = CUE.unite.t;
  const beat = clamp(pulseAt(t, 0.15, ['kick', 'snare', 'hat'], 0.8));
  const cx = 1236, cy = 486, R = 252;
  const inA = smooth(clamp((t - (tT - 0.06)) / 0.4));
  const textFade = 1 - smooth(clamp((t - (tU - 0.22)) / 0.2));
  const adFlash = Math.exp(-Math.pow((t - tAD) / 0.07, 2));
  const bcFlash = Math.exp(-Math.pow((t - tBC) / 0.07, 2));
  const flash = Math.max(adFlash, bcFlash);
  const since = t - tT;

  ctx.save(); ctx.globalAlpha = inA;
  // atmosphere
  softGlow(ctx, cx, cy, 520, COL.blue, 0.13 + 0.07 * flash + 0.03 * beat);
  // orbit ring system
  ctx.save(); ctx.translate(cx, cy);
  const rot = -since * 0.26;
  ring(ctx, 0, 0, R, COL.blue, 0.7 + 0.2 * flash, 2.0);
  ring(ctx, 0, 0, R + 8, COL.blue, 0.2 + 0.2 * flash, 6);
  ring(ctx, 0, 0, R + 62, COL.blueDim, 0.48, 1, 0, TAU, [3, 10]);
  ring(ctx, 0, 0, R - 38, COL.green, 0.28, 1, rot * 0.6, rot * 0.6 + 4.4);
  ring(ctx, 0, 0, R - 60, COL.whiteDim, 0.16, 1);
  for (let i = 0; i < 96; i++) {
    const a = -PI / 2 + i / 96 * TAU + rot * 0.2;
    const big = i % 8 === 0, mid = i % 4 === 0;
    const r1 = R - (big ? 14 : mid ? 8 : 4), r2 = R;
    line(ctx, Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a) * r2, Math.sin(a) * r2, COL.blue, big ? 0.86 : mid ? 0.56 : 0.3, big ? 1.8 : 1);
  }
  // year labels every 30°, fixed on the ring
  for (let i = 0; i < 12; i++) {
    const a = -PI / 2 + i / 12 * TAU;
    const rr = R + 38;
    const tx = Math.cos(a) * rr, ty = Math.sin(a) * rr;
    const active = (i === 4 && t >= tAD && t < tBC) || (i === 11 && t >= tBC);
    if (active) {
      ctx.save(); ctx.translate(tx, ty); ctx.rotate(a + PI / 2); dot(ctx, 0, 0, 28, COL.blue, 0.16); ctx.restore();
    }
    mono(ctx, TIME_LABELS[i], tx, ty + 3, { size: active ? 10.5 : 9.5, color: active ? COL.white : (i >= 6 ? COL.blue : COL.blue), alpha: active ? 0.98 : 0.7, align: 'center', tracking: 1.5 });
  }
  // hour / minute hands (ghost hands of the world clock)
  for (let k = 0; k < 3; k++) {
    const a = rot * (1.4 + k * 0.9) + k * 2.1;
    line(ctx, Math.cos(a) * 40, Math.sin(a) * 40, Math.cos(a) * (R - 68), Math.sin(a) * (R - 68), k === 0 ? COL.green : COL.blue, 0.26, 1.2);
    dot(ctx, Math.cos(a) * (R - 68), Math.sin(a) * (R - 68), 2.6, k === 0 ? COL.green : COL.blue, 0.8);
  }
  // markers orbit on the ring
  const aM = -PI / 2 + since * 1.05 + 0.4;
  const aY = aM + 2.18;
  const mk = (a, col, square, lbl, off) => {
    for (let k = 1; k <= 40; k++) {
      const a0 = a - k * 0.036, a1 = a - (k - 1) * 0.036;
      line(ctx, Math.cos(a0) * R, Math.sin(a0) * R, Math.cos(a1) * R, Math.sin(a1) * R, col, 0.68 * (1 - k / 41) ** 1.5, 2.4);
    }
    const x = Math.cos(a) * R, y = Math.sin(a) * R;
    dot(ctx, x, y, 17, col, 0.15);
    if (square) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(PI / 4 + t * 0.3); ctx.fillStyle = rgba(COL.blueHot, 0.98); ctx.fillRect(-5.5, -5.5, 11, 11); ctx.strokeStyle = rgba(COL.blue, 0.9); ctx.lineWidth = 1.2; ctx.strokeRect(-8.5, -8.5, 17, 17); ctx.restore();
    } else {
      dot(ctx, x, y, 6, COL.greenHot, 0.98); ring(ctx, x, y, 12 + 3 * beat, COL.green, 0.65, 1.4);
    }
    const lx = x + off[0], ly = y + off[1];
    line(ctx, x + Math.sign(off[0]) * 8, y + Math.sign(off[1]) * 6, lx - Math.sign(off[0]) * 6, ly - Math.sign(off[1]) * 0, col, 0.45, 1);
    mono(ctx, lbl, lx, ly, { size: 11.5, color: square ? COL.blueHot : COL.greenHot, alpha: 0.96, weight: 500, tracking: 2.2, align: off[0] < 0 ? 'right' : 'left' });
  };
  mk(aM, COL.green, false, 'ME', [26, -18]);
  mk(aY, COL.blue, true, 'YOU', [-28, 24]);

  // centre: year counter then A.D. / B.C.
  const adP = t >= tAD;
  const bcP = t >= tBC;
  const adOut = bcP ? 1 - easeInCubic(clamp((t - (tBC - 0.22)) / 0.18)) : 1;
  const bcOut = 1 - easeInCubic(clamp((t - (tU - 0.14)) / 0.24));
  // tiny top label
  mono(ctx, adP ? (bcP ? 'DESTINATION / B.C.' : 'DESTINATION / A.D.') : 'DESTINATION / A.D.', 0, -76, { size: 10.5, color: COL.blue, alpha: 0.82, align: 'center', tracking: 2.6 });
  line(ctx, -72, -66, 72, -66, COL.blue, 0.5, 1);
  if (!adP) {
    // spinning year counter
    const yr = Math.round(lerp(2026, 617, clamp((t - (tT + 0.25)) / Math.max(0.5, tAD - tT - 0.25))));
    const s = String(yr).padStart(4, '0');
    text(ctx, s, 0, 44, { family: FONT.mono, size: 104, weight: 300, color: COL.white, alpha: 0.97, align: 'center', tracking: 2 });
    mono(ctx, 'A.D.', 0, 82, { size: 13, color: COL.blue, alpha: 0.88, align: 'center', tracking: 3.2 });
    mono(ctx, 'YEAR', 0, 108, { size: 9, color: COL.whiteDim, alpha: 0.45, align: 'center', tracking: 2.2 });
  }
  if (adP) {
    ctx.save(); ctx.globalAlpha *= adOut * bcOut;
    displayWord(ctx, 'A.D.', 0, 56, t, tAD, { family: FONT.display, size: 168, weight: 500, tracking: 4, color: COL.white, align: 'center', rise: 26, scale: 0.93, stagger: 0.035, dur: 0.32 });
    ctx.restore();
    mono(ctx, '0617', 0, 100, { size: 16, color: COL.blueHot, alpha: 0.88 * adOut * bcOut, align: 'center', tracking: 3.6, weight: 500 });
  }
  if (bcP) {
    displayWord(ctx, 'B.C.', 0, 56, t, tBC, { family: FONT.display, size: 168, weight: 500, tracking: 4, color: COL.white, align: 'center', rise: 26, scale: 0.93, stagger: 0.035, dur: 0.32, tOut: tU - 0.16, outDur: 0.22 });
    mono(ctx, '3691', 0, 100, { size: 16, color: COL.blueHot, alpha: 0.88 * bcOut, align: 'center', tracking: 3.6, weight: 500 });
  }
  // sweep hand
  const ha = -PI / 2 + since * 2.4;
  dot(ctx, Math.cos(ha) * R, Math.sin(ha) * R, 3.4, COL.white, 0.9);
  // flash ring at AD/BC
  if (flash > 0.01) ring(ctx, 0, 0, R + 22 + (1 - flash) * 40, COL.blueHot, 0.5 * flash, 1.6);
  ctx.restore();

  // left lyrics
  const textA = textFade * smooth(clamp((t - (tT - 0.04)) / 0.22));
  if (textA > 0.001) {
    ctx.save(); ctx.globalAlpha = textA;
    wordsLine(ctx, [
      { s: 'Oh', t: tT, c: COL.white }, { s: 'we', t: CUE.trWe, c: COL.white }, { s: 'can', t: CUE.trCan, c: COL.white }, { s: 'travel', t: CUE.trTravel, c: COL.blueHot },
    ], 148, 322, t, { size: 114, style: 'italic', tracking: 0.2, rise: 20, dur: 0.26, stagger: 0.02 });
    if (t >= tADBC - 0.04) {
      wordsLine(ctx, [
        { s: 'To', t: tADBC, c: COL.white },
        { s: 'A.D.', t: tAD, c: COL.blueHot },
        { s: 'to', t: CUE.adTo, c: COL.white },
        { s: 'B.C.', t: tBC, c: COL.blueHot },
      ], 148, 426, t, { size: 106, style: 'italic', tracking: 0.2, rise: 19, dur: 0.26, stagger: 0.02 });
      line(ctx, 150, 456, 150 + 148 * easeOutCubic(clamp((t - tBC) / 0.4)), 456, COL.blue, 0.62, 1.4);
    }
    // left readouts
    const ra = smooth(clamp((t - (tT + 0.55)) / 0.4));
    if (ra > 0.001) {
      ctx.save(); ctx.globalAlpha *= ra;
      const yrNow = Math.round(lerp(2026, 617, clamp((t - (tT + 0.25)) / Math.max(0.5, tAD - tT - 0.25))));
      line(ctx, 150, 594, 470, 594, COL.blueDim, 0.55, 1);
      readout(ctx, 'ERA', t >= tBC ? 'B.C.' : 'A.D.', 150, 628, { size: 12.5, color: COL.blue, valueColor: COL.white });
      readout(ctx, 'YEAR', t >= tBC ? '3691' : t >= tAD ? '0617' : String(yrNow).padStart(4, '0'), 150, 660, { size: 12.5, color: COL.blue, valueColor: COL.white });
      readout(ctx, 'BODIES', '02 / ORBITING', 150, 692, { size: 12.5, color: COL.green, valueColor: COL.whiteDim });
      mono(ctx, 'TIME RING / TWO BODIES, ONE DIRECTION', 150, 730, { size: 9.5, color: COL.whiteDim, alpha: 0.46, tracking: 2.0 });
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}

/* ============================================================
   UNION — "And we can unite"
   ============================================================ */
function drawUnite(ctx, t) {
  const tU = CUE.unite.t, tW = CUE.uniteWord.t, tD = CUE.deeply1.t;
  const beat = clamp(pulseAt(t, 0.15, ['kick', 'snare', 'hat'], 0.8));
  const cx = 1224, cy = 498;
  const since = t - tU;
  const conv = smooth(clamp((t - (tU + 0.15)) / Math.max(0.3, tW - tU - 0.1)));
  const settle = smooth(clamp((t - tW) / 0.5));
  const flash = Math.exp(-Math.pow((t - tW) / 0.085, 2));
  const inA = smooth(clamp((t - (tU - 0.06)) / 0.32));
  ctx.save(); ctx.globalAlpha = inA;
  softGlow(ctx, cx, cy, 560, mixHex(COL.green, COL.blue, 0.5), 0.13 + 0.1 * settle + 0.05 * beat);

  // outer metrology arcs
  ctx.save(); ctx.translate(cx, cy);
  ring(ctx, 0, 0, 372, COL.greenDim, 0.45, 1, since * 0.16, since * 0.16 + 4.6);
  ring(ctx, 0, 0, 398, COL.blueDim, 0.36, 1, -since * 0.12, -since * 0.12 + 5.2, [3, 11]);
  ring(ctx, 0, 0, 326, COL.green, 0.3, 1.2);
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * TAU + since * 0.05;
    const big = i % 6 === 0;
    line(ctx, Math.cos(a) * 340, Math.sin(a) * 340, Math.cos(a) * (340 + (big ? 20 : 9)), Math.sin(a) * (340 + (big ? 20 : 9)), COL.green, big ? 0.56 : 0.26, big ? 1.4 : 1);
  }
  // the two approaching rings
  const off = lerp(132, 54, conv);
  const rr = lerp(214, 180, conv) + 14 * Math.sin(PI * conv);
  // glow disc for union
  if (conv > 0.35) softGlow(ctx, 0, 0, 250, COL.white, 0.12 * conv);
  ring(ctx, -off, 0, rr, COL.green, 0.92, 2.6);
  ring(ctx, -off, 0, rr + 9, COL.green, 0.2, 6);
  ring(ctx, off, 0, rr, COL.blue, 0.92, 2.6);
  ring(ctx, off, 0, rr + 9, COL.blue, 0.2, 6);
  // rim tick lights
  for (let k = 0; k < 36; k++) {
    const a = k / 36 * TAU + since * 0.22;
    const lit = (k + Math.floor(since * 9)) % 4 === 0;
    if (!lit) continue;
    dot(ctx, -off + Math.cos(a) * (rr + 17), Math.sin(a) * (rr + 17), 2.2, COL.green, 0.8);
    dot(ctx, off + Math.cos(a + 0.3) * (rr + 17), Math.sin(a + 0.3) * (rr + 17), 2.2, COL.blue, 0.8);
  }
  // lens highlight
  if (conv > 0.55) {
    const la = smooth(clamp((conv - 0.55) / 0.35));
    ctx.save(); ctx.globalAlpha *= la;
    const lensG = ctx.createRadialGradient(0, 0, 2, 0, 0, rr * 0.8);
    lensG.addColorStop(0, rgba(COL.white, 0.2 + 0.2 * settle)); lensG.addColorStop(0.5, rgba(COL.white, 0.05)); lensG.addColorStop(1, rgba(COL.white, 0));
    ctx.fillStyle = lensG; ctx.beginPath(); ctx.ellipse(0, 0, rr * 0.66, rr * 0.9, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(COL.white, 0.34 * la); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, rr * 0.66, rr * 0.9, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  // spiralling markers
  const orbit = (sign, col, square, phase, lbl, offL) => {
    const a = phase + sign * conv * 2.0 + since * 0.4;
    const rad = lerp(316, 58, conv) + 16 * Math.sin(since * 1.7 + phase);
    for (let k = 1; k <= 44; k++) {
      const a0 = a - sign * (k / 44) * 1.55, a1 = a - sign * ((k - 1) / 44) * 1.55;
      const r0 = lerp(316, 58, conv) + 16 * Math.sin(since * 1.7 + phase - (k / 44) * 1.55);
      const r1 = lerp(316, 58, conv) + 16 * Math.sin(since * 1.7 + phase - ((k - 1) / 44) * 1.55);
      line(ctx, Math.cos(a0) * r0, Math.sin(a0) * r0, Math.cos(a1) * r1, Math.sin(a1) * r1, col, 0.7 * (1 - k / 45) ** 1.5, 2.4);
    }
    const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
    dot(ctx, x, y, 17, col, 0.17);
    if (square) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(PI / 4 + since * 0.6); ctx.fillStyle = rgba(COL.blueHot, 0.98); ctx.fillRect(-5.5, -5.5, 11, 11); ctx.restore();
    } else {
      dot(ctx, x, y, 6, COL.greenHot, 0.98); ring(ctx, x, y, 12 + 3 * beat, COL.green, 0.68, 1.4);
    }
    if (conv < 0.82) {
      const la = 1 - smooth(clamp((conv - 0.55) / 0.27));
      mono(ctx, lbl, x + offL[0], y + offL[1], { size: 11.5, color: square ? COL.blueHot : COL.greenHot, alpha: la * 0.96, weight: 500, tracking: 2.2, align: offL[0] < 0 ? 'right' : 'left' });
    }
  };
  orbit(1, COL.green, false, -0.8, 'ME', [28, -20]);
  orbit(-1, COL.blue, true, 2.35, 'YOU', [-30, 24]);
  // core
  const coreR = 10 + 18 * settle + 4 * beat;
  ring(ctx, 0, 0, coreR + 16, COL.white, 0.42 + 0.3 * settle, 1.4);
  ring(ctx, 0, 0, coreR + 34 + 8 * beat, COL.greenHot, 0.2 + 0.2 * settle, 1);
  ring(ctx, 0, 0, coreR + 58, COL.blueHot, 0.18 + 0.14 * settle, 1);
  cross(ctx, 0, 0, 72 + 18 * settle, COL.whiteDim, 0.3, 1);
  dot(ctx, 0, 0, coreR * 0.42, COL.white, 0.98);
  dot(ctx, 0, 0, coreR * 1.6, COL.white, 0.1);
  // burst
  if (t > tW - 0.02) {
    const q = clamp((t - (tW - 0.02)) / 0.6);
    for (let k = 0; k < 3; k++) {
      const qq = clamp((q - k * 0.12) / 0.72);
      if (qq > 0 && qq < 1) ring(ctx, 0, 0, 70 + 480 * easeOutCubic(qq), k === 0 ? COL.white : k === 1 ? COL.greenHot : COL.blueHot, 0.36 * (1 - qq), 1.8);
    }
  }
  ctx.restore();

  // left lyric
  const textFade = 1 - smooth(clamp((t - (tD - 0.2)) / 0.2));
  if (textFade > 0.001) {
    ctx.save(); ctx.globalAlpha = textFade;
    wordsLine(ctx, [
      { s: 'And', t: tU, c: COL.white },
      { s: 'we', t: CUE.uWe, c: COL.white },
      { s: 'can', t: CUE.uCan, c: COL.white },
      { s: 'unite', t: tW, c: COL.greenHot },
    ], 148, 344, t, { size: 118, style: 'italic', tracking: 0.2, rise: 22, dur: 0.28, stagger: 0.02 });
    line(ctx, 150, 378, 150 + 140 * easeOutCubic(clamp((t - tW) / 0.45)), 378, COL.green, 0.62, 1.4);
    // readouts
    const ra = smooth(clamp((t - (tU + 0.25)) / 0.4));
    if (ra > 0.001) {
      ctx.save(); ctx.globalAlpha *= ra;
      line(ctx, 150, 500, 460, 500, COL.greenDim, 0.55, 1);
      readout(ctx, 'DISTANCE', `${(lerp(632, 0, conv)).toFixed(3)}`, 150, 536, { size: 12.5, color: COL.green, valueColor: COL.white });
      readout(ctx, 'ORBITS', conv > 0.97 ? 'COINCIDENT' : conv > 0.6 ? 'INTERSECTING' : 'APPROACHING', 150, 568, { size: 12.5, color: COL.green, valueColor: conv > 0.97 ? COL.greenHot : COL.whiteDim });
      readout(ctx, 'BODIES', conv > 0.97 ? '01 / UNITED' : '02 / IN ORBIT', 150, 600, { size: 12.5, color: conv > 0.97 ? COL.white : COL.blue, valueColor: COL.white });
      mono(ctx, 'DISTANCE  →  0', 150, 656, { size: 15, color: COL.whiteDim, alpha: 0.55, tracking: 0.3, family: FONT.serif, style: 'italic' });
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}

/* ============================================================
   SO DEEPLY — tunnel / double helix
   ============================================================ */
function drawDeep(ctx, t) {
  const d1 = CUE.deeply1.t, d2 = CUE.deeply2.t, tEnd = CUE.deepEnd, tFinal = CUE.final;
  const d2Word = CUE.d2Deeply;
  const beat = clamp(pulseAt(t, 0.15, ['kick', 'snare', 'hat'], 0.8));
  const cx = 1250, cy = 500;
  const inA = smooth(clamp((t - (d1 - 0.12)) / 0.38));
  const since = t - d1;
  const prog = clamp((t - (d1 - 0.05)) / Math.max(0.4, tEnd - d1 + 0.05));
  // depth pushes on each "deeply"
  const bump1 = Math.exp(-Math.max(0, t - d1) / 0.28) * (t >= d1 ? 1 : 0);
  const bump2 = Math.exp(-Math.max(0, t - d2Word) / 0.3) * (t >= d2Word ? 1 : 0);
  const push = Math.pow(prog, 1.2) + 0.16 * bump1 + 0.30 * bump2;
  const z0 = 1.36 - 0.58 * smooth(clamp(push));
  ctx.save(); ctx.globalAlpha = inA;

  softGlow(ctx, cx, cy, 610, COL.blue, 0.11 + 0.06 * bump2 + 0.03 * beat);
  softGlow(ctx, cx, cy, 250, COL.white, 0.16 + 0.1 * bump2 + 0.05 * beat);

  // radial speed lines
  ctx.save(); ctx.translate(cx, cy);
  for (let i = 0; i < 64; i++) {
    const a = i / 64 * TAU + since * 0.04;
    const inR = 300 + (i % 7) * 22 + 50 * bump2, outR = 520 + (i % 3) * 26;
    line(ctx, Math.cos(a) * inR, Math.sin(a) * inR * 0.9, Math.cos(a) * outR, Math.sin(a) * outR * 0.9, i % 5 === 0 ? COL.blue : COL.greenDim, 0.22 + 0.1 * beat, 1);
  }
  ctx.restore();

  ctx.save(); ctx.translate(cx, cy);
  // tunnel rings
  const NR = 25;
  const rings = [];
  for (let k = 0; k < NR; k++) {
    const z = z0 + k * 0.43;
    const rr = 300 / z;
    const ox = 26 * Math.sin(k * 0.47 + since * 0.75 + prog * 2.4);
    const oy = 20 * Math.cos(k * 0.38 + since * 0.62 + prog * 1.8);
    const rot = 0.18 * Math.sin(k * 0.31 + since * 0.45);
    const col = k % 5 === 0 ? COL.white : k % 2 === 0 ? COL.green : COL.blue;
    const alpha = clamp(0.12 + 0.5 * (1 - k / NR) + 0.16 * beat, 0, 0.92) * clamp((t - (d1 - 0.1)) / 0.3);
    rings.push({ z, rr, ox, oy, rot, col, k, alpha });
  }
  rings.sort((a, b) => b.z - a.z);
  for (const r of rings) {
    ctx.save();
    ctx.translate(r.ox, r.oy); ctx.rotate(r.rot);
    const start = ((r.k * 0.41 + since * (0.08 + 0.015 * (r.k % 4))) % TAU);
    const arcLen = r.k % 4 === 0 ? TAU : TAU * 0.84;
    ctx.save(); ctx.globalAlpha *= r.alpha;
    ctx.strokeStyle = rgba(r.col, 0.94); ctx.lineWidth = r.k < 4 ? 2.1 : r.k < 10 ? 1.5 : 1.1; ctx.lineCap = 'round';
    if (r.k % 6 === 0) { ctx.setLineDash([3, 8]); }
    ctx.beginPath(); ctx.ellipse(0, 0, r.rr, r.rr * 0.9, 0, start, start + arcLen); ctx.stroke();
    // tick marks on every 4th ring
    if (r.k % 4 === 0) {
      ctx.setLineDash([]);
      for (let j = 0; j < 36; j++) {
        const a = start + j / 36 * arcLen;
        const x = Math.cos(a) * r.rr, y = Math.sin(a) * r.rr * 0.9;
        const x2 = Math.cos(a) * (r.rr + (j % 6 === 0 ? 14 : 7)), y2 = Math.sin(a) * (r.rr + (j % 6 === 0 ? 14 : 7)) * 0.9;
        line(ctx, x, y, x2, y2, r.col, 0.5, 1);
      }
    }
    ctx.restore();
    ctx.restore();
  }
  // double helix ribbons
  for (let arm = 0; arm < 2; arm++) {
    const pts = [];
    const col = arm === 0 ? COL.greenHot : COL.blueHot;
    for (let j = 0; j <= 150; j++) {
      const z = z0 + 0.15 + j * 0.063;
      const rr = 300 / z;
      const ang = j * 0.37 + arm * PI + since * 1.2 + prog * 2.2;
      const bendX = 26 * Math.sin((z - z0) * 1.1 + since * 0.75 + prog * 2.4);
      const bendY = 20 * Math.cos((z - z0) * 0.9 + since * 0.62 + prog * 1.8);
      const x = bendX + Math.cos(ang) * rr * 0.96;
      const y = bendY + Math.sin(ang) * rr * 0.86;
      pts.push([x, y, z]);
    }
    // draw in chunks for depth fade
    ctx.save();
    for (let i = 1; i < pts.length; i++) {
      const z = pts[i][2];
      const a = clamp(0.12 + 0.62 * (1 - (z - z0) / 9), 0, 0.9);
      ctx.strokeStyle = rgba(col, a); ctx.lineWidth = z < z0 + 2 ? 2.8 : 1.9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
      if (i % 11 === 0) { dot(ctx, pts[i][0], pts[i][1], 4.2, col, 0.9); dot(ctx, pts[i][0], pts[i][1], 12, col, 0.16); }
    }
    ctx.restore();
  }
  // central core
  const core = 22 + 70 * bump2 + 20 * bump1 + 10 * beat;
  ring(ctx, 0, 0, core + 14, COL.white, 0.5 + 0.2 * (bump1 + bump2), 1.5);
  ring(ctx, 0, 0, core + 42, COL.greenHot, 0.3 + 0.2 * bump2, 1.2);
  ring(ctx, 0, 0, core + 74, COL.blueHot, 0.23, 1);
  dot(ctx, 0, 0, 8 + 5 * (bump1 + bump2), COL.white, 0.99);
  dot(ctx, 0, 0, 36 + 40 * bump2, COL.white, 0.1 + 0.12 * bump2);
  cross(ctx, 0, 0, 110, COL.whiteDim, 0.26, 1);
  // pulses from each deeply
  for (const [tt, s] of [[d1, 1], [d2Word, 1.25]]) {
    if (t > tt) {
      const dt = t - tt;
      for (let k = 0; k < 2; k++) {
        const q = clamp((dt - k * 0.12) / 0.9);
        if (q > 0 && q < 1) ring(ctx, 0, 0, 60 + 480 * easeOutCubic(q), k === 0 ? COL.white : COL.blueHot, 0.34 * s * (1 - q), 1.8);
      }
    }
  }
  ctx.restore();

  // left typography
  const textOut = 1 - easeInCubic(clamp((t - (tFinal - 0.09)) / 0.09));
  if (textOut > 0.001) {
    ctx.save(); ctx.globalAlpha = textOut;
    const fade1 = 1;
    // first "so deeply"
    wordsLine(ctx, [
      { s: 'so', t: CUE.d1So, c: COL.white }, { s: 'deeply', t: CUE.d1Deeply, c: COL.greenHot },
    ], 148, 372, t, { size: 154, style: 'italic', tracking: 0.4, rise: 24, dur: 0.3, stagger: 0.02, alpha: fade1 });
    line(ctx, 150, 404, 150 + 210 * easeOutCubic(clamp((t - (CUE.d1Deeply + 0.04)) / 0.5)), 404, COL.green, 0.64, 1.5);
    mono(ctx, 'DEPTH 01', 150, 434, { size: 10.5, color: COL.green, alpha: 0.82, tracking: 2.6 });
    // second "so deeply"
    if (t >= d2 - 0.04) {
      wordsLine(ctx, [
        { s: 'so', t: CUE.d2So, c: COL.white }, { s: 'deeply', t: d2Word, c: COL.blueHot },
      ], 148, 580, t, { size: 160, style: 'italic', tracking: 0.4, rise: 24, dur: 0.3, stagger: 0.02 });
      line(ctx, 150, 612, 150 + 228 * easeOutCubic(clamp((t - (d2Word + 0.04)) / 0.5)), 612, COL.blue, 0.64, 1.5);
      mono(ctx, 'DEPTH 02', 150, 642, { size: 10.5, color: COL.blue, alpha: 0.82, tracking: 2.6 });
    }
    // depth meter
    const ra = smooth(clamp((t - (d1 + 0.35)) / 0.4));
    if (ra > 0.001) {
      ctx.save(); ctx.globalAlpha *= ra;
      line(ctx, 150, 706, 520, 706, COL.greenDim, 0.55, 1);
      for (let i = 0; i <= 24; i++) line(ctx, 150 + i * 370 / 24, 701, 150 + i * 370 / 24, 711, COL.greenDim, i % 4 === 0 ? 0.8 : 0.4, 1);
      const mx = 150 + 370 * clamp(prog);
      dot(ctx, mx, 706, 4.4, COL.white, 0.98);
      line(ctx, mx, 692, mx, 718, COL.white, 0.8, 1.3);
      readout(ctx, 'DEPTH', `${(prog * 100).toFixed(1).padStart(5, '0')}%`, 150, 746, { size: 12.5, color: COL.blue, valueColor: COL.white });
      readout(ctx, 'SUBJECTS', '02 → 01', 150, 778, { size: 12.5, color: COL.green, valueColor: COL.white });
      mono(ctx, 'further than the world reaches.', 150, 822, { size: 18, color: COL.whiteDim, alpha: 0.55, family: FONT.serif, style: 'italic', tracking: 0.25 });
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
}

/* ============================================================
   FINAL STATE — "If I can" / awaiting execution
   ============================================================ */
function drawFinal(ctx, t) {
  const tF = CUE.ifICan.t;
  const beat = clamp(pulseAt(t, 0.16, ['kick', 'snare', 'synth'], 0.9));
  const lift = SECTION.lift;
  const liftQ = t >= lift ? clamp((t - lift) / 0.55) : 0;
  const liftPulse = t >= lift ? Math.exp(-Math.max(0, t - lift) / 0.22) : 0;
  base(ctx, t, 0.42);
  const cx = 960, cy = 436;
  // faint wide glow
  softGlow(ctx, cx, cy, 640, COL.green, 0.11 + 0.07 * liftPulse + 0.03 * beat);
  softGlow(ctx, cx, cy, 300, COL.white, 0.08 + 0.06 * liftPulse);

  // hairline horizon through the emblem
  line(ctx, 240, cy, 1680, cy, COL.greenDim, 0.2, 1);
  for (let i = 0; i < 12; i++) {
    line(ctx, 240 + i * 130, cy - 4, 240 + i * 130, cy + 4, COL.greenDim, 0.34, 1);
  }

  // orbit ellipse + marker pair
  ctx.save(); ctx.translate(cx, cy);
  const inP = easeOutCubic(clamp((t - (CUE.final - 0.02)) / 0.5));
  const rot = -0.2;
  const rx = 330 * (0.94 + 0.06 * inP), ry = 146 * (0.94 + 0.06 * inP);
  // micro ticks along orbit
  for (let k = 0; k < 72; k++) {
    const a = k / 72 * TAU + t * 0.045;
    const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
    const x = ex * Math.cos(rot) - ey * Math.sin(rot), y = ex * Math.sin(rot) + ey * Math.cos(rot);
    if (k % 6 === 0) dot(ctx, x, y, 2.2, COL.blue, 0.8 * inP);
  }
  ctx.save(); ctx.rotate(rot); ctx.strokeStyle = rgba(COL.blue, 0.33 * inP); ctx.lineWidth = 1.1; ctx.setLineDash([3, 10]); ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.stroke(); ctx.restore();
  // two bodies on the orbit
  const aM = -0.12 + 0.05 * Math.sin(t * 0.8), aY = aM + PI * 0.96;
  const pos = (a) => { const ex = Math.cos(a) * rx, ey = Math.sin(a) * ry; return [ex * Math.cos(rot) - ey * Math.sin(rot), ex * Math.sin(rot) + ey * Math.cos(rot)]; };
  const pm = pos(aM), py = pos(aY);
  dot(ctx, pm[0], pm[1], 6.2, COL.greenHot, 0.98 * inP); ring(ctx, pm[0], pm[1], 13 + 4 * liftPulse, COL.green, 0.62 * inP, 1.4); dot(ctx, pm[0], pm[1], 20, COL.green, 0.12 * inP);
  ctx.save(); ctx.translate(py[0], py[1]); ctx.rotate(PI / 4); ctx.fillStyle = rgba(COL.blueHot, 0.96 * inP); ctx.fillRect(-5, -5, 10, 10); ctx.restore();
  ring(ctx, py[0], py[1], 15 + 3 * liftPulse, COL.blue, 0.42 * inP, 1.1);
  mono(ctx, 'ME', pm[0] - 10, pm[1] - 24, { size: 11, color: COL.greenHot, alpha: 0.9 * inP, tracking: 2.2, weight: 500 });
  mono(ctx, 'YOU', py[0] + 12, py[1] + 30, { size: 11, color: COL.blueHot, alpha: 0.9 * inP, tracking: 2.2, weight: 500 });

  // outer dial
  const R = 226;
  ctx.save(); ctx.globalAlpha = inP;
  ring(ctx, 0, 0, R, COL.green, 0.56, 1.6);
  ring(ctx, 0, 0, R + 16, COL.greenDim, 0.58, 1, 0, TAU, [3, 9]);
  ring(ctx, 0, 0, R + 54, COL.greenDim, 0.36, 1);
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * TAU + t * 0.035;
    const big = i % 6 === 0;
    line(ctx, Math.cos(a) * R, Math.sin(a) * R, Math.cos(a) * (R + (big ? 22 : 10)), Math.sin(a) * (R + (big ? 22 : 10)), COL.green, big ? 0.72 : 0.36, big ? 1.6 : 1);
    if (i % 12 === 0) {
      mono(ctx, String(Math.round(i / 12 * 30)).padStart(3, '0'), Math.cos(a) * (R + 40), Math.sin(a) * (R + 40) + 3.5, { size: 8.5, color: COL.greenMid, alpha: 0.55, align: 'center', tracking: 1.1 });
    }
  }
  // rotating bright arcs
  ring(ctx, 0, 0, R, COL.greenHot, 0.8, 2.6, -PI / 2 + t * 0.35, -PI / 2 + t * 0.35 + 0.62);
  ring(ctx, 0, 0, R, COL.blueHot, 0.56, 2.0, PI / 2 + t * 0.35, PI / 2 + t * 0.35 + 0.4);
  ctx.restore();

  // two interlocked rings
  const or = 122, oo = 62;
  const pulseR = 1 + 0.018 * liftPulse + 0.012 * beat;
  ctx.save(); ctx.scale(pulseR, pulseR); ctx.globalAlpha = inP;
  const lensG = ctx.createRadialGradient(0, 0, 2, 0, 0, 140);
  lensG.addColorStop(0, rgba(COL.white, 0.22 + 0.16 * liftPulse)); lensG.addColorStop(0.45, rgba(COL.white, 0.06)); lensG.addColorStop(1, rgba(COL.white, 0));
  ctx.fillStyle = lensG; ctx.beginPath(); ctx.ellipse(0, 0, 44, 118, 0, 0, TAU); ctx.fill();
  // soft glow strokes
  ring(ctx, -oo, 0, or, COL.green, 0.18, 8); ring(ctx, oo, 0, or, COL.blue, 0.18, 8);
  ring(ctx, -oo, 0, or, COL.greenHot, 0.94, 2.6); ring(ctx, oo, 0, or, COL.blueHot, 0.94, 2.6);
  // small ticks on rings
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * TAU + t * 0.16;
    const r1 = or + 6, r2 = or + (k % 4 === 0 ? 16 : 11);
    dot(ctx, -oo + Math.cos(a) * r1, Math.sin(a) * r1, 1.8, COL.green, 0.72);
    dot(ctx, oo + Math.cos(a + 0.2) * r1, Math.sin(a + 0.2) * r1, 1.8, COL.blue, 0.72);
  }
  // tangent contact marks at top and bottom of lens
  for (const sy of [-1, 1]) {
    line(ctx, -oo, sy * Math.sqrt(or * or - oo * oo), oo, sy * Math.sqrt(or * or - oo * oo), COL.white, 0.32, 1.2);
    dot(ctx, 0, sy * Math.sqrt(or * or - oo * oo), 2.6, COL.white, 0.8);
  }
  // core
  ring(ctx, 0, 0, 22 + 4 * liftPulse, COL.white, 0.7, 1.5);
  ring(ctx, 0, 0, 36 + 12 * liftPulse, COL.white, 0.22 + 0.18 * liftPulse, 1);
  cross(ctx, 0, 0, 56 + 10 * liftPulse, COL.whiteDim, 0.42, 1);
  dot(ctx, 0, 0, 7.5 + 3 * liftPulse, COL.white, 1);
  dot(ctx, 0, 0, 30 + 12 * liftPulse, COL.white, 0.12);
  ctx.restore();

  // lift pulse rings
  if (t >= lift) {
    for (let k = 0; k < 3; k++) {
      const q = clamp((t - lift - k * 0.07) / 0.42);
      if (q > 0 && q < 1) ring(ctx, 0, 0, 240 + 340 * easeOutCubic(q), k === 0 ? COL.white : k === 1 ? COL.greenHot : COL.blueHot, 0.36 * (1 - q), 1.8);
    }
  }
  ctx.restore();

  // "If I" — the audio's "can" lands at 60.040, just past the 60.000 cut.
  // The line stays visibly unfinished: an open conditional with a live caret.
  const ifWords = [
    { s: 'If', t: tF, c: COL.white },
    { s: 'I', t: CUE.ifI, c: COL.greenHot },
  ];
  wordsLine(ctx, ifWords, 960, 792, t, { size: 152, style: 'italic', tracking: 0.6, align: 'center', rise: 14, dur: 0.18, stagger: 0.02 });
  // live caret after the last sounded word
  {
    setFont(ctx, { family: FONT.serif, style: 'italic', size: 152, weight: 400 }); setTracking(ctx, 0.6);
    const wIf = ctx.measureText('If').width, wI = ctx.measureText('I').width, wSp = ctx.measureText(' ').width;
    setTracking(ctx, 0);
    const totalW = wIf + wSp + wI + 1.2;
    const startX = 960 - totalW / 2;
    const shownW = t >= CUE.ifI ? (wIf + wSp + wI + 0.6) : wIf;
    const caretX = startX + shownW + 16;
    const blinkOn = ((t >= CUE.ifI ? Math.floor((t - CUE.ifI) * 3.4) : Math.floor((t - tF) * 3.4)) % 2 === 0) || (t - tF) < 0.25;
    if (t >= tF && blinkOn) {
      ctx.save(); ctx.fillStyle = rgba(COL.greenHot, 0.86); ctx.fillRect(caretX, 792 - 104, 4, 112); ctx.restore();
    }
  }
  // empty underline that waits for the missing word
  line(ctx, 868, 832, 1052, 832, COL.green, 0.36 + 0.1 * Math.sin(t * 4.2), 1.2);

  // prompt — starts typing as soon as the final state lands, armed before the drop
  const promptA = smooth(clamp((t - (CUE.final + 0.02)) / 0.24));
  if (promptA > 0.001) {
    ctx.save(); ctx.globalAlpha = promptA;
    const cmd = 'world.execute(me);';
    const size = 28;
    setFont(ctx, { family: FONT.mono, size, weight: 400, tracking: 1.2 });
    const cw = measureText(ctx, cmd, { family: FONT.mono, size, weight: 400, tracking: 1.2 }).width;
    const total = cw + 46;
    const x0 = 960 - total / 2;
    const y = 922;
    mono(ctx, '>', x0, y, { size, color: COL.greenHot, alpha: 0.95, weight: 500, tracking: 1 });
    const p = clamp((t - (CUE.final + 0.1)) / 0.42);
    ctx.save(); ctx.beginPath(); ctx.rect(x0 + 33, y - 32, cw * p + 3, 44); ctx.clip();
    mono(ctx, cmd, x0 + 36, y, { size, color: COL.white, alpha: 0.96, weight: 400, tracking: 1.2 });
    ctx.restore();
    // cursor
    const cursorOn = p < 1 || Math.floor((t - lift) * 1.6) % 2 === 0;
    if (cursorOn) {
      ctx.save(); ctx.fillStyle = rgba(COL.greenHot, 0.92); ctx.fillRect(x0 + 36 + cw + 6, y - 24, 14, 29); ctx.restore();
    }
    // side rules
    line(ctx, x0 - 40, y, x0 - 86, y, COL.greenDim, 0.55, 1);
    line(ctx, x0 + total + 14, y, x0 + total + 60, y, COL.greenDim, 0.55, 1);
    for (let i = 0; i < 4; i++) line(ctx, x0 - 86 + i * 14, y - 4, x0 - 86 + i * 14, y + 4, COL.greenDim, 0.4, 1);
    ctx.restore();
  }
  // subtle micro note bottom right of final state
  const na = smooth(clamp((t - (CUE.final + 0.35)) / 0.35));
  if (na > 0.001) {
    ctx.save(); ctx.globalAlpha = na * 0.75;
    mono(ctx, 'ONE WORLD / TWO BODIES / ONE UNFINISHED LINE', 960, 990, { size: 9.5, color: COL.whiteDim, alpha: 0.6, align: 'center', tracking: 2.4 });
    ctx.restore();
  }
}

/* ============================================================
   public draw
   ============================================================ */
export function drawUnion(ctx, t) {
  if (t >= CUE.final - 0.005) {
    drawFinal(ctx, t);
    return;
  }
  base(ctx, t, 0.46);
  const tU = CUE.unite.t, tD = CUE.deeply1.t;
  const travelA = 1 - smooth(clamp((t - (tU - 0.22)) / 0.22));
  const uniteA = smooth(clamp((t - (tU - 0.06)) / 0.28));
  const deepFade = 1 - smooth(clamp((t - (tD - 0.12)) / 0.32));
  const deepA = smooth(clamp((t - (tD - 0.1)) / 0.34));
  if (travelA > 0.001) { ctx.save(); ctx.globalAlpha = travelA; drawTravel(ctx, t); ctx.restore(); }
  if (uniteA > 0.001 && deepFade > 0.001) { ctx.save(); ctx.globalAlpha = uniteA * deepFade; drawUnite(ctx, t); ctx.restore(); }
  if (deepA > 0.001) { ctx.save(); ctx.globalAlpha = deepA; drawDeep(ctx, t); ctx.restore(); }

  // overline crossfade across the three motifs
  const ov = (code, label, a) => { if (a > 0.001) overline(ctx, code, label, a, COL.green); };
  ov('E.01', 'TIME TRAVEL / A.D. — B.C.', smooth(clamp((t - (CUE.travel.t - 0.06)) / 0.3)) * (1 - smooth(clamp((t - (tU - 0.16)) / 0.18))));
  ov('E.02', 'UNION / TWO BODIES', smooth(clamp((t - (tU - 0.08)) / 0.26)) * (1 - smooth(clamp((t - (tD - 0.16)) / 0.18))));
  ov('E.03', 'UNION / SO DEEPLY', smooth(clamp((t - (tD - 0.08)) / 0.26)) * (1 - smooth(clamp((t - (CUE.final - 0.18)) / 0.14))));
  // soft flash into the final-state cut (on the one-beat break before the drop)
  if (t > CUE.final - 0.13) {
    const q = clamp((t - (CUE.final - 0.13)) / 0.13);
    ctx.fillStyle = rgba(COL.greenHot, 0.1 * q); ctx.fillRect(0, 0, W, H);
  }
}

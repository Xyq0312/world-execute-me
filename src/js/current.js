// ACT IV — CURRENT / BLIND VISION / VERTIGO (44.52 – 51.32 s)
import {
  W, H, COL, TAU, PI, clamp, lerp, remap, smooth, easeInCubic, easeOutCubic, easeOutQuart, easeOutQuint,
  easeInOutCubic, easeInOutQuint, easeOutExpo, easeOutBack, win, fadeIn, fadeOut, rgba, mixHex,
  FONT, text, mono, sans, wordsLine, displayWord, fitSize, line, polyline, dot, ring, cross, cornerBrackets,
  arrowHead, readout, ruler, measureText, hash1, noise1,
} from './lib.js';
import { CUE, pulseAt, energyAt, ACCENTS_SORTED } from './timeline.js';

let VIG = null, DOTS = null;
export function initCurrent(vignette, dots) { VIG = vignette; DOTS = dots; }

function base(ctx, t, grid = 0.5) {
  ctx.save();
  if (VIG) ctx.drawImage(VIG, 0, 0); else { ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, W, H); }
  if (DOTS) { ctx.save(); ctx.globalAlpha = grid; ctx.drawImage(DOTS, 0, 0); ctx.restore(); }
  ctx.restore();
}

function overline(ctx, code, label, alpha, color = COL.amber) {
  if (alpha <= 0) return;
  const x = 150, y = 202;
  ctx.save(); ctx.globalAlpha = alpha;
  dot(ctx, x + 4, y - 4, 3, color, 0.95);
  ctx.save(); ctx.strokeStyle = rgba(color, 0.32); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + 4, y - 4, 7.5, 0, TAU); ctx.stroke(); ctx.restore();
  mono(ctx, code, x + 20, y, { size: 12, color, weight: 500, tracking: 2.6 });
  const cw = measureText(ctx, code, { family: FONT.mono, size: 12, weight: 500, tracking: 2.6 }).width;
  line(ctx, x + 20 + cw + 14, y - 4, x + 20 + cw + 44, y - 4, color, 0.6, 1);
  mono(ctx, label, x + 20 + cw + 58, y, { size: 11.5, color: COL.whiteDim, alpha: 0.78, tracking: 2.2 });
  mono(ctx, 'CURRENT / SELF', 1774, y, { size: 10.5, color: COL.whiteDim, alpha: 0.44, align: 'right', tracking: 1.9 });
  ctx.restore();
}

// The giant "LIMITATIONS" result lingers across the edit while the new current scene boots.
function carryLimitations(ctx, t) {
  const tStart = CUE.limitations.t;
  const outA = 1 - easeInCubic(clamp((t - (CUE.current.t - 0.02)) / 0.32));
  if (outA <= 0.001) return;
  const str = 'LIMITATIONS';
  const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking: 5 }, 1640, 248);
  const w0 = measureText(ctx, str, { family: FONT.display, weight: 500, size, tracking: 5 }).width;
  const squeeze = lerp(1.0, 0.86, easeInOutCubic(clamp((t - tStart) / 0.85)));
  ctx.save(); ctx.globalAlpha = outA;
  line(ctx, 92, 748, 1828, 748, COL.greenDim, 0.5, 1);
  line(ctx, 92, 748, 164, 748, COL.green, 0.95, 1.8);
  mono(ctx, 'OUTPUT 08 / LIMITATIONS', 150, 731, { size: 11.5, color: COL.green, alpha: 0.9, tracking: 2.2, weight: 500 });
  mono(ctx, 'x → ±∞  /  L = 0.000', 1828, 731, { size: 10.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 1.9 });
  ctx.save(); ctx.translate(960, 0); ctx.scale(squeeze, 1); ctx.translate(-960, 0);
  text(ctx, str, 960, 956, { family: FONT.display, weight: 500, size, color: COL.white, alpha: 1, align: 'center', tracking: 5 });
  ctx.restore();
  const half = (w0 * squeeze) / 2 + 20;
  for (const xx of [960 - half, 960 + half]) {
    line(ctx, xx, 776, xx, 996, COL.blue, 0.66, 1.6);
    for (let i = 0; i < 12; i++) line(ctx, xx - 5, 786 + i * 18, xx + 5, 786 + i * 18, COL.blue, 0.45, 1);
  }
  ctx.restore();
}

function drawBlindText(ctx, t) {
  const tBlind = CUE.blind.t, tVision = CUE.blindVision.t;
  const ba = smooth(clamp((t - (tBlind - 0.06)) / 0.25));
  if (ba <= 0.001) return;
  ctx.save(); ctx.globalAlpha = ba;
  const words = [
    { s: 'And', t: tBlind, c: COL.white },
    { s: 'then', t: CUE.blindThen, c: COL.white },
    { s: 'blind', t: CUE.blindWord, c: COL.white },
    { s: 'my', t: CUE.blindMy, c: COL.white },
    { s: 'vision', t: tVision, c: COL.amber },
  ];
  wordsLine(ctx, words, 148, 330, t, { size: 112, style: 'italic', tracking: 0.2, rise: 20, dur: 0.26, stagger: 0.02 });
  line(ctx, 150, 358, 150 + 132 * easeOutCubic(clamp((t - tVision) / 0.35)), 358, COL.amber, 0.6, 1.4);
  mono(ctx, 'VISION', 150, 396, { size: 10.5, color: COL.amber, alpha: 0.8, tracking: 2.4 });
  const visPct = Math.round(remap(t, tBlind + 0.2, tVision + 0.15, 100, 0));
  const vw = measureText(ctx, 'VISION', { family: FONT.mono, size: 10.5, weight: 400, tracking: 2.4 }).width;
  mono(ctx, `${String(Math.max(0, visPct)).padStart(3, '0')}%`, 150 + vw + 22, 396, { size: 10.5, color: visPct <= 0 ? COL.white : COL.amberHot, alpha: 0.92, weight: 500, tracking: 1.6 });
  // small note beside the closed slit
  const closeStart = tBlind + 0.06;
  if (t > closeStart + 0.65) {
    const aa = smooth(clamp((t - (closeStart + 0.65)) / 0.3));
    ctx.save(); ctx.globalAlpha *= aa;
    mono(ctx, 'LIGHT / OFF', 150, 928, { size: 10.5, color: COL.amber, alpha: 0.82, tracking: 2.4 });
    mono(ctx, 'SOUND / STILL', 1770, 928, { size: 10.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 2.2 });
    ctx.restore();
  }
  ctx.restore();
}

/* ============================================================
   ELECTRICAL — Switch my current / To AC to DC / blind my vision
   ============================================================ */
function drawElectrical(ctx, t) {
  base(ctx, t, 0.45);
  const tCur = CUE.current.t, tACDC = CUE.acdc.t, tAC = CUE.ac.t, tDC = CUE.dc.t, tBlind = CUE.blind.t, tVision = CUE.blindVision.t;
  const dcMix = easeOutExpo(clamp((t - tDC) / 0.16));
  const dcFlash = Math.exp(-Math.pow((t - tDC) / 0.075, 2));
  const beat = clamp(pulseAt(t, 0.15, ['kick', 'snare', 'hat'], 0.8));
  const outElec = 1 - easeInCubic(clamp((t - (tBlind - 0.08)) / 0.22));

  // top overline
  const a1 = smooth(clamp((t - (tCur - 0.06)) / 0.25)) * (1 - smooth(clamp((t - (tBlind - 0.14)) / 0.2)));
  const a2 = smooth(clamp((t - (tBlind - 0.08)) / 0.25));
  overline(ctx, 'D.01', 'CURRENT / AC — DC', a1, COL.amber);
  overline(ctx, 'D.02', 'VISION / SHUTTER', a2, COL.amber);

  ctx.save(); ctx.globalAlpha = outElec;

  // scope grid and axis
  const axisY = 750;
  const gx0 = 150, gx1 = 1770;
  for (let i = 0; i <= 24; i++) {
    const xx = gx0 + i * (gx1 - gx0) / 24;
    line(ctx, xx, 626, xx, 872, dcMix > 0.5 ? COL.blueDim : COL.amberDim, (i % 6 === 0 ? 0.32 : 0.14), 1);
  }
  for (let j = 0; j <= 4; j++) {
    const yy = 640 + j * 55;
    line(ctx, gx0, yy, gx1, yy, dcMix > 0.5 ? COL.blueDim : COL.amberDim, (j === 2 ? 0.38 : 0.16), 1);
  }
  line(ctx, gx0, axisY, gx1, axisY, dcMix > 0.5 ? COL.blue : COL.amber, 0.5, 1.2);
  ruler(ctx, gx0, 876, gx1, 876, { count: 48, major: 4, color: COL.whiteDim, alpha: 0.3, tick: 4, majorTick: 9, width: 1 });
  mono(ctx, '0.00', gx0, 900, { size: 9, color: COL.whiteDim, alpha: 0.4, tracking: 1.2 });
  mono(ctx, 'T / 2.400 s', gx1, 900, { size: 9, color: COL.whiteDim, alpha: 0.4, align: 'right', tracking: 1.2 });

  // AC wave, collapsing to DC
  const ph = (t - tCur) * 5.4;
  const amp = (86 * smooth(clamp((t - (tCur - 0.05)) / 0.55)) + 8 * beat) * (1 - dcMix);
  const waveCol = mixHex(COL.amber, COL.blueHot, dcMix);
  const pts = [];
  const span = gx1 - gx0;
  for (let i = 0; i <= 340; i++) {
    const u = i / 340;
    const x = gx0 + u * span;
    const env = 0.55 + 0.45 * Math.sin(u * PI) ** 0.4;
    const y = axisY + Math.sin(u * 20.5 - ph + 0.5) * amp * env;
    pts.push([x, y]);
  }
  // only draw up to reveal progress while starting (after the lingering LIMITATIONS title clears)
  const reveal = easeOutCubic(clamp((t - (tCur + 0.16)) / 0.58));
  const nShow = Math.max(2, Math.floor(pts.length * reveal));
  polyline(ctx, pts.slice(0, nShow), waveCol, 0.25, 9, false, null, 'round');
  polyline(ctx, pts.slice(0, nShow), waveCol, 0.96, 2.4);
  // bright travelling points on the wire
  for (let k = 0; k < 7; k++) {
    const u = ((t * 0.22 + k / 7) % 1);
    const x = gx0 + u * span;
    const env = 0.55 + 0.45 * Math.sin(u * PI) ** 0.4;
    const y = axisY + Math.sin(u * 20.5 - ph + 0.5) * amp * env;
    if (x <= gx0 + span * reveal) { dot(ctx, x, y, 3.2, mixHex(COL.amberHot, COL.blueHot, dcMix), 0.9); dot(ctx, x, y, 9, waveCol, 0.15); }
  }
  // terminals
  for (const xx of [gx0, gx1]) {
    line(ctx, xx, axisY - 20, xx, axisY + 20, waveCol, 0.7, 1.5);
    dot(ctx, xx, axisY, 3.6, waveCol, 0.95);
  }
  // DC flat-line current dots
  if (dcMix > 0.5) {
    for (let k = 0; k < 9; k++) {
      const u = ((t * 0.5 + k / 9) % 1);
      dot(ctx, gx0 + u * span, axisY, 2.4, COL.blueHot, 0.8 * (dcMix - 0.5) * 2);
    }
  }

  // giant AC / DC typesetting
  const giantOut = tBlind - 0.14;
  if (t >= tAC - 0.02) {
    const acA = smooth(clamp((t - (tAC - 0.02)) / 0.25)) * (1 - smooth(clamp((t - (giantOut)) / 0.22)));
    if (acA > 0.001) {
      ctx.save(); ctx.globalAlpha = acA * (0.94 - 0.35 * dcMix);
      displayWord(ctx, 'AC', 1110, 546, t, tAC, { family: FONT.display, size: 244, weight: 500, tracking: 8, color: COL.amber, align: 'center', rise: 26, scale: 0.94, stagger: 0.025, dur: 0.3 });
      ctx.restore();
      // bracket + tag
      ctx.save(); ctx.globalAlpha = acA * (1 - 0.5 * dcMix);
      cornerBrackets(ctx, 900, 372, 420, 212, 18, COL.amber, 0.56, 1.2);
      mono(ctx, 'ALTERNATING / + −', 904, 358, { size: 9.5, color: COL.amber, alpha: 0.82, tracking: 2.0 });
      ctx.restore();
    }
  }
  if (t >= tDC - 0.02) {
    const dcA = smooth(clamp((t - (tDC - 0.02)) / 0.22)) * (1 - smooth(clamp((t - giantOut) / 0.2)));
    if (dcA > 0.001) {
      ctx.save(); ctx.globalAlpha = dcA;
      displayWord(ctx, 'DC', 1562, 546, t, tDC, { family: FONT.display, size: 244, weight: 500, tracking: 8, color: COL.blueHot, align: 'center', rise: 26, scale: 0.94, stagger: 0.025, dur: 0.3 });
      ctx.restore();
      ctx.save(); ctx.globalAlpha = dcA;
      cornerBrackets(ctx, 1372, 372, 392, 212, 18, COL.blue, 0.56, 1.2);
      mono(ctx, 'DIRECT / −', 1376, 358, { size: 9.5, color: COL.blue, alpha: 0.82, tracking: 2.0 });
      ctx.restore();
    }
  }
  // AC → DC arrow
  if (t >= tAC - 0.05) {
    const ar = smooth(clamp((t - (tAC - 0.05)) / 0.35));
    const arCol = mixHex(COL.amber, COL.blueHot, dcMix);
    ctx.save(); ctx.globalAlpha = ar * (0.7 - 0.2 * dcMix);
    line(ctx, 1308, 474, 1308 + 70 * ar, 474, arCol, 0.8, 1.5);
    arrowHead(ctx, 1308 + 70 * ar, 474, 0, 9, arCol, 0.9);
    mono(ctx, 'SWITCH', 1308, 458, { size: 9, color: arCol, alpha: 0.8, tracking: 2.2 });
    ctx.restore();
  }

  // ---- lyrics ----
  const lyA = 1 - easeInCubic(clamp((t - (tBlind - 0.2)) / 0.18));
  if (lyA > 0) {
    ctx.save(); ctx.globalAlpha = lyA;
    const w1 = [
      { s: 'Switch', t: tCur, c: COL.white },
      { s: 'my', t: CUE.curMy, c: COL.white },
      { s: 'current', t: CUE.curWord, c: COL.amber },
    ];
    wordsLine(ctx, w1, 148, 316, t, { size: 112, style: 'italic', tracking: 0.2, rise: 20, dur: 0.26, stagger: 0.02 });
    // line 2 with keyword-aligned AC / DC
    const w2 = [
      { s: 'To', t: tACDC, c: COL.white },
      { s: 'AC', t: tAC, c: COL.amber },
      { s: 'to', t: CUE.acTo, c: COL.white },
      { s: 'DC', t: tDC, c: COL.blueHot },
    ];
    wordsLine(ctx, w2, 148, 416, t, { size: 104, style: 'italic', tracking: 0.2, rise: 19, dur: 0.26, stagger: 0.02 });
    // underlines
    line(ctx, 150, 444, 150 + 150 * easeOutCubic(clamp((t - tCur) / 0.5)), 444, COL.amber, 0.56, 1.4);
    ctx.restore();
  }
  ctx.restore();

  // ---- vision shutters (draw over the electrical scene) ----
  const closeStart = tBlind + 0.06;
  const close = easeInOutCubic(clamp((t - closeStart) / 0.98));
  if (t >= tBlind - 0.04) {
    const slit = lerp(320, 5, close); // half-height of the remaining slit
    const cy = 560;
    // top & bottom shutters with soft inner edge
    const yTop = cy - slit, yBot = cy + slit;
    let g = ctx.createLinearGradient(0, 0, 0, yTop + 40);
    g.addColorStop(0, 'rgba(2,4,3,0.99)'); g.addColorStop(0.82, 'rgba(3,6,5,0.98)'); g.addColorStop(1, 'rgba(3,6,5,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, Math.max(0, yTop + 40));
    g = ctx.createLinearGradient(0, 1080, 0, yBot - 40);
    g.addColorStop(0, 'rgba(2,4,3,0.99)'); g.addColorStop(0.82, 'rgba(3,6,5,0.98)'); g.addColorStop(1, 'rgba(3,6,5,0)');
    ctx.fillStyle = g; ctx.fillRect(0, Math.min(H, yBot - 40), W, H - Math.min(H, yBot - 40));
    // hard blind mask outside slit
    ctx.fillStyle = 'rgba(2,4,3,0.97)';
    ctx.fillRect(0, 0, W, Math.max(0, yTop));
    ctx.fillRect(0, Math.min(H, yBot), W, H - Math.min(H, yBot));
    // edge glow lines
    const edgeA = 0.8 * smooth(clamp((t - tBlind) / 0.3));
    for (const [yy, dir] of [[yTop, -1], [yBot, 1]]) {
      line(ctx, 0, yy, W, yy, COL.amber, edgeA, 1.6);
      line(ctx, 0, yy + dir * 1.5, W, yy + dir * 1.5, COL.amberHot, 0.26 * edgeA, 5);
    }
    // perforation marks on the closed edges
    for (let i = 0; i < 24; i++) {
      line(ctx, 150 + i * 70, yTop - 10, 150 + i * 70, yTop - 3, COL.amber, 0.32 * close, 1);
      line(ctx, 150 + i * 70, yBot + 3, 150 + i * 70, yBot + 10, COL.amber, 0.32 * close, 1);
    }
    // slit light
    if (close > 0.5) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 7.5);
      ctx.save();
      ctx.fillStyle = rgba(COL.amberHot, 0.03 + 0.05 * pulse);
      ctx.fillRect(0, cy - slit - 60, W, 2 * slit + 120);
      ctx.restore();
      // lens-like thin bar
      line(ctx, 528, cy, 1392, cy, COL.amberHot, 0.55 + 0.25 * pulse, 1.6);
      dot(ctx, 960, cy, 3.2, COL.white, 0.9);
    }
    // blind lyric, kept above shutters
    drawBlindText(ctx, t);
  }

  // bottom readouts for the electrical part
  const rA = (1 - smooth(clamp((t - (tBlind - 0.1)) / 0.25))) * smooth(clamp((t - (tCur + 0.3)) / 0.4));
  if (rA > 0.001) {
    ctx.save(); ctx.globalAlpha = rA;
    line(ctx, 150, 894, 1770, 894, COL.amberDim, 0.5, 1);
    readout(ctx, 'FREQUENCY', `${(50 * (1 - dcMix)).toFixed(1)} Hz`, 150, 926, { size: 12.5, color: dcMix > 0.5 ? COL.blue : COL.amber, valueColor: COL.white });
    readout(ctx, 'POLARITY', dcMix > 0.5 ? 'DIRECT / −' : 'ALTERNATING / ±', 600, 926, { size: 12.5, color: dcMix > 0.5 ? COL.blue : COL.amber, valueColor: COL.white });
    readout(ctx, 'MODE', dcMix > 0.5 ? 'D/C' : 'A/C', 1130, 926, { size: 12.5, color: dcMix > 0.5 ? COL.blue : COL.amber, valueColor: COL.white });
    mono(ctx, 'OSC.01  /  1.00×', 1770, 926, { size: 10, color: COL.whiteDim, alpha: 0.45, align: 'right', tracking: 1.8 });
    ctx.restore();
  }

  // flash on the DC switch
  if (dcFlash > 0.01) {
    ctx.fillStyle = rgba(COL.amberHot, 0.11 * dcFlash); ctx.fillRect(0, 0, W, H);
    line(ctx, 150, axisY, 1770, axisY, COL.white, 0.75 * dcFlash, 2.4);
  }
  // carry the previous result word across the cut for reading time
  carryLimitations(ctx, t);
}

/* ============================================================
   VERTIGO — So dizzy, so dizzy
   ============================================================ */
function drawVertigo(ctx, t) {
  base(ctx, t, 0.42);
  const d1 = CUE.dizzy1.t, d2 = CUE.dizzy2.t, tEnd = CUE.travel.t;
  const beat = clamp(pulseAt(t, 0.15, ['kick', 'snare', 'hat'], 0.8));
  const cx = 960, cy = 566;
  const roll = 0.115 * Math.sin((t - d1) * 1.55 - 0.4) + 0.025 * Math.sin((t - d1) * 3.1);
  const spin = (t - d1);
  const endFade = 1 - easeInCubic(clamp((t - (tEnd - 0.12)) / 0.12));

  // faint tilted grid
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(roll * 0.7);
  for (let i = -10; i <= 10; i++) {
    line(ctx, i * 110, -620, i * 110, 620, COL.greenDim, 0.14, 1);
    line(ctx, -1040, i * 110, 1040, i * 110, COL.greenDim, 0.11, 1);
  }
  ctx.restore();

  // atmospheric glow
  let g = ctx.createRadialGradient(cx, cy, 30, cx, cy, 640);
  g.addColorStop(0, `rgba(60,40,18,${0.25 + 0.1 * beat})`); g.addColorStop(0.45, 'rgba(18,24,18,0.18)'); g.addColorStop(1, 'rgba(3,6,5,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  ctx.save(); ctx.translate(cx, cy); ctx.rotate(roll);
  // concentric rings
  ring(ctx, 0, 0, 468, COL.green, 0.34, 1.2);
  ring(ctx, 0, 0, 448, COL.greenDim, 0.55, 1, 0, TAU, [2, 10]);
  ring(ctx, 0, 0, 392, COL.amber, 0.62, 1.8, spin * 0.5, spin * 0.5 + 4.2);
  ring(ctx, 0, 0, 392, COL.amberDim, 0.4, 1.2, PI + spin * 0.5, PI + spin * 0.5 + 2.9);
  ring(ctx, 0, 0, 330, COL.green, 0.36, 1.2);
  ring(ctx, 0, 0, 286, COL.blue, 0.36, 1.4, -spin * 0.72, -spin * 0.72 + 3.4);
  ring(ctx, 0, 0, 226, COL.greenDim, 0.7, 1, 0, TAU, [3, 7]);
  ring(ctx, 0, 0, 178, COL.amber, 0.42, 1.4);
  ring(ctx, 0, 0, 118, COL.green, 0.55, 1.2);
  for (let i = 0; i < 96; i++) {
    const a = i / 96 * TAU + spin * 0.11;
    const big = i % 8 === 0;
    line(ctx, Math.cos(a) * 456, Math.sin(a) * 456, Math.cos(a) * (456 + (big ? 28 : 12)), Math.sin(a) * (458 + (big ? 28 : 12)), COL.amber, big ? 0.65 : 0.3, big ? 1.6 : 1);
  }
  // rotating spokes
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU - spin * 0.26;
    line(ctx, Math.cos(a) * 186, Math.sin(a) * 186, Math.cos(a) * (i % 3 === 0 ? 220 : 204), Math.sin(a) * (i % 3 === 0 ? 220 : 204), COL.amber, i % 3 === 0 ? 0.6 : 0.3, 1);
  }
  // spirals (double helix of vertigo)
  for (let arm = 0; arm < 3; arm++) {
    const pts = [];
    const off = arm * TAU / 3 + spin * 0.34;
    for (let i = 0; i <= 120; i++) {
      const th = i / 120 * 4.2;
      const rr = 46 + th * 62;
      pts.push([Math.cos(th + off) * rr, Math.sin(th + off) * rr * 0.92]);
    }
    polyline(ctx, pts, arm === 0 ? COL.amber : arm === 1 ? COL.green : COL.blue, arm === 0 ? 0.44 : 0.26, arm === 0 ? 1.8 : 1.2);
  }
  // orbit trails — ME and YOU keep circling, slightly out of phase
  const orbit = (sign, col, square, phase, rad) => {
    const a = sign * spin * 1.05 + phase;
    const rr = rad + 34 * Math.sin(spin * 1.45 + phase);
    for (let k = 1; k <= 46; k++) {
      const a0 = a - sign * (k / 46) * 1.7, a1 = a - sign * ((k - 1) / 46) * 1.7;
      const r0 = rr + 34 * Math.sin(spin * 1.45 + phase - (k / 46) * 1.7) - 34 * Math.sin(spin * 1.45 + phase);
      const r1 = rr + 34 * Math.sin(spin * 1.45 + phase - ((k - 1) / 46) * 1.7) - 34 * Math.sin(spin * 1.45 + phase);
      line(ctx, Math.cos(a0) * r0, Math.sin(a0) * r0, Math.cos(a1) * r1, Math.sin(a1) * r1, col, 0.64 * (1 - k / 47) ** 1.6, 2.2);
    }
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    dot(ctx, x, y, 15, col, 0.16);
    if (square) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(PI / 4 + spin * 0.5); ctx.fillStyle = rgba(COL.blueHot, 0.96); ctx.fillRect(-5.5, -5.5, 11, 11); ctx.restore();
    } else {
      dot(ctx, x, y, 5.8, COL.greenHot, 0.98); ring(ctx, x, y, 11 + 3 * beat, COL.green, 0.65, 1.4);
    }
  };
  orbit(1, COL.green, false, 0.4 + spin * 0.12, 300);
  orbit(-1, COL.blue, true, 2.0 - spin * 0.1, 300);

  // centre
  ring(ctx, 0, 0, 52, COL.amber, 0.7, 1.6);
  ring(ctx, 0, 0, 63 + 7 * beat, COL.amber, 0.28 + 0.12 * beat, 1);
  ring(ctx, 0, 0, 26, COL.greenHot, 0.6, 1.2, spin * 1.4, spin * 1.4 + 3.6);
  cross(ctx, 0, 0, 76, COL.whiteDim, 0.36, 1);
  dot(ctx, 0, 0, 7.5 + 2 * beat, COL.white, 0.98);
  dot(ctx, 0, 0, 26, COL.amber, 0.14);
  ctx.restore();

  // axis arrow (large tilted horizon) for disorientation
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-roll * 1.5);
  line(ctx, -620, 0, 620, 0, COL.amber, 0.2, 1);
  line(ctx, 0, -520, 0, 520, COL.green, 0.16, 1);
  ctx.restore();

  // overline + side readouts
  overline(ctx, 'D.02', 'VERTIGO / SO DIZZY', smooth(clamp((t - (d1 - 0.12)) / 0.3)), COL.amber);
  const ra = smooth(clamp((t - (d1 + 0.15)) / 0.4));
  if (ra > 0.001) {
    ctx.save(); ctx.globalAlpha = ra;
    line(ctx, 150, 878, 500, 878, COL.amberDim, 0.56, 1);
    readout(ctx, 'VISION', '000 / OFF', 150, 912, { size: 12.5, color: COL.amber, valueColor: COL.white });
    readout(ctx, 'VESTIBULAR', `${(Math.abs(roll) * 180 / PI).toFixed(1)}° ← →`, 150, 944, { size: 12.5, color: COL.amber, valueColor: COL.white });
    mono(ctx, 'ROTATION / OSCILLATING', 150, 976, { size: 9.5, color: COL.whiteDim, alpha: 0.5, tracking: 2.0 });
    // right side
    line(ctx, 1420, 878, 1770, 878, COL.amberDim, 0.56, 1);
    mono(ctx, 'LOOP', 1770, 912, { size: 10, color: COL.amber, alpha: 0.8, align: 'right', tracking: 2.2 });
    mono(ctx, '× 02', 1770, 958, { size: 40, color: COL.white, alpha: 0.9, align: 'right', weight: 300, tracking: 1.5 });
    ctx.restore();
  }

  // So dizzy, so dizzy — two tilted voices (kept readable)
  const outA = 1 - easeInCubic(clamp((t - (tEnd - 0.11)) / 0.11));
  const drawDizzyLine = (t0, cy2, rot, xc, size, k, w1) => {
    const show = clamp((t - t0) / 0.3);
    if (show <= 0) return;
    ctx.save();
    ctx.translate(xc, cy2); ctx.rotate(rot + 0.028 * Math.sin((t - d1) * 1.4 + k * 1.7));
    // soft dark backing so the rings never fight the words
    const bg = ctx.createRadialGradient(0, -30, 20, 0, -30, 470);
    bg.addColorStop(0, `rgba(4,8,6,${0.86 * show * outA})`); bg.addColorStop(0.62, `rgba(4,8,6,${0.62 * show * outA})`); bg.addColorStop(1, 'rgba(4,8,6,0)');
    ctx.save(); ctx.scale(1, 0.56); ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, -54, 470, 0, TAU); ctx.fill(); ctx.restore();
    // double-vision ghost
    if (k === 1) {
      ctx.save(); ctx.rotate(0.028); ctx.translate(-16, 12);
      wordsLine(ctx, [
        { s: 'so', t: t0, c: COL.white }, { s: 'dizzy', t: w1, c: COL.amber },
      ], 0, 0, t, { size, style: 'italic', tracking: 0.6, align: 'center', rise: 20, dur: 0.28, color: COL.white, alpha: 0.17 * outA });
      ctx.restore();
    }
    wordsLine(ctx, [
      { s: 'so', t: t0, c: COL.white }, { s: 'dizzy', t: w1, c: COL.amberHot },
    ], 0, 0, t, { size, style: 'italic', tracking: 0.6, align: 'center', rise: 22, dur: 0.28, color: COL.white, alpha: 0.98 * outA });
    // second ghost for the second line
    if (k === 2) {
      ctx.save(); ctx.rotate(-0.035); ctx.translate(18, 8);
      wordsLine(ctx, [
        { s: 'so', t: t0, c: COL.white }, { s: 'dizzy', t: w1, c: COL.amber },
      ], 0, 0, t, { size, style: 'italic', tracking: 0.6, align: 'center', rise: 20, dur: 0.28, color: COL.white, alpha: 0.13 * outA });
      ctx.restore();
    }
    ctx.restore();
  };
  drawDizzyLine(d1, 512, -0.105, 930, 166, 1, CUE.d1Word);
  drawDizzyLine(d2, 688, 0.075, 1010, 166, 2, CUE.d2Word);

  // end transition: rings inhale
  if (t > tEnd - 0.34) {
    const q = easeInCubic(clamp((t - (tEnd - 0.34)) / 0.34));
    ctx.fillStyle = rgba(COL.amberHot, 0.08 * q); ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * TAU + q * 0.6;
      line(ctx, cx + Math.cos(a) * (120 + 280 * q), cy + Math.sin(a) * (120 + 280 * q), cx + Math.cos(a) * 760, cy + Math.sin(a) * 760, COL.amber, 0.22 * q, 1.2);
    }
  }
}

export function drawCurrent(ctx, t) {
  const dStart = CUE.dizzy1.t - 0.16;
  const q = clamp((t - dStart) / 0.52);
  if (q >= 0.999) { drawVertigo(ctx, t); return; }
  drawElectrical(ctx, t);
  if (q > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(960, 560, 24 + 1400 * easeOutCubic(q), 5 + 720 * easeOutCubic(q), 0, 0, TAU);
    ctx.clip();
    drawVertigo(ctx, t);
    ctx.restore();
    // lens rim
    ctx.save(); ctx.globalAlpha = 0.5 * Math.sin(PI * q);
    ctx.strokeStyle = rgba(COL.amberHot, 0.9); ctx.lineWidth = 2; ctx.beginPath();
    ctx.ellipse(960, 560, 24 + 1400 * easeOutCubic(q), 5 + 720 * easeOutCubic(q), 0, 0, TAU); ctx.stroke(); ctx.restore();
    // keep the last line readable while the vertigo iris opens
    const keepB = 1 - smooth(clamp((t - (CUE.dizzy1.t - 0.12)) / 0.16));
    if (keepB > 0.001) { ctx.save(); ctx.globalAlpha = keepB; drawBlindText(ctx, t); ctx.restore(); }
  }
}

// ACT III — GEOMETRY OF ME (29.52 – 44.52 s; "If I'm a set of points ... LIMITATIONS")
import {
  W, H, COL, TAU, PI, clamp, lerp, remap, smooth, easeInCubic, easeOutCubic, easeOutQuart, easeOutQuint,
  easeInOutCubic, easeInOutQuint, easeOutExpo, easeOutBack, win, fadeIn, fadeOut, rgba, mixHex,
  FONT, text, mono, sans, wordsLine, displayWord, displayWordWidth, fitSize, line, polyline, dot, ring, cross, cornerBrackets,
  arrowHead, dimLine, ruler, readout, measureText, setFont, setTracking, hash1, noise1,
} from './lib.js';
import { CUE, pulseAt, energyAt, ACCENTS_SORTED } from './timeline.js';

let VIG = null, DOTS = null;
export function initMeasure(vignette, dots) { VIG = vignette; DOTS = dots; }

function base(ctx, t) {
  ctx.save();
  if (VIG) ctx.drawImage(VIG, 0, 0); else { ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, W, H); }
  if (DOTS) { ctx.save(); ctx.globalAlpha = 0.58; ctx.drawImage(DOTS, 0, 0); ctx.restore(); }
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
  mono(ctx, 'MEASUREMENT FIELD / 01', 1774, y, { size: 10.5, color: COL.whiteDim, alpha: 0.46, align: 'right', tracking: 1.9 });
  ctx.restore();
}

function bandKeyword(ctx, t, o) {
  const { str, start, out, maxSize = 232, label = '', index = '', color = COL.white, maxW = 1640, tracking = 5, x = 148, y = 956, center = null, squeeze = null } = o;
  if (t < start) return 0;
  const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking }, maxW, maxSize);
  const outA = out != null ? 1 - easeInCubic(clamp((t - out) / 0.26)) : 1;
  if (outA <= 0) return 0;
  const a = easeOutCubic(clamp((t - start) / 0.42));
  ctx.save(); ctx.globalAlpha = outA;
  line(ctx, 92, 748, 92 + (1828 - 92) * a, 748, COL.greenDim, 0.5, 1);
  line(ctx, 92, 748, 92 + 72 * a, 748, COL.green, 0.95, 1.8);
  mono(ctx, label || 'OUTPUT', 150, 731, { size: 11.5, color: COL.green, alpha: 0.9, tracking: 2.2, weight: 500 });
  mono(ctx, index, 1828, 731, { size: 10.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 1.9 });
  ctx.restore();
  if (center != null) {
    const w = displayWordWidth(ctx, str, { family: FONT.display, size, weight: 500, tracking });
    const sx = squeeze != null ? squeeze : 1;
    ctx.save();
    ctx.translate(center, 0); ctx.scale(sx, 1); ctx.translate(-center, 0);
    displayWord(ctx, str, center, y, t, start, { size, tracking, color, weight: 500, align: 'center', tOut: out, outDur: 0.26, stagger: 0.013, dur: 0.3, rise: 26, scale: 0.955 });
    ctx.restore();
    if (squeeze != null) {
      const half = (w * sx) / 2 + 20;
      const wallA = easeOutCubic(clamp((t - start) / 0.5)) * outA;
      for (const xx of [center - half, center + half]) {
        line(ctx, xx, 776, xx, 996, COL.blue, 0.66 * wallA, 1.6);
        for (let i = 0; i < 12; i++) line(ctx, xx - 5, 786 + i * 18, xx + 5, 786 + i * 18, COL.blue, 0.45 * wallA, 1);
      }
    }
    return w;
  }
  return displayWord(ctx, str, x, y, t, start, { size, tracking, color, weight: 500, tOut: out, outDur: 0.26, stagger: 0.013, dur: 0.3, rise: 26, scale: 0.955 });
}

// Quiet coordinate sheet that holds every diagram.
function sheetFrame(ctx, t, alpha = 1) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha = alpha;
  const x0 = 878, x1 = 1806, y0 = 174, y1 = 704;
  cornerBrackets(ctx, x0, y0, x1 - x0, y1 - y0, 18, COL.green, 0.34, 1);
  // bottom ruler
  ruler(ctx, x0 + 22, 692, x1 - 22, 692, { count: 28, major: 4, color: COL.greenDim, alpha: 0.5, tick: 4, majorTick: 9, width: 1 });
  // left vertical ticks
  for (let i = 0; i <= 20; i++) {
    const yy = 210 + i * (470 / 20);
    const big = i % 5 === 0;
    line(ctx, 890 - (big ? 11 : 6), yy, 890, yy, COL.greenDim, big ? 0.62 : 0.36, 1);
  }
  line(ctx, 890, 210, 890, 680, COL.greenDim, 0.36, 1);
  mono(ctx, 'X', 1794, 710, { size: 9.5, color: COL.greenMid, alpha: 0.55, tracking: 1.6 });
  mono(ctx, 'Y', 878, 164, { size: 9.5, color: COL.greenMid, alpha: 0.55, tracking: 1.6 });
  ctx.restore();
}

/* ---------------- group visibility helpers ---------------- */
const GROUPS = () => [
  { start: CUE.points.t, end: CUE.circle.t, code: 'C.01', label: 'POINT SET / DIMENSION' },
  { start: CUE.circle.t, end: CUE.sine.t, code: 'C.02', label: 'CIRCLE / CIRCUMFERENCE' },
  { start: CUE.sine.t, end: CUE.infinity.t, code: 'C.03', label: 'SINE WAVE / TANGENTS' },
  { start: CUE.infinity.t, end: CUE.current.t, code: 'C.04', label: 'INFINITY / LIMITATIONS' },
];
function groupIndexAt(t) {
  const gs = GROUPS();
  let idx = 0;
  for (let i = 0; i < gs.length; i++) if (t >= gs[i].start - 0.02) idx = i;
  return idx;
}
function groupFade(t, i) {
  const gs = GROUPS(); const g = gs[i];
  const out = i < gs.length - 1 ? 1 - easeInCubic(clamp((t - (g.end - 0.15)) / 0.16)) : 1 - easeInCubic(clamp((t - (CUE.current.t - 0.26)) / 0.22));
  return clamp(out);
}

function makeWords(str, start, colorMap = {}, step = 0.075, color = COL.white) {
  const arr = str.split(' ');
  return arr.map((s, i) => ({ s, t: start + i * step, c: colorMap[i] ?? (colorMap[s] ?? color) }));
}

/* ---------------- diagrams ---------------- */
const PT_N = 14;
const PT_SET = Array.from({ length: PT_N }, (_, i) => ({
  sx: 980 + hash1(i * 7.31 + 1.7) * 750,
  sy: 250 + hash1(i * 3.17 + 6.2) * 390,
  wave: hash1(i * 5.9 + 2.1) * TAU,
  // aligned x on the dimension line [980..1720]
  lx: 980 + (i / (PT_N - 1)) * 740,
  big: i % 5 === 0,
}));
const LINE_Y = 482;

function drawPointsDiagram(ctx, t) {
  const t0 = CUE.points.t, tThen = CUE.thenDim.t, tDim = CUE.dimension.t, tOut = CUE.circle.t;
  if (t < t0 - 0.16 || t > tOut + 0.04) return;
  const fade = 1 - easeInCubic(clamp((t - (tOut - 0.14)) / 0.16));
  if (fade <= 0) return;
  ctx.save(); ctx.globalAlpha = fade;
  const burst = easeOutCubic(clamp((t - (t0 - 0.14)) / 0.62));
  const drift = 1 - smooth(clamp((t - tThen) / 0.8));
  const align = easeInOutCubic(clamp((t - (tThen + 0.2)) / Math.max(0.3, tDim - tThen + 0.08)));
  const dimP = easeOutCubic(clamp((t - (tDim - 0.04)) / 0.52));
  const snapFlash = Math.max(0, 1 - Math.abs(t - (tDim + 0.08)) / 0.26);

  // diagram header
  mono(ctx, 'FIG. 01 / SET OF POINTS', 906, 214, { size: 10.5, color: COL.green, alpha: 0.82, tracking: 2.1 });
  mono(ctx, `n = ${String(PT_N).padStart(2, '0')}`, 1788, 214, { size: 10.5, color: COL.whiteDim, alpha: 0.66, align: 'right', tracking: 1.8 });
  line(ctx, 906, 228, 1788, 228, COL.greenDim, 0.42, 1);

  // soft coordinate guides
  for (let i = 0; i < 4; i++) {
    const yy = 300 + i * 90;
    line(ctx, 916, yy, 1770, yy, COL.greenDim, 0.18, 1);
  }
  for (let i = 0; i < 7; i++) {
    const xx = 950 + i * 120;
    line(ctx, xx, 248, xx, 650, COL.greenDim, 0.14, 1);
  }

  // point objects
  const points = [];
  for (let i = 0; i < PT_N; i++) {
    const p = PT_SET[i];
    const startX = 1100 + (hash1(i + 3) - 0.5) * 140, startY = 520 + (hash1(i + 8) - 0.5) * 120;
    let x = lerp(startX, p.sx, burst) + Math.sin(t * 0.9 + p.wave) * 6 * drift;
    let y = lerp(startY, p.sy, burst) + Math.cos(t * 0.7 + p.wave * 1.3) * 5 * drift;
    x = lerp(x, p.lx, align);
    y = lerp(y, LINE_Y, align);
    points.push([x, y, p]);
  }
  // faint tangles before alignment
  if (align < 0.98 && burst > 0.5) {
    const a = (1 - align) * 0.22 * burst;
    ctx.save(); ctx.setLineDash([2, 8]); ctx.strokeStyle = rgba(COL.green, a); ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < PT_N; i++) { const [x, y] = points[i]; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke(); ctx.restore();
  }
  // dimension line + brackets behind points
  if (dimP > 0) {
    const extA = easeOutCubic(clamp((t - (tDim - 0.02)) / 0.35));
    const xL = 980, xR = 1720;
    line(ctx, xL, LINE_Y - 20, xL, 544, COL.green, 0.5 * extA, 1);
    line(ctx, xR, LINE_Y - 20, xR, 544, COL.green, 0.5 * extA, 1);
    // line between points
    line(ctx, xL, LINE_Y, xL + (xR - xL) * dimP, LINE_Y, COL.greenHot, 0.95, 2.2);
    line(ctx, xL, LINE_Y, xL + (xR - xL) * dimP, LINE_Y, COL.green, 0.3, 6);
    // dimension bracket
    dimLine(ctx, xL, 552, xR, 552, { color: COL.green, alpha: 0.9 * extA, width: 1.4, tick: 10, head: 10, label: `L = 740.000 px`, labelSize: 17, labelOffset: 24, labelTracking: 1.6 });
    // little endpoint nodes
    for (const xx of [xL, xR]) {
      dot(ctx, xx, LINE_Y, 5.5, COL.greenHot, 0.95 * extA);
      ring(ctx, xx, LINE_Y, 12, COL.green, 0.55 * extA, 1.3);
    }
  }
  // points, labels
  for (let i = 0; i < PT_N; i++) {
    const [x, y, p] = points[i];
    const onLine = align > 0.93;
    if (onLine) {
      dot(ctx, x, y, 6.0 + snapFlash * 2.6, COL.greenHot, 0.99);
      dot(ctx, x, y, 14 + snapFlash * 12, COL.green, 0.16 + 0.18 * snapFlash);
      ring(ctx, x, y, 13 + snapFlash * 7, COL.green, 0.5 * Math.max(align, snapFlash * 0.7), 1.3);
    } else {
      dot(ctx, x, y, p.big ? 6.6 : 5.0, p.big ? COL.greenHot : COL.green, 0.98);
      dot(ctx, x, y, p.big ? 17 : 12, COL.green, 0.14 * burst);
      ring(ctx, x, y, p.big ? 16 : 12, COL.green, (0.58 + 0.26 * Math.sin(t * 1.4 + p.wave)) * burst, 1.5);
    }
    mono(ctx, `p${String(i).padStart(2, '0')}`, x + 13, y - 12, { size: 9.5, color: onLine ? COL.greenMid : COL.green, alpha: (onLine ? 0.56 : 0.82) * burst * (0.55 + 0.45 * (1 - align)), tracking: 1.3 });
  }
  // readouts right side below bracket
  const rA = easeOutCubic(clamp((t - (tDim + 0.12)) / 0.45));
  if (rA > 0) {
    ctx.save(); ctx.globalAlpha = rA;
    readout(ctx, 'Δx', '740.000 px', 1040, 628, { size: 13, color: COL.green, valueColor: COL.white });
    readout(ctx, 'Δy', '000.000 px', 1338, 628, { size: 13, color: COL.green, valueColor: COL.whiteDim });
    readout(ctx, 'POINTS', '14 / 14', 1592, 628, { size: 13, color: COL.green, valueColor: COL.white });
    mono(ctx, 'A SET OF POINTS, GIVEN A LENGTH.', 980, 664, { size: 10.5, color: COL.whiteDim, alpha: 0.48, tracking: 2.0 });
    ctx.restore();
  }
  ctx.restore();
}

/* ---- circle → sine morph ---- */
const CIR = { cx: 1280, cy: 462, r: 200 };
const WAV = { x0: 890, x1: 1778, y0: 486, amp: 108, cyc: 2.0 };
const waveY = (u, amp = WAV.amp) => WAV.y0 + amp * Math.sin(u * TAU * WAV.cyc);
const waveX = (u) => WAV.x0 + u * (WAV.x1 - WAV.x0);

function drawCircleDiagram(ctx, t) {
  const t0 = CUE.circle.t, tR = CUE.thenCirc.t, tC = CUE.circumference.t, tSine = CUE.sine.t;
  const morphStart = tSine - 0.06;
  if (t < t0 - 0.12 || t > tSine + 0.52) return;
  const m = easeInOutCubic(clamp((t - morphStart) / 0.48));
  if (m >= 0.999) return;
  ctx.save();
  ctx.globalAlpha = 1 - smooth(clamp(m * 1.6));
  const drawP = easeOutCubic(clamp((t - (t0 - 0.06)) / 0.78));
  const radP = easeOutCubic(clamp((t - (tR - 0.05)) / 0.5));
  const circP = easeOutCubic(clamp((t - (tC - 0.04)) / 0.62));
  const { cx, cy, r } = CIR;
  const N = 240;

  mono(ctx, 'FIG. 02 / CIRCLE', 906, 214, { size: 10.5, color: COL.green, alpha: 0.82, tracking: 2.1 });
  mono(ctx, 'O = (1280, 462)', 1788, 214, { size: 10.5, color: COL.whiteDim, alpha: 0.58, align: 'right', tracking: 1.8 });
  line(ctx, 906, 228, 1788, 228, COL.greenDim, 0.42, 1);

  // circle guide cross + center
  line(ctx, cx - r - 44, cy, cx + r + 44, cy, COL.greenDim, 0.36, 1);
  line(ctx, cx, cy - r - 36, cx, cy + r + 36, COL.greenDim, 0.36, 1);
  cross(ctx, cx, cy, 10, COL.green, 0.62, 1);
  dot(ctx, cx, cy, 3.6, COL.greenHot, 0.95 * drawP);

  // degree ticks
  for (let i = 0; i < 72; i++) {
    const a = -PI / 2 + i / 72 * TAU;
    const ap = clamp((drawP - i / 72) * 16);
    if (ap <= 0) continue;
    const big = i % 6 === 0;
    const r1 = r + 14, r2 = r + (big ? 30 : 21);
    line(ctx, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r2, cy + Math.sin(a) * r2, COL.green, (big ? 0.7 : 0.36) * ap, big ? 1.4 : 1);
    if (big) {
      const rl = r + 48;
      mono(ctx, String(i * 5).padStart(3, '0'), cx + Math.cos(a) * rl, cy + Math.sin(a) * rl + 4, { size: 8.5, color: COL.greenMid, alpha: 0.56 * ap, align: 'center', tracking: 1.1 });
    }
  }
  // morphing path
  const pts = [];
  const cnt = Math.max(2, Math.floor(N * (m > 0.001 ? 1 : drawP)));
  for (let i = 0; i <= cnt; i++) {
    const u = (i / cnt);
    const a = -PI / 2 + u * TAU;
    const cxp = cx + Math.cos(a) * r, cyp = cy + Math.sin(a) * r;
    const wxp = waveX(u), wyp = waveY(u);
    pts.push([lerp(cxp, wxp, m), lerp(cyp, wyp, m)]);
  }
  if (m > 0.001) {
    // full blended path during morph
    polyline(ctx, pts, COL.green, 0.38, 7, false, null, 'round');
    polyline(ctx, pts, COL.greenHot, 0.96, 2.2);
  } else {
    if (drawP > 0) {
      polyline(ctx, pts, COL.green, 0.3, 7, false, null, 'round');
      polyline(ctx, pts, COL.greenHot, 0.94, 2.4);
    }
  }
  // circumference emphasis
  if (circP > 0 && m < 0.2) {
    const ap = 1 - m / 0.2;
    ctx.save(); ctx.globalAlpha *= ap;
    // full perimeter glow trail
    ring(ctx, cx, cy, r, COL.greenHot, 0.9 * circP, 2.8, -PI / 2, -PI / 2 + TAU * circP);
    ring(ctx, cx, cy, r + 5, COL.green, 0.18 * circP, 6);
    // moving head
    const ha = -PI / 2 + circP * TAU;
    dot(ctx, cx + Math.cos(ha) * r, cy + Math.sin(ha) * r, 6.2, COL.white, 0.97);
    dot(ctx, cx + Math.cos(ha) * r, cy + Math.sin(ha) * r, 16, COL.greenHot, 0.16);
    // rim markers in blue
    for (let i = 0; i < 24; i++) {
      const a = -PI / 2 + i / 24 * TAU;
      const lit = clamp((circP - i / 24) * 16);
      if (lit <= 0) continue;
      dot(ctx, cx + Math.cos(a) * (r + 9), cy + Math.sin(a) * (r + 9), 2.1, COL.blue, 0.8 * lit);
    }
    ctx.restore();
  }
  // radius
  if (radP > 0 && m < 0.2) {
    const ang = -0.36;
    const ex = cx + Math.cos(ang) * r * radP, ey = cy + Math.sin(ang) * r * radP;
    line(ctx, cx, cy, ex, ey, COL.blue, 0.9, 1.8);
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(PI / 4); ctx.fillStyle = rgba(COL.blue, 0.95); ctx.fillRect(-4.5, -4.5, 9, 9); ctx.restore();
    dot(ctx, ex, ey, 12, COL.blue, 0.16);
    mono(ctx, 'r', cx + (ex - cx) * 0.56 + 14, cy + (ey - cy) * 0.56 - 10, { size: 27, color: COL.blue, family: FONT.serif, style: 'italic', alpha: 0.96 * radP, weight: 400 });
  }
  // right annotations
  if (m < 0.4) {
    ctx.save(); ctx.globalAlpha *= (1 - m / 0.4);
    const ax = 1568;
    mono(ctx, 'MEASURE / CIRCLE', ax, 300, { size: 10.5, color: COL.green, alpha: 0.84, tracking: 2.2 });
    line(ctx, ax, 314, 1788, 314, COL.greenDim, 0.5, 1);
    const fa = smooth(clamp((t - (tC - 0.12)) / 0.4));
    text(ctx, 'C = 2πr', ax, 386, { family: FONT.serif, style: 'italic', size: 62, color: COL.white, alpha: 0.88 + 0.1 * fa, tracking: 0.4 });
    mono(ctx, '2 × 3.141593 × 200.000', ax + 2, 426, { size: 11, color: COL.whiteDim, alpha: 0.55, tracking: 1.5 });
    const rA = smooth(clamp((t - (tR + 0.05)) / 0.35));
    if (rA > 0) {
      ctx.save(); ctx.globalAlpha *= rA;
      readout(ctx, 'RADIUS', '200.000 px', ax, 494, { size: 13, color: COL.green, valueColor: COL.white });
      readout(ctx, 'DIAMETER', '400.000 px', ax, 532, { size: 13, color: COL.green, valueColor: COL.whiteDim });
      ctx.restore();
    }
    if (circP > 0) {
      const val = (TAU * 200 * circP);
      readout(ctx, 'CIRCUMFERENCE', `${val.toFixed(3)} px`, ax, 584, { size: 13, color: COL.greenHot, valueColor: COL.white });
      readout(ctx, 'C / r', `${(TAU * circP).toFixed(4)}`, ax, 622, { size: 13, color: COL.green, valueColor: COL.whiteDim });
    }
    mono(ctx, 'every point, same distance.', ax, 678, { size: 13, color: COL.whiteDim, alpha: 0.5, family: FONT.serif, style: 'italic', tracking: 0.3 });
    ctx.restore();
  }
  ctx.restore();
}

function drawWaveDiagram(ctx, t) {
  const tSine = CUE.sine.t, tThen = CUE.thenTan.t, tTan = CUE.tangents.t, tInf = CUE.infinity.t, tThenLim = CUE.thenLim.t, tLim = CUE.limitations.t, tEnd = CUE.current.t;
  if (t < tSine + 0.42) return;
  const beat = clamp(pulseAt(t, 0.15, ['kick', 'snare', 'hat'], 0.8));
  const amp = WAV.amp * (0.95 + 0.05 * Math.sin(t * 1.2) + 0.025 * beat);
  const tanA = smooth(clamp((t - (tThen + 0.1)) / 0.4)) * (1 - smooth(clamp((t - (tInf - 0.06)) / 0.3)));
  const extraTan = smooth(clamp((t - (tTan - 0.02)) / 0.45));
  const infA = smooth(clamp((t - (tInf - 0.08)) / 0.4));
  const wallIn = easeInOutCubic(clamp((t - (tThenLim + 0.08)) / Math.max(0.2, tLim - tThenLim + 0.14)));
  const endQ = easeInOutCubic(clamp((t - (tEnd - 0.46)) / 0.42));
  const wl0 = 890, wr0 = 1778;
  let wl = lerp(wl0, 1028, wallIn), wr = lerp(wr0, 1664, wallIn);
  wl = lerp(wl, 1336, endQ); wr = lerp(wr, 1336, endQ);

  ctx.save();
  // headers and frame text
  mono(ctx, t >= tInf ? 'FIG. 04 / SINE WAVE, TO THE LIMIT' : 'FIG. 03 / SINE WAVE', 906, 214, { size: 10.5, color: COL.green, alpha: 0.82, tracking: 2.1 });
  mono(ctx, 'x ∈ ℝ', 1788, 214, { size: 10.5, color: COL.whiteDim, alpha: 0.58, align: 'right', tracking: 1.8 });
  line(ctx, 906, 228, 1788, 228, COL.greenDim, 0.42, 1);

  // guide axis
  line(ctx, 890, WAV.y0, 1778, WAV.y0, COL.greenDim, 0.4, 1);
  for (let i = 0; i <= 16; i++) {
    const xx = WAV.x0 + i * (WAV.x1 - WAV.x0) / 16;
    line(ctx, xx, WAV.y0 - (i % 4 === 0 ? 7 : 4), xx, WAV.y0 + (i % 4 === 0 ? 7 : 4), COL.greenDim, i % 4 === 0 ? 0.6 : 0.34, 1);
  }
  // faint amplitude guides
  line(ctx, 900, WAV.y0 - WAV.amp, 1770, WAV.y0 - WAV.amp, COL.greenDim, 0.16, 1, [3, 9]);
  line(ctx, 900, WAV.y0 + WAV.amp, 1770, WAV.y0 + WAV.amp, COL.greenDim, 0.16, 1, [3, 9]);

  // clip wave to walls when infinity arrives; before that no clipping
  ctx.save();
  if (infA > 0.001 || endQ > 0) {
    ctx.beginPath(); ctx.rect(wl, 240, Math.max(1, wr - wl), 470); ctx.clip();
  }
  const pts = [];
  for (let i = 0; i <= 260; i++) {
    const u = i / 260;
    pts.push([waveX(u), WAV.y0 + amp * Math.sin(u * TAU * WAV.cyc)]);
  }
  polyline(ctx, pts, COL.green, 0.2, 8, false, null, 'round');
  polyline(ctx, pts, COL.greenHot, 0.96, 2.3);
  // secondary fine trace
  ctx.save(); ctx.globalAlpha *= 0.4;
  polyline(ctx, pts.map(([x, y]) => [x, y + 22 * Math.sin((x - 890) * 0.034 + t * 0.7)]), COL.green, 0.5, 1);
  ctx.restore();
  ctx.restore();

  // YOU marker on wave + main tangent
  const slide = easeInOutCubic(clamp((t - (tThen + 0.12)) / Math.max(0.25, tTan - tThen - 0.12)));
  const holdU = 0.79;
  let u0 = lerp(0.1, holdU, slide);
  if (t > tTan + 0.1) u0 = holdU + 0.015 * Math.sin((t - tTan) * 2.1);
  const px = waveX(u0), py = WAV.y0 + amp * Math.sin(u0 * TAU * WAV.cyc);
  const slope = amp * Math.cos(u0 * TAU * WAV.cyc) * TAU * WAV.cyc / (WAV.x1 - WAV.x0);
  if (tanA > 0.001) {
    ctx.save();
    if (infA > 0.001) { ctx.beginPath(); ctx.rect(wl, 240, Math.max(1, wr - wl), 470); ctx.clip(); }
    // main tangent line
    const L = 150;
    const x1 = px - L, x2 = px + L;
    const y1 = py - slope * L, y2 = py + slope * L;
    line(ctx, x1, y1, x2, y2, COL.blue, 0.92 * tanA, 2.1);
    dot(ctx, x1, y1, 3.2, COL.blueHot, 0.9 * tanA);
    dot(ctx, x2, y2, 3.2, COL.blueHot, 0.9 * tanA);
    // slope triangle
    const dx = 42, dy = slope * 42;
    line(ctx, px, py, px + dx, py, COL.blue, 0.5 * tanA, 1);
    line(ctx, px + dx, py, px + dx, py + dy, COL.blue, 0.76 * tanA, 1);
    // extra tangent fan
    if (extraTan > 0) {
      const us = [0.14, 0.34, 0.54, 0.92, 0.71];
      for (let k = 0; k < us.length; k++) {
        const u = us[k];
        const qx = waveX(u), qy = WAV.y0 + amp * Math.sin(u * TAU * WAV.cyc);
        const sl = amp * Math.cos(u * TAU * WAV.cyc) * TAU * WAV.cyc / (WAV.x1 - WAV.x0);
        const p = easeOutCubic(clamp((t - (tTan + k * 0.045)) / 0.4));
        if (p <= 0) continue;
        const LL = 120 * p;
        line(ctx, qx - LL, qy - sl * LL, qx + LL, qy + sl * LL, COL.blue, 0.56 * p * (1 - infA), 1.5);
        dot(ctx, qx, qy, 4, COL.blueHot, 0.9 * p * (1 - infA));
        ring(ctx, qx, qy, 8, COL.blue, 0.5 * p * (1 - infA), 1.1);
      }
    }
    ctx.restore();
    // YOU point
    ctx.save();
    if (infA > 0.001) { ctx.beginPath(); ctx.rect(wl, 240, Math.max(1, wr - wl), 470); ctx.clip(); }
    dot(ctx, px, py, 17, COL.blue, 0.16);
    ring(ctx, px, py, 13 + 3 * beat, COL.blue, 0.7, 1.4);
    ctx.save(); ctx.translate(px, py); ctx.rotate(PI / 4); ctx.fillStyle = rgba(COL.blueHot, 0.98); ctx.fillRect(-5.5, -5.5, 11, 11); ctx.restore();
    ctx.restore();
    // labels
    if (t < tInf + 0.15) {
      const la = tanA * (1 - smooth(clamp((t - (tInf - 0.1)) / 0.2)));
      mono(ctx, 'YOU', px + 22, py - 22, { size: 12, color: COL.blueHot, alpha: 0.96 * la, tracking: 2.2, weight: 500 });
      const label = `slope = ${slope >= 0 ? '+' : '−'}${Math.abs(slope).toFixed(3)}`;
      mono(ctx, label, px - 118, py + 52, { size: 11.5, color: COL.blue, alpha: 0.88 * la, tracking: 1.6 });
    }
  }
  // right formula block (tangents)
  if (t < tInf + 0.3) {
    const fa = smooth(clamp((t - (tSine + 0.55)) / 0.4)) * (1 - smooth(clamp((t - (tInf - 0.08)) / 0.24)));
    if (fa > 0.001) {
      ctx.save(); ctx.globalAlpha = fa;
      const ax = 1574;
      mono(ctx, 'FUNCTION', ax, 266, { size: 10, color: COL.green, alpha: 0.8, tracking: 2.2 });
      text(ctx, 'f(x) = sin x', ax, 314, { family: FONT.serif, style: 'italic', size: 44, color: COL.white, alpha: 0.92, tracking: 0.3 });
      mono(ctx, "f′(x₀) = cos x₀", ax, 344, { size: 12, color: COL.whiteDim, alpha: 0.68, tracking: 1.4 });
      ctx.restore();
    }
  }
  // infinity / limit block — sits in the quiet strip above the wave
  if (infA > 0.001) {
    ctx.save(); ctx.globalAlpha = infA;
    const bx = 1034, rx2 = 1330;
    mono(ctx, 'APPROACH', bx, 270, { size: 10, color: COL.blue, alpha: 0.88, tracking: 2.2 });
    line(ctx, bx, 282, bx + 78, 282, COL.blue, 0.62, 1.2);
    text(ctx, 'x → ±∞', bx, 332, { family: FONT.serif, style: 'italic', size: 54, color: COL.white, alpha: 0.94, tracking: 0.3 });
    mono(ctx, 'DOMAIN', rx2, 270, { size: 9.5, color: COL.greenMid, alpha: 0.74, tracking: 2.0 });
    mono(ctx, '−∞ … +∞', rx2, 292, { size: 15, color: COL.white, alpha: 0.9, weight: 500, tracking: 1.3 });
    mono(ctx, 'LIMIT L', rx2 + 138, 270, { size: 9.5, color: COL.blueMid, alpha: 0.86, tracking: 2.0 });
    mono(ctx, '0.000', rx2 + 138, 292, { size: 15, color: COL.white, alpha: 0.9, weight: 500, tracking: 1.3 });
    mono(ctx, 'the curve never stops.', rx2, 330, { size: 15, color: COL.whiteDim, alpha: 0.56, tracking: 0.3, family: FONT.serif, style: 'italic' });
    const limA = smooth(clamp((t - (tLim - 0.05)) / 0.35));
    if (limA > 0.001) {
      ctx.save(); ctx.globalAlpha *= limA;
      text(ctx, 'lim  f(x) = 0', 1574, 322, { family: FONT.serif, style: 'italic', size: 40, color: COL.greenHot, alpha: 0.96, tracking: 0.2 });
      mono(ctx, 'x → ∞', 1576, 344, { size: 10.5, color: COL.greenMid, alpha: 0.8, tracking: 1.5 });
      ctx.restore();
    }
    ctx.restore();
  }
  // walls
  if (infA > 0.001) {
    const wa = infA;
    // wall gradients / lines
    for (const [xx, side] of [[wl, -1], [wr, 1]]) {
      line(ctx, xx, 242, xx, 706, COL.blue, 0.82 * wa, 2);
      line(ctx, xx, 242, xx, 706, COL.blue, 0.18 * wa, 9);
      // ticks along wall
      for (let i = 0; i < 16; i++) {
        const yy = 260 + i * 28;
        line(ctx, xx - 6, yy, xx + 6, yy, COL.blue, (i % 4 === 0 ? 0.72 : 0.36) * wa, 1);
      }
      if (endQ < 0.7) {
        mono(ctx, side < 0 ? 'x → −∞' : 'x → +∞', xx + side * 10, 234, { size: 11, color: COL.blueHot, alpha: 0.9 * wa, align: side < 0 ? 'right' : 'left', tracking: 1.8 });
      }
    }
    // asymptote dashed line between walls once limiting
    if (t > tLim - 0.04) {
      const la = smooth(clamp((t - (tLim - 0.04)) / 0.35));
      line(ctx, wl + 12, WAV.y0, wr - 12, WAV.y0, COL.blue, 0.58 * la, 1.2, [4, 8]);
      mono(ctx, 'L = 0.000', Math.min(wr - 92, 1420), WAV.y0 - 16, { size: 10.5, color: COL.blueHot, alpha: 0.86 * la, tracking: 1.6 });
    }
  }
  // mild flash when walls clamp
  if (t > tLim - 0.02 && t < tLim + 0.32) {
    const q = clamp((t - (tLim - 0.02)) / 0.34);
    ctx.fillStyle = rgba(COL.blue, 0.05 * Math.sin(PI * q)); ctx.fillRect(920, 240, 840, 470);
  }
  ctx.restore();
}

/* ---------------- lyric columns ---------------- */
function drawLyrics(ctx, t) {
  const gs = GROUPS();
  const idx = groupIndexAt(t);
  // group 1
  {
    const g = gs[0];
    if (t >= g.start && t <= g.end + 0.1) {
      const fade = groupFade(t, 0);
      if (fade > 0.001) {
        ctx.save(); ctx.globalAlpha = fade;
        wordsLine(ctx, makeWords("If I'm a set of points", CUE.points.t, { 1: COL.green }, 0.075), 148, 320, t, { size: 86, style: 'italic', tracking: 0.2, rise: 18, dur: 0.25, stagger: 0.02 });
        if (t >= CUE.thenDim.t - 0.03) {
          wordsLine(ctx, makeWords('Then I will give you my', CUE.thenDim.t, { 1: COL.green, 4: COL.blue }, 0.075), 148, 402, t, { size: 72, style: 'italic', tracking: 0.2, rise: 16, dur: 0.25, stagger: 0.02, alpha: 0.96 });
        }
        ctx.restore();
      }
    }
  }
  // group 2
  {
    const g = gs[1];
    if (t >= g.start && t <= g.end + 0.1) {
      const fade = groupFade(t, 1);
      if (fade > 0.001) {
        ctx.save(); ctx.globalAlpha = fade;
        wordsLine(ctx, makeWords("If I'm a circle", CUE.circle.t, { 1: COL.green }, 0.075), 148, 320, t, { size: 86, style: 'italic', tracking: 0.2, rise: 18, dur: 0.25, stagger: 0.02 });
        if (t >= CUE.thenCirc.t - 0.03) {
          wordsLine(ctx, makeWords('Then I will give you my', CUE.thenCirc.t, { 1: COL.green, 4: COL.blue }, 0.075), 148, 402, t, { size: 72, style: 'italic', tracking: 0.2, rise: 16, dur: 0.25, stagger: 0.02, alpha: 0.96 });
        }
        ctx.restore();
      }
    }
  }
  // group 3
  {
    const g = gs[2];
    if (t >= g.start && t <= g.end + 0.1) {
      const fade = groupFade(t, 2);
      if (fade > 0.001) {
        ctx.save(); ctx.globalAlpha = fade;
        wordsLine(ctx, makeWords("If I'm a sine wave", CUE.sine.t, { 1: COL.green }, 0.075), 148, 320, t, { size: 86, style: 'italic', tracking: 0.2, rise: 18, dur: 0.25, stagger: 0.02 });
        if (t >= CUE.thenTan.t - 0.03) {
          wordsLine(ctx, makeWords('Then you can sit on all my', CUE.thenTan.t, { 1: COL.blue, 2: COL.white, 3: COL.white, 4: COL.white, 5: COL.white, 6: COL.white }, 0.075), 148, 402, t, { size: 72, style: 'italic', tracking: 0.2, rise: 16, dur: 0.25, stagger: 0.02, alpha: 0.96 });
        }
        ctx.restore();
      }
    }
  }
  // group 4
  {
    const g = gs[3];
    if (t >= g.start) {
      const fade = 1 - easeInCubic(clamp((t - (CUE.current.t - 0.3)) / 0.24));
      if (fade > 0.001) {
        ctx.save(); ctx.globalAlpha = fade;
        wordsLine(ctx, makeWords('If I approach infinity', CUE.infinity.t, {}, 0.075), 148, 320, t, { size: 86, style: 'italic', tracking: 0.2, rise: 18, dur: 0.25, stagger: 0.02 });
        if (t >= CUE.thenLim.t - 0.03) {
          wordsLine(ctx, makeWords('Then you can be my', CUE.thenLim.t, { 1: COL.blue, 2: COL.white, 3: COL.white, 4: COL.white }, 0.075), 148, 402, t, { size: 72, style: 'italic', tracking: 0.2, rise: 16, dur: 0.25, stagger: 0.02, alpha: 0.96 });
        }
        ctx.restore();
      }
    }
  }
  // lower-left: live values for the wave group, a short measure note for the others
  const notes = ['a point gives itself a length', 'a curve gives itself a measure', '', 'the endless gives itself a limit'];
  const g = gs[idx];
  const na = smooth(clamp((t - g.start - 0.9) / 0.5)) * groupFade(t, idx);
  if (na > 0.001) {
    ctx.save(); ctx.globalAlpha = na;
    if (idx === 2) {
      if (t < CUE.infinity.t + 0.1) {
        const slide = easeInOutCubic(clamp((t - (CUE.thenTan.t + 0.12)) / Math.max(0.25, CUE.tangents.t - CUE.thenTan.t - 0.12)));
        let u0 = lerp(0.1, 0.79, slide);
        if (t > CUE.tangents.t + 0.1) u0 = 0.79 + 0.015 * Math.sin((t - CUE.tangents.t) * 2.1);
        const slope = WAV.amp * Math.cos(u0 * TAU * WAV.cyc) * TAU * WAV.cyc / (WAV.x1 - WAV.x0);
        const ta = smooth(clamp((t - (CUE.thenTan.t + 0.35)) / 0.35));
        ctx.globalAlpha = na * ta;
        line(ctx, 150, 566, 452, 566, COL.greenDim, 0.6, 1);
        mono(ctx, 'AT YOU / x₀', 150, 590, { size: 9.5, color: COL.greenMid, alpha: 0.86, tracking: 2.0 });
        readout(ctx, 'x₀', `${(u0 * TAU * WAV.cyc).toFixed(3)} rad`, 150, 622, { size: 12.5, color: COL.green, valueColor: COL.white });
        readout(ctx, 'f(x₀)', `${(Math.sin(u0 * TAU * WAV.cyc)).toFixed(3)}`, 150, 652, { size: 12.5, color: COL.green, valueColor: COL.white });
        readout(ctx, 'S L O P E', `${slope >= 0 ? '+' : '−'}${Math.abs(slope).toFixed(3)}`, 150, 682, { size: 12.5, color: COL.blue, valueColor: COL.blueHot });
      }
    } else {
      ctx.globalAlpha = na * 0.8;
      line(ctx, 150, 600, 300, 600, COL.greenDim, 0.55, 1);
      mono(ctx, 'NOTE', 150, 624, { size: 9.5, color: COL.greenMid, alpha: 0.8, tracking: 2.0 });
      text(ctx, notes[idx], 150, 650, { family: FONT.serif, style: 'italic', size: 20, color: COL.whiteDim, alpha: 0.6, tracking: 0.3 });
    }
    ctx.restore();
  }
}

export function drawMeasure(ctx, t) {
  base(ctx, t);
  // subtle huge background arc left of diagram (instrument atmosphere)
  ctx.save(); ctx.globalAlpha = 0.5;
  ring(ctx, 1250, 470, 405, COL.greenMid, 0.065, 1);
  ring(ctx, 1250, 470, 418, COL.greenMid, 0.045, 1, 0, TAU, [2, 12]);
  ctx.restore();

  // group overline (crossfade at boundaries)
  const gs = GROUPS();
  for (let i = 0; i < gs.length; i++) {
    const g = gs[i];
    let a = 0;
    if (i === 0) a = smooth(clamp((t - (g.start - 0.05)) / 0.2)) * (1 - smooth(clamp((t - (g.end - 0.16)) / 0.16)));
    else a = smooth(clamp((t - (g.start - 0.05)) / 0.2)) * (i === gs.length - 1 ? 1 - easeInCubic(clamp((t - (CUE.current.t - 0.3)) / 0.24)) : 1 - smooth(clamp((t - (g.end - 0.16)) / 0.16)));
    if (a > 0.001) overline(ctx, g.code, g.label, a);
  }

  // soft left-column backing for text
  let lg = ctx.createLinearGradient(0, 0, 760, 0);
  lg.addColorStop(0, 'rgba(3,8,6,0.66)'); lg.addColorStop(0.7, 'rgba(3,8,6,0.3)'); lg.addColorStop(1, 'rgba(3,8,6,0)');
  ctx.fillStyle = lg; ctx.fillRect(0, 245, 760, 480);

  sheetFrame(ctx, t, 0.95);
  drawPointsDiagram(ctx, t);
  drawCircleDiagram(ctx, t);
  drawWaveDiagram(ctx, t);
  drawLyrics(ctx, t);

  // keyword band
  const dimOut = CUE.thenCirc.t - 0.32;
  const circOut = CUE.thenTan.t - 0.32;
  const tanOut = CUE.thenLim.t - 0.32;
  const limStart = CUE.limitations.t;
  const limOut = CUE.current.t + 0.4; // carried into the next scene by current.js, then faded there
  bandKeyword(ctx, t, { str: 'DIMENSION', start: CUE.dimension.t, out: dimOut, maxSize: 258, label: 'OUTPUT 05 / DIMENSION', index: 'DIM(ME)  =  740.000 px', tracking: 6, color: COL.white, maxW: 1600 });
  bandKeyword(ctx, t, { str: 'CIRCUMFERENCE', start: CUE.circumference.t, out: circOut, maxSize: 214, label: 'OUTPUT 06 / CIRCUMFERENCE', index: 'C(ME)  =  1 256.637 px', tracking: 5, color: COL.white, maxW: 1636 });
  bandKeyword(ctx, t, { str: 'TANGENTS', start: CUE.tangents.t, out: tanOut, maxSize: 274, label: 'OUTPUT 07 / TANGENTS', index: 'f′(x₀)  =  cos x₀', tracking: 8, color: COL.white, maxW: 1580 });
  // limitations: word is visibly squeezed between two blue limit walls
  if (t >= limStart) {
    // wall squeeze eases from 1 to 0.86, aligning with the walls closing over the wave
    const squeeze = lerp(1.0, 0.86, easeInOutCubic(clamp((t - limStart) / 0.85)));
    bandKeyword(ctx, t, { str: 'LIMITATIONS', start: limStart, out: limOut, maxSize: 248, label: 'OUTPUT 08 / LIMITATIONS', index: 'x → ±∞  /  L = 0.000', tracking: 5, color: COL.white, maxW: 1640, center: 960, squeeze });
  }

  // cut flash at the very end
  if (t > CUE.current.t - 0.1) {
    const q = clamp((t - (CUE.current.t - 0.1)) / 0.1);
    ctx.fillStyle = rgba(COL.greenHot, 0.1 * q); ctx.fillRect(0, 0, W, H);
  }
}

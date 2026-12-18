// STATE 11 — VIBRATION / COMPLETION (103.47 – 110.90 s)
// Resonance as completion: a two-body string (ME green ring + dot at the left
// end, YOU blue ring + square at the right) grows from a whisper to a full
// multi-envelope standing wave; two oscillators lock phase; the rings slide
// together, overlap as a Venn lens and resolve into one complete circle with
// a white-hot core. PHASE 0.000 / LOCKED — and then an unnervingly still hold.
// All vocal times come from cues.js (line objects + CUE).
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic, rgba,
  FONT, text, mono, fitSize, displayWordWidth, measureText, setFont, setTracking,
  line, polyline, dot, ring, cross, hash1,
} from '../lib.js';
import {
  base, overline, softGlow, drawLyric, bandKeyword, readoutRow, pulseAt,
  CUE, SECTIONS,
} from './common.js';
import { linesBetween } from './cues.js';

/* ---------------------------------------------------------------- setup */
const SEC = SECTIONS.find(s => s.id === '11') || { start: 103.47, end: 110.9 };
const T0 = SEC.start, T1 = SEC.end;
const RAW = linesBetween(103.47, 110.95);
const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
function pick(prefix, fallbackIdx, exact = false) {
  return RAW.find(l => exact ? norm(l.text) === prefix : norm(l.text).startsWith(prefix)) || RAW[fallbackIdx];
}
const V = [
  pick('ifican', 0, true),        // If I can
  pick('ificanfeelyour', 1),      // If I can feel your
  pick('vibrations', 2),          // VIBRATIONS
  pick('thenican', 3, true),      // Then I can
  pick('thenicanfinallybe', 4),   // Then I can finally be
  pick('completion', 5),          // COMPLETION
];
const wt = (lineObj, i) => (lineObj && lineObj.words && lineObj.words[i]) ? lineObj.words[i].start : lineObj.start;

const CX = 1345, Y0 = 446;
const XL = 1008, XR = 1682;          // ME / YOU rest positions
const WX0 = 1036, WX1 = 1654;        // string extent (between ring inner edges)
const RAIL_Y = 704;

/* ------------------------------------------------------------ primitives */
function cap(ctx, str, x, y, o = {}) {
  mono(ctx, str, x, y, { size: 9.5, color: COL.whiteDim, alpha: 0.5, align: 'center', tracking: 2.1, ...o });
}

// ME = green ring + dot; YOU = blue ring + square. Always.
function token(ctx, x, y, kind, r, alpha = 1, o = {}) {
  if (alpha <= 0.002) return;
  const { glow = 0.18, pulse = 0 } = o;
  const base = kind === 'me' ? COL.green : COL.blue;
  const hi = kind === 'me' ? COL.greenHot : COL.blueHot;
  if (glow > 0) softGlow(ctx, x, y, r * 3.4, base, glow + 0.08 * pulse);
  ring(ctx, x, y, r, base, 0.94, Math.max(1.8, r * 0.07));
  ring(ctx, x, y, r + Math.max(5, r * 0.22), base, 0.28 + 0.14 * pulse, 1);
  if (kind === 'me') {
    dot(ctx, x, y, Math.max(3, r * 0.27), hi, 0.98);
  } else {
    const s = r * 0.64;
    ctx.save(); ctx.fillStyle = rgba(hi, 0.98); ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.restore();
  }
}

function strip(ctx, left, right, alpha = 1) {
  if (alpha <= 0.002) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  readoutRow(ctx, left, 1010, RAIL_Y, { size: 12, gap: 44, labelColor: COL.blueMid, valueColor: COL.white });
  if (right && right.length) readoutRow(ctx, right, 1718, RAIL_Y, { size: 12, gap: 36, align: 'right', labelColor: COL.blueMid, valueColor: COL.blueHot });
  ctx.restore();
}

/* ------------------------------------------------------- envelopes & waves */
// spectral profile: a handful of gaussian peaks across the 37 bins
function specPeak(u) {
  const peaks = [[0.10, 0.62, 0.055], [0.30, 1.0, 0.06], [0.52, 0.74, 0.06], [0.74, 0.92, 0.058], [0.91, 0.5, 0.05]];
  let v = 0.10;
  for (const [c, a, w] of peaks) v += a * Math.exp(-((u - c) * (u - c)) / (2 * w * w));
  return v;
}

function drawSpectrum(ctx, t, A, livePulse, alpha) {
  if (alpha <= 0.004) return;
  const n = 37, x0 = 1086, x1 = 1604, baseY = 656, HMAX = 54;
  ctx.save(); ctx.globalAlpha *= alpha;
  line(ctx, x0 - 12, baseY, x1 + 12, baseY, COL.blueMid, 0.55, 1);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const x = lerp(x0, x1, u);
    const shimmer = 0.80 + 0.20 * Math.sin(t * 9.1 + i * 1.13) * Math.sin(t * 5.7 + i * 0.47);
    const h = Math.max(1.4, HMAX * (0.12 + 0.88 * specPeak(u)) * A * shimmer * (1 + 0.12 * livePulse));
    const col = i % 6 === 4 ? COL.white : (i % 2 ? COL.blue : COL.blueHot);
    line(ctx, x, baseY, x, baseY - h, col, (0.42 + 0.42 * A) * (i % 4 === 0 ? 1 : 0.82), i % 4 === 0 ? 2.2 : 1.8, null, 'round');
    if (i % 6 === 4) dot(ctx, x, baseY - h, 2.0, COL.white, 0.8 * A);
  }
  // tiny captions flanking the analyser
  mono(ctx, 'SPECTRUM  /  37 BINS', x0 - 8, baseY + 18, { size: 8.5, color: COL.blueMid, alpha: 0.72, tracking: 2.0 });
  mono(ctx, 'HARMONICS  05 · 07 · 09', x1 + 8, baseY + 18, { size: 8.5, color: COL.blueMid, alpha: 0.72, tracking: 2.0, align: 'right' });
  ctx.restore();
}

/* phase meter for the lock section: green bead + blue bead on a small arc */
function drawPhaseMeter(ctx, t, dphi, dphi0, alpha) {
  if (alpha <= 0.004) return;
  const cx = CX, cy = 286, r = 20;
  ctx.save(); ctx.globalAlpha *= alpha;
  ring(ctx, cx, cy, r, COL.blueMid, 0.6, 1, 0, TAU, [2, 6]);
  ring(ctx, cx, cy, r + 8, COL.blueMid, 0.35, 1, 0, TAU);
  const a0 = -PI / 2;
  const a1 = a0 + dphi;
  if (dphi > 0.015) ring(ctx, cx, cy, r, COL.white, 0.65, 2.0, a0, a1);
  line(ctx, cx, cy - r - 7, cx, cy - r + 3, COL.whiteDim, 0.5, 1);
  // beads
  const gx = cx + Math.cos(a0) * r, gy = cy + Math.sin(a0) * r;
  const bx = cx + Math.cos(a1) * r, by = cy + Math.sin(a1) * r;
  softGlow(ctx, gx, gy, 22, COL.green, 0.3); dot(ctx, gx, gy, 4.6, COL.greenHot, 0.98);
  softGlow(ctx, bx, by, 22, COL.blue, 0.3); ctx.save(); ctx.translate(bx, by); ctx.rotate(PI / 4); ctx.fillStyle = rgba(COL.blueHot, 0.98); ctx.fillRect(-4, -4, 8, 8); ctx.restore();
  if (dphi < 0.05) { softGlow(ctx, gx, gy, 44, COL.white, 0.34); dot(ctx, gx, gy, 5.8, COL.white, 0.98); }
  cap(ctx, 'PHASE', cx, cy + 42, { size: 8, alpha: 0.55, tracking: 2.4 });
  ctx.restore();
}

/* ================================================================ public */
export function drawVibration(ctx, t) {
  const tV0 = V[0].start;              // If I can
  const tV1 = V[1].start;              // If I can feel your
  const tVib = CUE.vibrations;         // VIBRATIONS
  const tLock = CUE.thenCanV;          // Then I can
  const tFin = wt(V[4], 3);            // finally
  const tBe = wt(V[4], 4);             // be
  const tComp = CUE.completion;        // COMPLETION
  const tMerge = tFin;                 // rings start to converge on "finally"
  const tZero = tBe - 0.10;            // phase difference reaches 0 just before "be"
  const inA = 0.15 + 0.85 * smooth(clamp((t - T0) / 0.2));

  base(ctx, t, { grid: 0.46, warm: 0 });

  /* ---------------------------------------------------- continuous state */
  const livePulse = t < tMerge ? clamp(pulseAt(t, 0.16, ['kick'], 0.85)) : 0;
  const ramp1 = smooth(clamp((t - tV0) / Math.max(0.1, tV1 - tV0)));
  const ramp2 = smooth(clamp((t - tV1) / Math.max(0.1, tVib - tV1)));
  let A;
  if (t < tV1) A = 0.10 * ramp1;
  else if (t < tVib) A = 0.10 + 0.90 * Math.pow(ramp2, 1.3);
  else if (t < tMerge) A = lerp(1.0, 0.94, smooth(clamp((t - tLock) / Math.max(0.1, tMerge - tLock))));
  else A = 0.94 * (1 - smooth(clamp((t - tMerge) / Math.max(0.1, tComp - tMerge))));
  if (t >= tComp) A = 0;
  const Avis = A * 118 * (1 + 0.06 * livePulse);

  // wave frequency: rises with amplitude, settles during the lock
  let f;
  if (t < tVib) f = 0.50 + 4.90 * ramp2;
  else if (t < tLock) f = 5.40;
  else f = lerp(5.40, 2.70, smooth(clamp((t - tLock) / Math.max(0.1, tZero - tLock))));
  if (t >= tComp) f = 2.70;

  // phase difference
  const dphi0 = 1.36;
  const dphi = dphi0 * (1 - smooth(clamp((t - tLock) / Math.max(0.1, tZero - tLock))));
  const twMix = smooth(clamp((t - (tLock - 0.08)) / 0.34));       // single -> twin traces
  const vibMix = smooth(clamp((t - (tVib - 0.2)) / 0.36)) * (1 - smooth(clamp((t - (tLock - 0.26)) / 0.36)));

  // ring merge
  const m = smooth(clamp((t - tMerge) / Math.max(0.1, tComp - tMerge)));
  const rTok = lerp(26, 40, m);
  const xME = lerp(XL, CX, m), xYOU = lerp(XR, CX, m);
  const sep = Math.abs(xYOU - xME);
  const overlap = clamp(1 - sep / (2 * rTok));                    // 0..1
  const compA = smooth(clamp((t - (tComp - 0.26)) / 0.22));
  const settle = Math.exp(-Math.max(0, t - tComp) / 0.2);

  /* ---------------------------------------------------------------- stage */
  ctx.save();
  ctx.globalAlpha = inA;

  // ambience
  softGlow(ctx, CX, Y0, 460, COL.blue, 0.055 + 0.05 * A);
  softGlow(ctx, CX, Y0, 260, COL.blueHot, 0.05 + 0.07 * A);
  softGlow(ctx, xME, Y0, 90, COL.green, 0.10);
  softGlow(ctx, xYOU, Y0, 90, COL.blue, 0.10);

  // string axis + ticks
  line(ctx, XL - 26, Y0, XR + 26, Y0, COL.whiteDim, 0.18, 1);
  for (let i = 0; i <= 28; i++) {
    const x = lerp(XL, XR, i / 28);
    const big = i % 7 === 0;
    line(ctx, x, Y0 - (big ? 4.5 : 2.2), x, Y0 + (big ? 4.5 : 2.2), big ? COL.blue : COL.whiteDim, big ? 0.42 : 0.18, 1);
  }
  line(ctx, XL - 34, Y0 - 10, XL - 34, Y0 + 10, COL.blueMid, 0.5, 1.2);
  line(ctx, XR + 34, Y0 - 10, XR + 34, Y0 + 10, COL.blueMid, 0.5, 1.2);

  // --------------------------------------------------- wave + envelopes
  if (A > 0.003) {
    const uA = (u) => Math.sin(PI * clamp(u));
    const th = TAU * f * t;
    // standing-wave number grows 3 -> 5
    const nBase = 3 + 2 * ramp2;

    // envelopes + harmonics (vibrations window)
    if (vibMix > 0.004) {
      const env = (nodes, ampF, sign) => {
        const pts = [];
        for (let i = 0; i <= 150; i++) {
          const u = i / 150;
          pts.push([lerp(WX0, WX1, u), Y0 + sign * Avis * ampF * Math.abs(Math.sin(nodes * PI * u))]);
        }
        return pts;
      };
      polyline(ctx, env(nBase, 1.0, -1), COL.blue, 0.42 * vibMix, 1.1, false, [2, 7]);
      polyline(ctx, env(nBase, 1.0, 1), COL.blue, 0.42 * vibMix, 1.1, false, [2, 7]);
      polyline(ctx, env(nBase * 1.45, 0.52, -1), COL.green, 0.34 * vibMix, 1.0, false, [2, 8]);
      polyline(ctx, env(nBase * 1.45, 0.52, 1), COL.green, 0.34 * vibMix, 1.0, false, [2, 8]);
      // harmonic traces
      const harm = (nodes, ampF, ph, col, al, w) => {
        const pts = [];
        for (let i = 0; i <= 170; i++) {
          const u = i / 170;
          pts.push([lerp(WX0, WX1, u), Y0 + Avis * ampF * Math.sin(nodes * PI * u) * Math.cos(th + ph)]);
        }
        polyline(ctx, pts, col, al * vibMix, w);
      };
      harm(nBase * 1.45, 0.50, 1.15, COL.green, 0.62, 1.8);
      harm(nBase * 1.85, 0.32, 2.4, COL.blue, 0.58, 1.6);
      harm(nBase * 2.25, 0.20, 0.4, COL.white, 0.36, 1.2);
    }

    // single standing wave (fades as twin traces take over)
    const singleA = (1 - 0.9 * twMix);
    if (singleA > 0.01) {
      const pts = [];
      for (let i = 0; i <= 190; i++) {
        const u = i / 190;
        pts.push([lerp(WX0, WX1, u), Y0 + Avis * Math.sin(nBase * PI * u) * Math.cos(th)]);
      }
      polyline(ctx, pts, COL.blue, 0.24 * singleA, 7);
      polyline(ctx, pts, COL.blueHot, 0.95 * singleA, 2.6);
      polyline(ctx, pts, COL.white, 0.62 * singleA, 1.1);
    }

    // twin oscillators: ME (green, cos th) + YOU (blue, cos(th + dphi))
    if (twMix > 0.01) {
      const ptsG = [], ptsB = [], ptsW = [];
      for (let i = 0; i <= 190; i++) {
        const u = i / 190;
        const s = Avis * Math.sin(nBase * PI * u);
        const x = lerp(WX0, WX1, u);
        ptsG.push([x, Y0 + s * Math.cos(th)]);
        ptsB.push([x, Y0 + s * Math.cos(th + dphi)]);
        ptsW.push([x, Y0 + s * Math.cos(th)]);
      }
      const lockA = 1 - clamp(dphi / dphi0);
      polyline(ctx, ptsG, COL.green, 0.22 * twMix, 6.5);
      polyline(ctx, ptsG, COL.greenHot, 0.92 * twMix, 2.4);
      polyline(ctx, ptsB, COL.blue, 0.22 * twMix, 6.5);
      polyline(ctx, ptsB, COL.blueHot, 0.88 * twMix, 2.4);
      if (lockA > 0.02) polyline(ctx, ptsW, COL.white, 0.78 * lockA * twMix, 1.5);
      // nodes
      for (let k = 1; k < Math.round(nBase); k++) {
        const u = k / Math.round(nBase);
        dot(ctx, lerp(WX0, WX1, u), Y0, 2.4, COL.white, 0.5 * twMix);
      }
    }
  }

  // ------------------------------------------------------------ spectrum
  drawSpectrum(ctx, t, A, livePulse, clamp(A * 1.25) * (1 - compA));

  // --------------------------------------------------- ME / YOU end rings
  const tokA = 1 - smooth(clamp((m - 0.94) / 0.06));
  if (tokA > 0.004) {
    const rp = rTok * (1 + 0.03 * livePulse);
    token(ctx, xME, Y0, 'me', rp, tokA, { glow: 0.16 + 0.10 * overlap, pulse: livePulse });
    token(ctx, xYOU, Y0, 'you', rp, tokA, { glow: 0.16 + 0.10 * overlap, pulse: livePulse });
    const labA = (1 - smooth(clamp((m - 0.06) / 0.4))) * tokA;
    if (labA > 0.01) {
      mono(ctx, 'ME', xME, Y0 - rp - 22, { size: 11, color: COL.greenHot, alpha: 0.94 * labA, align: 'center', tracking: 2.4, weight: 500 });
      mono(ctx, 'YOU', xYOU, Y0 - rp - 22, { size: 11, color: COL.blueHot, alpha: 0.94 * labA, align: 'center', tracking: 2.4, weight: 500 });
      cap(ctx, 'OSC A', xME, Y0 - rp - 38, { size: 8.5, alpha: 0.5 * labA, tracking: 2.2, color: COL.green });
      cap(ctx, 'OSC B', xYOU, Y0 - rp - 38, { size: 8.5, alpha: 0.5 * labA, tracking: 2.2, color: COL.blue });
    }
    // Venn lens light between overlapping rings
    if (overlap > 0.01) {
      const midX = (xME + xYOU) / 2;
      const halfW = Math.max(0.1, rTok - sep / 2);
      const halfH = Math.sqrt(Math.max(0, rTok * rTok - (sep / 2) * (sep / 2)));
      ctx.save();
      const lg = ctx.createRadialGradient(midX, Y0, 0, midX, Y0, Math.max(halfW, halfH));
      lg.addColorStop(0, rgba(COL.white, 0.30 * overlap * tokA)); lg.addColorStop(0.6, rgba(COL.blueHot, 0.10 * overlap * tokA)); lg.addColorStop(1, rgba(COL.blueHot, 0));
      ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(midX, Y0, halfW, halfH, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  // -------------------------------------------------------- completion figure
  if (compA > 0.004) {
    ctx.save();
    ctx.globalAlpha = inA * compA;
    const cy = Y0;

    // light: lens fully lit -> white core
    softGlow(ctx, CX, cy, 320 + 40 * settle, COL.blue, 0.10 + 0.06 * settle);
    softGlow(ctx, CX, cy, 190 + 30 * settle, COL.white, 0.12 + 0.10 * settle);
    const core = ctx.createRadialGradient(CX, cy, 2, CX, cy, 112);
    core.addColorStop(0, rgba(COL.white, 0.42 + 0.14 * settle));
    core.addColorStop(0.34, rgba(COL.blueHot, 0.17 + 0.05 * settle));
    core.addColorStop(0.68, rgba(COL.blue, 0.06));
    core.addColorStop(1, rgba(COL.blue, 0));
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(CX, cy, 112, 0, TAU); ctx.fill();

    // expanding completion halo (decays quickly, then absolute stillness)
    for (let k = 0; k < 3; k++) {
      const q = clamp((t - tComp - k * 0.09) / 0.62);
      if (q > 0 && q < 1) ring(ctx, CX, cy, 100 + 118 * easeOutCubic(q), k === 0 ? COL.white : COL.blueHot, 0.44 * (1 - q) * (1 - q), 1.8);
    }

    // tick ring (60 ticks) — note the single off-grid blue tick: the residual.
    const RT = 104, nT = 60;
    for (let i = 0; i < nT; i++) {
      if (i === 54) continue;
      const an = i / nT * TAU - PI / 2;
      const big = i % 5 === 0;
      line(ctx, CX + Math.cos(an) * RT, cy + Math.sin(an) * RT, CX + Math.cos(an) * (RT + (big ? 13 : 7.5)), cy + Math.sin(an) * (RT + (big ? 13 : 7.5)),
        big ? COL.white : (i % 2 ? COL.blue : COL.blueHot), big ? 0.78 : 0.5, big ? 1.6 : 1.1);
    }
    {
      const an = 54 / nT * TAU - PI / 2 + 0.035; // a hair off the grid
      line(ctx, CX + Math.cos(an) * (RT - 2), cy + Math.sin(an) * (RT - 2), CX + Math.cos(an) * (RT + 19), cy + Math.sin(an) * (RT + 19), COL.blueHot, 0.88, 1.7);
      dot(ctx, CX + Math.cos(an) * (RT + 25), cy + Math.sin(an) * (RT + 25), 1.9, COL.blueHot, 0.6);
    }
    ring(ctx, CX, cy, 136, COL.blueMid, 0.34, 1, 0, TAU, [2, 10]);
    for (const [lab, an] of [['000', 0], ['090', PI / 2], ['180', PI], ['270', -PI / 2]]) {
      const horiz = Math.abs(Math.cos(an)) > 0.5;
      mono(ctx, lab, CX + Math.cos(an) * 156, cy + Math.sin(an) * 156 + (horiz ? -9 : 3.2), { size: 8.5, color: COL.whiteDim, alpha: 0.5, align: 'center', tracking: 1.6 });
    }

    // the complete circle: faint chromatic offsets + pure white ring
    ring(ctx, CX - 1.3, cy, 96, COL.green, 0.62, 2.0);
    ring(ctx, CX + 1.3, cy, 96, COL.blue, 0.72, 2.0);
    ring(ctx, CX, cy, 96, COL.white, 0.97, 2.6);
    ring(ctx, CX, cy, 86, COL.white, 0.30, 1.2);
    ring(ctx, CX, cy, 74, COL.blue, 0.34, 1);
    ring(ctx, CX, cy, 62, COL.green, 0.26, 1);
    // ghost ring, slightly off-axis (unease)
    ring(ctx, CX + 1.6, cy - 1.1, 98.6, COL.blueHot, 0.16, 1);

    // unified glyph: green ring + dot, blue ring + square (both at centre).
    // It lands just as the two moving tokens have finished converging.
    const coreA = smooth(clamp((t - (tComp - 0.12)) / 0.14));
    if (coreA > 0.004) {
      ctx.save(); ctx.globalAlpha *= coreA;
      token(ctx, CX, cy, 'me', 38, 1, { glow: 0.2 });
      token(ctx, CX, cy, 'you', 38, 1, { glow: 0.2 });
      // core
      softGlow(ctx, CX, cy, 54, COL.white, 0.26 + 0.14 * settle + 0.14 * (1 - coreA));
      ring(ctx, CX, cy, 20, COL.white, 0.72, 1.4);
      dot(ctx, CX, cy, 8.5 + 2.0 * settle, COL.white, 1);
      // small four-point marks
      for (let i = 0; i < 4; i++) {
        const an = i * PI / 2;
        line(ctx, CX + Math.cos(an) * 52, cy + Math.sin(an) * 52, CX + Math.cos(an) * 58, cy + Math.sin(an) * 58, COL.white, 0.5, 1.2);
      }
      ctx.restore();
    }

    // captions
    mono(ctx, 'RESONANCE  1.000', CX, 258, { size: 11, color: COL.blueHot, alpha: 0.86, align: 'center', tracking: 3.2, weight: 500 });
    line(ctx, CX - 96, 270, CX - 48, 270, COL.blueMid, 0.6, 1); line(ctx, CX + 48, 270, CX + 96, 270, COL.blueMid, 0.6, 1);
    mono(ctx, 'ME + YOU = ONE', CX, 604, { size: 11.5, color: COL.whiteDim, alpha: 0.82, align: 'center', tracking: 3.6, weight: 500 });
    line(ctx, CX - 140, 618, CX - 84, 618, COL.blueMid, 0.5, 1); line(ctx, CX + 84, 618, CX + 140, 618, COL.blueMid, 0.5, 1);
    dot(ctx, CX - 150, 618, 2.4, COL.blue, 0.8); dot(ctx, CX + 150, 618, 2.4, COL.blue, 0.8);

    ctx.restore();
  }

  // phase meter (lock section only)
  drawPhaseMeter(ctx, t, dphi, dphi0, twMix * (1 - smooth(clamp((t - (tComp - 0.2)) / 0.24))));

  ctx.restore();

  /* ------------------------------------------------------------ readouts */
  let left, right;
  if (t < tVib) {
    left = [{ k: 'AMPLITUDE', v: A.toFixed(3) }, { k: 'FREQUENCY', v: f.toFixed(2) + ' Hz' }];
    right = [{ k: 'MODE', v: t < tV1 ? 'SEEDING' : 'OSCILLATING' }];
  } else if (t < tLock) {
    left = [{ k: 'AMPLITUDE', v: A.toFixed(3) }, { k: 'FREQUENCY', v: f.toFixed(2) + ' Hz' }];
    right = [{ k: 'MODE', v: 'STANDING WAVE' }];
  } else if (t < tComp) {
    left = [{ k: 'PHASE DIFF', v: dphi.toFixed(3) + ' rad' }, { k: 'AMPLITUDE', v: A.toFixed(3) }];
    right = [{ k: 'MODE', v: 'PHASE LOCK' }, { k: 'FREQUENCY', v: f.toFixed(2) + ' Hz' }];
  } else {
    left = [{ k: 'LOCK', v: 'LOCKED' }, { k: 'PHASE', v: '0.000 rad' }];
    right = [{ k: 'RESIDUAL', v: '0.001', color: COL.whiteDim }, { k: 'AMPLITUDE', v: '0.000' }];
  }
  strip(ctx, left, right, inA * 0.97);

  /* -------------------------------------------------------------- overline */
  {
    const wins = [
      [T0, tVib, 'V.01', 'OSCILLATION / AMPLITUDE', 'TWO BODIES · ONE STRING', COL.blue],
      [tVib, tLock, 'V.02', 'RESONANCE / HARMONICS', 'MULTI-ENVELOPE · SPECTRUM', COL.blue],
      [tLock, tComp, 'V.03', 'PHASE LOCK / DIFFERENCE → 0', 'ME + YOU → 1', COL.blue],
      [tComp, T1 + 9, 'V.04', 'COMPLETION / RESONANCE', 'PHASE 0.000 · LOCKED', COL.blueHot],
    ];
    for (const [a, b, code, label, rl, col] of wins) {
      if (t >= a - 0.04 && t < b) {
        const al = smooth(clamp((t - a + 0.02) / 0.2)) * (b > T1 ? 1 : 1 - smooth(clamp((t - (b - 0.14)) / 0.16)));
        overline(ctx, code, label, al, col, rl);
        break;
      }
    }
  }

  /* ---------------------------------------------------------------- lyrics */
  // If I can / If I can feel your   ->  out when VIBRATIONS lands
  // Then I can / Then I can finally be -> out just before COMPLETION
  const lyr = { x: 148, size: 82, maxW: 690, outDur: 0.16, hi: COL.blueHot, keywordColor: COL.blueHot, rest: COL.white, rise: 14 };
  const out1 = tVib - 0.12, out2 = tComp - 0.10;
  drawLyric(ctx, t, V[0], { ...lyr, y: 326, out: out1 });
  drawLyric(ctx, t, V[1], { ...lyr, y: 404, out: out1 });
  drawLyric(ctx, t, V[3], { ...lyr, y: 326, out: out2 });
  drawLyric(ctx, t, V[4], { ...lyr, y: 404, out: out2 });

  /* ---------------------------------------------------------- keyword band */
  bandKeyword(ctx, t, {
    str: 'VIBRATIONS', start: CUE.vibrations, out: CUE.thenCanV - 0.24,
    maxSize: 232, maxW: 1640, label: 'OUTPUT', index: 'RESONANCE · HARMONICS 05 / 07 / 09',
    color: COL.white, accent: COL.blue, labelColor: COL.blue, indexColor: COL.whiteDim, x: 148, y: 956, tracking: 6,
  });
  bandKeyword(ctx, t, {
    str: 'COMPLETION', start: CUE.completion,
    maxSize: 232, maxW: 1640, label: 'OUTPUT', index: 'STATE 11 / 19 · HOLD',
    color: COL.white, accent: COL.blueHot, labelColor: COL.blueHot, indexColor: COL.whiteDim, x: 148, y: 956, tracking: 6,
  });
}

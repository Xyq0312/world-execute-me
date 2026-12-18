// Shared visual vocabulary for the continuation (60.000 – 211.900 s).
// Everything here is deliberately built from the same primitives as the first-60 film:
// ink + terminal green + cold blue + warm white, amber for stimulation/love,
// and a strictly controlled red that enters only with ILLEGAL ARGUMENTS / EXECUTION.
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  easeOutExpo, rgba, FONT, text, mono, sans, wordsLine, displayWord, displayWordWidth, fitSize,
  line, polyline, dot, ring, cross, cornerBrackets, ruler, readout, measureText, setFont, setTracking,
  hash1,
} from '../lib.js';
import { CUE, LINES, lineOf, pulseAt, energyAt, sectionAt, SECTIONS } from './cues.js';

export const RED = {
  main: '#FF6F5E',
  hot: '#FFD2C9',
  mid: '#D14A3C',
  dim: '#7A2D25',
  deep: '#2B100E',
};

let VIG = null, DOTS = null;
export function initAfter(vignette, dots) { VIG = vignette; DOTS = dots; }

export function base(ctx, t, opts = {}) {
  const { grid = 0.48, warm = 0, danger = 0 } = opts;
  ctx.save();
  if (VIG) ctx.drawImage(VIG, 0, 0); else { ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, W, H); }
  if (DOTS) { ctx.save(); ctx.globalAlpha = grid; ctx.drawImage(DOTS, 0, 0); ctx.restore(); }
  if (warm > 0) {
    const g = ctx.createRadialGradient(W * 0.58, H * 0.44, 40, W * 0.58, H * 0.44, 900);
    g.addColorStop(0, rgba(COL.amber, 0.05 * warm)); g.addColorStop(1, rgba(COL.amber, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (danger > 0) {
    const g = ctx.createRadialGradient(W * 0.55, H * 0.46, 80, W * 0.55, H * 0.46, 1000);
    g.addColorStop(0, rgba(RED.main, 0.075 * danger)); g.addColorStop(1, rgba(RED.main, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

export function softGlow(ctx, x, y, r, col = COL.green, a = 0.2) {
  if (a <= 0.0005 || r <= 0) return;
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.45, rgba(col, a * 0.34)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.restore();
}

// Soft ink gradient behind the left lyric column so diagrams never fight the words.
export function lyricBacking(ctx, alpha = 1, y0 = 246, y1 = 568, x1 = 900) {
  if (alpha <= 0.001) return;
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, x1, 0);
  g.addColorStop(0, rgba(COL.ink, 0.78 * alpha));
  g.addColorStop(0.56, rgba(COL.ink, 0.62 * alpha));
  g.addColorStop(1, rgba(COL.ink, 0));
  ctx.fillStyle = g; ctx.fillRect(0, y0, x1, y1 - y0);
  ctx.restore();
}

// Small overline: code + rule + label on the left; collection tag on the right.
export function overline(ctx, code, label, alpha = 1, color = COL.green, rightLabel = null) {
  if (alpha <= 0.001) return;
  const x = 150, y = 202;
  ctx.save(); ctx.globalAlpha = alpha;
  dot(ctx, x + 4, y - 4, 3, color, 0.95);
  ctx.save(); ctx.strokeStyle = rgba(color, 0.32); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + 4, y - 4, 7.5, 0, TAU); ctx.stroke(); ctx.restore();
  mono(ctx, code, x + 20, y, { size: 12, color, weight: 500, tracking: 2.6 });
  const cw = measureText(ctx, code, { family: FONT.mono, size: 12, weight: 500, tracking: 2.6 }).width;
  line(ctx, x + 20 + cw + 14, y - 4, x + 20 + cw + 44, y - 4, color, 0.6, 1);
  mono(ctx, label, x + 20 + cw + 58, y, { size: 11.5, color: COL.whiteDim, alpha: 0.78, tracking: 2.2 });
  if (rightLabel) mono(ctx, rightLabel, 1774, y, { size: 10.5, color: COL.whiteDim, alpha: 0.46, align: 'right', tracking: 1.9 });
  ctx.restore();
}

// ---------- lyric rendering ----------
function pickWordColor(w, i, line, opts) {
  const hi = opts.hi ?? COL.greenHot;
  const rest = opts.rest ?? COL.white;
  const keywordColor = opts.keywordColor ?? COL.greenHot;
  if (opts.colors && opts.colors[i] != null) return opts.colors[i];
  if (opts.colors && opts.colors[w.text] != null) return opts.colors[w.text];
  if (opts.mono) return opts.monoColor ?? rest;
  // keyword highlighting: any word whose start matches a keyword onset
  const kw = (line.keywords || []).find(k => Math.abs(k.start - w.start) < 0.055 || k.text === w.text);
  if (kw) {
    if (opts.keywordColors && opts.keywordColors[kw.text] != null) return opts.keywordColors[kw.text];
    return keywordColor;
  }
  if (i === 0) return hi;
  return rest;
}

// Draw one lyric line in a fixed column. Word times are absolute, from cues.js.
// opts.out = absolute fade-out start; opts.delay = optional extra hidden-until time.
export function drawLyric(ctx, t, id, opts = {}) {
  const ln = typeof id === 'string' ? lineOf(id) : id;
  if (!ln) return;
  const {
    x = 148, y = 320, size = 82, alpha = 1, out = null, outDur = 0.24,
    maxW = 690, lineH = null, wordDur = 0.24, stagger = 0.024, rise = 16,
    family = FONT.serif, style = 'italic', tracking = 0.2, weight = 400,
    hideBefore = null, align = 'left', keywordColor = COL.greenHot, keywordColors = null,
  } = opts;
  const start = hideBefore != null ? hideBefore : ln.start;
  if (t < start - 0.02) return;
  const outA = out != null ? 1 - easeInCubic(clamp((t - out) / outDur)) : 1;
  if (outA <= 0.001) return;
  const words = ln.words && ln.words.length ? ln.words : [{ text: ln.text, start: ln.start, end: ln.end }];
  const str = words.map(w => w.text).join(' ');
  const sz = Math.min(size, fitSize(ctx, str, { family, weight, style, tracking }, maxW, size));
  setFont(ctx, { family, size: sz, weight, style }); setTracking(ctx, tracking);
  const sp = ctx.measureText(' ').width; setTracking(ctx, 0);
  // budget: shrink the space or the whole line if a long line would overflow
  let wds = words.map(w => {
    setFont(ctx, { family, size: sz, weight, style }); setTracking(ctx, tracking);
    const ww = ctx.measureText(w.text).width; setTracking(ctx, 0); return ww;
  });
  let total = wds.reduce((a, b) => a + b, 0) + sp * Math.max(0, words.length - 1);
  let scale = 1;
  if (total > maxW) scale = maxW / total;
  const szF = sz * scale, spF = sp * scale;
  setFont(ctx, { family, size: szF, weight, style }); setTracking(ctx, tracking);
  const drawW = wds.map(w => w * scale);
  setTracking(ctx, 0);
  total = drawW.reduce((a, b) => a + b, 0) + spF * Math.max(0, words.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const wt = w.start != null ? w.start : ln.start + i * 0.07;
    let p = clamp((t - wt) / wordDur);
    p = p <= 0 ? 0 : easeOutCubic(p);
    if (p > 0) {
      const c = pickWordColor(w, i, ln, { keywordColor, keywordColors, ...opts });
      const dy = (1 - p) * rise;
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx - 3, y + dy - szF * 1.28, drawW[i] + 8, szF * 1.9);
      ctx.clip();
      ctx.fillStyle = rgba(c, alpha * outA * p);
      ctx.font = `${style} ${weight} ${szF}px ${family}`;
      ctx.letterSpacing = `${tracking}px`;
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(w.text, cx, y + dy);
      ctx.restore();
    }
    cx += drawW[i] + spF;
  }
  return { size: szF, width: total };
}

// Draw a group of lines stacked in the lyric column. Lines stay on screen until `out`.
export function drawLyricGroup(ctx, t, ids, opts = {}) {
  const { y = 306, lineH = 78, size = 78, out = null, ...rest } = opts;
  ids.forEach((id, i) => {
    drawLyric(ctx, t, id, { ...rest, y: y + i * lineH, size, out });
  });
}

// ---------- large keyword band ----------
// Mirrors the first-60 "OUTPUT" band at the bottom of the frame.
export function bandKeyword(ctx, t, o) {
  const {
    str, start, out, maxSize = 232, label = '', index = '', color = COL.white, maxW = 1640,
    tracking = 5, x = 148, y = 956, center = null, squeeze = null, accent = COL.green,
    labelColor = null, indexColor = null, alpha = 1, family = FONT.display, weight = 500,
  } = o;
  if (t < start) return 0;
  const size = fitSize(ctx, str, { family, weight, style: 'normal', tracking }, maxW, maxSize);
  const outA = out != null ? 1 - easeInCubic(clamp((t - out) / 0.26)) : 1;
  if (outA <= 0.001) return 0;
  const a = easeOutCubic(clamp((t - start) / 0.42));
  ctx.save(); ctx.globalAlpha = alpha * outA;
  line(ctx, 92, 748, 92 + (1828 - 92) * a, 748, COL.greenDim, 0.5, 1);
  line(ctx, 92, 748, 92 + 72 * a, 748, accent, 0.95, 1.8);
  mono(ctx, label || 'OUTPUT', 150, 731, { size: 11.5, color: labelColor || accent, alpha: 0.9, tracking: 2.2, weight: 500 });
  mono(ctx, index, 1828, 731, { size: 10.5, color: indexColor || COL.whiteDim, alpha: 0.5, align: 'right', tracking: 1.9 });
  ctx.restore();
  if (center != null) {
    const w = displayWordWidth(ctx, str, { family, size, weight, tracking });
    const sx = squeeze != null ? squeeze : 1;
    ctx.save();
    ctx.translate(center, 0); ctx.scale(sx, 1); ctx.translate(-center, 0);
    displayWord(ctx, str, center, y, t, start, { family, size, tracking, color, weight, align: 'center', tOut: out, outDur: 0.26, stagger: 0.013, dur: 0.3, rise: 26, scale: 0.955, alpha });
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
  return displayWord(ctx, str, x, y, t, start, { family, size, tracking, color, weight, tOut: out, outDur: 0.26, stagger: 0.013, dur: 0.3, rise: 26, scale: 0.955, alpha });
}

// A bottom keyword that is intentionally too wide/too quiet: used for stacked repetition.
export function ghostWord(ctx, str, x, y, t, start, o = {}) {
  const { size = 120, color = COL.whiteDim, alpha = 0.16, tracking = 3, out = null, align = 'left' } = o;
  if (t < start) return;
  const outA = out != null ? 1 - easeOutCubic(clamp((t - out) / 0.3)) : 1;
  if (outA <= 0) return;
  const a = easeOutCubic(clamp((t - start) / 0.45)) * outA * alpha;
  displayWord(ctx, str, x, y, t, start, { size, tracking, color, weight: 500, align, alpha: a, stagger: 0.01, dur: 0.25, rise: 10 });
}

// ---------- ME / YOU emblem ----------
// The interlocked-ring emblem from the first-60 finale, reusable across the continuation.
export function ringPair(ctx, o = {}) {
  const {
    cx = 0, cy = 0, or = 122, sep = 62, t = 0, alpha = 1, beat = 0, pulse = 0, labels = true,
    meColor = COL.green, meHot = COL.greenHot, youColor = COL.blue, youHot = COL.blueHot,
    core = true, ticks = true, lens = true, scale = 1, labelSize = 11,
    meLabel = 'ME', youLabel = 'YOU', orbit = true, ringWidth = 2.4,
  } = o;
  if (alpha <= 0.001) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.translate(cx, cy); ctx.scale(scale, scale);
  const p = 1 + 0.018 * pulse + 0.012 * beat;
  if (orbit) {
    const rx = or * 2.82, ry = or * 1.18, rot = -0.2;
    ctx.save(); ctx.rotate(rot);
    ctx.strokeStyle = rgba(youColor, 0.26); ctx.lineWidth = 1.1; ctx.setLineDash([3, 10]);
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU); ctx.stroke();
    for (let k = 0; k < 48; k++) {
      const a = k / 48 * TAU + t * 0.045;
      if (k % 6 === 0) dot(ctx, Math.cos(a) * rx, Math.sin(a) * ry, 2.0, youColor, 0.65);
    }
    ctx.restore();
  }
  ctx.save(); ctx.scale(p, p);
  if (lens) {
    const lg = ctx.createRadialGradient(0, 0, 2, 0, 0, or * 1.15);
    lg.addColorStop(0, rgba(COL.white, 0.22 + 0.16 * pulse)); lg.addColorStop(0.45, rgba(COL.white, 0.06)); lg.addColorStop(1, rgba(COL.white, 0));
    ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(0, 0, or * 0.36, or * 0.97, 0, 0, TAU); ctx.fill();
  }
  ring(ctx, -sep, 0, or, meColor, 0.18, 8); ring(ctx, sep, 0, or, youColor, 0.18, 8);
  ring(ctx, -sep, 0, or, meHot, 0.94, ringWidth); ring(ctx, sep, 0, or, youHot, 0.94, ringWidth);
  if (ticks) {
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * TAU + t * 0.16;
      const r1 = or + 6, r2 = or + (k % 4 === 0 ? 16 : 11);
      dot(ctx, -sep + Math.cos(a) * r1, Math.sin(a) * r1, 1.8, meColor, 0.72);
      dot(ctx, sep + Math.cos(a + 0.2) * r1, Math.sin(a + 0.2) * r1, 1.8, youColor, 0.72);
    }
    for (const sy of [-1, 1]) {
      const yy = sy * Math.sqrt(Math.max(0, or * or - sep * sep));
      line(ctx, -sep, yy, sep, yy, COL.white, 0.32, 1.2);
      dot(ctx, 0, yy, 2.6, COL.white, 0.8);
    }
  }
  if (core) {
    ring(ctx, 0, 0, 22 + 4 * pulse, COL.white, 0.7, 1.5);
    ring(ctx, 0, 0, 36 + 12 * pulse, COL.white, 0.22 + 0.18 * pulse, 1);
    cross(ctx, 0, 0, 56 + 10 * pulse, COL.whiteDim, 0.42, 1);
    dot(ctx, 0, 0, 7.5 + 3 * pulse, COL.white, 1);
    dot(ctx, 0, 0, 30 + 12 * pulse, COL.white, 0.12);
  }
  if (labels) {
    mono(ctx, meLabel, -sep - 10, -or - 24, { size: labelSize, color: meHot, alpha: 0.9, tracking: 2.2, weight: 500 });
    mono(ctx, youLabel, sep + 12, or + 32, { size: labelSize, color: youHot, alpha: 0.9, tracking: 2.2, weight: 500 });
  }
  ctx.restore();
  ctx.restore();
}

// Determine the ambient pulse from the full accents list.
export function kickPulse(t, decay = 0.16, window = 0.9) {
  return clamp(pulseAt(t, decay, ['kick'], window));
}

export function stepPulse(t, step, decay = 0.12) {
  // non-periodic helper: pulse from explicit step list (sorted absolute times)
  let p = 0;
  for (const s of step) {
    if (s > t + 0.001) continue;
    const dt = t - s;
    if (dt > 1.2) break;
    p = Math.max(p, Math.exp(-dt / decay));
  }
  return p;
}

export function sectionProgress(t, sec) {
  return clamp((t - sec.start) / Math.max(0.001, sec.end - sec.start));
}

// text helper for tiny instrument annotations
export function note(ctx, str, x, y, o = {}) {
  return mono(ctx, str, x, y, { size: 10.5, color: COL.whiteDim, alpha: 0.52, tracking: 2.0, ...o });
}

// A thin instrument bracket enclosing a region.
export function bracket(ctx, x, y, w, h, color = COL.greenDim, alpha = 0.6, len = 14) {
  cornerBrackets(ctx, x, y, w, h, len, color, alpha, 1);
}

// Draw a row of small readout blocks: [{k, v, color?}]
export function readoutRow(ctx, items, x, y, o = {}) {
  const { size = 11.5, gap = 34, align = 'left', alpha = 1, labelColor = COL.greenMid, valueColor = COL.white } = o;
  let cursor = x;
  if (align === 'right') {
    let total = 0;
    for (let i = 0; i < items.length; i++) {
      const lw = measureText(ctx, items[i].k, { family: FONT.mono, size, weight: 400, tracking: 1.5 }).width;
      const vw = measureText(ctx, items[i].v, { family: FONT.mono, size, weight: 500, tracking: 1.5 }).width;
      total += lw + 8 + vw + (i < items.length - 1 ? gap : 0);
    }
    cursor = x - total;
  }
  for (const it of items) {
    readout(ctx, it.k, it.v, cursor, y, { size, color: it.color || valueColor, labelColor: it.labelColor || labelColor, alpha, valueColor: it.valueColor || it.color || valueColor });
    const lw = measureText(ctx, it.k, { family: FONT.mono, size, weight: 400, tracking: 1.5 }).width;
    const vw = measureText(ctx, it.v, { family: FONT.mono, size, weight: 500, tracking: 1.5 }).width;
    cursor += lw + 8 + vw + gap;
  }
}

// deterministically sample a waveform value with a soft attack (for purr / vibration plots)
export function signal(t, freq = 2, phase = 0) {
  return Math.sin(t * TAU * freq + phase);
}

export { CUE, LINES, lineOf, pulseAt, energyAt, sectionAt, SECTIONS };

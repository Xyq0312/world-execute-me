// Core helpers: math, color, typography, diagrams.
export const W = 1920, H = 1080;
export const TAU = Math.PI * 2;
export const PI = Math.PI;

export const COL = {
  ink: '#050A08',
  inkDeep: '#030605',
  inkLift: '#0A1512',
  inkLine: '#11201B',
  green: '#8BF0AE',
  greenHot: '#C6FFD9',
  greenMid: '#47B982',
  greenDim: '#255E49',
  greenDeep: '#123327',
  blue: '#8DB6F2',
  blueHot: '#C9DDFF',
  blueMid: '#527DBD',
  blueDim: '#273F64',
  blueDeep: '#142238',
  white: '#F4F0E4',
  whiteDim: '#C8C5BA',
  amber: '#F2B45F',
  amberHot: '#FFD79B',
  amberDim: '#8A5A28',
  amberDeep: '#3B2812',
};

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const invLerp = (a, b, x) => clamp((x - a) / (b - a));
export const remap = (x, a, b, c, d, c2) => { const u = clamp((x - a) / (b - a)); return c + (d - c) * u; };
export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
export const smoother = (u) => { u = clamp(u); return u * u * u * (u * (u * 6 - 15) + 10); };
export const easeInQuad = (u) => { u = clamp(u); return u * u; };
export const easeOutQuad = (u) => { u = clamp(u); return 1 - (1 - u) * (1 - u); };
export const easeInCubic = (u) => { u = clamp(u); return u * u * u; };
export const easeOutCubic = (u) => { u = clamp(u); return 1 - Math.pow(1 - u, 3); };
export const easeInOutCubic = (u) => { u = clamp(u); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const easeOutQuart = (u) => { u = clamp(u); return 1 - Math.pow(1 - u, 4); };
export const easeOutQuint = (u) => { u = clamp(u); return 1 - Math.pow(1 - u, 5); };
export const easeInOutQuint = (u) => { u = clamp(u); return u < 0.5 ? 16 * u ** 5 : 1 - Math.pow(-2 * u + 2, 5) / 2; };
export const easeInOutExpo = (u) => { u = clamp(u); return u === 0 ? 0 : u === 1 ? 1 : u < 0.5 ? Math.pow(2, 20 * u - 10) / 2 : (2 - Math.pow(2, -20 * u + 10)) / 2; };
export const easeOutExpo = (u) => { u = clamp(u); return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u); };
export const easeInExpo = (u) => { u = clamp(u); return u <= 0 ? 0 : Math.pow(2, 10 * u - 10); };
export const easeOutBack = (u, s = 1.25) => { u = clamp(u); return 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2); };
export const easeOutElastic = (u) => {
  u = clamp(u);
  if (u === 0 || u === 1) return u;
  return Math.pow(2, -10 * u) * Math.sin((u * 10 - 0.75) * (TAU / 3)) + 1;
};

// smooth interval window: 0 before a, rises to 1 over fi, holds, falls over fo ending at b
export function win(t, a, b, fi = 0.25, fo = 0.25) {
  if (t <= a || t >= b) return 0;
  const p = Math.min(easeOutCubic(clamp((t - a) / Math.max(1e-6, fi))), 1 - easeInCubic(clamp((t - (b - fo)) / Math.max(1e-6, fo))));
  return clamp(p);
}
export function fadeIn(t, a, dur = 0.3, ease = easeOutCubic) { return ease(clamp((t - a) / Math.max(1e-6, dur))); }
export function fadeOut(t, a, dur = 0.3, ease = easeInCubic) { return ease(clamp((t - a) / Math.max(1e-6, dur))); }

// deterministic hash / noise
export function hash1(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}
export function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}
export function noise1(x) {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash1(i), hash1(i + 1), u);
}
export function noise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

export function rgba(hex, a = 1) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r},${g},${b},${clamp(a)})`;
}
export function mixHex(a, b, u) {
  const pa = parseInt(a.replace('#', ''), 16), pb = parseInt(b.replace('#', ''), 16);
  const ar = (pa >> 16) & 255, ag = (pa >> 8) & 255, ab = pa & 255;
  const br = (pb >> 16) & 255, bg = (pb >> 8) & 255, bb = pb & 255;
  const r = Math.round(lerp(ar, br, u)), g = Math.round(lerp(ag, bg, u)), bl = Math.round(lerp(ab, bb, u));
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

// ---------- Typography ----------
export const FONT = {
  serif: '"Instrument Serif", Georgia, serif',
  display: '"Bodoni Moda", "Instrument Serif", Georgia, serif',
  sans: 'Inter, "Segoe UI", sans-serif',
  mono: '"IBM Plex Mono", Consolas, monospace',
};

export function setFont(ctx, { family = FONT.serif, size = 48, weight = 400, style = 'normal', stretch = 'normal' } = {}) {
  ctx.font = `${style} ${weight} ${size}px ${family}`;
  ctx.fontStretch = stretch;
}

export function setTracking(ctx, px = 0) {
  // Chromium canvas letterSpacing (px number or string)
  ctx.letterSpacing = `${px}px`;
}

export function measureText(ctx, text, opts = {}) {
  setFont(ctx, opts);
  setTracking(ctx, opts.tracking || 0);
  const m = ctx.measureText(text);
  setTracking(ctx, 0);
  const width = m.width;
  return { width, ascent: m.actualBoundingBoxAscent, descent: m.actualBoundingBoxDescent, left: m.actualBoundingBoxLeft, right: m.actualBoundingBoxRight };
}

// Draw a plain single line. align: left|center|right. baseline: alphabetic|middle|top|bottom
export function text(ctx, str, x, y, o = {}) {
  const { color = COL.white, alpha = 1, align = 'left', baseline = 'alphabetic', tracking = 0 } = o;
  if (alpha <= 0.001) return 0;
  setFont(ctx, o); setTracking(ctx, tracking);
  ctx.textAlign = align; ctx.textBaseline = baseline;
  ctx.fillStyle = rgba(color, alpha);
  ctx.fillText(str, x, y);
  setTracking(ctx, 0);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  return ctx.measureText(str).width;
}

// Find a font size so that `str` fits maxWidth at a reference size of 100.
export function fitSize(ctx, str, opts, maxWidth, maxSize = 400) {
  setFont(ctx, { ...opts, size: 100 }); setTracking(ctx, opts.tracking || 0);
  const w100 = ctx.measureText(str).width;
  setTracking(ctx, 0);
  return Math.min(maxSize, Math.max(8, 100 * maxWidth / Math.max(1, w100)));
}

export function mono(ctx, str, x, y, o = {}) {
  return text(ctx, str, x, y, { family: FONT.mono, weight: 400, size: 15, color: COL.whiteDim, tracking: 0.8, ...o });
}
export function sans(ctx, str, x, y, o = {}) {
  return text(ctx, str, x, y, { family: FONT.sans, weight: 500, size: 18, color: COL.white, tracking: 0.6, ...o });
}

// Text with a left-to-right clip reveal. `p` 0..1.
export function textMasked(ctx, str, x, y, o = {}, p = 1, revealDir = 'lr') {
  if (p <= 0) return;
  const { align = 'left' } = o;
  const m = measureText(ctx, str, o);
  let x0 = x;
  if (align === 'center') x0 = x - m.width / 2;
  else if (align === 'right') x0 = x - m.width;
  const pad = 16;
  ctx.save();
  ctx.beginPath();
  if (revealDir === 'lr') ctx.rect(x0 - pad, y - (o.size || 48) * 1.3, (m.width + pad * 2) * clamp(p), (o.size || 48) * 2.0);
  else ctx.rect(x0 + m.width * (1 - clamp(p)) - pad, y - (o.size || 48) * 1.3, (m.width + pad * 2) * clamp(p), (o.size || 48) * 2.0);
  ctx.clip();
  text(ctx, str, x, y, o);
  ctx.restore();
}

// Rich line of words with per-word timing. words: [{s, t?, c?, w?}] — t is absolute time.
// First word is visible at `t0` exactly (if its own t absent). Everything readable by t0+~0.2s.
export function wordsLine(ctx, words, x, y, t, o = {}) {
  const {
    family = FONT.serif, size = 84, weight = 400, style = 'italic',
    tracking = 0, color = COL.white, alpha = 1, align = 'left', baseline = 'alphabetic',
    rise = 14, dur = 0.24, stagger = 0.028, t0 = null,
  } = o;
  setFont(ctx, { family, size, weight, style }); setTracking(ctx, tracking);
  const spaceW = ctx.measureText(' ').width;
  let total = 0;
  const widths = [];
  for (const w of words) { const ww = ctx.measureText(w.s).width; widths.push(ww); total += ww; }
  total += spaceW * Math.max(0, words.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const startT = t0 ?? (words[0] && words[0].t != null ? words[0].t : 0);
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const wt = w.t != null ? w.t : startT + i * 0.08;
    let p = clamp((t - wt) / dur);
    p = p <= 0 ? 0 : easeOutCubic(p);
    if (p > 0) {
      const dy = (1 - p) * rise;
      ctx.save();
      // per-word light clip for crisp emergence
      ctx.beginPath();
      ctx.rect(cx - 4, y + dy - size * 1.25, widths[i] + 8, size * 1.85);
      ctx.clip();
      ctx.fillStyle = rgba(w.c || color, alpha * p);
      ctx.textAlign = 'left'; ctx.textBaseline = baseline;
      ctx.fillText(w.s, cx, y + dy);
      ctx.restore();
    }
    cx += widths[i] + spaceW;
  }
  setTracking(ctx, 0);
  return total;
}

// Per-letter display keyword. Returns total width.
export function displayWord(ctx, str, x, y, t, start, o = {}) {
  const {
    family = FONT.display, size = 210, weight = 500, tracking = 6, color = COL.white,
    align = 'left', alpha = 1, tOut = null, outDur = 0.24, stagger = 0.018, dur = 0.32,
    rise = 26, scale = 0.965, style = 'normal', shadow = null,
  } = o;
  if (t < start) return 0;
  const out = tOut != null ? 1 - easeInCubic(clamp((t - tOut) / outDur)) : 1;
  if (out <= 0) return 0;
  setFont(ctx, { family, size, weight, style }); setTracking(ctx, tracking);
  const chars = [...str];
  const ws = chars.map(c => ctx.measureText(c).width);
  const trackTotal = tracking * Math.max(0, chars.length - 1);
  const total = ws.reduce((a, b) => a + b, 0) + trackTotal;
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const active = clamp((t - start) / 0.9);
  for (let i = 0; i < chars.length; i++) {
    const p = easeOutCubic(clamp((t - start - i * stagger) / dur));
    if (p > 0) {
      const dy = (1 - p) * rise;
      const sc = lerp(scale, 1, p);
      ctx.save();
      ctx.translate(cx + ws[i] / 2, y + dy);
      ctx.scale(sc, sc);
      ctx.fillStyle = rgba(color, alpha * out * p);
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if (shadow) { ctx.shadowColor = shadow; ctx.shadowBlur = 24; }
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
    }
    cx += ws[i] + (i < chars.length - 1 ? tracking * active : 0);
  }
  setTracking(ctx, 0);
  return total;
}

export function displayWordWidth(ctx, str, o = {}) {
  setFont(ctx, o); setTracking(ctx, o.tracking || 0);
  const w = ctx.measureText(str).width;
  setTracking(ctx, 0);
  return w;
}

// Draw text along a circular arc. Letters sit on the circle, rotated tangentially.
// ang0..ang1 in radians; angle 0 = +x, negative = above center. clockwise sweep if ang1>ang0.
export function arcText(ctx, str, cx, cy, radius, ang0, ang1, o = {}) {
  const {
    family = FONT.display, size = 62, weight = 500, tracking = 4, color = COL.white,
    alpha = 1, align = 'left', t = 0, start = -999, dur = 0.35, stagger = 0.025, out = 1,
  } = o;
  if (alpha <= 0 || out <= 0) return;
  setFont(ctx, { family, size, weight, style: o.style || 'normal' });
  const chars = [...str];
  const ws = chars.map(c => ctx.measureText(c).width + tracking);
  const total = ws.reduce((a, b) => a + b, 0) - tracking;
  // compute angle extent from total length along radius
  const arcLen = (ang1 - ang0) * radius;
  const anglePerPx = arcLen / Math.max(1, total);
  let ang = ang0 + (align === 'center' ? ((ang1 - ang0) - total * anglePerPx) / 2 : align === 'right' ? (ang1 - ang0) - total * anglePerPx : 0);
  for (let i = 0; i < chars.length; i++) {
    const a = ang + (ws[i] - tracking) * 0.5 * anglePerPx;
    const p = easeOutCubic(clamp((t - start - i * stagger) / dur));
    if (p > 0) {
      ctx.save();
      ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      ctx.rotate(a + PI / 2);
      ctx.fillStyle = rgba(color, alpha * out * p);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
    }
    ang += ws[i] * anglePerPx;
  }
}

// ---------- Drawing helpers ----------
export function line(ctx, x1, y1, x2, y2, color = COL.green, alpha = 1, width = 1, dash = null, cap = 'butt') {
  if (alpha <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.strokeStyle = rgba(color, alpha);
  ctx.lineWidth = width; ctx.lineCap = cap;
  if (dash) ctx.setLineDash(dash);
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.restore();
}

export function polyline(ctx, pts, color = COL.green, alpha = 1, width = 1, closed = false, dash = null, cap = 'round', join = 'round') {
  if (alpha <= 0 || pts.length < 2) return;
  ctx.save();
  ctx.beginPath();
  ctx.strokeStyle = rgba(color, alpha);
  ctx.lineWidth = width; ctx.lineCap = cap; ctx.lineJoin = join;
  if (dash) ctx.setLineDash(dash);
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (closed) ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

export function dot(ctx, x, y, r, color = COL.green, alpha = 1) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.fillStyle = rgba(color, alpha);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.restore();
}

export function ring(ctx, cx, cy, r, color = COL.green, alpha = 1, width = 1, a0 = 0, a1 = TAU, dash = null) {
  if (alpha <= 0 || r <= 0) return;
  ctx.save();
  ctx.strokeStyle = rgba(color, alpha);
  ctx.lineWidth = width; ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke();
  ctx.restore();
}

export function cross(ctx, x, y, s, color = COL.whiteDim, alpha = 0.5, width = 1) {
  line(ctx, x - s, y, x + s, y, color, alpha, width);
  line(ctx, x, y - s, x, y + s, color, alpha, width);
}

export function cornerBrackets(ctx, x, y, w, h, len = 20, color = COL.green, alpha = 0.7, width = 1.5) {
  const cs = [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]];
  for (const [px, py, dx, dy] of cs) {
    line(ctx, px, py, px + dx * len, py, color, alpha, width);
    line(ctx, px, py, px, py + dy * len, color, alpha, width);
  }
}

export function arrowHead(ctx, x, y, ang, size = 10, color = COL.green, alpha = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-size, size * 0.45); ctx.lineTo(-size, -size * 0.45); ctx.closePath();
  ctx.fillStyle = rgba(color, alpha); ctx.fill();
  ctx.restore();
}

// Dimension line with arrowheads, ticks and optional mid label. Horizontal or vertical.
export function dimLine(ctx, x1, y1, x2, y2, o = {}) {
  const { color = COL.green, alpha = 1, width = 1.4, tick = 12, head = 11, label = null, labelSize = 20, labelColor = null, labelOffset = 20, labelFamily = FONT.mono, labelTracking = 1.4 } = o;
  if (alpha <= 0) return;
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
  if (L < 1) return;
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux, ang = Math.atan2(dy, dx);
  line(ctx, x1, y1, x2, y2, color, alpha, width);
  // ends ticks perpendicular
  line(ctx, x1 - nx * tick, y1 - ny * tick, x1 + nx * tick, y1 + ny * tick, color, alpha, width);
  line(ctx, x2 - nx * tick, y2 - ny * tick, x2 + nx * tick, y2 + ny * tick, color, alpha, width);
  arrowHead(ctx, x1, y1, ang + PI, head, color, alpha);
  arrowHead(ctx, x2, y2, ang, head, color, alpha);
  if (label) {
    const mx = (x1 + x2) / 2 + nx * labelOffset, my = (y1 + y2) / 2 + ny * labelOffset;
    text(ctx, label, mx, my, { family: labelFamily, size: labelSize, color: labelColor || color, alpha, align: 'center', baseline: 'middle', tracking: labelTracking });
  }
}

// A tick ruler along a horizontal or vertical line.
export function ruler(ctx, x1, y1, x2, y2, o = {}) {
  const { count = 16, major = 4, color = COL.greenDim, alpha = 0.6, tick = 7, majorTick = 14, width = 1, labels = false, labelEvery = 4, labelSize = 11, labelOffset = 18, fmt = (i) => i, direction = 1, labelColor = null, tracking = 1 } = o;
  if (alpha <= 0) return;
  const dx = x2 - x1, dy = y2 - y1, ang = Math.atan2(dy, dx);
  const nx = -Math.sin(ang), ny = Math.cos(ang);
  for (let i = 0; i <= count; i++) {
    const u = i / count, px = x1 + dx * u, py = y1 + dy * u;
    const big = i % major === 0;
    const len = big ? majorTick : tick;
    line(ctx, px - nx * len, py - ny * len, px + nx * len, py + ny * len, color, alpha * (big ? 1 : 0.65), width);
    if (labels && i % labelEvery === 0) {
      text(ctx, fmt(i), px + nx * labelOffset * direction, py + ny * labelOffset * direction, { family: FONT.mono, size: labelSize, color: labelColor || color, alpha: alpha * 0.9, align: 'center', baseline: 'middle', tracking });
    }
  }
}

// Simple responsive metric label group, e.g. label + value.
export function readout(ctx, label, value, x, y, o = {}) {
  const { color = COL.green, alpha = 1, size = 14, align = 'left', valueColor = null, labelColor = null, gap = 8 } = o;
  const lw = measureText(ctx, label, { family: FONT.mono, size, weight: 400, tracking: 1.5 }).width;
  const vw = measureText(ctx, value, { family: FONT.mono, size, weight: 500, tracking: 1.5 }).width;
  const total = lw + gap + vw;
  let x0 = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  mono(ctx, label, x0, y, { size, color: labelColor || COL.greenDim, alpha: alpha * 0.95, tracking: 1.5 });
  mono(ctx, value, x0 + lw + gap, y, { size, color: valueColor || color, alpha, tracking: 1.5 });
}

// Dot-matrix background layer; cached by caller.
export function makeDotGrid(step = 60, alpha = 0.09, color = COL.greenMid) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  for (let y = step / 2; y < H; y += step) {
    for (let x = step / 2; x < W; x += step) {
      g.fillStyle = rgba(color, alpha);
      g.beginPath(); g.arc(x, y, 1, 0, TAU); g.fill();
    }
  }
  return c;
}

export function makeVignette() {
  // v4: Canvas2D radial gradients are dithered by Skia as coherent 2px rows, which read as
  // faint scan stripes in near-black areas after encoding. Build the same gradient per-pixel
  // with *random* triangular dither so the quantisation is fine grain instead of row lines.
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const img = g.createImageData(W, H); const d = img.data;
  const c0 = [14, 28, 23], c1 = [7, 14, 11], c2 = [2, 4, 3];
  const h2 = (x, y) => {
    let t = Math.imul(x + 374761393, 1274126177) ^ Math.imul(y + 668265263, 2246822519);
    t = Math.imul(t ^ (t >>> 13), 1274126177);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dist = Math.hypot(x - W / 2, y - H * 0.5);
      let t = (dist - 100) / 1050; t = t < 0 ? 0 : t > 1 ? 1 : t;
      let r, gg, b;
      if (t < 0.55) {
        const q = t / 0.55;
        r = c0[0] + (c1[0] - c0[0]) * q; gg = c0[1] + (c1[1] - c0[1]) * q; b = c0[2] + (c1[2] - c0[2]) * q;
      } else {
        const q = (t - 0.55) / 0.45;
        r = c1[0] + (c2[0] - c1[0]) * q; gg = c1[1] + (c2[1] - c1[1]) * q; b = c1[2] + (c2[2] - c1[2]) * q;
      }
      const n = h2(x, y) + h2(x + 7919, y + 3571) - 1; // triangular random dither, +-1 LSB
      const i = (y * W + x) * 4;
      d[i] = r + n < 0 ? 0 : r + n > 255 ? 255 : Math.round(r + n);
      d[i + 1] = gg + n < 0 ? 0 : gg + n > 255 ? 255 : Math.round(gg + n);
      d[i + 2] = b + n < 0 ? 0 : b + n > 255 ? 255 : Math.round(b + n);
      d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

export function drawPanel(ctx, x, y, w, h, o = {}) {
  const { fill = null, alpha = 1, stroke = COL.greenDim, hairAlpha = 0.5, lineWidth = 1 } = o;
  if (fill) { ctx.save(); ctx.fillStyle = rgba(fill, alpha); ctx.fillRect(x, y, w, h); ctx.restore(); }
  if (stroke) { ctx.save(); ctx.strokeStyle = rgba(stroke, alpha * hairAlpha); ctx.lineWidth = lineWidth; ctx.strokeRect(x + 0.5, y + 0.5, w, h); ctx.restore(); }
}

export function clamp01(x) { return Math.max(0, Math.min(1, x)); }

export function seededPoint(i, seed = 0) {
  return [hash1(i * 3.17 + seed * 9.1), hash1(i * 7.31 + 2.3 + seed * 4.2)];
}

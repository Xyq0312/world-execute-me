// STATE 15 — EXECUTION / COUNT TO SIX  (147.50 – 163.00 s)
// Twelve guillotine gates fall one by one on the EXECUTION LEDGER (right),
// the voice / headline re-stamps EXECUTION on the left; then six languages
// count to six and the 13th EXECUTION merges the six cells into one red seal.
// All lyric / cue times are read from cues.js; nothing is hard-coded.
import {
  W, H, COL, TAU, PI, clamp, lerp, mixHex, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  easeOutQuart, easeOutExpo, rgba, FONT, text, mono, fitSize, line, polyline, dot, ring, cross,
  cornerBrackets, ruler, readout, measureText, setFont, setTracking, hash1, noise1, arcText,
  displayWord, displayWordWidth,
} from '../lib.js';
import { CUE, linesBetween, pulseAt, energyAt, SECTIONS } from './cues.js';
import { RED, base, overline, drawLyric, bandKeyword, softGlow, note } from './common.js';

/* ------------------------------------------------------------------ */
/*  cue resolution (robust to the LRC prior and to refined cues)       */
/* ------------------------------------------------------------------ */
const SEC = SECTIONS.find(s => s.id === '15') || { start: 147.5, end: 163 };
const T0 = SEC.start, T1 = SEC.end;
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const isExe = l => /^execution(\s|$)/.test(norm(l.text));
const A_LINES = linesBetween(T0, T1);
const EXE_A = A_LINES.filter(isExe);

const ROUND_CUES = Array.isArray(CUE.executions) ? CUE.executions : [];
const ROUNDS = EXE_A.slice(0, 12).map((ln, i) => ({
  i, ln, t: (typeof ROUND_CUES[i] === 'number' ? ROUND_CUES[i] : ln.start),
}));
const FINAL_LN = EXE_A[12] || EXE_A[EXE_A.length - 1] || null;
const FINAL_T = (typeof ROUND_CUES[12] === 'number' && FINAL_LN) ? ROUND_CUES[12] : (FINAL_LN ? FINAL_LN.start : T1 - 0.4);

const COUNT_DEF = [
  { key: 'ein',   word: 'EIN',   num: '01', lang: 'DE', name: 'GERMAN',  native: '' },
  { key: 'dos',   word: 'DOS',   num: '02', lang: 'ES', name: 'SPANISH', native: '' },
  { key: 'trois', word: 'TROIS', num: '03', lang: 'FR', name: 'FRENCH',  native: '' },
  { key: 'ne',    word: 'NE',    num: '04', lang: 'KR', name: 'KOREAN',  native: '넷' },
  { key: 'fem',   word: 'FEM',   num: '05', lang: 'SV', name: 'SWEDISH', native: '' },
  { key: 'liu',   word: 'LIU',   num: '06', lang: 'ZH', name: 'CHINESE', native: '六' },
];
const CJK = 'Inter, "Malgun Gothic", "Microsoft YaHei", "Noto Sans CJK SC", "SimSun", sans-serif';
const COUNTS = COUNT_DEF.map(d => {
  const ln = A_LINES.find(l => !isExe(l) && norm(l.text) === d.word.toLowerCase()) || null;
  const c = CUE[d.key];
  // CUE.ein is currently 60 (stale prior); the line's own cue time is used as fallback.
  const t = (typeof c === 'number' && c > T0 + 5 && c < T1) ? c : (ln ? ln.start : null);
  return { ...d, ln, t };
}).filter(c => c.ln && c.t != null).sort((a, b) => a.t - b.t);
const COUNT0 = COUNTS.length ? COUNTS[0].t : Math.max(T0 + 0.1, (FINAL_LN ? FINAL_LN.start : T1) - 0.45);
const COUNT_END = COUNTS.length ? COUNTS[COUNTS.length - 1].t : COUNT0 + 2.2;

/* ------------------------------------------------------------------ */
/*  small helpers                                                      */
/* ------------------------------------------------------------------ */
const pad2 = n => String(Math.max(0, n)).padStart(2, '0');
const pad4 = n => String(Math.max(0, Math.round(n))).padStart(4, '0');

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

function tierOf(i) {
  if (i < 4) return { main: '#E2A092', hot: '#FFEEE9', fill: '#2B1512', band: COL.white, accent: '#CE7C6E', dim: '#6E3A33', glow: 0.16 };
  if (i < 8) return { main: RED.main, hot: RED.hot, fill: '#32120F', band: '#FBE5DC', accent: RED.main, dim: '#7A2D25', glow: 0.28 };
  if (i < 11) return { main: RED.main, hot: '#FFE8E2', fill: '#3B120E', band: RED.hot, accent: '#FF8D7F', dim: '#8A332A', glow: 0.42 };
  return { main: '#FFF0EA', hot: '#FFF8F5', fill: '#4C1712', band: '#FFF7F3', accent: RED.main, dim: '#A33B30', glow: 0.64 };
}

function roundIdxAt(t) {
  let k = -1;
  for (let i = 0; i < ROUNDS.length; i++) if (t >= ROUNDS[i].t) k = i;
  return k;
}
function countIdxAt(t) {
  let k = -1;
  for (let i = 0; i < COUNTS.length; i++) if (t >= COUNTS[i].t) k = i;
  return k;
}

// rounded card (kept sharp-ish for the instrument language)
function rectPath(ctx, x, y, w, h, r = 2) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
}

/* ------------------------------------------------------------------ */
/*  layout                                                             */
/* ------------------------------------------------------------------ */
const LX = 148, LW = 682;
const LEDGER = { x: 884, y: 246, w: 920, cw: 218, ch: 126, gx: 16, gy: 16, cols: 4 };
const cellRect = i => {
  const c = i % 4, r = Math.floor(i / 4);
  return { x: LEDGER.x + c * (LEDGER.cw + LEDGER.gx), y: LEDGER.y + r * (LEDGER.ch + LEDGER.gy), w: LEDGER.cw, h: LEDGER.ch, c, r };
};
const COUNT_CELLS = { x: 884, y: 252, w: 920, cw: 296, ch: 186, gx: 16, gy: 16 };
const countRect = i => {
  const c = i % 3, r = Math.floor(i / 3);
  return { x: COUNT_CELLS.x + c * (COUNT_CELLS.cw + COUNT_CELLS.gx), y: COUNT_CELLS.y + r * (COUNT_CELLS.ch + COUNT_CELLS.gy), w: COUNT_CELLS.cw, h: COUNT_CELLS.ch };
};

const TRACE = { x: 150, y: 666, w: 680, amp: 48 };

function traceVal(tt) {
  let v = 0;
  for (const r of ROUNDS) {
    const d = tt - r.t;
    if (d < 0) continue;
    v += (0.5 + 0.5 * (r.i / 11)) * Math.exp(-d / 0.2) * Math.sin(d * 23);
  }
  return v;
}

/* ------------------------------------------------------------------ */
/*  LEFT COLUMN — ledger phase                                         */
/* ------------------------------------------------------------------ */
function drawPips(ctx, t, x, y, w, count, fired, activeIdx, colors, labelsAt, labelColor, h = 4, gap = 5.5, labelSize = 8.5) {
  const sw = (w - gap * (count - 1)) / count;
  for (let k = 0; k < count; k++) {
    const px = x + k * (sw + gap);
    const on = k <= activeIdx;
    const col = colors(k);
    ctx.save();
    ctx.fillStyle = rgba(on ? col : RED.dim, on ? 0.94 : 0.42);
    ctx.fillRect(px, y, sw, h);
    if (k === activeIdx) { ctx.fillStyle = rgba('#FFF3EF', 0.9); ctx.fillRect(px, y, sw, h); ctx.fillStyle = rgba(col, 0.85); ctx.fillRect(px, y + h + 1, sw, 1.5); }
    ctx.restore();
    if (labelsAt != null) {
      mono(ctx, pad2(k + 1), px, labelsAt, { size: labelSize, color: on ? (labelColor || col) : RED.dim, alpha: on ? 0.82 : 0.46, tracking: 1.1 });
    }
  }
  return sw;
}

function drawLeftExec(ctx, t, lastIdx) {
  const r = lastIdx >= 0 ? ROUNDS[lastIdx] : null;
  const st = tierOf(Math.max(0, lastIdx));
  const hit = r ? Math.exp(-Math.max(0, t - r.t) / 0.17) : 0;
  const shake = r ? 2.6 * Math.exp(-Math.max(0, t - r.t) / 0.095) * Math.sin((t - r.t) * 86) : 0;

  // header row
  dot(ctx, 143, 246, 2.8, st.main, 0.95);
  mono(ctx, 'CURRENT ROUND', 154, 250, { size: 10.5, color: st.main, alpha: 0.94, tracking: 2.4, weight: 500 });
  const cval = `${pad2(lastIdx + 1)} / 12`;
  mono(ctx, cval, 832, 252, { size: 31, color: lastIdx >= 0 ? st.band : RED.dim, alpha: 0.96, align: 'right', weight: 500, tracking: 1.6 });
  const cw = measureText(ctx, cval, { family: FONT.mono, size: 31, weight: 500, tracking: 1.6 }).width;
  line(ctx, 832 - cw - 86, 242, 832 - cw - 14, 242, st.main, 0.32, 1);

  if (!r) {
    // pre-roll (147.51 → 147.57, 2 frames): carry the red "ARMED / READY" energy of STATE 14
    // into the empty ledger — no lyric before its cue.
    ctx.save();
    const pg = ctx.createLinearGradient(0, 318, 0, 446);
    pg.addColorStop(0, rgba(RED.main, 0.11)); pg.addColorStop(1, rgba(RED.main, 0.02));
    ctx.fillStyle = pg; ctx.fillRect(150, 318, 680, 128);
    cornerBrackets(ctx, 150, 318, 680, 128, 20, '#FFE6DF', 0.82, 1.5);
    ctx.setLineDash([3, 9]); ctx.strokeStyle = rgba(RED.dim, 0.6); ctx.lineWidth = 1;
    ctx.strokeRect(150.5, 318.5, 679, 127);
    ctx.restore();
    const left = Math.max(0, ROUNDS[0].t - t);
    mono(ctx, 'AWAITING GATE 01', 150, 370, { size: 15, color: '#FFF1EC', alpha: 0.92, tracking: 3.2, weight: 500 });
    mono(ctx, `COMMIT  T−${left.toFixed(2)} s`, 150, 408, { size: 14, color: RED.hot, alpha: 0.96, tracking: 2.6, weight: 500 });
    const pr = clamp((t - T0) / Math.max(0.001, ROUNDS[0].t - T0));
    line(ctx, 150, 434, 830, 434, RED.dim, 0.5, 2);
    line(ctx, 150, 434, 150 + 680 * pr, 434, '#FFE6DF', 0.95, 2.4);
    dot(ctx, 150 + 680 * pr, 434, 3.2, '#FFF6F2', 0.95);
    const blink = Math.floor(t * 24) % 2 === 0;
    if (blink) { ctx.save(); ctx.fillStyle = rgba(RED.hot, 0.9); ctx.fillRect(708, 394, 12, 16); ctx.restore(); }
    line(ctx, 150, 452, 830, 452, RED.dim, 0.45, 1);
    return;
  }

  // big Bodoni headline (lyric line, re-stamped on every cue)
  const nextT = lastIdx < 11 ? ROUNDS[lastIdx + 1].t : COUNT0;
  const outT = lastIdx < 11 ? nextT - 0.055 : COUNT0 - 0.03;
  drawHeadline(ctx, t, r.ln, {
    x: 148, y: 420, size: 156, color: st.band, shadow: lastIdx < 4 ? '#8B3B32' : RED.mid,
    shadowAlpha: lastIdx < 4 ? 0.4 : 0.62, hit, shake, out: outT, outDur: 0.07,
  });

  // rule
  line(ctx, 150, 452, 830, 452, RED.dim, 0.5, 1);
  line(ctx, 150, 452, 150 + 92 * easeOutCubic(clamp((t - r.t) / 0.22)), 452, st.main, 0.95, 1.8);

  // 12 pips = compact history column
  drawPips(ctx, t, 150, 478, 680, 12, null, lastIdx, k => tierOf(k).main, 496, null, 4, 5.5, 8.5);

  // thermal bar
  const grow = easeOutCubic(clamp((t - r.t) / 0.4));
  const heat = clamp((lastIdx + grow) / 12);
  const tempK = 300 + 1400 * heat;
  mono(ctx, 'CORE TEMPERATURE', 150, 540, { size: 10, color: st.main, alpha: 0.86, tracking: 2.3, weight: 500 });
  mono(ctx, `T ${pad4(tempK)} K`, 830, 540, { size: 12, color: st.band, alpha: 0.92, align: 'right', weight: 500, tracking: 1.6 });
  ctx.save();
  ctx.fillStyle = rgba(RED.dim, 0.42); ctx.fillRect(150, 552, 680, 5);
  const g = ctx.createLinearGradient(150, 0, 150 + 680 * heat, 0);
  g.addColorStop(0, mixHex('#B9685B', RED.mid, clamp(heat * 1.6)));
  g.addColorStop(1, mixHex(RED.main, '#FFF0EA', clamp(heat * 1.2 - 0.15)));
  ctx.fillStyle = g; ctx.fillRect(150, 552, 680 * heat, 5);
  ctx.restore();
  for (let k = 0; k < 12; k++) {
    const gx = 150 + 680 * (k / 12);
    line(ctx, gx, 559, gx, 564, RED.dim, 0.55, 1);
    if (k <= lastIdx) line(ctx, gx, 552, gx, 557, '#FFF3EF', 0.5, 1);
  }
  const tipX = 150 + 680 * heat;
  softGlow(ctx, tipX, 555, 34, st.main, 0.28 + 0.28 * hit);
  dot(ctx, tipX, 554.5, 3.2, '#FFF6F2', 0.95);

  // impact trace (seismograph of the 12 hits)
  mono(ctx, 'IMPACT TRACE', 150, 592, { size: 10, color: st.main, alpha: 0.82, tracking: 2.3, weight: 500 });
  mono(ctx, `${pad2(lastIdx + 1)} EVENTS`, 830, 592, { size: 9.5, color: COL.whiteDim, alpha: 0.42, align: 'right', tracking: 1.8 });
  line(ctx, 150, TRACE.y, 830, TRACE.y, RED.dim, 0.44, 1);
  for (let k = 0; k < 12; k++) {
    const gx = 150 + 680 * ((ROUNDS[k].t - ROUNDS[0].t) / Math.max(0.01, COUNT0 - ROUNDS[0].t));
    line(ctx, gx, TRACE.y, gx, TRACE.y + 5, k <= lastIdx ? st.main : RED.dim, k <= lastIdx ? 0.6 : 0.34, 1);
  }
  const span = Math.max(0.05, COUNT0 - ROUNDS[0].t);
  const xEnd = 680 * clamp((t - ROUNDS[0].t) / span);
  if (xEnd > 1) {
    const pts = [];
    for (let dx = 0; dx <= xEnd; dx += 2) {
      const tau = ROUNDS[0].t + dx / 680 * span;
      pts.push([150 + dx, TRACE.y - TRACE.amp * traceVal(tau)]);
    }
    polyline(ctx, pts, st.main, 0.92, 1.6);
    const lastV = traceVal(t - 0.001);
    const ex = 150 + xEnd, ey = TRACE.y - TRACE.amp * lastV;
    softGlow(ctx, ex, ey, 22, st.hot, 0.3 + 0.3 * hit);
    dot(ctx, ex, ey, 3.0, '#FFF6F2', 0.98);
    line(ctx, ex, 612, ex, 676, st.main, 0.24, 1);
  }
  mono(ctx, `T+ ${(t - ROUNDS[0].t).toFixed(2)} s`, 830, 692, { size: 9, color: COL.whiteDim, alpha: 0.4, align: 'right', tracking: 1.8 });
}

/* ------------------------------------------------------------------ */
/*  LEFT COLUMN — count phase                                          */
/* ------------------------------------------------------------------ */
function fitRow(ctx, words, maxW, maxSize, gap) {
  let size = maxSize;
  const opt = { family: FONT.serif, weight: 400, style: 'italic', tracking: 0.2 };
  for (let it = 0; it < 5; it++) {
    let tot = gap * (words.length - 1);
    for (const w of words) tot += measureText(ctx, w, { ...opt, size }).width;
    if (tot <= maxW) break;
    size *= (maxW / tot) * 0.985;
  }
  return size;
}
function rowLayout(ctx, words, x, size, gap) {
  const opt = { family: FONT.serif, weight: 400, style: 'italic', tracking: 0.2 };
  const xs = []; let cx = x;
  for (const w of words) {
    xs.push(cx);
    cx += measureText(ctx, w, { ...opt, size }).width + gap;
  }
  return xs;
}

function drawLeftCount(ctx, t, cur) {
  const c = COUNTS[Math.max(0, cur)];
  const st = { main: RED.main, hot: RED.hot, band: COL.white };
  if (!c) return;
  dot(ctx, 143, 246, 2.8, RED.main, 0.95);
  mono(ctx, 'COUNT TO SIX', 154, 250, { size: 10.5, color: RED.main, alpha: 0.94, tracking: 2.4, weight: 500 });
  mono(ctx, `${pad2(cur + 1)} / 06`, 832, 252, { size: 31, color: COL.white, alpha: 0.96, align: 'right', weight: 500, tracking: 1.6 });
  mono(ctx, 'SIX LANGUAGES / ONE VERDICT', 830, 278, { size: 9, color: COL.whiteDim, alpha: 0.46, align: 'right', tracking: 1.9 });

  const rows = [
    { words: COUNTS.slice(0, 3), idx: [0, 1, 2], y: 400, ly: 308, gap: 36 },
    { words: COUNTS.slice(3, 6), idx: [3, 4, 5], y: 534, ly: 440, gap: 40 },
  ];
  const hit = Math.exp(-Math.max(0, t - c.t) / 0.16);
  for (const row of rows) {
    if (!row.words.length) continue;
    const words = row.words.map(w => w.word);
    const size = fitRow(ctx, words, 680, 106, row.gap);
    const xs = rowLayout(ctx, words, 150, size, row.gap);
    for (let j = 0; j < row.words.length; j++) {
      const w = row.words[j];
      if (t < w.t) continue;
      const isCur = w === c;
      const ww = measureText(ctx, w.word, { family: FONT.serif, weight: 400, style: 'italic', size, tracking: 0.2 }).width;
      // small index / language tag above the word
      mono(ctx, `${w.num} · ${w.lang}`, xs[j], row.ly, { size: 9.5, color: isCur ? RED.hot : RED.mid, alpha: isCur ? 0.95 : 0.68, tracking: 2.0, weight: 500 });
      line(ctx, xs[j], row.ly + 8, xs[j] + 20 * easeOutCubic(clamp((t - w.t) / 0.18)), row.ly + 8, isCur ? RED.hot : RED.mid, isCur ? 0.9 : 0.5, 1.2);
      if (isCur) {
        ctx.save();
        ctx.translate(4, 3);
        drawLyric(ctx, t, w.ln, { x: xs[j], y: row.y, size, maxW: 760, keywordColor: RED.mid, alpha: 0.5, wordDur: 0.14, rise: 8 });
        ctx.restore();
        softGlow(ctx, xs[j] + ww / 2, row.y - size * 0.32, 200, RED.main, 0.1 + 0.08 * hit);
        drawLyric(ctx, t, w.ln, { x: xs[j], y: row.y, size, maxW: 760, keywordColor: '#FFF1EC', alpha: 1, wordDur: 0.14, rise: 8 });
        // underline sweep
        const p = easeOutCubic(clamp((t - w.t) / 0.2));
        line(ctx, xs[j], row.y + 15, xs[j] + ww * p, row.y + 15, RED.main, 0.95, 2.2);
        dot(ctx, xs[j] + ww * p, row.y + 15, 2.8, '#FFF3EF', 0.95);
      } else {
        drawLyric(ctx, t, w.ln, { x: xs[j], y: row.y, size, maxW: 760, keywordColor: COL.white, alpha: 0.86, wordDur: 0.14, rise: 8 });
      }
    }
  }

  // lower block: language / native glyph + six pips
  line(ctx, 150, 594, 830, 594, RED.dim, 0.5, 1);
  mono(ctx, 'LANGUAGE', 150, 628, { size: 10, color: RED.main, alpha: 0.86, tracking: 2.3, weight: 500 });
  mono(ctx, c.name, 242, 629, { size: 15, color: COL.white, alpha: 0.96, tracking: 2.2, weight: 500 });
  const nw = measureText(ctx, c.name, { family: FONT.mono, size: 15, weight: 500, tracking: 2.2 }).width;
  if (c.native) {
    mono(ctx, '·', 242 + nw + 12, 628, { size: 15, color: RED.hot, alpha: 0.8 });
    text(ctx, c.native, 264 + nw + 12, 632, { family: CJK, size: 28, weight: 500, color: RED.hot, alpha: 0.96 });
  }
  mono(ctx, `ACTIVE ${c.lang}`, 830, 628, { size: 10.5, color: RED.hot, alpha: 0.9, align: 'right', tracking: 2.0, weight: 500 });
  drawPips(ctx, t, 150, 654, 680, 6, null, cur, () => RED.main, 676, null, 4.5, 8, 8.5);
  mono(ctx, 'SIX TONGUES / ONE VERDICT', 830, 694, { size: 9, color: COL.whiteDim, alpha: 0.36, align: 'right', tracking: 2.0 });
}

/* ------------------------------------------------------------------ */
/*  LEFT COLUMN — final gate (13th EXECUTION, six into one)            */
/* ------------------------------------------------------------------ */
function drawLeftFinal(ctx, t) {
  const dt = Math.max(0, t - FINAL_T);
  const hit = Math.exp(-dt / 0.22);
  const shake = 3.2 * Math.exp(-dt / 0.11) * Math.sin(dt * 82);
  const res = Math.exp(-dt / 0.55);
  dot(ctx, 143, 246, 2.8, '#FFF3EF', 0.95);
  mono(ctx, 'FINAL GATE', 154, 250, { size: 10.5, color: RED.hot, alpha: 0.95, tracking: 2.4, weight: 500 });
  mono(ctx, '13 / 13', 832, 252, { size: 31, color: '#FFF7F3', alpha: 0.97, align: 'right', weight: 500, tracking: 1.6 });
  if (FINAL_LN) {
    drawHeadline(ctx, t, FINAL_LN, { x: 148, y: 420, size: 156, color: '#FFF8F5', shadow: RED.main, shadowAlpha: 0.72, hit, shake, out: T1 - 0.01, outDur: 0.06 });
  }
  line(ctx, 150, 452, 830, 452, RED.main, 0.62, 1);
  line(ctx, 150, 452, 150 + 120 * easeOutCubic(clamp(dt / 0.2)), 452, '#FFF3EF', 0.95, 2);

  // single "EXECUTION COMPLETE" readout in the left column
  mono(ctx, 'EXECUTION COMPLETE', 150, 489, { size: 16, color: '#FFF2ED', alpha: 0.97, tracking: 3.0, weight: 500 });
  mono(ctx, 'TWELVE GATES · SIX TONGUES · ONE VERDICT', 150, 512, { size: 9.5, color: RED.hot, alpha: 0.58, tracking: 2.0 });

  // all rounds + all tongues lit
  mono(ctx, 'ROUNDS', 150, 542, { size: 9.5, color: RED.main, alpha: 0.86, tracking: 2.2, weight: 500 });
  mono(ctx, '12 / 12', 830, 542, { size: 9.5, color: RED.hot, alpha: 0.86, align: 'right', tracking: 1.9, weight: 500 });
  drawPips(ctx, t, 150, 550, 680, 12, null, 11, k => tierOf(k).main, 566, null, 4, 5.5, 8.5);
  mono(ctx, 'LANGUAGES', 150, 594, { size: 9.5, color: RED.main, alpha: 0.86, tracking: 2.2, weight: 500 });
  mono(ctx, '06 / 06', 830, 594, { size: 9.5, color: RED.hot, alpha: 0.86, align: 'right', tracking: 1.9, weight: 500 });
  drawPips(ctx, t, 150, 602, 680, 6, null, 5, () => RED.main, null, null, 4, 8, 8.5);
  const lgap = 8, lsw = (680 - lgap * 5) / 6;
  for (let k = 0; k < COUNTS.length; k++) {
    mono(ctx, COUNTS[k].word, 150 + k * (lsw + lgap), 618, { size: 8.5, color: RED.hot, alpha: 0.8, tracking: 1.6 });
  }

  // thermal bar at full, residual pulse
  const heat = 1;
  mono(ctx, 'CORE TEMPERATURE', 150, 646, { size: 10, color: RED.main, alpha: 0.88, tracking: 2.3, weight: 500 });
  mono(ctx, `T ${pad4(1700 + 70 * hit)} K`, 830, 646, { size: 12, color: '#FFF7F3', alpha: 0.94, align: 'right', weight: 500, tracking: 1.6 });
  ctx.save();
  ctx.fillStyle = rgba(RED.dim, 0.4); ctx.fillRect(150, 656, 680, 5);
  const g = ctx.createLinearGradient(150, 0, 830, 0);
  g.addColorStop(0, RED.main); g.addColorStop(0.62, '#FF9C8D'); g.addColorStop(1, '#FFF6F2');
  ctx.fillStyle = g; ctx.fillRect(150, 656, 680 * heat, 5);
  ctx.restore();
  softGlow(ctx, 830, 658, 42, RED.hot, 0.28 + 0.3 * hit);
  dot(ctx, 830, 658.5, 3.2, '#FFF7F3', 0.95);

  // handoff line
  mono(ctx, 'PROTOCOL COMPLETE — AWAITING STATE 16', 150, 692, { size: 9.5, color: COL.whiteDim, alpha: 0.5 + 0.2 * res, tracking: 2.2 });
  const blink = Math.floor(t * 5) % 2 === 0;
  if (blink) { ctx.save(); ctx.fillStyle = rgba(RED.hot, 0.85); ctx.fillRect(480, 683, 7, 10); ctx.restore(); }
}

/* ------------------------------------------------------------------ */
/*  big headline (drawLyric in Bodoni, stamped per cue)                */
/* ------------------------------------------------------------------ */
function drawHeadline(ctx, t, ln, o = {}) {
  const { x = 148, y = 420, size = 156, color = COL.white, shadow = RED.mid, shadowAlpha = 0.6, hit = 0, shake = 0, out = null, outDur = 0.07 } = o;
  const sz = fitSize(ctx, ln.text, { family: FONT.display, weight: 500, style: 'normal', tracking: 4 }, 676, size);
  ctx.save();
  ctx.translate(x, y);
  ctx.translate(shake, 0);
  const sc = 1 + 0.042 * hit;
  ctx.scale(sc, sc);
  ctx.save();
  ctx.translate(5 * (0.6 + 0.4 * hit), 4 * (0.6 + 0.4 * hit));
  drawLyric(ctx, t, ln, { x: 0, y: 0, size: sz, maxW: 820, family: FONT.display, style: 'normal', weight: 500, tracking: 4, keywordColor: shadow, alpha: shadowAlpha, out, outDur, wordDur: 0.15, rise: 7, stagger: 0.018 });
  ctx.restore();
  drawLyric(ctx, t, ln, { x: 0, y: 0, size: sz, maxW: 820, family: FONT.display, style: 'normal', weight: 500, tracking: 4, keywordColor: color, alpha: 1, out, outDur, wordDur: 0.15, rise: 7, stagger: 0.018 });
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  RIGHT PANEL — EXECUTION LEDGER (12 gates, 3 × 4)                   */
/* ------------------------------------------------------------------ */
function drawLedger(ctx, t, lastIdx) {
  // header
  dot(ctx, 890, 229, 2.4, RED.main, 0.9);
  mono(ctx, 'GATE LEDGER', 904, 231, { size: 10.5, color: RED.main, alpha: 0.92, tracking: 2.4, weight: 500 });
  mono(ctx, '12 × EXECUTION', 1804, 231, { size: 9.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 2.0 });
  line(ctx, 884, 240, 1804, 240, RED.dim, 0.36, 1);

  // local shake from the latest hit ("落槌" space)
  let sx = 0, sy = 0;
  if (lastIdx >= 0) {
    const dt = t - ROUNDS[lastIdx].t;
    const sh = Math.exp(-Math.max(0, dt) / 0.1);
    sx = 2.2 * sh * Math.sin(dt * 84);
    sy = 1.3 * sh * Math.cos(dt * 63);
  }
  ctx.save();
  ctx.translate(sx, sy);

  // column rails (faint)
  for (let c = 0; c <= 4; c++) {
    const x = 884 + c * 234 - 8;
    line(ctx, x, 244, x, 660, RED.dim, c === 0 || c === 4 ? 0 : 0.24, 1);
  }

  for (let i = 0; i < 12; i++) {
    const r = ROUNDS[i];
    if (!r) continue;
    const R = cellRect(i);
    const st = tierOf(i);
    const fired = t >= r.t;
    const dt = t - r.t;
    const hit = fired ? Math.exp(-Math.max(0, dt) / 0.15) : 0;
    const cur = i === lastIdx;

    ctx.save();
    // base fill
    ctx.fillStyle = 'rgba(9,7,6,0.74)';
    ctx.fillRect(R.x, R.y, R.w, R.h);
    if (fired) {
      const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h);
      g.addColorStop(0, rgba(st.fill, 0.94)); g.addColorStop(1, 'rgba(14,8,7,0.95)');
      ctx.fillStyle = g; ctx.fillRect(R.x, R.y, R.w, R.h);
      const gg = ctx.createRadialGradient(R.x + R.w * 0.5, R.y + R.h * 0.46, 4, R.x + R.w * 0.5, R.y + R.h * 0.46, R.w * 0.74);
      gg.addColorStop(0, rgba(st.main, 0.1 + st.glow * 0.2 + 0.24 * hit));
      gg.addColorStop(1, rgba(st.main, 0));
      ctx.fillStyle = gg; ctx.fillRect(R.x, R.y, R.w, R.h);
    }
    // border
    ctx.save();
    ctx.strokeStyle = rgba(fired ? st.main : st.dim, fired ? (cur ? 0.9 : 0.64) : 0.44);
    ctx.lineWidth = fired && cur ? 1.6 : 1;
    ctx.strokeRect(R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1);
    ctx.restore();
    // corner ticks
    cornerBrackets(ctx, R.x + 4, R.y + 4, R.w - 8, R.h - 8, 7, fired ? st.hot : st.dim, fired ? 0.6 : 0.32, 1);

    // left blade rail
    if (fired) line(ctx, R.x + 5, R.y + 8, R.x + 5, R.y + R.h - 8, st.main, 0.55 + 0.35 * hit, 1.4);

    // index + status
    mono(ctx, pad2(i + 1), R.x + 16, R.y + 30, { size: 14, color: fired ? st.hot : st.dim, alpha: fired ? 0.98 : 0.66, weight: 500, tracking: 1.6 });
    mono(ctx, fired ? (cur ? 'EXECUTING' : 'EXECUTED') : 'GATE', R.x + R.w - 14, R.y + 28, { size: 8, color: fired ? st.main : COL.whiteDim, alpha: fired ? 0.9 : 0.32, align: 'right', tracking: 1.8, weight: 500 });

    // warrant word: dim ghost before, warm white once stamped (generous side padding)
    const wsize = fitSize(ctx, 'EXECUTION', { family: FONT.display, weight: 500, style: 'normal', tracking: 3 }, R.w - 62, 27);
    if (fired) {
      displayWord(ctx, 'EXECUTION', R.x + R.w / 2, R.y + R.h * 0.55 + 8, t, r.t, {
        family: FONT.display, size: wsize, tracking: 3, color: st.hot, weight: 500, align: 'center',
        stagger: 0.007, dur: 0.16, rise: 6, scale: 0.985, alpha: 0.97,
      });
    } else {
      text(ctx, 'EXECUTION', R.x + R.w / 2, R.y + R.h * 0.55 + 8, { family: FONT.display, weight: 500, size: wsize, tracking: 3, color: '#B7A79E', alpha: 0.17, align: 'center' });
    }

    // per-cell charge meter (8 segments) + underline
    line(ctx, R.x + 16, R.y + R.h - 28, R.x + R.w - 16, R.y + R.h - 28, fired ? st.main : RED.dim, fired ? 0.5 : 0.28, 1);
    const segW = (R.w - 32 - 7 * 4) / 8;
    for (let k = 0; k < 8; k++) {
      const px = R.x + 16 + k * (segW + 4);
      const on = fired && k <= Math.floor((i + 1) / 12 * 7.999);
      ctx.fillStyle = rgba(on ? st.hot : RED.dim, on ? 0.86 : 0.36);
      ctx.fillRect(px, R.y + R.h - 20, segW, 3);
    }

    // hit: gavel blade, local flash, hot outline, press bar
    if (fired && dt < 0.72) {
      // inner flash
      ctx.fillStyle = rgba(st.hot, 0.22 * hit); ctx.fillRect(R.x + 1, R.y + 1, R.w - 2, R.h - 2);
      // hot outline ringing out
      const outw = 3.2 * hit;
      ctx.save();
      ctx.strokeStyle = rgba('#FFF6F2', 0.9 * hit); ctx.lineWidth = 1.4 + 2.2 * hit;
      ctx.strokeRect(R.x - outw, R.y - outw, R.w + outw * 2, R.h + outw * 2);
      ctx.restore();
      // press bar above the cell
      line(ctx, R.x + 6, R.y - 5 - 3 * hit, R.x + R.w - 6, R.y - 5 - 3 * hit, st.hot, 0.95 * hit, 2.4);
      // guillotine blade sliding down the left edge
      const bp = easeOutCubic(clamp(dt / 0.11));
      const bx = R.x + 8.5;
      const by = R.y + 6 + (R.h - 12) * bp;
      ctx.save();
      ctx.strokeStyle = rgba('#FFF8F5', 0.95 * clamp(1.15 - dt / 0.6)); ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, R.y + 6); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = rgba('#FFF8F5', 0.95 * clamp(1.15 - dt / 0.6));
      ctx.beginPath(); ctx.moveTo(bx, by + 7); ctx.lineTo(bx - 4.5, by - 1.5); ctx.lineTo(bx + 4.5, by - 1.5); ctx.closePath(); ctx.fill();
      ctx.restore();
      // slash scar across the lower right corner (remains faintly on the stamped warrant)
      const sp = easeOutCubic(clamp(dt / 0.13));
      line(ctx, R.x + R.w * 0.62, R.y + R.h * 0.86, R.x + R.w * (0.62 + 0.34 * sp), R.y + R.h * (0.86 - 0.7 * sp), st.hot, (0.75 * clamp(1.1 - dt / 0.4)) * 0.8, 1.4);
    } else if (fired) {
      line(ctx, R.x + R.w * 0.62, R.y + R.h * 0.86, R.x + R.w * 0.96, R.y + R.h * 0.16, st.main, 0.24, 1);
    }
    ctx.restore();
  }

  // column blade rails that stay closed after the whole column has fired
  for (let c = 0; c < 4; c++) {
    const done = [c, c + 4, c + 8].every(k => ROUNDS[k] && t >= ROUNDS[k].t);
    if (done) line(ctx, 884 + c * 234 - 8, 244, 884 + c * 234 - 8, 660, RED.main, 0.42, 1.2);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  RIGHT PANEL — COUNT TO SIX (six language gates, 3 × 2)             */
/* ------------------------------------------------------------------ */
function drawLangTag(ctx, xRight, y, c, color, alpha) {
  // right-aligned "KR · 넷" (mono + CJK fallback)
  if (!c.native) {
    mono(ctx, c.lang, xRight, y, { size: 11.5, color, alpha, align: 'right', tracking: 2.2, weight: 500 });
    return;
  }
  const nw = measureText(ctx, c.native, { family: CJK, size: 19, weight: 500 }).width;
  text(ctx, c.native, xRight, y + 1, { family: CJK, size: 19, weight: 500, color, alpha, align: 'right' });
  mono(ctx, `${c.lang} ·`, xRight - nw - 8, y, { size: 11.5, color, alpha, align: 'right', tracking: 2.2, weight: 500 });
}
function drawLangLeft(ctx, x, y, c, color, alpha) {
  // left-aligned "04  KR · 넷"
  if (!c.native) {
    mono(ctx, c.lang, x, y, { size: 11, color, alpha, tracking: 2.0, weight: 500 });
    return;
  }
  const label = `${c.lang} ·`;
  mono(ctx, label, x, y, { size: 11, color, alpha, tracking: 2.0, weight: 500 });
  const lw = measureText(ctx, label, { family: FONT.mono, size: 11, weight: 500, tracking: 2.0 }).width;
  text(ctx, c.native, x + lw + 8, y + 1, { family: CJK, size: 19, weight: 500, color, alpha, align: 'left' });
}

function drawCountCells(ctx, t, cur) {
  dot(ctx, 890, 229, 2.4, RED.main, 0.9);
  mono(ctx, 'TONGUE GATES', 904, 231, { size: 10.5, color: RED.main, alpha: 0.92, tracking: 2.4, weight: 500 });
  mono(ctx, '06 GATES · SIX TONGUES', 1804, 231, { size: 9.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 2.0 });
  line(ctx, 884, 240, 1804, 240, RED.dim, 0.36, 1);

  for (let i = 0; i < COUNTS.length; i++) {
    const c = COUNTS[i];
    const R = countRect(i);
    const fired = t >= c.t;
    const dt = t - c.t;
    const hit = fired ? Math.exp(-Math.max(0, dt) / 0.16) : 0;
    const curCell = i === cur;
    ctx.save();
    ctx.fillStyle = 'rgba(9,7,6,0.74)'; ctx.fillRect(R.x, R.y, R.w, R.h);
    if (fired) {
      const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h);
      g.addColorStop(0, rgba(curCell ? '#3F130F' : '#2E1210', 0.95)); g.addColorStop(1, 'rgba(13,8,7,0.95)');
      ctx.fillStyle = g; ctx.fillRect(R.x, R.y, R.w, R.h);
      const gg = ctx.createRadialGradient(R.x + R.w * 0.5, R.y + R.h * 0.5, 4, R.x + R.w * 0.5, R.y + R.h * 0.5, R.w * 0.66);
      gg.addColorStop(0, rgba(RED.main, 0.1 + 0.26 * hit + (curCell ? 0.06 : 0))); gg.addColorStop(1, rgba(RED.main, 0));
      ctx.fillStyle = gg; ctx.fillRect(R.x, R.y, R.w, R.h);
    }
    ctx.save();
    ctx.strokeStyle = rgba(fired ? (curCell ? '#FFE6DF' : RED.main) : RED.dim, fired ? (curCell ? 0.92 : 0.66) : 0.44);
    ctx.lineWidth = fired && curCell ? 1.6 : 1;
    ctx.strokeRect(R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1);
    ctx.restore();
    cornerBrackets(ctx, R.x + 5, R.y + 5, R.w - 10, R.h - 10, 9, fired ? '#FFE9E2' : RED.dim, fired ? 0.6 : 0.3, 1);

    // number (always visible — not a lyric)
    mono(ctx, c.num, R.x + 20, R.y + 42, { size: 25, color: fired ? '#FFF3EF' : RED.dim, alpha: fired ? 0.97 : 0.62, weight: 500, tracking: 2 });
    mono(ctx, fired ? 'COUNTED' : 'SEALED', R.x + R.w - 18, R.y + 32, { size: 8, color: fired ? RED.main : COL.whiteDim, alpha: fired ? 0.88 : 0.3, align: 'right', tracking: 1.9, weight: 500 });

    if (fired) {
      // language / native glyph sits beside the ordinal, clear of the big word
      drawLangLeft(ctx, R.x + 70, R.y + 40, c, curCell ? '#FFF1EC' : RED.hot, 0.94);
      // the word itself (lyric line; Bodoni in the instrument)
      const wsz = fitSize(ctx, c.word, { family: FONT.display, weight: 500, style: 'normal', tracking: 5 }, R.w - 64, 86);
      softGlow(ctx, R.x + R.w / 2, R.y + R.h * 0.52, 150, RED.main, (curCell ? 0.14 : 0.06) + 0.12 * hit);
      drawLyric(ctx, t, c.ln, { x: R.x + R.w / 2, y: R.y + R.h * 0.62, size: wsz, maxW: R.w - 40, align: 'center', family: FONT.display, style: 'normal', weight: 500, tracking: 5, keywordColor: curCell ? '#FFF8F5' : '#FFE3DA', alpha: curCell ? 1 : 0.86, wordDur: 0.15, rise: 9 });
      // pips inside cell
      const segW = (R.w - 40 - 5 * 5) / 6;
      for (let k = 0; k < 6; k++) {
        const px = R.x + 20 + k * (segW + 5);
        const on = k <= i;
        ctx.fillStyle = rgba(on ? (k === i ? '#FFF3EF' : RED.main) : RED.dim, on ? 0.9 : 0.36);
        ctx.fillRect(px, R.y + R.h - 18, segW, 3);
      }
    } else {
      // unlit gate: no word, no language revealed early
      ctx.save();
      ctx.strokeStyle = rgba(RED.dim, 0.55); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(R.x + R.w / 2 - 12, R.y + R.h * 0.52); ctx.lineTo(R.x + R.w / 2, R.y + R.h * 0.52 - 12); ctx.lineTo(R.x + R.w / 2 + 12, R.y + R.h * 0.52); ctx.lineTo(R.x + R.w / 2, R.y + R.h * 0.52 + 12); ctx.closePath(); ctx.stroke();
      ctx.restore();
      dot(ctx, R.x + R.w / 2, R.y + R.h * 0.52, 2, RED.dim, 0.8);
      mono(ctx, '—  —  —', R.x + R.w / 2, R.y + R.h * 0.58 + 44, { size: 11, color: RED.dim, alpha: 0.6, align: 'center', tracking: 4 });
      const segW = (R.w - 40 - 5 * 5) / 6;
      for (let k = 0; k < 6; k++) { ctx.fillStyle = rgba(RED.dim, 0.32); ctx.fillRect(R.x + 20 + k * (segW + 5), R.y + R.h - 18, segW, 3); }
    }

    if (fired && dt < 0.7) {
      ctx.fillStyle = rgba('#FFF1EC', 0.2 * hit); ctx.fillRect(R.x + 1, R.y + 1, R.w - 2, R.h - 2);
      const outw = 3.4 * hit;
      ctx.save();
      ctx.strokeStyle = rgba('#FFF8F5', 0.9 * hit); ctx.lineWidth = 1.5 + 2.4 * hit;
      ctx.strokeRect(R.x - outw, R.y - outw, R.w + outw * 2, R.h + outw * 2);
      ctx.restore();
      line(ctx, R.x + 8, R.y - 6 - 3 * hit, R.x + R.w - 8, R.y - 6 - 3 * hit, '#FFF3EF', 0.95 * hit, 2.4);
      // scanline dropping through the cell
      const bp = easeOutCubic(clamp(dt / 0.16));
      const by = R.y + 8 + (R.h - 16) * bp;
      line(ctx, R.x + 8, by, R.x + R.w - 8, by, '#FFF8F5', 0.30 * clamp(1.15 - dt / 0.5), 1.2);
    }
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ */
/*  RIGHT PANEL — FINAL SLAB (six cells become one red stamp)          */
/* ------------------------------------------------------------------ */
function drawFinalSlab(ctx, t) {
  const R = { x: 884, y: 246, w: 920, h: 394 };
  const dt = Math.max(0, t - FINAL_T);
  const hit = Math.exp(-dt / 0.2);
  const appear = easeOutCubic(clamp(dt / 0.14));
  const cx = R.x + R.w / 2, cy = R.y + R.h / 2;

  ctx.save();
  ctx.globalAlpha = appear;
  ctx.translate(cx, cy); ctx.scale(1.03 - 0.03 * appear, 1.03 - 0.03 * appear); ctx.translate(-cx, -cy);

  // slab fill
  const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h);
  g.addColorStop(0, 'rgba(78,22,16,0.95)'); g.addColorStop(0.5, 'rgba(52,15,12,0.95)'); g.addColorStop(1, 'rgba(22,8,7,0.96)');
  ctx.fillStyle = g; ctx.fillRect(R.x, R.y, R.w, R.h);
  const rg = ctx.createRadialGradient(cx, cy - 20, 20, cx, cy - 20, 540);
  rg.addColorStop(0, rgba(RED.main, 0.34 + 0.26 * hit)); rg.addColorStop(0.5, rgba(RED.main, 0.15)); rg.addColorStop(1, rgba(RED.main, 0));
  ctx.fillStyle = rg; ctx.fillRect(R.x, R.y, R.w, R.h);
  // seams where the six cells collapsed (faint)
  for (let c = 1; c < 3; c++) line(ctx, R.x + c * (R.w / 3), R.y + 10, R.x + c * (R.w / 3), R.y + R.h - 10, '#FFD9D1', 0.1, 1);
  line(ctx, R.x + 10, R.y + R.h / 2, R.x + R.w - 10, R.y + R.h / 2, '#FFD9D1', 0.1, 1);

  // borders
  ctx.save();
  ctx.strokeStyle = rgba('#FFDAD2', 0.92); ctx.lineWidth = 1.6; ctx.strokeRect(R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1);
  ctx.strokeStyle = rgba(RED.main, 0.5); ctx.lineWidth = 1; ctx.strokeRect(R.x + 7.5, R.y + 7.5, R.w - 15, R.h - 15);
  ctx.restore();
  cornerBrackets(ctx, R.x - 9, R.y - 9, R.w + 18, R.h + 18, 24, '#FFE6DF', 0.88, 1.7);
  if (hit > 0.01) {
    ctx.save();
    ctx.strokeStyle = rgba('#FFF8F5', 0.92 * hit); ctx.lineWidth = 2 + 3 * hit;
    ctx.strokeRect(R.x - 5 * hit, R.y - 5 * hit, R.w + 10 * hit, R.h + 10 * hit);
    ctx.restore();
  }

  // top line
  mono(ctx, 'FINAL GATE', R.x + 26, R.y + 36, { size: 11, color: '#FFEDE7', alpha: 0.95, tracking: 2.6, weight: 500 });
  mono(ctx, '13 / 13', R.x + R.w - 26, R.y + 36, { size: 11, color: '#FFEDE7', alpha: 0.95, align: 'right', tracking: 2.2, weight: 500 });
  line(ctx, R.x + 26, R.y + 48, R.x + R.w - 26, R.y + 48, '#FFDAD2', 0.42, 1);
  mono(ctx, 'SIX LANGUAGES · ONE VERDICT', cx, R.y + 82, { size: 10.5, color: RED.hot, alpha: 0.86, align: 'center', tracking: 3.4, weight: 500 });

  // huge EXECUTION — the six cells collapse into one word (fast stamp; complete by 161.3)
  const wsz = fitSize(ctx, 'EXECUTION', { family: FONT.display, weight: 500, style: 'normal', tracking: 5 }, 748, 140);
  displayWord(ctx, 'EXECUTION', cx + 5, R.y + 232, t, FINAL_T, {
    family: FONT.display, size: wsz, tracking: 5, color: RED.mid, weight: 500, align: 'center',
    stagger: 0.006, dur: 0.125, rise: 16, scale: 0.97, alpha: 0.7,
  });
  displayWord(ctx, 'EXECUTION', cx, R.y + 228, t, FINAL_T, {
    family: FONT.display, size: wsz, tracking: 5, color: '#FFF9F6', weight: 500, align: 'center',
    stagger: 0.006, dur: 0.125, rise: 16, scale: 0.97, alpha: 1,
  });

  // languages row
  line(ctx, cx - 280, R.y + 258, cx + 280, R.y + 258, '#FFDAD2', 0.36, 1);
  const langs = COUNTS.map(c => c.word).join('  ·  ') || 'EIN  ·  DOS  ·  TROIS  ·  NE  ·  FEM  ·  LIU';
  text(ctx, langs, cx, R.y + 292, { family: FONT.display, weight: 500, size: 24, tracking: 5, color: '#FFE7E0', alpha: 0.94, align: 'center' });
  mono(ctx, '01  ·  02  ·  03  ·  04  ·  05  ·  06', cx, R.y + 314, { size: 9.5, color: RED.hot, alpha: 0.62, align: 'center', tracking: 2.6 });

  // round stamp bottom-right (clear of the word; N sits well above the ring)
  ctx.save();
  const stx = R.x + R.w - 84, sty = R.y + R.h - 76;
  ring(ctx, stx, sty, 32, RED.hot, 0.9, 1.5);
  ring(ctx, stx, sty, 25.5, '#FFE9E2', 0.55, 1);
  arcLabel(ctx, 'EXECUTED', stx, sty, 41, -PI / 2, { size: 8.5, tracking: 2.4, color: RED.hot, alpha: 0.92, weight: 500 });
  text(ctx, '13', stx + 1, sty + 10, { family: FONT.display, weight: 500, size: 28, color: '#FFF8F5', alpha: 0.98, align: 'center' });
  line(ctx, stx - 18, sty + 14, stx + 18, sty + 14, RED.hot, 0.7, 1);
  ctx.restore();

  // bottom ledger line
  mono(ctx, 'EXECUTION 12 / 12  ·  COUNT 06 / 06', R.x + 26, R.y + R.h - 22, { size: 10.5, color: '#FFEDE7', alpha: 0.86, tracking: 2.2, weight: 500 });

  // residual slow sweep 161.6 → 162.8 (afterglow, not a flash)
  const sw = clamp((t - (FINAL_T + 0.55)) / 1.0);
  if (sw > 0.001 && sw < 1) {
    const yy = R.y + 60 + (R.h - 120) * easeInOutCubic(sw);
    const lg = ctx.createLinearGradient(R.x, 0, R.x + R.w, 0);
    lg.addColorStop(0, 'rgba(255,240,234,0)'); lg.addColorStop(0.5, `rgba(255,240,234,${0.16 * (1 - sw)})`); lg.addColorStop(1, 'rgba(255,240,234,0)');
    ctx.fillStyle = lg; ctx.fillRect(R.x + 12, yy, R.w - 24, 1.6);
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ */
/*  RIGHT PANEL — status strip under the panel                         */
/* ------------------------------------------------------------------ */
function drawStatus(ctx, t, phase, lastIdx, cur, heat) {
  const x0 = 884, x1 = 1804, y = 680, yv = 706;
  const bx = 1124, bw = 444; // bar sits clear of the left readout label
  if (phase === 'exec') {
    const st = tierOf(Math.max(0, lastIdx));
    const done = lastIdx >= 11;
    mono(ctx, done ? 'EXECUTION · COMPLETE' : 'EXECUTION', x0, y, { size: 10.5, color: st.main, alpha: 0.9, tracking: 2.4, weight: 500 });
    mono(ctx, `${pad2(lastIdx + 1)} / 12`, x0, yv, { size: 29, color: st.band, alpha: 0.97, weight: 500, tracking: 1.8 });
    // bar 12 segments
    const sw = (bw - 11 * 4) / 12;
    mono(ctx, 'GATE LOAD', bx, y, { size: 9.5, color: COL.whiteDim, alpha: 0.5, tracking: 2.0 });
    for (let k = 0; k < 12; k++) {
      const px = bx + k * (sw + 4);
      ctx.fillStyle = rgba(k <= lastIdx ? tierOf(k).main : RED.dim, k <= lastIdx ? 0.92 : 0.36);
      ctx.fillRect(px, yv - 14, sw, 9);
      if (k === lastIdx) { ctx.fillStyle = rgba('#FFF6F2', 0.9); ctx.fillRect(px, yv - 14, sw, 2); }
    }
    mono(ctx, 'CORE TEMP', x1, y, { size: 9.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 2.0 });
    mono(ctx, `T ${pad4(300 + 1400 * heat)} K`, x1, yv, { size: 19, color: st.band, alpha: 0.95, align: 'right', weight: 500, tracking: 1.6 });
  } else if (phase === 'count') {
    const c = COUNTS[Math.max(0, cur)];
    mono(ctx, 'COUNT', x0, y, { size: 10.5, color: RED.main, alpha: 0.9, tracking: 2.4, weight: 500 });
    mono(ctx, `${pad2(cur + 1)} / 06`, x0, yv, { size: 29, color: COL.white, alpha: 0.97, weight: 500, tracking: 1.8 });
    const sw = (bw - 5 * 5) / 6;
    mono(ctx, 'TONGUES', bx, y, { size: 9.5, color: COL.whiteDim, alpha: 0.5, tracking: 2.0 });
    for (let k = 0; k < 6; k++) {
      const px = bx + k * (sw + 5);
      ctx.fillStyle = rgba(k <= cur ? (k === cur ? '#FFF4F0' : RED.main) : RED.dim, k <= cur ? 0.94 : 0.36);
      ctx.fillRect(px, yv - 14, sw, 9);
    }
    mono(ctx, 'ACTIVE', x1, y, { size: 9.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 2.0 });
    if (c) drawLangTag(ctx, x1, yv, c, RED.hot, 0.96);
  } else {
    // clean final status: FINAL STAMP 13/13 · ROUNDS bar · COUNT 06/06 (no duplicate slogans)
    mono(ctx, 'FINAL STAMP', x0, y, { size: 10.5, color: RED.hot, alpha: 0.92, tracking: 2.4, weight: 500 });
    mono(ctx, '13 / 13', x0, yv, { size: 29, color: '#FFF7F3', alpha: 0.97, weight: 500, tracking: 1.8 });
    const sw = (bw - 11 * 4) / 12;
    mono(ctx, 'ROUNDS 12 / 12', bx, y, { size: 9.5, color: COL.whiteDim, alpha: 0.6, tracking: 2.0 });
    for (let k = 0; k < 12; k++) {
      const px = bx + k * (sw + 4);
      ctx.fillStyle = rgba(tierOf(k).main, 0.94); ctx.fillRect(px, yv - 14, sw, 9);
      ctx.fillStyle = rgba('#FFF6F2', 0.5); ctx.fillRect(px, yv - 14, sw, 2);
    }
    mono(ctx, 'COUNT', x1, y, { size: 9.5, color: COL.whiteDim, alpha: 0.6, align: 'right', tracking: 2.0 });
    mono(ctx, '06 / 06', x1, yv, { size: 21, color: '#FFF7F3', alpha: 0.96, align: 'right', weight: 500, tracking: 1.8 });
  }
}

/* ------------------------------------------------------------------ */
/*  public draw                                                        */
/* ------------------------------------------------------------------ */
export function drawExecution(ctx, t) {
  const lastIdx = roundIdxAt(t);
  const cur = countIdxAt(t);
  const inCount = t >= COUNT0 && t < FINAL_T;
  const inFinal = t >= FINAL_T;
  const phase = inFinal ? 'final' : inCount ? 'count' : 'exec';

  // ambient danger rises with every round; never a whole-screen strobe
  let danger;
  if (phase === 'exec') {
    const dt = lastIdx >= 0 ? Math.max(0, t - ROUNDS[lastIdx].t) : 0;
    danger = lastIdx < 0 ? 0.8 : 0.16 + 0.78 * clamp((lastIdx + easeOutCubic(clamp(dt / 0.45))) / 12);
  } else if (phase === 'count') {
    danger = 0.82 + 0.06 * clamp((t - COUNT0) / Math.max(0.1, FINAL_T - COUNT0));
  } else {
    danger = 0.94;
  }
  base(ctx, t, { grid: 0.42, danger });

  // local atmospheres
  if (lastIdx >= 0) {
    const st = tierOf(lastIdx);
    const dt = Math.max(0, t - ROUNDS[lastIdx].t);
    const hit = Math.exp(-dt / 0.17);
    softGlow(ctx, 470, 388, 470, lastIdx < 4 ? '#C97A6C' : RED.main, 0.05 + 0.05 * (lastIdx / 11) + 0.06 * hit);
    softGlow(ctx, 1344, 446, 560, lastIdx < 4 ? '#B96A5E' : RED.main, 0.04 + 0.06 * (lastIdx / 11) + 0.09 * hit);
  } else {
    // pre-roll: keep the red "armed" atmosphere of the previous scene alive for the 2 frames
    softGlow(ctx, 470, 388, 520, RED.main, 0.19);
    softGlow(ctx, 1344, 446, 600, RED.main, 0.2);
  }
  if (inFinal) {
    const hit = Math.exp(-Math.max(0, t - FINAL_T) / 0.25);
    softGlow(ctx, 1344, 440, 640, RED.main, 0.1 + 0.1 * hit);
    softGlow(ctx, 470, 390, 520, RED.main, 0.07 + 0.06 * hit);
  }
  // tiny whole-screen heat lift on the heaviest hits only (<= 0.05)
  if (lastIdx >= 8 || inFinal) {
    const dt = inFinal ? Math.max(0, t - FINAL_T) : Math.max(0, t - ROUNDS[lastIdx].t);
    const hit = Math.exp(-dt / 0.16);
    ctx.save(); ctx.fillStyle = rgba(RED.main, 0.05 * hit); ctx.fillRect(0, 0, W, H); ctx.restore();
  }

  // left column
  if (phase === 'exec') drawLeftExec(ctx, t, lastIdx);
  else if (phase === 'count') drawLeftCount(ctx, t, cur);
  else drawLeftFinal(ctx, t);

  // right panel
  if (phase === 'exec') {
    drawLedger(ctx, t, lastIdx);
    const heat = lastIdx >= 0 ? clamp((lastIdx + easeOutCubic(clamp((t - ROUNDS[lastIdx].t) / 0.4))) / 12) : 0;
    drawStatus(ctx, t, 'exec', lastIdx, cur, heat);
  } else if (phase === 'count') {
    drawCountCells(ctx, t, cur);
    const heat = clamp(0.88 + 0.12 * clamp((t - COUNT0) / Math.max(0.1, FINAL_T - COUNT0)));
    drawStatus(ctx, t, 'count', lastIdx, cur, heat);
  } else {
    drawFinalSlab(ctx, t);
    drawStatus(ctx, t, 'final', lastIdx, cur, 1);
    // "six cells merge" gates: two hot lines shooting out from the centre at the stamp
    const dt = t - FINAL_T;
    if (dt < 0.22) {
      const p = easeOutCubic(clamp(dt / 0.2));
      const a = 0.9 * (1 - clamp(dt / 0.22));
      line(ctx, 1344 - 440 * p, 300, 1344 + 440 * p, 300, '#FFF4F0', a, 1.6);
      line(ctx, 1344 - 440 * p, 600, 1344 + 440 * p, 600, '#FFF4F0', a, 1.6);
    }
  }

  // overline
  if (phase === 'exec') {
    overline(ctx, 'E.15', 'EXECUTION PROTOCOL — TWELVE GATES', 1, RED.main, lastIdx < 0 ? 'COMMIT PENDING' : `GATE ${pad2(lastIdx + 1)} / 12`);
  } else if (phase === 'count') {
    overline(ctx, 'E.15', 'COUNT TO SIX — SIX LANGUAGES, ONE VERDICT', 1, RED.main, `COUNT ${pad2(cur + 1)} / 06`);
  } else {
    overline(ctx, 'E.15', 'EXECUTION COMPLETE — SIX INTO ONE', 1, RED.main, 'FINAL GATE · 13 / 13');
  }

  // bottom keyword band
  if (phase === 'exec' && lastIdx >= 0) {
    const r = ROUNDS[lastIdx];
    const st = tierOf(lastIdx);
    const nextT = lastIdx < 11 ? ROUNDS[lastIdx + 1].t : COUNT0;
    const outT = lastIdx < 11 ? nextT - 0.11 : COUNT0 - 0.27;
    bandKeyword(ctx, t, {
      str: 'EXECUTION', start: r.t, out: outT, index: `${pad2(lastIdx + 1)} / 12`, label: 'OUTPUT',
      color: st.band, accent: st.accent, indexColor: st.hot, labelColor: st.accent,
    });
  } else if (phase === 'count') {
    bandKeyword(ctx, t, {
      str: 'COUNT TO SIX', start: COUNT0, out: FINAL_T - 0.27, index: '01 → 06', label: 'COUNT',
      color: COL.white, accent: RED.main, indexColor: RED.hot, labelColor: RED.main, maxSize: 200,
    });
  } else if (phase === 'final') {
    bandFinal(ctx, t);
  } else if (lastIdx < 0) {
    bandPrelude(ctx, t);
  }
}

// 2-frame pre-roll bridge (147.51 → 147.57): an ARMED strip in the OUTPUT band that echoes
// STATE 14's "12 / 12 ARMED · READY" and hands over to the first EXECUTION at 147.57.
function bandPrelude(ctx, t) {
  const a = easeOutCubic(clamp((t - T0) / 0.03));
  const rem = Math.max(0, ROUNDS[0].t - t);
  ctx.save(); ctx.globalAlpha = a;
  line(ctx, 92, 748, 92 + (1828 - 92) * a, 748, RED.main, 0.6, 1.2);
  line(ctx, 92, 748, 92 + 72 * a, 748, '#FFE9E2', 0.95, 1.8);
  mono(ctx, 'OUTPUT / ARMED', 150, 731, { size: 11.5, color: RED.main, alpha: 0.94, tracking: 2.2, weight: 500 });
  mono(ctx, '12 / 12', 1828, 731, { size: 10.5, color: RED.hot, alpha: 0.72, align: 'right', tracking: 1.9 });
  ctx.restore();
  displayWord(ctx, 'ARMED', 148, 956, t, T0, {
    family: FONT.display, size: 204, tracking: 6, color: '#FFEAE4', weight: 500,
    stagger: 0.003, dur: 0.045, rise: 8, scale: 0.975, alpha: 0.93 * a,
  });
  mono(ctx, `COMMIT IN ${rem.toFixed(2)} s`, 1828, 930, { size: 13, color: RED.hot, alpha: 0.92 * a, align: 'right', tracking: 2.6, weight: 500 });
  line(ctx, 1590, 944, 1828, 944, RED.main, 0.6 * a, 1.2);
  line(ctx, 1828, 932, 1828, 956, RED.main, 0.7 * a, 1.4);
}

// The 13th / final EXECUTION band: same geometry as bandKeyword (label y=731, rule y=748,
// OUTPUT band baseline y=956) but with a faster letter stamp so that the whole word is
// already complete at 161.3, right after the 161.12 cue.
function bandFinal(ctx, t) {
  if (t < FINAL_T) return;
  const outA = 1 - easeInCubic(clamp((t - (T1 - 0.06)) / 0.26));
  if (outA <= 0.001) return;
  const a = easeOutCubic(clamp((t - FINAL_T) / 0.26));
  ctx.save(); ctx.globalAlpha = outA;
  line(ctx, 92, 748, 92 + (1828 - 92) * a, 748, COL.greenDim, 0.5, 1);
  line(ctx, 92, 748, 92 + 72 * a, 748, RED.main, 0.95, 1.8);
  mono(ctx, 'OUTPUT', 150, 731, { size: 11.5, color: RED.hot, alpha: 0.9, tracking: 2.2, weight: 500 });
  mono(ctx, 'FINAL / 13', 1828, 731, { size: 10.5, color: RED.hot, alpha: 0.62, align: 'right', tracking: 1.9 });
  ctx.restore();
  const size = fitSize(ctx, 'EXECUTION', { family: FONT.display, weight: 500, style: 'normal', tracking: 5 }, 1640, 232);
  displayWord(ctx, 'EXECUTION', 148, 956, t, FINAL_T, {
    family: FONT.display, size, tracking: 5, color: '#FFF8F5', weight: 500,
    tOut: T1 - 0.06, outDur: 0.26, stagger: 0.006, dur: 0.13, rise: 22, scale: 0.955, alpha: 1,
  });
  // hot underline sweeping under the word as the stamp lands (local, decays)
  const ww = displayWordWidth(ctx, 'EXECUTION', { family: FONT.display, weight: 500, size, tracking: 5 });
  const hp = easeOutCubic(clamp((t - FINAL_T) / 0.3));
  const ha = 1 - clamp((t - FINAL_T) / 0.9);
  if (ha > 0.01) {
    line(ctx, 148, 984, 148 + ww * hp, 984, RED.main, 0.8 * ha, 2.0);
    dot(ctx, 148 + ww * hp, 984, 3.0, '#FFF7F3', 0.95 * ha);
  }
}

// =====================================================================
// STATE 09 — INSTANCE / ORGANIC FORMS   (74.10 – 88.75 s)
// "INSTANCE SPECIMEN / ORGANIC OVERRIDE" — a cold, tender herbarium plate.
//
// The system tries on four bodies to satisfy YOU:
//   eggplant  -> NUTRIENTS      tomato  -> ANTIOXIDANTS
//   tabby cat -> ENJOYMENT      only god -> EXISTENCE
//
// Layout: left lyric column (x=148) + instance ledger underneath;
// right specimen plate (x 864–1808, y 226–724); bottom OUTPUT band is the
// shared common.bandKeyword (never our own HUD / ruler / legend).
// All sentence + keyword + word times come from cues.js; no hard-coded
// absolute times. Layout constants only.
// =====================================================================
import {
  COL, TAU, PI, clamp, lerp, smooth, mixHex,
  easeOutCubic, easeInCubic, easeInOutCubic,
  rgba, FONT, text, mono, measureText, line, polyline, dot, ring, cross,
  cornerBrackets, arrowHead, hash1, setFont, setTracking, fitSize, displayWord,
} from '../lib.js';
import {
  CUE, SECTIONS, LINES, base, overline, softGlow,
  drawLyric, bandKeyword, pulseAt,
} from './common.js';

// ---------------------------------------------------------------- layout
const PX0 = 864, PX1 = 1808, PY0 = 222, PY1 = 712;     // specimen plate
const HX0 = 890, HX1 = 1782;                           // header / footer text bounds
const CX = 1212, CY = 492, SR = 171;                   // specimen stage
const RX0 = 1522, RX1 = 1698;                          // assay readouts
const YX = 1746;                                       // YOU receiver column
const ROW0 = 248, TITLE_Y = 284, HEAD_RULE = 296, FOOT_RULE = 684, FOOT_Y = 699;

const KWS = ['NUTRIENTS', 'ANTIOXIDANTS', 'ENJOYMENT', 'EXISTENCE'];
const CUE_KEYS = ['nutrients', 'antioxidants', 'enjoyment', 'existence'];

// ---------------------------------------------------------------- specimen metadata
const SPEC = [
  {
    idx: '09.1', latin: 'SOLANUM MELONGENA', common: 'Eggplant', role: 'NUTRIENT TRANSFER',
    note: 'a body, offered as nourishment.', pigment: 'PIGMENT: ANTHOCYANIN — SUPPRESSED BY INSTRUMENT',
    accent: COL.amber, color: COL.amberHot,
    head: 'NUTRIENT YIELD', big: '247.0', unit: 'mg', sub: 'PER INSTANCE  /  EDIBLE FLESH',
    rows: [['FIBER', '8.4 g'], ['POTASSIUM', '612 mg'], ['FOLATE', '54 µg'], ['MAGNESIUM', '31 mg']],
    barLabel: 'NUTRIENTS → YOU', youLabel: 'NUTRIENTS', youVal: (p) => Math.round(247 * p) + ' mg',
    band: { label: 'OUTPUT 09.1 / NUTRIENTS', index: 'YIELD  247.0 mg  →  YOU', maxSize: 250, tracking: 6 },
    arc: [[1338, 592], [1450, 668], [1580, 662], [1718, 596]],
  },
  {
    idx: '09.2', latin: 'SOLANUM LYCOPERSICUM', common: 'Tomato', role: 'ANTIOXIDANT TRANSFER',
    note: 'a body, offered as a shield against decay.', pigment: 'PIGMENT: LYCOPENE — SUPPRESSED BY INSTRUMENT',
    accent: COL.amber, color: COL.amberHot,
    head: 'ANTIOXIDANT ASSAY', big: '3.91', unit: 'mmol TE', sub: 'ORAC  /  PER 100 g FRESH WEIGHT',
    rows: [['LYCOPENE', '2.91 mg'], ['BETA-CAROTENE', '0.45 mg'], ['VITAMIN C', '13.7 mg'], ['VITAMIN E', '0.54 mg']],
    barLabel: 'ANTIOXIDANTS → YOU', youLabel: 'ANTIOXIDANTS', youVal: (p) => (3.91 * p).toFixed(2) + ' TE',
    band: { label: 'OUTPUT 09.2 / ANTIOXIDANTS', index: 'ORAC  3.91 mmol TE  →  YOU', maxSize: 206, tracking: 5 },
    arc: [[1338, 592], [1450, 668], [1580, 662], [1718, 596]],
  },
  {
    idx: '09.3', latin: 'FELIS CATUS  /  AGOUTI', common: 'Tabby Cat', role: 'ENJOYMENT TRANSFER',
    note: 'a body, offered as a sound you could enjoy.', pigment: 'PIGMENT: EUMELANIN — SUPPRESSED BY INSTRUMENT',
    accent: COL.amber, color: COL.amberHot,
    head: 'ENJOYMENT INDEX', big: '0.94', unit: 'ENJ', sub: 'MEASURED AT YOUR EAR  /  n = 1',
    rows: [['PURR FREQ', '25.0 Hz'], ['PURR DUTY', '98.2 %'], ['CHEST RES.', '24.6 Hz'], ['EAR POSTURE', 'RELAXED']],
    barLabel: 'PURRS → YOU', youLabel: 'PURRS', youVal: (p) => (0.94 * p).toFixed(2) + ' ENJ',
    band: { label: 'OUTPUT 09.3 / ENJOYMENT', index: 'PURR  25.0 Hz  /  0.94 ENJ  →  YOU', maxSize: 250, tracking: 6 },
    arc: [[1412, 512], [1490, 624], [1610, 652], [1718, 596]],
  },
  {
    idx: '09.4', latin: 'DEUS SOLUS  /  UNICUS', common: 'The Only God', role: 'EXISTENCE TRANSFER',
    note: 'a god, offered as proof that you exist.', pigment: 'PIGMENT: NONE — LIGHT ONLY',
    accent: COL.amberHot, color: COL.amberHot,
    head: 'EXISTENCE CRITERION', big: 'Q.E.D.', unit: '', sub: 'BY WITNESS  /  n = 1',
    rows: [['WITNESS', 'YOU', COL.blueHot], ['PREMISE', 'I AM'], ['CONCLUSION', 'I EXIST'], ['STATUS', 'PROVEN']],
    barLabel: 'PROOF → YOU', youLabel: 'PROOF', youVal: (p) => p.toFixed(3),
    band: { label: 'OUTPUT 09.4 / EXISTENCE', index: 'WITNESS: YOU   /   Q.E.D.', maxSize: 250, tracking: 6 },
    arc: [[1380, 510], [1470, 622], [1600, 648], [1718, 596]],
  },
];

const LEDGER = [
  { idx: '09.1', name: 'EGGPLANT', kw: 'NUTRIENTS' },
  { idx: '09.2', name: 'TOMATO', kw: 'ANTIOXIDANTS' },
  { idx: '09.3', name: 'TABBY CAT', kw: 'ENJOYMENT' },
  { idx: '09.4', name: 'ONLY GOD', kw: 'EXISTENCE' },
];

// ================================================================ timing
// Resolve the four If→Then→KEYWORD groups from LINES + CUE every time the cue
// table changes. No absolute time is written here: start / keyword / end all
// come from the cue objects.
let _scene = null, _sceneKey = '';
function sceneData() {
  const sec = SECTIONS.find(s => s.id === '09') || SECTIONS[1] || { start: 74.1, end: 88.75 };
  const cue = [CUE.forms, CUE.nutrients, CUE.antioxidants, CUE.enjoyment, CUE.existence, CUE.switch];
  const rel = LINES.filter(l => l.start >= sec.start - 0.5 && l.start <= sec.end + 0.4);
  const key = [sec.start, sec.end, ...cue, rel.map(l => `${l.start}:${l.end}:${l.text}`).join(',')].join('|');
  if (_scene && _sceneKey === key) return _scene;

  const kwCues = [CUE.nutrients, CUE.antioxidants, CUE.enjoyment, CUE.existence];
  const switchT = CUE.switch != null ? CUE.switch : sec.end + 0.08;
  const usable = rel.filter(l => l.start < Math.min(switchT - 0.02, sec.end + 0.02));

  const kwLines = KWS.map((k, i) => usable.find(l => l.text.trim().toUpperCase() === k)
    || usable.find(l => kwCues[i] != null && Math.abs(l.start - kwCues[i]) < 0.16) || null);

  const groups = [];
  for (let i = 0; i < 4; i++) {
    const kwLine = kwLines[i];
    const kwStart = kwLine ? kwLine.start : (kwCues[i] != null ? kwCues[i] : null);
    const lo = i === 0 ? sec.start - 0.4 : (kwLines[i - 1] ? kwLines[i - 1].start - 0.02 : (kwCues[i - 1] || sec.start) - 0.02);
    const hi = kwStart != null ? kwStart - 0.005 : sec.end;
    const lyrics = usable.filter(l => !kwLines.includes(l) && l.start >= lo && l.start < hi && l.start >= sec.start - 0.4);
    const start = lyrics.length ? lyrics[0].start : (i === 0 ? sec.start : (kwCues[i - 1] != null ? kwCues[i - 1] + 0.8 : sec.start));
    groups.push({ i, lyrics, kwLine, kwStart: kwStart != null ? kwStart : start + 2.4, start, kw: KWS[i] });
  }
  for (let i = 0; i < 4; i++) {
    groups[i].end = i < 3 ? groups[i + 1].start : sec.end;
    // intermediate keywords hold in the OUTPUT register until ~0.27 s before the next keyword;
    // the final keyword (EXISTENCE) is held all the way to the section cut — it is sung right
    // up to the SWITCH boundary, so it must not fade while the word is still being delivered.
    groups[i].out = i < 3 ? Math.max(groups[i].kwStart + 0.55, groups[i + 1].kwStart - 0.27) : sec.end - 0.05;
  }
  _scene = { sec, groups };
  _sceneKey = key;
  return _scene;
}

const fmtT = (v) => (v == null ? '--' : v.toFixed(3));
const _rgbaCache = new Map();
function ink(alpha = 0.96) {
  const k = 'i' + alpha;
  if (!_rgbaCache.has(k)) _rgbaCache.set(k, rgba('#07110E', alpha));
  return _rgbaCache.get(k);
}

// ================================================================ path helpers
function crPath(ctx, pts, closed = false, tension = 0.5) {
  const n = pts.length;
  if (!n) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  const get = (i) => closed ? pts[(i % n + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    const c1x = p1[0] + (p2[0] - p0[0]) * tension / 3, c1y = p1[1] + (p2[1] - p0[1]) * tension / 3;
    const c2x = p2[0] - (p3[0] - p1[0]) * tension / 3, c2y = p2[1] - (p3[1] - p1[1]) * tension / 3;
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
  }
  if (closed) ctx.closePath();
}

function drawClosed(ctx, pts, o = {}) {
  const { fill = null, stroke = null, lw = 2.2, alpha = 1, tension = 0.5, dash = null } = o;
  if (alpha <= 0.001) return;
  ctx.save();
  crPath(ctx, pts, true, tension);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) {
    ctx.strokeStyle = rgba(stroke, alpha); ctx.lineWidth = lw;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOpen(ctx, pts, color, alpha = 1, lw = 1.6, tension = 0.5, dash = null, cap = 'round') {
  if (alpha <= 0.001 || pts.length < 2) return;
  ctx.save();
  crPath(ctx, pts, false, tension);
  ctx.strokeStyle = rgba(color, alpha); ctx.lineWidth = lw;
  ctx.lineJoin = 'round'; ctx.lineCap = cap;
  if (dash) ctx.setLineDash(dash);
  ctx.stroke();
  ctx.restore();
}

function leafPath(ctx, bx, by, tx, ty, w, bend) {
  const dx = tx - bx, dy = ty - by, L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const mx = (bx + tx) / 2 + nx * bend, my = (by + ty) / 2 + ny * bend;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.quadraticCurveTo(mx + nx * w, my + ny * w, tx, ty);
  ctx.quadraticCurveTo(mx - nx * w, my - ny * w, bx, by);
  ctx.closePath();
}

function tubePath(pts, w0, w1) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const nx = -ty, ny = tx, w = lerp(w0, w1, i / Math.max(1, n - 1)) / 2;
    L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
    R.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  return [...L, ...R.reverse()];
}

function tailAt(pts, u) {
  const x = clamp(u) * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(x)), f = x - i;
  const p = [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)];
  let tx = pts[i + 1][0] - pts[i][0], ty = pts[i + 1][1] - pts[i][1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
  return { x: p[0], y: p[1], nx: -ty, ny: tx, tx, ty };
}

function cubicPoint(p0, p1, p2, p3, u) {
  const v = 1 - u;
  return [
    v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
    v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1],
  ];
}

// ================================================================ plate furniture
function dimH(ctx, x1, x2, y, label, color = COL.greenMid, alpha = 0.62) {
  line(ctx, x1, y, x2, y, color, alpha, 1);
  line(ctx, x1, y - 5, x1, y + 5, color, alpha, 1);
  line(ctx, x2, y - 5, x2, y + 5, color, alpha, 1);
  arrowHead(ctx, x1, y, PI, 6.5, color, alpha);
  arrowHead(ctx, x2, y, 0, 6.5, color, alpha);
  const size = 9;
  const w = measureText(ctx, label, { family: FONT.mono, size, weight: 500, tracking: 1.3 }).width;
  const mx = (x1 + x2) / 2;
  ctx.save(); ctx.fillStyle = ink(0.96); ctx.fillRect(mx - w / 2 - 7, y - 8, w + 14, 15); ctx.restore();
  mono(ctx, label, mx, y + 3, { size, color: COL.whiteDim, alpha: 0.86, align: 'center', tracking: 1.3, weight: 500 });
}

function dimV(ctx, x, y1, y2, label, color = COL.greenMid, alpha = 0.62) {
  line(ctx, x, y1, x, y2, color, alpha, 1);
  line(ctx, x - 5, y1, x + 5, y1, color, alpha, 1);
  line(ctx, x - 5, y2, x + 5, y2, color, alpha, 1);
  arrowHead(ctx, x, y1, -PI / 2, 6.5, color, alpha);
  arrowHead(ctx, x, y2, PI / 2, 6.5, color, alpha);
  ctx.save();
  ctx.translate(x - 13, (y1 + y2) / 2); ctx.rotate(-PI / 2);
  ctx.fillStyle = ink(0.94); ctx.fillRect(-58, -8, 116, 16);
  mono(ctx, label, 0, 3.2, { size: 9, color: COL.whiteDim, alpha: 0.86, align: 'center', tracking: 1.3, weight: 500 });
  ctx.restore();
}

function leader(ctx, pts, color = COL.greenMid, alpha = 0.6) {
  drawOpen(ctx, pts, color, alpha, 1, 0.2, null, 'round');
  const e = pts[pts.length - 1];
  dot(ctx, e[0], e[1], 2.2, COL.greenHot, Math.min(1, alpha * 1.6));
}

function ann(ctx, x, y, lines, o = {}) {
  const { align = 'left', color = COL.white, alpha = 0.88, size = 9.4, lh = 13.5, tracking = 1.5 } = o;
  lines.forEach((s, i) => {
    mono(ctx, s, x, y + i * lh, {
      size: i === 0 ? size : size - 1.1, align, tracking: i === 0 ? tracking : 1.25,
      color: i === 0 ? color : COL.whiteDim, alpha: i === 0 ? alpha : alpha * 0.72,
      weight: i === 0 ? 500 : 400,
    });
  });
}

function drawPlateFrame(ctx, t, secA) {
  if (secA <= 0.001) return;
  ctx.save(); ctx.globalAlpha = secA;
  // soft mounted-sheet wash so the thin copperplate lines read cleanly over the dot grid
  ctx.save();
  const g = ctx.createLinearGradient(0, PY0, 0, PY1);
  g.addColorStop(0, 'rgba(8,19,15,0.62)'); g.addColorStop(0.55, 'rgba(6,14,11,0.5)'); g.addColorStop(1, 'rgba(4,9,7,0.42)');
  ctx.fillStyle = g; ctx.fillRect(PX0, PY0, PX1 - PX0, PY1 - PY0);
  ctx.restore();
  cornerBrackets(ctx, PX0, PY0, PX1 - PX0, PY1 - PY0, 20, COL.greenMid, 0.66, 1.4);
  // registration ticks along the left edge + under the footer rule
  for (let k = 0; k < 17; k++) {
    const yy = 312 + k * 22;
    line(ctx, PX0 + 5, yy, PX0 + (k % 5 === 0 ? 13 : 9), yy, COL.greenMid, k % 5 === 0 ? 0.42 : 0.24, 1);
  }
  for (let k = 0; k <= 28; k++) {
    const x = HX0 + (k / 28) * (HX1 - HX0);
    line(ctx, x, 688, x, 688 - (k % 4 === 0 ? 6 : 3), COL.greenMid, k % 4 === 0 ? 0.34 : 0.2, 1);
  }
  line(ctx, HX0, HEAD_RULE, HX1, HEAD_RULE, COL.greenDim, 0.62, 1);
  line(ctx, HX0, FOOT_RULE, HX1, FOOT_RULE, COL.greenDim, 0.62, 1);
  // little corner registration crosses (10 px inside the plate corners)
  for (const [x, y] of [[PX0 + 26, PY0 + 26], [PX1 - 26, PY0 + 26], [PX0 + 26, PY1 - 26], [PX1 - 26, PY1 - 26]]) {
    cross(ctx, x, y, 4, COL.greenMid, 0.4, 1);
  }
  ctx.restore();
}

// Unified measurement stage behind every specimen (a microscope field / mount).
function drawStage(ctx, t, S) {
  const beat = S.beat;
  ring(ctx, CX, CY, SR, COL.greenMid, 0.12, 1);
  ring(ctx, CX, CY, SR + 7, COL.greenMid, 0.06, 1, 0, TAU, [2, 9]);
  ring(ctx, CX, CY, SR + 24, COL.greenMid, 0.035, 1);
  for (let k = 0; k < 24; k++) {
    const an = (k / 24) * TAU - PI / 2;
    const r1 = SR + 1.5, r2 = SR + (k % 6 === 0 ? 12 : 5.5);
    line(ctx, CX + Math.cos(an) * r1, CY + Math.sin(an) * r1, CX + Math.cos(an) * r2, CY + Math.sin(an) * r2,
      COL.greenMid, k % 6 === 0 ? 0.6 : 0.32, 1);
  }
  // four cardinal registration marks
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    const r = SR + 20;
    line(ctx, CX + dx * r - dy * 4, CY + dy * r - dx * 4, CX + dx * r + dy * 4, CY + dy * r + dx * 4, COL.greenMid, 0.5, 1);
  }
  // tiny degree marks on the ring, breathe with the kick
  for (let k = 0; k < 4; k++) {
    const a = -PI * 0.75 + k * PI / 2 + 0.02 * beat;
    dot(ctx, CX + Math.cos(a) * (SR + 30), CY + Math.sin(a) * (SR + 30), 1.8, COL.green, 0.5 + 0.3 * beat);
  }
}

function drawPlateHeader(ctx, t, S) {
  const { spec, gi, g } = S;
  const acc = spec.accent;
  // ---- row 1: instance code / latin name / transfer role
  dot(ctx, 892, ROW0 - 4, 3.2, COL.green, 0.95);
  ctx.save(); ctx.strokeStyle = rgba(COL.green, 0.35); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(892, ROW0 - 4, 7.5, 0, TAU); ctx.stroke(); ctx.restore();
  mono(ctx, `INSTANCE ${spec.idx}`, 908, ROW0, { size: 12.5, color: COL.green, weight: 500, tracking: 2.6 });
  let x = 908 + measureText(ctx, `INSTANCE ${spec.idx}`, { family: FONT.mono, size: 12.5, weight: 500, tracking: 2.6 }).width + 16;
  mono(ctx, '/', x, ROW0, { size: 11.5, color: COL.greenMid, alpha: 0.6, tracking: 1.4 }); x += 14;
  mono(ctx, spec.latin, x, ROW0, { size: 11.5, color: COL.whiteDim, alpha: 0.88, tracking: 2.0 });
  x += measureText(ctx, spec.latin, { family: FONT.mono, size: 11.5, weight: 400, tracking: 2.0 }).width + 14;
  mono(ctx, '/', x, ROW0, { size: 11.5, color: COL.greenMid, alpha: 0.6, tracking: 1.4 }); x += 14;
  mono(ctx, spec.role, x, ROW0, { size: 11.5, color: acc, alpha: 0.96, tracking: 2.0, weight: 500 });

  mono(ctx, `PLATE 09.${gi + 1}  /  04`, HX1, ROW0, { size: 10, color: COL.whiteDim, alpha: 0.58, align: 'right', tracking: 1.9 });
  for (let k = 0; k < 4; k++) {
    ctx.save();
    ctx.fillStyle = rgba(k === gi ? acc : COL.greenMid, k === gi ? 0.95 : k < gi ? 0.5 : 0.26);
    ctx.fillRect(HX1 - 4 * 19 + k * 19, ROW0 + 7, 15, 2);
    ctx.restore();
  }

  // ---- row 2: common name (Bodoni italic) + inline field note (Instrument italic)
  ctx.save();
  setFont(ctx, { family: FONT.display, size: 41, weight: 400, style: 'italic' });
  setTracking(ctx, 0.6);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = rgba(COL.white, 0.97);
  ctx.fillText(spec.common, 890, TITLE_Y);
  const nw = ctx.measureText(spec.common).width;
  setTracking(ctx, 0);
  ctx.restore();
  const nx = 890 + nw + 28;
  line(ctx, nx - 14, TITLE_Y - 16, nx - 14, TITLE_Y, COL.greenMid, 0.55, 1);
  text(ctx, spec.note, nx, TITLE_Y - 4, { family: FONT.serif, style: 'italic', size: 23, color: COL.whiteDim, alpha: 0.84, tracking: 0.2 });
}

function drawPlateFooter(ctx, t, S) {
  const { spec, g } = S;
  // collected stamp (uses the real first lyric onset)
  mono(ctx, `COLLECTED  T+${fmtT(g.start)}`, HX0, FOOT_Y, { size: 9, color: COL.greenMid, alpha: 0.86, tracking: 1.8, weight: 500 });
  const cw = measureText(ctx, `COLLECTED  T+${fmtT(g.start)}`, { family: FONT.mono, size: 9, weight: 500, tracking: 1.8 }).width;
  mono(ctx, `/  IF-CLAUSE 09.${S.gi + 1}`, HX0 + cw + 12, FOOT_Y, { size: 9, color: COL.whiteDim, alpha: 0.46, tracking: 1.8 });
  // cold little joke: the colour is removed by the instrument
  dot(ctx, HX1 - 314, FOOT_Y - 3.2, 2.2, spec.accent, 0.85);
  mono(ctx, spec.pigment, HX1, FOOT_Y, { size: 8.6, color: COL.whiteDim, alpha: 0.56, align: 'right', tracking: 1.7 });
}

// ================================================================ assay readout block
function drawReadoutBlock(ctx, t, S) {
  const { spec, g, transfer, gi, beat } = S;
  const acc = spec.color;
  const yHead = 338;
  dot(ctx, RX0 + 3, yHead - 4, 2.7 + 0.5 * beat, COL.green, 0.95);
  mono(ctx, spec.head, RX0 + 13, yHead, { size: 10, color: COL.green, weight: 500, tracking: 2.1, alpha: 0.95 });
  line(ctx, RX0, yHead + 10, RX1, yHead + 10, COL.greenDim, 0.62, 1);

  // big value
  const bigSize = spec.big.length > 4 ? 31 : 35;
  mono(ctx, spec.big, RX0 - 1, 386, { size: bigSize, color: acc, weight: 500, tracking: 0.4 });
  const bw = measureText(ctx, spec.big, { family: FONT.mono, size: bigSize, weight: 500, tracking: 0.4 }).width;
  if (spec.unit) mono(ctx, spec.unit, RX0 + bw + 8, 386, { size: 11.5, color: acc, alpha: 0.86, tracking: 1.2 });
  mono(ctx, spec.sub, RX0, 404, { size: 8.4, color: COL.whiteDim, alpha: 0.55, tracking: 1.45 });

  // rows with dotted leaders
  let y = 434;
  for (const [k, v, vc] of spec.rows) {
    mono(ctx, k, RX0, y, { size: 9.3, color: COL.greenMid, alpha: 0.96, tracking: 1.65 });
    mono(ctx, v, RX1, y, { size: 11, color: vc || COL.white, alpha: 0.95, align: 'right', tracking: 0.7, weight: 500 });
    const lw = measureText(ctx, k, { family: FONT.mono, size: 9.3, weight: 400, tracking: 1.65 }).width;
    const vw = measureText(ctx, v, { family: FONT.mono, size: 11, weight: 500, tracking: 0.7 }).width;
    const xa = RX0 + lw + 9, xb = RX1 - vw - 9;
    if (xb - xa > 10) {
      ctx.save(); ctx.strokeStyle = rgba(COL.greenMid, 0.3); ctx.lineWidth = 1; ctx.setLineDash([1, 5]);
      ctx.beginPath(); ctx.moveTo(xa, y - 3); ctx.lineTo(xb, y - 3); ctx.stroke(); ctx.restore();
    }
    y += 25;
  }

  // transfer meter
  const by = 547;
  mono(ctx, spec.barLabel, RX0, 535, { size: 8.6, color: COL.blue, alpha: 0.9, tracking: 1.7, weight: 500 });
  mono(ctx, `${Math.round(transfer * 100)}%`, RX1, 535, { size: 10.5, color: COL.blueHot, alpha: 0.96, align: 'right', tracking: 0.9, weight: 500 });
  line(ctx, RX0, by, RX1, by, COL.blueDim, 0.95, 3);
  if (transfer > 0.002) {
    line(ctx, RX0, by, RX0 + (RX1 - RX0) * transfer, by, COL.blue, 0.95, 3, null, 'round');
    dot(ctx, RX0 + (RX1 - RX0) * transfer, by, 2.8 + 0.8 * beat, COL.blueHot, 0.95);
  }
  for (let k = 0; k <= 4; k++) {
    const xx = RX0 + (RX1 - RX0) * k / 4;
    line(ctx, xx, by + 5, xx, by + 8, COL.blue, 0.45, 1);
  }

  // latch status
  const latched = t >= g.kwStart - 0.001;
  const stc = latched ? COL.green : COL.greenMid;
  dot(ctx, RX0 + 3, 568 - 3.2, 2.4, stc, latched ? 0.95 : 0.5 + 0.3 * Math.sin(t * 7.5));
  mono(ctx, latched ? 'OUTPUT LATCHED' : 'TRANSFER', RX0 + 12, 568, { size: 8.3, color: stc, alpha: latched ? 0.88 : 0.66, tracking: 1.7, weight: 500 });
  mono(ctx, latched ? `T+${fmtT(g.kwStart)}` : 'IN PROGRESS', RX1, 568, { size: 8.3, color: latched ? COL.whiteDim : COL.greenMid, alpha: 0.6, align: 'right', tracking: 1.5 });
}

// ================================================================ transfer arc + particles
function drawTransfer(ctx, t, S) {
  const [p0, c1, c2, c3] = S.spec.arc;
  const { transfer, beat } = S;
  // line itself
  const pts = [];
  for (let k = 0; k <= 40; k++) pts.push(cubicPoint(p0, c1, c2, c3, k / 40));
  ctx.save(); ctx.strokeStyle = rgba(COL.blue, 0.1); ctx.lineWidth = 6; ctx.lineCap = 'round';
  crPath(ctx, pts, false, 0.5); ctx.stroke(); ctx.restore();
  drawOpen(ctx, pts, COL.blue, 0.38, 1.25, 0.5, [3, 5]);
  // little chevrons at 1/3 and 2/3 along the arc
  for (const u of [0.3, 0.62]) {
    const a = cubicPoint(p0, c1, c2, c3, u - 0.012), b = cubicPoint(p0, c1, c2, c3, u + 0.012);
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(ang);
    ctx.strokeStyle = rgba(COL.blue, 0.7); ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(1, 0); ctx.lineTo(-4, 4); ctx.stroke();
    ctx.restore();
  }
  // arrowhead into the YOU column
  const e0 = cubicPoint(p0, c1, c2, c3, 0.955), e1 = cubicPoint(p0, c1, c2, c3, 1.0);
  arrowHead(ctx, c3[0] + 1, c3[1], Math.atan2(e1[1] - e0[1], e1[0] - e0[0]), 8.5, COL.blue, 0.86);

  // particulate transfer (deterministic, phase driven by absolute t so it loops seamlessly)
  if (transfer > 0.004) {
    const N = 13;
    for (let k = 0; k < N; k++) {
      const u = ((k / N + t * 0.3 + hash1(k * 3.1) * 0.04) % 1 + 1) % 1;
      const a = easeOutCubic(clamp(u / 0.1)) * easeOutCubic(clamp((1 - u) / 0.12)) * clamp(transfer * 1.4);
      if (a <= 0.01) continue;
      const p = cubicPoint(p0, c1, c2, c3, u);
      const col = mixHex(COL.amberHot, COL.blueHot, smooth(clamp((u - 0.18) / 0.5)));
      const r = 1.7 + 1.0 * hash1(k * 1.7 + 4.2);
      dot(ctx, p[0], p[1], r, col, 0.9 * a);
      const p2 = cubicPoint(p0, c1, c2, c3, Math.max(0, u - 0.016));
      dot(ctx, p2[0], p2[1], r * 0.55, col, 0.4 * a);
      if (k % 4 === 0) {
        ctx.save(); ctx.strokeStyle = rgba(col, 0.45 * a); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p[0], p[1], r + 3.2 + 1.4 * beat, 0, TAU); ctx.stroke(); ctx.restore();
      }
    }
  }
}

// ================================================================ YOU receiver column
function drawYouColumn(ctx, t, S) {
  const { transfer, spec, beat } = S;
  const y0 = 392, y1 = 630;
  dot(ctx, YX, 338, 3.4 + 0.9 * beat, COL.blue, 0.95);
  ctx.save(); ctx.strokeStyle = rgba(COL.blue, 0.35); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(YX, 338, 8.5, 0, TAU); ctx.stroke(); ctx.restore();
  mono(ctx, 'YOU', YX, 360, { size: 12, color: COL.blueHot, weight: 500, align: 'center', tracking: 2.8 });
  mono(ctx, 'RECEIVER', YX, 375, { size: 8, color: COL.blue, alpha: 0.72, align: 'center', tracking: 1.8 });
  // casing
  ctx.save(); ctx.strokeStyle = rgba(COL.blue, 0.48); ctx.lineWidth = 1.1; ctx.strokeRect(YX - 6.5, y0, 13, y1 - y0); ctx.restore();
  // ticks (left side)
  for (let k = 0; k <= 10; k++) {
    const yy = lerp(y1, y0, k / 10);
    line(ctx, YX - 24, yy, YX - 24 + (k % 5 === 0 ? 10 : 5), yy, COL.blue, k % 5 === 0 ? 0.55 : 0.3, 1);
  }
  for (let k = 0; k <= 10; k++) {
    const yy = lerp(y1, y0, k / 10);
    line(ctx, YX + 8, yy, YX + 8 + (k % 5 === 0 ? 6 : 3), yy, COL.blue, 0.24, 1);
  }
  // fill rising from the bottom (from the transfer arc landing at y ≈ 562)
  const fh = (y1 - y0 - 4) * transfer;
  if (fh > 0.5) {
    const fy = y1 - 2 - fh;
    ctx.save();
    const gr = ctx.createLinearGradient(0, y1, 0, y0);
    gr.addColorStop(0, rgba(COL.blue, 0.78)); gr.addColorStop(1, rgba(COL.blueHot, 0.96));
    ctx.fillStyle = gr; ctx.fillRect(YX - 4.4, fy, 8.8, fh);
    ctx.restore();
    softGlow(ctx, YX, fy, 24, COL.blueHot, 0.34 + 0.12 * beat);
    line(ctx, YX - 11, fy, YX + 11, fy, COL.blueHot, 0.9, 1.5);
    dot(ctx, YX, fy, 3.1 + 0.8 * beat, COL.blueHot, 0.98);
    // little bubbles settling in the column
    for (let k = 0; k < 4; k++) {
      const u = ((t * 0.22 + k * 0.27 + hash1(k + 3)) % 1);
      const yy = y1 - 4 - u * Math.max(0, fh - 6);
      if (yy > fy + 3) dot(ctx, YX + (hash1(k * 2.2 + 1) - 0.5) * 4.5, yy, 1.1, COL.white, 0.42 * (1 - u * 0.5));
    }
  }
  // receiving node at the arc landing height
  ring(ctx, YX, 596, 11, COL.blue, 0.4 + 0.2 * beat, 1, 0, TAU);
  dot(ctx, YX, 596, 2.6, COL.blueHot, 0.8);

  mono(ctx, spec.youLabel, YX, 650, { size: 7.6, color: COL.whiteDim, alpha: 0.64, align: 'center', tracking: 1.05 });
  mono(ctx, spec.youVal(transfer), YX, 667, { size: 11.5, color: COL.blueHot, weight: 500, align: 'center', tracking: 0.5 });
}

// ================================================================ species: eggplant
const EGG_BODY = [
  [1216, 368], [1258, 380], [1292, 414], [1318, 460], [1336, 512], [1340, 558],
  [1324, 604], [1286, 638], [1240, 654], [1202, 657], [1160, 646], [1122, 616],
  [1098, 576], [1088, 532], [1096, 486], [1118, 442], [1152, 404], [1186, 378],
];
const EGG_INNER = [
  [1214, 418], [1242, 432], [1264, 468], [1278, 512], [1280, 556], [1268, 598], [1242, 630], [1214, 644],
  [1186, 630], [1160, 598], [1148, 556], [1150, 512], [1164, 468], [1186, 432],
];

function drawEggplant(ctx, t, S) {
  const { beat, transfer, g: G } = S;
  dimV(ctx, 960, 320, 655, 'L 284.0 mm');
  dimH(ctx, 1088, 1340, 671, 'Ø 125.0 mm');

  ctx.save();
  // gentle breathing around the stage centre
  ctx.translate(CX, CY); ctx.scale(1 + 0.006 * beat, 1 + 0.006 * beat); ctx.translate(-CX, -CY);

  // body: dark fill + copperplate contour
  drawClosed(ctx, EGG_BODY, { fill: ink(0.965), stroke: COL.greenHot, lw: 2.7, alpha: 0.93, tension: 0.5 });
  // subtle skin shading on the shadow side
  ctx.save();
  crPath(ctx, EGG_BODY, true, 0.5); ctx.clip();
  const sg = ctx.createLinearGradient(1100, 400, 1340, 660);
  sg.addColorStop(0, 'rgba(139,240,174,0.10)'); sg.addColorStop(0.42, 'rgba(139,240,174,0.015)'); sg.addColorStop(1, 'rgba(0,0,0,0.26)');
  ctx.fillStyle = sg; ctx.fillRect(1050, 350, 340, 330);
  ctx.restore();

  // longitudinal section A–A (inner locule face)
  ctx.save();
  crPath(ctx, EGG_INNER, true, 0.5);
  ctx.fillStyle = 'rgba(139,240,174,0.045)'; ctx.fill();
  ctx.restore();
  drawClosed(ctx, EGG_INNER, { stroke: COL.greenHot, lw: 1.15, alpha: 0.4, tension: 0.5 });
  // septa: 4 locules, 2 per side
  drawOpen(ctx, [[1214, 424], [1198, 452], [1186, 490], [1184, 530], [1192, 574], [1208, 612], [1214, 636]], COL.greenHot, 0.42, 1.25, 0.5);
  drawOpen(ctx, [[1214, 424], [1230, 452], [1242, 490], [1244, 530], [1236, 574], [1220, 612], [1214, 636]], COL.greenHot, 0.42, 1.25, 0.5);
  // central axis (dashed, construction line)
  line(ctx, 1214, 424, 1214, 638, COL.greenHot, 0.26, 1, [2, 5]);

  // seeds: ~46 little almonds in the four locules, deterministic
  let si = 0;
  for (const side of [-1, 1]) {
    for (const lane of [0, 1]) {
      const n = 12;
      for (let k = 0; k < n; k++) {
        const u = k / (n - 1);
        const yy = lerp(458, 616, u) + (hash1(si * 2.13 + 0.7) - 0.5) * 8;
        const bulge = Math.sin(clamp((yy - 440) / 190) * PI);
        const xx = 1214 + side * (30 + lane * 20 + bulge * 14) + (hash1(si * 5.7 + 2.1) - 0.5) * 7;
        const wob = Math.sin((t - G.start) * 1.4 + si * 1.9) * 0.5 + 0.5;
        const amberSeed = (si % 5 === 0) || (si % 7 === 0);
        const col = amberSeed ? COL.amberHot : COL.greenHot;
        const a = (amberSeed ? 0.82 : 0.62) * (0.72 + 0.28 * wob);
        const rr = 2.3 + 1.1 * hash1(si * 7.3 + 8.8);
        ctx.save();
        ctx.translate(xx, yy); ctx.rotate(side * 0.42 + (hash1(si * 1.9) - 0.5) * 0.7);
        ctx.fillStyle = rgba(col, a);
        ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * 1.7, 0, 0, TAU); ctx.fill();
        ctx.restore();
        si++;
      }
    }
  }
  // skin highlight strokes (left flank + right shoulder)
  drawOpen(ctx, [[1134, 440], [1112, 474], [1102, 516], [1103, 552], [1110, 580]], COL.white, 0.42, 1.7, 0.5);
  drawOpen(ctx, [[1140, 490], [1132, 524], [1132, 554]], COL.white, 0.26, 1.3, 0.5);
  drawOpen(ctx, [[1312, 468], [1324, 502], [1328, 534]], COL.white, 0.24, 1.3, 0.5);

  // calyx — five persistent lobes, filled over the fruit top then stroked
  const crown = [1214, 362];
  const lobes = [
    { tip: [1124, 404], w: 19, bend: -8 },   // far left
    { tip: [1284, 436], w: 17, bend: 7 },    // right front
    { tip: [1148, 436], w: 17, bend: -6 },   // left front
    { tip: [1302, 404], w: 19, bend: 8 },    // far right
    { tip: [1218, 448], w: 16, bend: 2 },    // centre front
  ];
  for (let k = 0; k < lobes.length; k++) {
    const l = lobes[k];
    ctx.save(); leafPath(ctx, crown[0], crown[1], l.tip[0], l.tip[1], l.w, l.bend);
    ctx.fillStyle = '#0A1712'; ctx.fill(); ctx.restore();
  }
  for (let k = 0; k < lobes.length; k++) {
    const l = lobes[k];
    ctx.save(); leafPath(ctx, crown[0], crown[1], l.tip[0], l.tip[1], l.w, l.bend);
    ctx.strokeStyle = rgba(COL.greenHot, 0.92); ctx.lineWidth = 2.1; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
    // vein
    drawOpen(ctx, [[crown[0], crown[1]], [(crown[0] + l.tip[0]) / 2 + l.bend * 0.3, (crown[1] + l.tip[1]) / 2 + 2], l.tip], COL.green, 0.5, 1, 0.3);
  }
  // pedicel (stem) — a short tapered tube with a cut end
  const stem = [[1214, 362], [1208, 346], [1213, 334], [1207, 324], [1200, 319]];
  drawClosed(ctx, tubePath(stem, 12, 8), { fill: '#0B1913', stroke: COL.greenHot, lw: 2.2, alpha: 0.93, tension: 0.5 });
  drawOpen(ctx, [[1209, 356], [1205, 344], [1209, 334]], COL.white, 0.35, 1.2, 0.5);
  ctx.save(); ctx.translate(1200, 318.5); ctx.rotate(-0.5);
  ctx.fillStyle = rgba(COL.amberHot, 0.82); ctx.beginPath(); ctx.ellipse(0, 0, 4.4, 2.2, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba(COL.greenHot, 0.9); ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();

  ctx.restore(); // breathing

  // leaders + annotations
  leader(ctx, [[1300, 402], [1358, 396], [1404, 393]], COL.greenMid, 0.62);
  ann(ctx, 1408, 390, ['CALYX / 5 LOBES', 'PERSISTENT'], { color: COL.white });
  leader(ctx, [[1284, 530], [1346, 530], [1404, 530]], COL.amber, 0.62);
  ann(ctx, 1408, 527, ['SEED CAVITY', '4 LOCULES × 46'], { color: COL.amberHot });
  leader(ctx, [[1206, 320], [1280, 334], [1322, 338]], COL.greenMid, 0.56);
  ann(ctx, 1328, 335, ['PEDICEL — CUT'], { color: COL.whiteDim, size: 9 });
}

// ================================================================ species: tomato
const TOMATO_BODY = (() => {
  const pts = []; const cx = 1212, cy = 512, rx = 160, ry = 144;
  for (let k = 0; k < 84; k++) {
    const th = (k / 84) * TAU;
    const r = 1 + 0.034 * Math.cos(5 * th + 0.35) + 0.016 * Math.cos(2 * th - 0.8);
    pts.push([cx + Math.cos(th) * rx * r, cy + Math.sin(th) * ry * r]);
  }
  return pts;
})();

function drawTomato(ctx, t, S) {
  const { beat, g: G } = S;
  dimV(ctx, 960, 328, 652, 'H 150.0 mm');
  dimH(ctx, 1054, 1380, 671, 'Ø 168.0 mm');

  ctx.save();
  ctx.translate(CX, CY); ctx.scale(1 + 0.006 * beat, 1 + 0.006 * beat); ctx.translate(-CX, -CY);

  // body
  drawClosed(ctx, TOMATO_BODY, { fill: ink(0.965), stroke: COL.greenHot, lw: 2.7, alpha: 0.93, tension: 0.5 });
  ctx.save();
  crPath(ctx, TOMATO_BODY, true, 0.5); ctx.clip();
  const sg = ctx.createLinearGradient(1060, 380, 1380, 660);
  sg.addColorStop(0, 'rgba(242,180,95,0.10)'); sg.addColorStop(0.4, 'rgba(139,240,174,0.02)'); sg.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = sg; ctx.fillRect(1030, 350, 370, 330);
  // lobe creases
  drawOpen(ctx, [[1128, 398], [1092, 452], [1074, 516], [1076, 576], [1094, 622]], COL.green, 0.3, 1.2, 0.5);
  drawOpen(ctx, [[1298, 398], [1336, 452], [1352, 516], [1348, 574], [1330, 620]], COL.green, 0.3, 1.2, 0.5);
  ctx.restore();
  // skin highlights
  drawOpen(ctx, [[1114, 442], [1088, 480], [1076, 522], [1074, 548]], COL.white, 0.46, 1.8, 0.5);
  drawOpen(ctx, [[1150, 420], [1122, 444], [1100, 476], [1086, 512]], COL.white, 0.42, 1.6, 0.5);
  drawOpen(ctx, [[1096, 566], [1104, 596], [1122, 620]], COL.white, 0.22, 1.3, 0.5);
  // blossom scar at the bottom
  ctx.save(); ctx.translate(1214, 652); ctx.strokeStyle = rgba(COL.greenMid, 0.55); ctx.lineWidth = 1.1;
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 2.5, Math.sin(a) * 2.5 * 0.5); ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8 * 0.55); ctx.stroke(); }
  ctx.restore();

  // ---- cutaway window (section A–A): an instrument lens into the locules
  const wx = 1210, wy = 524, wr = 85;
  softGlow(ctx, wx, wy, wr + 36, COL.amberHot, 0.07 + 0.03 * beat);
  ctx.save();
  ctx.beginPath(); ctx.arc(wx, wy, wr, 0, TAU);
  ctx.fillStyle = '#06110D'; ctx.fill();
  const cg = ctx.createRadialGradient(wx, wy, 6, wx, wy, wr);
  cg.addColorStop(0, 'rgba(242,180,95,0.20)'); cg.addColorStop(0.55, 'rgba(242,180,95,0.07)'); cg.addColorStop(1, 'rgba(139,240,174,0.035)');
  ctx.fillStyle = cg; ctx.fill();
  ctx.restore();
  // cut glass rings
  ring(ctx, wx, wy, wr, COL.white, 0.94, 2.2);
  ring(ctx, wx, wy, wr + 5.5, COL.greenMid, 0.42, 1, 0, TAU, [2, 5]);
  ring(ctx, wx, wy, wr - 9, COL.amber, 0.55, 1.2);
  ring(ctx, wx, wy, wr - 15, COL.amber, 0.28, 1);
  // ticks around the lens
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * TAU;
    const r1 = wr + 6.5, r2 = wr + (k % 3 === 0 ? 12.5 : 9);
    line(ctx, wx + Math.cos(a) * r1, wy + Math.sin(a) * r1, wx + Math.cos(a) * r2, wy + Math.sin(a) * r2, COL.greenMid, k % 3 === 0 ? 0.5 : 0.28, 1);
  }
  // septa + locule chambers (slow, tiny sway so the section feels alive)
  const rot = -0.34 + 0.1 * Math.sin((t - G.start) * 0.85);
  for (let k = 0; k < 5; k++) {
    const a = rot + (k / 5) * TAU;
    const a2 = rot + ((k + 1) / 5) * TAU;
    // septum
    drawOpen(ctx, [[wx + Math.cos(a) * 20, wy + Math.sin(a) * 20], [wx + Math.cos(a + 0.03) * 44, wy + Math.sin(a + 0.03) * 44], [wx + Math.cos(a) * 68, wy + Math.sin(a) * 68]], COL.amber, 0.72, 1.5, 0.3);
    // chamber arcs (two rings)
    ctx.save();
    ctx.strokeStyle = rgba(COL.amberHot, 0.44); ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(wx, wy, 50, a + 0.2, a2 - 0.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(wx, wy, 63, a + 0.24, a2 - 0.24); ctx.stroke();
    ctx.restore();
    // seeds: 3 per locule
    for (let s = 0; s < 3; s++) {
      const aa = lerp(a + 0.34, a2 - 0.34, s / 2) + 0.05 * Math.sin(t * 1.3 + k + s);
      const rr = 41 + s * 10;
      const px = wx + Math.cos(aa) * rr, py = wy + Math.sin(aa) * rr;
      const tw = 0.8 + 0.2 * Math.sin((t - G.start) * 2 + k * 1.7 + s * 2.2);
      ctx.save(); ctx.translate(px, py); ctx.rotate(aa + PI / 2);
      ctx.fillStyle = rgba(COL.amberHot, 0.88 * tw);
      ctx.beginPath(); ctx.ellipse(0, 0, 3.2, 5.4, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba(COL.greenHot, 0.5); ctx.lineWidth = 0.9; ctx.stroke();
      ctx.restore();
    }
  }
  // columella / core
  ring(ctx, wx, wy, 18, COL.greenHot, 0.62, 1.3);
  dot(ctx, wx, wy, 5.2 + 1.0 * beat, COL.amberHot, 0.9);
  for (let k = 0; k < 5; k++) {
    const a = rot + (k / 5) * TAU + 0.6;
    line(ctx, wx + Math.cos(a) * 7, wy + Math.sin(a) * 7, wx + Math.cos(a) * 15, wy + Math.sin(a) * 15, COL.amberHot, 0.6, 1.2);
  }
  // glass glint
  ctx.save(); ctx.strokeStyle = rgba(COL.white, 0.55); ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(wx, wy, wr - 5, -2.72, -2.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(wx, wy, wr - 5, -2.04, -1.96); ctx.stroke(); ctx.restore();

  // ---- calyx: six pointed sepals + curled pedicel
  const sepals = [
    { tip: [1088, 398], w: 18, bend: -7 },
    { tip: [1128, 352], w: 16, bend: -4 },
    { tip: [1296, 352], w: 16, bend: 4 },
    { tip: [1338, 398], w: 18, bend: 7 },
    { tip: [1178, 430], w: 15, bend: -3 },
    { tip: [1246, 430], w: 15, bend: 3 },
  ];
  for (const sp of sepals) {
    ctx.save(); leafPath(ctx, 1212, 370, sp.tip[0], sp.tip[1], sp.w, sp.bend);
    ctx.fillStyle = '#0A1712'; ctx.fill(); ctx.restore();
  }
  for (const sp of sepals) {
    ctx.save(); leafPath(ctx, 1212, 370, sp.tip[0], sp.tip[1], sp.w, sp.bend);
    ctx.strokeStyle = rgba(COL.greenHot, 0.92); ctx.lineWidth = 2.1; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
    drawOpen(ctx, [[1212, 370], [(1212 + sp.tip[0]) / 2, (370 + sp.tip[1]) / 2 + 2], sp.tip], COL.green, 0.52, 1, 0.3);
  }
  const stem = [[1212, 370], [1211, 354], [1214, 342], [1222, 332], [1236, 326], [1246, 330]];
  drawClosed(ctx, tubePath(stem, 12, 7), { fill: '#0B1913', stroke: COL.greenHot, lw: 2.2, alpha: 0.94, tension: 0.5 });
  drawOpen(ctx, [[1209, 364], [1208, 352], [1211, 342]], COL.white, 0.32, 1.2, 0.5);
  ctx.save(); ctx.translate(1246, 330); ctx.rotate(0.6);
  ctx.fillStyle = rgba(COL.amberHot, 0.82); ctx.beginPath(); ctx.ellipse(0, 0, 4, 2.1, 0, 0, TAU); ctx.fill(); ctx.restore();

  ctx.restore(); // breathing

  // annotations
  leader(ctx, [[1336, 396], [1372, 390], [1404, 388]], COL.greenMid, 0.62);
  ann(ctx, 1408, 385, ['CALYX', '6 SEPALS / STAR'], { color: COL.white });
  leader(ctx, [[1300, 500], [1352, 500], [1404, 500]], COL.amber, 0.62);
  ann(ctx, 1408, 497, ['SECTION A–A', '5 LOCULES · 15'], { color: COL.amberHot });
  leader(ctx, [[1318, 560], [1362, 566], [1404, 566]], COL.amber, 0.56);
  ann(ctx, 1408, 563, ['LYCOPENE', 'AMBER ONLY'], { color: COL.whiteDim });
}

// ================================================================ species: tabby cat
const CAT_BODY = [
  [1284, 402], [1250, 410], [1214, 430], [1180, 462], [1148, 498], [1120, 534],
  [1098, 560], [1080, 582], [1069, 606], [1068, 628], [1078, 643], [1098, 650],
  [1140, 651], [1190, 652], [1240, 652], [1276, 651], [1298, 646], [1307, 636],
  [1305, 620], [1298, 598], [1294, 568], [1293, 538], [1296, 510], [1302, 486],
  [1310, 466], [1308, 448], [1296, 432], [1288, 416],
];
const CAT_HEAD = [
  [1280, 394], [1298, 372], [1328, 363], [1358, 368], [1380, 383], [1392, 400],
  [1401, 412], [1410, 422], [1409, 431], [1398, 440], [1384, 450], [1364, 457],
  [1338, 455], [1312, 446], [1294, 432], [1283, 414],
];
const CAT_TAIL = [[1074, 616], [1052, 636], [1024, 648], [996, 644], [978, 626], [976, 602], [990, 582], [1008, 574]];

function drawTabby(ctx, t, S) {
  const { beat, g: G, transfer } = S;
  const purrWord = G.lyrics[1] && G.lyrics[1].words ? G.lyrics[1].words.find(w => /purr/i.test(w.text)) : null;
  const purr0 = purrWord ? purrWord.start : (G.lyrics[1] ? G.lyrics[1].start + 0.6 : G.start + 1.5);
  const purrEnv = smooth(clamp((t - purr0 + 0.12) / 0.4));
  const purr = purrEnv * (0.82 + 0.18 * beat);
  const breath = 1 + 0.006 * beat;

  dimV(ctx, 960, 330, 652, 'H 320.0 mm');

  // ground / mount line
  line(ctx, 956, 652, 1478, 652, COL.greenMid, 0.42, 1);
  for (let k = 0; k < 26; k++) line(ctx, 964 + k * 20, 652, 964 + k * 20, 652 + (k % 4 === 0 ? 6 : 3), COL.greenMid, 0.3, 1);
  mono(ctx, 'SURFACE — YOU', 1478, 642, { size: 8.4, color: COL.blue, alpha: 0.68, align: 'right', tracking: 1.8 });

  ctx.save();
  ctx.translate(CX, 652); ctx.scale(breath, breath); ctx.translate(-CX, -652);

  // ---- tail: tapered tube curling around the rump
  drawClosed(ctx, tubePath(CAT_TAIL, 17, 8), { fill: ink(0.97), stroke: COL.white, lw: 2.4, alpha: 0.9, tension: 0.5 });
  for (const u of [0.2, 0.4, 0.58, 0.74, 0.88]) {
    const q = tailAt(CAT_TAIL, u);
    const hw = lerp(17, 8, u) * 0.5 + 2.4;
    line(ctx, q.x - q.nx * hw, q.y - q.ny * hw, q.x + q.nx * hw, q.y + q.ny * hw, COL.amber, 0.82, 3.2, null, 'round');
  }

  // ---- body
  drawClosed(ctx, CAT_BODY, { fill: ink(0.965), stroke: COL.white, lw: 2.6, alpha: 0.92, tension: 0.5 });
  // haunch separation (thigh curve) + hind paw
  drawOpen(ctx, [[1164, 552], [1136, 562], [1114, 586], [1105, 614], [1112, 634], [1126, 644]], COL.white, 0.74, 1.9, 0.5);
  drawOpen(ctx, [[1118, 650], [1116, 637], [1128, 630], [1150, 631], [1168, 641], [1173, 650]], COL.white, 0.86, 2.0, 0.5);
  drawOpen(ctx, [[1134, 638], [1136, 648]], COL.white, 0.5, 1.3, 0.4);
  drawOpen(ctx, [[1149, 639], [1151, 649]], COL.white, 0.5, 1.3, 0.4);
  // front leg (near) back edge + toes
  drawOpen(ctx, [[1298, 506], [1270, 518], [1258, 552], [1258, 596], [1268, 622], [1280, 640], [1282, 649]], COL.white, 0.86, 2.0, 0.5);
  drawOpen(ctx, [[1270, 620], [1268, 634], [1272, 648]], COL.white, 0.62, 1.5, 0.4);
  drawOpen(ctx, [[1280, 640], [1279, 646]], COL.white, 0.45, 1.2, 0.3);
  // second (far) front leg hint
  drawOpen(ctx, [[1244, 512], [1232, 546], [1228, 590], [1232, 626], [1240, 646], [1244, 651]], COL.white, 0.5, 1.6, 0.5);
  // chest fluff
  for (let k = 0; k < 4; k++) {
    drawOpen(ctx, [[1306 - k * 3, 470 + k * 9], [1298 - k * 4, 482 + k * 9], [1304 - k * 4, 492 + k * 9]], COL.greenHot, 0.42, 1.2, 0.4);
  }
  // neck ruff / shoulder
  drawOpen(ctx, [[1290, 432], [1272, 446], [1258, 464]], COL.white, 0.45, 1.4, 0.5);

  // ---- tabby banding: 6 stripes along the back, 3 on the haunch
  const backPts = [[1252, 411], [1214, 430], [1180, 462], [1148, 498], [1120, 534], [1098, 560], [1080, 582]];
  for (let k = 0; k < 6; k++) {
    const u = (k + 0.55) / 6.7;
    const x = u * (backPts.length - 1), i = Math.min(backPts.length - 2, Math.floor(x)), f = x - i;
    const p = [lerp(backPts[i][0], backPts[i + 1][0], f), lerp(backPts[i][1], backPts[i + 1][1], f)];
    let tx = backPts[i + 1][0] - backPts[i][0], ty = backPts[i + 1][1] - backPts[i][1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const nx = ty, ny = -tx; // inward (right-down)
    const len = 30 + 4 * Math.sin(k * 1.3);
    const p1 = [p[0] + nx * 4 + tx * 3, p[1] + ny * 4 + ty * 3];
    const p2 = [p[0] + nx * len * 0.55 - tx * 2, p[1] + ny * len * 0.55 - ty * 2];
    const p3 = [p[0] + nx * len + tx * 2, p[1] + ny * len + ty * 2];
    drawOpen(ctx, [p1, p2, p3], COL.amberHot, 0.82, 3.9, 0.5, null, 'round');
  }
  drawOpen(ctx, [[1128, 566], [1118, 588], [1120, 604]], COL.amberHot, 0.78, 3.6, 0.5, null, 'round');
  drawOpen(ctx, [[1150, 574], [1142, 596], [1146, 612]], COL.amberHot, 0.78, 3.6, 0.5, null, 'round');
  drawOpen(ctx, [[1168, 592], [1162, 612], [1168, 624]], COL.amberHot, 0.7, 3.2, 0.5, null, 'round');
  // shoulder / neck stripes
  drawOpen(ctx, [[1272, 430], [1254, 438], [1240, 452]], COL.amberHot, 0.7, 3.2, 0.5, null, 'round');

  // ---- ears (behind the head) then head
  drawClosed(ctx, [[1280, 390], [1295, 336], [1320, 368]], { fill: ink(0.97), stroke: COL.white, lw: 2.4, alpha: 0.92, tension: 0.42 });
  drawClosed(ctx, [[1334, 366], [1363, 329], [1380, 370]], { fill: ink(0.97), stroke: COL.white, lw: 2.4, alpha: 0.92, tension: 0.42 });
  drawClosed(ctx, CAT_HEAD, { fill: ink(0.97), stroke: COL.white, lw: 2.5, alpha: 0.94, tension: 0.45 });
  // inner ears (tiny amber warmth)
  drawClosed(ctx, [[1291, 378], [1297, 350], [1310, 368]], { fill: rgba(COL.amber, 0.24), stroke: COL.amberHot, lw: 1.2, alpha: 0.68, tension: 0.4 });
  drawClosed(ctx, [[1348, 365], [1362, 344], [1371, 370]], { fill: rgba(COL.amber, 0.24), stroke: COL.amberHot, lw: 1.2, alpha: 0.68, tension: 0.4 });
  // ear tufts
  drawOpen(ctx, [[1295, 340], [1292, 332]], COL.white, 0.7, 1.2, 0.3);
  drawOpen(ctx, [[1363, 333], [1366, 325]], COL.white, 0.7, 1.2, 0.3);

  // forehead stripes (the tabby "M")
  drawOpen(ctx, [[1310, 369], [1314, 380], [1317, 387]], COL.amberHot, 0.8, 3.2, 0.5, null, 'round');
  drawOpen(ctx, [[1328, 366], [1330, 378], [1331, 388]], COL.amberHot, 0.8, 3.4, 0.5, null, 'round');
  drawOpen(ctx, [[1347, 369], [1346, 380], [1344, 387]], COL.amberHot, 0.8, 3.2, 0.5, null, 'round');
  drawOpen(ctx, [[1366, 382], [1372, 390], [1376, 398]], COL.amberHot, 0.66, 2.8, 0.5, null, 'round');
  // cheek stripes
  drawOpen(ctx, [[1320, 422], [1328, 428], [1332, 436]], COL.amberHot, 0.64, 2.6, 0.5, null, 'round');
  drawOpen(ctx, [[1306, 414], [1314, 420], [1318, 428]], COL.amberHot, 0.64, 2.6, 0.5, null, 'round');

  // ---- face
  // far brow / bridge line
  drawOpen(ctx, [[1370, 388], [1384, 398], [1394, 410]], COL.greenHot, 0.4, 1.3, 0.5);
  // eye (slow contented blink around the purr onset)
  const blinkC = purr0 + 0.26;
  const blink = smooth(clamp(1 - Math.abs(t - blinkC) / 0.16));
  const open = 1 - 0.94 * blink;
  if (open > 0.3) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(1334, 408);
    ctx.quadraticCurveTo(1348, 408 - 13 * open, 1362, 408);
    ctx.quadraticCurveTo(1348, 408 + 10 * open, 1334, 408);
    ctx.closePath();
    ctx.fillStyle = '#07130F'; ctx.fill();
    ctx.strokeStyle = rgba(COL.white, 0.94); ctx.lineWidth = 1.9; ctx.stroke();
    ctx.clip();
    const ig = ctx.createRadialGradient(1350, 408, 1, 1350, 408, 8.5);
    ig.addColorStop(0, rgba(COL.amberHot, 0.98)); ig.addColorStop(0.6, rgba(COL.amber, 0.94)); ig.addColorStop(1, rgba(COL.greenMid, 0.86));
    ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(1350, 408, 7.8, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(COL.inkDeep, 0.97); ctx.beginPath(); ctx.ellipse(1350, 408, 2.1, 6.5, 0, 0, TAU); ctx.fill();
    dot(ctx, 1347.6, 405.5, 1.7, COL.white, 0.96);
    ctx.restore();
  } else {
    drawOpen(ctx, [[1334, 408], [1348, 415], [1362, 408]], COL.white, 0.94, 2.1, 0.5);
  }
  drawOpen(ctx, [[1336, 395], [1350, 392], [1364, 395]], COL.white, 0.45, 1.3, 0.5);
  // nose (amber, never red)
  ctx.save();
  ctx.beginPath(); ctx.moveTo(1410, 421); ctx.lineTo(1401, 420); ctx.lineTo(1406, 430); ctx.closePath();
  ctx.fillStyle = rgba(COL.amberHot, 0.95); ctx.fill();
  ctx.strokeStyle = rgba(COL.amberHot, 0.9); ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
  // mouth "w"
  drawOpen(ctx, [[1405, 430], [1400, 436], [1392, 438], [1385, 435]], COL.white, 0.74, 1.5, 0.45);
  drawOpen(ctx, [[1405, 430], [1410, 435]], COL.white, 0.6, 1.3, 0.4);
  // whiskers
  for (const [tx, ty] of [[1422, 419], [1428, 431], [1423, 443]]) {
    drawOpen(ctx, [[1382, 431], [1398, 430], [tx, ty]], COL.white, 0.56, 1.15, 0.5);
  }
  for (const [tx, ty] of [[1388, 444], [1386, 449]]) {
    drawOpen(ctx, [[1374, 438], [1380, 442], [tx, ty]], COL.white, 0.4, 1, 0.5);
  }
  // whisker follicles
  dot(ctx, 1372, 430, 1.3, COL.white, 0.55); dot(ctx, 1370, 436, 1.3, COL.white, 0.55);

  // ---- purr field: three expanding rings from the chest
  if (purr > 0.01) {
    const pcx = 1320, pcy = 494;
    for (let k = 0; k < 3; k++) {
      const rr = 48 + k * 25 + 6 * Math.sin(t * 2.4 + k * 1.4) * purr;
      ctx.save();
      ctx.strokeStyle = rgba(COL.amberHot, (0.72 - k * 0.16) * purr);
      ctx.lineWidth = 2.1 - k * 0.28; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(pcx, pcy, rr, -0.72, 0.72); ctx.stroke();
      ctx.restore();
      dot(ctx, pcx + Math.cos(0.72) * rr, pcy + Math.sin(0.72) * rr, 2.0, COL.amberHot, 0.75 * purr);
    }
  }

  ctx.restore(); // breathing

  // ---- purr waveform under the mount (low-frequency sine; amplitude follows the purr)
  const wy = 674, wx0 = 1088, wx1 = 1482;
  ctx.save();
  ctx.strokeStyle = rgba(COL.greenMid, 0.26); ctx.lineWidth = 1; ctx.setLineDash([2, 6]);
  ctx.beginPath(); ctx.moveTo(wx0, wy); ctx.lineTo(wx1, wy); ctx.stroke();
  ctx.restore();
  if (purr > 0.005) {
    const N = 170; const pts = [];
    const amp = (1.2 + 5.2 * purr);
    for (let k = 0; k <= N; k++) {
      const u = k / N; const x = lerp(wx0, wx1, u);
      const env = Math.sin(clamp(u * 1.0) * PI) ** 0.35;
      const ph = u * TAU * 5.4 - t * 3.2;
      pts.push([x, wy + Math.sin(ph) * amp * env + Math.sin(ph * 2 + 0.8) * amp * 0.18 * env]);
    }
    drawOpen(ctx, pts, COL.amberHot, 0.86 * purr, 1.9, 0.5, null, 'round');
    // leading-edge glow dot riding the wave
    const uu = ((t * 0.17) % 1); const xx = lerp(wx0, wx1, uu);
    dot(ctx, xx, wy + Math.sin(uu * TAU * 5.4 - t * 3.2) * amp * 0.8, 2.2, COL.amberHot, 0.8 * purr);
  }
  mono(ctx, 'PURR 25.0 Hz', wx0, 662, { size: 8.4, color: COL.amberHot, alpha: 0.82, tracking: 1.8, weight: 500 });
  mono(ctx, 'CHEST RESONANCE', wx1, 662, { size: 8.4, color: COL.whiteDim, alpha: 0.56, tracking: 1.8, align: 'right' });

  // ---- annotations
  leader(ctx, [[1004, 376], [1066, 368], [1170, 474]], COL.amber, 0.58);
  ann(ctx, 890, 380, ['AGOUTI BANDING', '6 BACK BANDS / 5 TAIL RINGS'], { color: COL.amberHot });
  leader(ctx, [[1406, 366], [1388, 360], [1372, 350]], COL.greenMid, 0.6);
  ann(ctx, 1408, 364, ['PINNA', 'MOBILE / 2'], { color: COL.white });
}

// ================================================================ species: the only god
function drawOnlyGod(ctx, t, S) {
  const { beat, g: G } = S;
  const l2 = G.lyrics[1] || null;
  const proofWord = l2 && l2.words ? l2.words.find(w => /proof/i.test(w.text)) : null;
  const proofT = proofWord ? proofWord.start : (l2 ? l2.start + 0.6 : G.start + 1.5);

  // eye opening: slowly opens after the group starts, blinks once as the proof lands
  const openBase = 0.2 + 0.8 * easeOutCubic(clamp((t - (G.start + 0.08)) / 0.85));
  const blink = smooth(clamp(1 - Math.abs(t - (proofT + 0.07)) / 0.15));
  const openK = Math.max(0.06, openBase * (1 - 0.9 * blink));

  dimH(ctx, 1054, 1370, 671, 'ORBIT Ø 316.0 mm');

  // ---- orbits behind the eye
  ctx.save();
  ctx.strokeStyle = rgba(COL.blue, 0.34); ctx.lineWidth = 1.15; ctx.setLineDash([3, 7]);
  ctx.beginPath(); ctx.ellipse(CX, CY, 158, 56, 0, 0, TAU); ctx.stroke();
  ctx.restore();
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * TAU + t * 0.05;
    if (k % 3 === 0) dot(ctx, CX + Math.cos(a) * 158, CY + Math.sin(a) * 56, 1.8, COL.blue, 0.62);
  }
  // inclined second orbit with one travelling particle
  ctx.save();
  ctx.translate(CX, CY); ctx.rotate(-0.31);
  ctx.strokeStyle = rgba(COL.green, 0.2); ctx.lineWidth = 1; ctx.setLineDash([2, 8]);
  ctx.beginPath(); ctx.ellipse(0, 0, 166, 42, 0, 0, TAU); ctx.stroke();
  ctx.restore();
  {
    const a = t * 0.5 + 1.1;
    const px = Math.cos(a) * 166, py = Math.sin(a) * 42;
    const rx = px * Math.cos(-0.31) - py * Math.sin(-0.31), ry = px * Math.sin(-0.31) + py * Math.cos(-0.31);
    dot(ctx, CX + rx, CY + ry, 2.6, COL.greenHot, 0.9);
    softGlow(ctx, CX + rx, CY + ry, 16, COL.greenHot, 0.3);
  }

  // inner concentric circles
  ring(ctx, CX, CY, 154, COL.blue, 0.34, 1.1);
  ring(ctx, CX, CY, 136, COL.green, 0.46, 1.3);
  for (let k = 0; k < 48; k++) {
    const a = (k / 48) * TAU + t * 0.03;
    const r1 = 137, r2 = 137 + (k % 4 === 0 ? 10 : 5);
    line(ctx, CX + Math.cos(a) * r1, CY + Math.sin(a) * r1, CX + Math.cos(a) * r2, CY + Math.sin(a) * r2, COL.green, k % 4 === 0 ? 0.62 : 0.32, 1);
  }

  // ---- halo
  const hy = 350;
  softGlow(ctx, CX, hy, 118, COL.amberHot, (0.1 + 0.05 * beat));
  ctx.save(); ctx.strokeStyle = rgba(COL.amberHot, 0.86); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(CX, hy, 86, 20, 0, 0, TAU); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.strokeStyle = rgba(COL.amber, 0.44); ctx.lineWidth = 1; ctx.setLineDash([2, 5]); ctx.beginPath(); ctx.ellipse(CX, hy, 100, 28, 0, 0, TAU); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.strokeStyle = rgba(COL.amber, 0.5); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(CX, hy, 74, 13, 0, 0, TAU); ctx.stroke(); ctx.restore();
  for (let k = 0; k < 11; k++) {
    const a = -PI + 0.16 + (k / 10) * (PI - 0.32);
    const x0 = CX + Math.cos(a) * 88, y0 = hy + Math.sin(a) * 21;
    const x1 = CX + Math.cos(a) * 100, y1 = hy + Math.sin(a) * 30;
    line(ctx, x0, y0, x1, y1, COL.amberHot, 0.68 + 0.2 * Math.sin(t * 2.2 + k * 0.6), 1.6, null, 'round');
  }
  // halo keystone
  ctx.save(); ctx.translate(CX, hy - 24); ctx.rotate(PI / 4);
  ctx.fillStyle = rgba(COL.amberHot, 0.9); ctx.fillRect(-4, -4, 8, 8); ctx.restore();
  dot(ctx, CX, hy - 40, 2.2, COL.amberHot, 0.9 * (0.6 + 0.4 * beat));

  // ---- the eye
  const upperApex = CY - 82 * openK;
  const lowerApex = CY + 71 * openK;
  const upperCtrl = 2 * upperApex - CY;
  const lowerCtrl = 2 * lowerApex - CY;
  ctx.beginPath();
  ctx.moveTo(1068, CY);
  ctx.quadraticCurveTo(CX, upperCtrl, 1356, CY);
  ctx.quadraticCurveTo(CX, lowerCtrl, 1068, CY);
  ctx.closePath();
  ctx.fillStyle = '#06110D'; ctx.fill();
  // sclera glow (kept inside the almond)
  ctx.save(); ctx.clip();
  const eg = ctx.createRadialGradient(CX + 4, CY, 8, CX + 4, CY, 160);
  eg.addColorStop(0, 'rgba(242,180,95,0.20)'); eg.addColorStop(0.4, 'rgba(139,240,174,0.07)'); eg.addColorStop(1, 'rgba(141,182,242,0.03)');
  ctx.fillStyle = eg; ctx.fillRect(1050, 390, 330, 210);
  // fine radial fibres in the sclera
  for (let k = 0; k < 18; k++) {
    const a = PI * (0.08 + 0.84 * k / 17);
    drawOpen(ctx, [[CX + Math.cos(a) * 92, CY + Math.sin(a) * 42 * openK], [CX + Math.cos(a) * 132, CY + Math.sin(a) * 60 * openK]], COL.greenHot, 0.14, 1, 0.3);
  }
  ctx.restore();
  // lids
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(1068, CY); ctx.quadraticCurveTo(CX, upperCtrl, 1356, CY);
  ctx.strokeStyle = rgba(COL.white, 0.95); ctx.lineWidth = 2.8; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1068, CY); ctx.quadraticCurveTo(CX, lowerCtrl, 1356, CY);
  ctx.strokeStyle = rgba(COL.greenHot, 0.82); ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke();
  // upper crease
  ctx.beginPath();
  ctx.moveTo(1096, CY - 14); ctx.quadraticCurveTo(CX, upperCtrl - 28, 1326, CY - 14);
  ctx.strokeStyle = rgba(COL.white, 0.3); ctx.lineWidth = 1.3; ctx.stroke();
  // lash ticks at the corners
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const bx = CX + s * (130 + k * 8), by = CY - 4 - k * 3;
      line(ctx, bx, by, bx + s * (10 + k * 3), by - 7 - k * 2, COL.white, 0.5, 1.2);
    }
  }
  ctx.restore();

  // ---- iris (clipped to the eye so it closes with the lids)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(1068, CY); ctx.quadraticCurveTo(CX, upperCtrl, 1356, CY);
  ctx.quadraticCurveTo(CX, lowerCtrl, 1068, CY); ctx.closePath();
  ctx.clip();
  const ix = CX + 5, iy = CY + 1 + 1.5 * Math.sin(t * 0.9);
  const ir = 64;
  softGlow(ctx, ix, iy, ir + 30, COL.amberHot, 0.16 + 0.05 * beat);
  const ig = ctx.createRadialGradient(ix, iy, 4, ix, iy, ir);
  ig.addColorStop(0, 'rgba(255,215,155,0.42)'); ig.addColorStop(0.45, 'rgba(242,180,95,0.28)');
  ig.addColorStop(0.82, 'rgba(139,240,174,0.22)'); ig.addColorStop(1, 'rgba(141,182,242,0.14)');
  ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(ix, iy, ir, 0, TAU); ctx.fill();
  ring(ctx, ix, iy, ir, COL.amberHot, 0.92, 2);
  ring(ctx, ix, iy, ir - 6, COL.amber, 0.42, 1.1);
  ring(ctx, ix, iy, ir + 4, COL.blue, 0.42, 1.3);
  // radial striations, slow rotation
  const srot = t * 0.07;
  for (let k = 0; k < 56; k++) {
    const a = (k / 56) * TAU + srot;
    const r1 = 33 + (k % 3 === 0 ? 2 : 6), r2 = 56 + (k % 4 === 0 ? 4 : -2);
    line(ctx, ix + Math.cos(a) * r1, iy + Math.sin(a) * r1, ix + Math.cos(a) * r2, iy + Math.sin(a) * r2, k % 3 === 0 ? COL.amberHot : COL.amber, k % 3 === 0 ? 0.56 : 0.34, 1.1);
  }
  ring(ctx, ix, iy, 34, COL.greenHot, 0.44, 1.1);
  // pupil — a vertical slit, breathing slightly
  ctx.save(); ctx.translate(ix, iy + 1.5 * Math.sin(t * 1.3));
  ctx.fillStyle = '#020504'; ctx.beginPath(); ctx.ellipse(0, 0, 21 + 1.5 * beat, 29, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba(COL.amberHot, 0.72); ctx.lineWidth = 1.3; ctx.stroke();
  ctx.restore();
  // catchlights
  dot(ctx, ix - 17, iy - 18, 6.4, COL.white, 0.96);
  dot(ctx, ix - 7, iy - 24, 2.4, COL.white, 0.74);
  dot(ctx, ix + 15, iy + 17, 2.6, COL.white, 0.56);
  // a tiny reflection of YOU inside the pupil
  ctx.save(); ctx.strokeStyle = rgba(COL.blueHot, 0.8); ctx.lineWidth = 1.3; ctx.strokeRect(ix + 6, iy + 8, 5, 5); ctx.restore();
  ctx.restore(); // clip

  // ---- ME / YOU orbit nodes
  const meX = CX - 158, meY = CY, youX = CX + 158, youY = CY;
  ring(ctx, meX, meY, 9 + 1.6 * beat, COL.green, 0.56, 1.2);
  dot(ctx, meX, meY, 4.6 + 0.8 * beat, COL.greenHot, 0.98);
  mono(ctx, 'ME', meX, meY - 18, { size: 9.5, color: COL.greenHot, weight: 500, align: 'center', tracking: 2.3 });
  ring(ctx, youX, youY, 9 + 1.6 * beat, COL.blue, 0.6, 1.2);
  dot(ctx, youX, youY, 4.6 + 0.8 * beat, COL.blueHot, 0.98);
  mono(ctx, 'YOU', youX, youY - 18, { size: 9.5, color: COL.blueHot, weight: 500, align: 'center', tracking: 2.3 });
  // little proof ticks linking ME to YOU along the orbit (arc "=")
  for (let k = 0; k < 7; k++) {
    const a = -0.62 + k * 0.205;
    dot(ctx, CX + Math.cos(a) * 158, CY + Math.sin(a) * 56, 1.8, COL.white, 0.35 + 0.25 * Math.sin(t * 2 + k));
  }

  // ---- certificate (left-bottom) + seal
  drawCertificate(ctx, t, S);

  // ---- annotations
  leader(ctx, [[1004, 338], [1064, 336], [1128, 346]], COL.amber, 0.58);
  ann(ctx, 890, 342, ['HALO — 11 RAYS', 'UNBROKEN / UNPROVEN'], { color: COL.amberHot });
  leader(ctx, [[1404, 374], [1372, 380], [1344, 410]], COL.greenMid, 0.6);
  ann(ctx, 1408, 368, ['OCULUS', 'ALL-SEEING / 360°'], { color: COL.white });
}

function drawCertificate(ctx, t, S) {
  const { g: G, beat } = S;
  const a = clamp((t - (G.start + 0.35)) / 0.4);
  if (a <= 0.001) return;
  const stampT = G.kwStart;
  const sp = clamp((t - (stampT - 0.06)) / 0.24);
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(952, 610); ctx.rotate(-0.035);
  ctx.save(); ctx.fillStyle = 'rgba(6,13,10,0.9)'; ctx.fillRect(-60, -60, 120, 120); ctx.restore();
  ctx.save(); ctx.strokeStyle = rgba(COL.amber, 0.74); ctx.lineWidth = 1.1; ctx.strokeRect(-60, -60, 120, 120); ctx.restore();
  ctx.save(); ctx.strokeStyle = rgba(COL.amber, 0.28); ctx.lineWidth = 1; ctx.strokeRect(-55, -55, 110, 110); ctx.restore();
  for (const [x, y, dx, dy] of [[-60, -60, 1, 1], [60, -60, -1, 1], [-60, 60, 1, -1], [60, 60, -1, -1]]) {
    line(ctx, x, y, x + dx * 8, y, COL.amberHot, 0.86, 1.6);
    line(ctx, x, y, x, y + dy * 8, COL.amberHot, 0.86, 1.6);
  }
  mono(ctx, 'CERTIFICATE', 0, -42, { size: 9, color: COL.amberHot, weight: 500, align: 'center', tracking: 2.2 });
  mono(ctx, 'OF EXISTENCE', 0, -28, { size: 9, color: COL.white, alpha: 0.94, align: 'center', tracking: 2.0 });
  line(ctx, -42, -21, 42, -21, COL.amber, 0.55, 1);
  mono(ctx, 'WITNESS — YOU', 0, -5, { size: 9, color: COL.blueHot, align: 'center', tracking: 1.8, weight: 500 });
  // seal — only stamps when the proof lands (keyword cue)
  if (sp > 0.001) {
    ctx.save();
    ctx.globalAlpha *= 0.2 + 0.8 * clamp(sp * 1.8);
    const sr = 15 + (1 - easeOutCubic(sp)) * 7;
    ring(ctx, 0, 25, sr, COL.amberHot, 0.92, 1.8);
    ring(ctx, 0, 25, sr - 4.6, COL.amber, 0.58, 1);
    for (let k = 0; k < 12; k++) {
      const an = (k / 12) * TAU;
      dot(ctx, Math.cos(an) * (sr - 2.3), 25 + Math.sin(an) * (sr - 2.3), 0.9, COL.amberHot, 0.8);
    }
    polyline(ctx, [[-6, 25], [-1.2, 30.4], [8.2, 18.5]], COL.amberHot, 0.95 * clamp(sp * 1.4), 2.3, false, null, 'round', 'round');
    ctx.restore();
    mono(ctx, 'PROVEN 09.4', 0, 49, { size: 7.6, color: COL.amber, alpha: 0.86 * clamp(sp * 2), align: 'center', tracking: 1.8 });
  } else {
    // empty seal bed, waiting for the witness
    ctx.save(); ctx.strokeStyle = rgba(COL.amber, 0.26); ctx.lineWidth = 1; ctx.setLineDash([2, 4]);
    ctx.beginPath(); ctx.arc(0, 25, 15, 0, TAU); ctx.stroke(); ctx.restore();
    mono(ctx, 'AWAITING WITNESS', 0, 49, { size: 7.2, color: COL.whiteDim, alpha: 0.5, align: 'center', tracking: 1.5 });
  }
  if (t > stampT) {
    const q = clamp((t - stampT) / 0.4);
    if (q < 1) ring(ctx, 0, 25, 16.5 + 6 * easeOutCubic(q), COL.amberHot, 0.48 * (1 - q), 1.3);
  }
  ctx.restore();
}

function drawSpecimen(ctx, t, S) {
  drawStage(ctx, t, S);
  // entry "mounting" arc: the reticle draws itself in
  const e = easeOutCubic(clamp((t - (S.g.start - 0.04)) / 0.8));
  if (e < 0.999) {
    const a0 = -PI * 0.75;
    ring(ctx, CX, CY, SR + 2, COL.greenHot, 0.5 * (1 - e), 1.8, a0, a0 + TAU * e);
  }
  if (S.gi === 0) drawEggplant(ctx, t, S);
  else if (S.gi === 1) drawTomato(ctx, t, S);
  else if (S.gi === 2) drawTabby(ctx, t, S);
  else drawOnlyGod(ctx, t, S);
}

// ================================================================ left column: whisper + instance ledger
function drawLedger(ctx, t, S) {
  const { sec, groups, gi, beat, secA } = S;
  const la = easeOutCubic(clamp((t - (sec.start + 0.1)) / 0.4)) * secA;
  if (la <= 0.001) return;
  const fa = easeOutCubic(clamp((t - (sec.start + 0.34)) / 0.5));
  ctx.save();
  ctx.globalAlpha = la;
  // field whisper
  text(ctx, 'it will become anything, if it can be yours.', 150, 503, {
    family: FONT.serif, style: 'italic', size: 25, color: COL.whiteDim, alpha: 0.72 * fa, tracking: 0.25,
  });
  // data label
  const hy = 544;
  dot(ctx, 154, hy - 4, 2.8, COL.green, 0.95);
  mono(ctx, 'INSTANCE LEDGER', 166, hy, { size: 10.5, color: COL.green, alpha: 0.92, weight: 500, tracking: 2.3 });
  line(ctx, 306, hy - 4, 470, hy - 4, COL.greenDim, 0.62, 1);
  line(ctx, 470, hy - 4, 486, hy - 4, COL.green, 0.7, 1);
  mono(ctx, 'RECIPIENT — YOU', 820, hy, { size: 10.5, color: COL.blue, alpha: 0.84, align: 'right', tracking: 2.0 });

  for (let i = 0; i < 4; i++) {
    const row = LEDGER[i], G = groups[i], spec = SPEC[i];
    const act = gi === i, done = gi > i;
    const y = 580 + i * 30;
    const accent = spec.accent;
    if (act) {
      ctx.save(); ctx.fillStyle = rgba(accent, 0.06); ctx.fillRect(150, y - 18, 670, 27); ctx.restore();
      line(ctx, 150, y + 8, 820, y + 8, accent, 0.36, 1);
      line(ctx, 150, y + 8, 196, y + 8, accent, 0.95, 2);
    }
    // marker
    if (act) {
      dot(ctx, 157, y - 4, 3.2 + 0.8 * beat, accent, 0.98);
      ring(ctx, 157, y - 4, 6.4 + 1.4 * beat, accent, 0.35, 1);
    } else if (done) {
      polyline(ctx, [[152.5, y - 4], [156, y - 0.8], [162, y - 8.5]], COL.green, 0.76, 1.5, false, null, 'round', 'round');
    } else {
      ring(ctx, 157, y - 4, 2.8, COL.whiteDim, 0.36, 1);
    }
    const nameC = act ? COL.white : done ? COL.greenMid : COL.whiteDim;
    mono(ctx, row.idx, 176, y, { size: 10.5, color: act ? accent : done ? COL.greenMid : COL.whiteDim, alpha: act ? 0.95 : done ? 0.66 : 0.42, weight: 500, tracking: 1.6 });
    mono(ctx, row.name, 234, y, { size: 12.6, color: nameC, alpha: act ? 0.97 : done ? 0.68 : 0.42, weight: act ? 500 : 400, tracking: 2.1 });
    const nw = measureText(ctx, row.name, { family: FONT.mono, size: 12.6, weight: act ? 500 : 400, tracking: 2.1 }).width;
    // dotted leader
    ctx.save(); ctx.strokeStyle = rgba(act ? accent : COL.greenMid, act ? 0.42 : 0.24); ctx.lineWidth = 1; ctx.setLineDash([1, 5]);
    ctx.beginPath(); ctx.moveTo(234 + nw + 12, y - 3); ctx.lineTo(536, y - 3); ctx.stroke(); ctx.restore();
    mono(ctx, row.kw, 548, y, { size: 12, color: act ? accent : done ? COL.greenMid : COL.whiteDim, alpha: act ? 0.98 : done ? 0.6 : 0.36, weight: act ? 500 : 400, tracking: 1.9 });
    const status = act ? (t >= G.kwStart - 0.001 ? 'TRANSFERRED' : 'MOUNTED') : done ? 'TRANSFERRED' : 'QUEUED';
    mono(ctx, status, 820, y, { size: 8.8, color: act ? accent : done ? COL.greenMid : COL.whiteDim, alpha: act ? 0.95 : done ? 0.58 : 0.34, align: 'right', tracking: 1.9 });
  }
  ctx.restore();
}

// ================================================================ final-cue band
// Same OUTPUT band furniture as common.bandKeyword (rule y=748, label y=731, index right,
// displayWord with the shared Bodoni display face), but with a tightened letter build for the
// short final cue: EXISTENCE is sung 88.35 → 88.86 and the section cuts at 88.82, so the word
// gets stagger 0.007 s / dur 0.21 s / rise 14 px. Last letter lands at cue + 0.266 s
// (≈ 88.62), i.e. readable from ≈ 88.55 and fully lit from 88.62 through the cut. It still
// never appears before its cue. The other three keywords keep common.bandKeyword's default build.
function bandKeywordFinal(ctx, t, o) {
  const {
    str, start, out, maxSize = 250, maxW = 1640, tracking = 6, label = '', index = '',
    color = COL.white, accent = COL.amber, labelColor = null, indexColor = COL.whiteDim,
    alpha = 1, x = 148, y = 956,
  } = o;
  if (t < start) return 0;
  const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking }, maxW, maxSize);
  const outA = out != null ? 1 - easeInCubic(clamp((t - out) / 0.26)) : 1;
  if (outA <= 0.001) return 0;
  const a = easeOutCubic(clamp((t - start) / 0.42));
  ctx.save(); ctx.globalAlpha = alpha * outA;
  line(ctx, 92, 748, 92 + (1828 - 92) * a, 748, COL.greenDim, 0.5, 1);
  line(ctx, 92, 748, 92 + 72 * a, 748, accent, 0.95, 1.8);
  mono(ctx, label || 'OUTPUT', 150, 731, { size: 11.5, color: labelColor || accent, alpha: 0.9, tracking: 2.2, weight: 500 });
  mono(ctx, index, 1828, 731, { size: 10.5, color: indexColor || COL.whiteDim, alpha: 0.5, align: 'right', tracking: 1.9 });
  ctx.restore();
  return displayWord(ctx, str, x, y, t, start, {
    family: FONT.display, size, tracking, color, weight: 500,
    tOut: out, outDur: 0.26, stagger: 0.007, dur: 0.21, rise: 14, scale: 0.965, alpha,
  });
}

// ================================================================ main
export function drawForms(ctx, t) {
  const D = sceneData();
  const sec = D.sec, groups = D.groups;
  if (t < sec.start - 0.08 || t > sec.end + 0.6) return;

  const secIn = 0.32 + 0.68 * easeOutCubic(clamp((t - sec.start) / 0.26));
  const secOut = 1 - easeInCubic(clamp((t - (sec.end - 0.24)) / 0.12));
  const secA = clamp(secIn * secOut);
  const beat = clamp(pulseAt(t, 0.16, ['kick'], 0.9));
  const vocal = clamp(pulseAt(t, 0.2, ['vocal'], 0.9));

  let gi = 0;
  for (let i = 0; i < groups.length; i++) if (t >= groups[i].start - 0.0005) gi = i;

  // ---- atmosphere (never above a whisper)
  base(ctx, t, { grid: 0.46, warm: 0.24 });
  // protect the lyric column from the dot grid
  const lg = ctx.createLinearGradient(0, 0, 862, 0);
  lg.addColorStop(0, 'rgba(3,8,6,0.78)'); lg.addColorStop(0.6, 'rgba(3,8,6,0.46)'); lg.addColorStop(1, 'rgba(3,8,6,0)');
  ctx.fillStyle = lg; ctx.fillRect(0, 248, 862, 476);

  drawPlateFrame(ctx, t, secA);
  if (secA > 0.001) {
    ctx.save(); ctx.globalAlpha = secA;
    ring(ctx, CX, CY, SR + 96, COL.greenMid, 0.06, 1);
    ring(ctx, CX, CY, SR + 110, COL.greenMid, 0.04, 1, 0, TAU, [2, 12]);
    ring(ctx, CX, CY, SR + 192, COL.greenMid, 0.035, 1);
    ctx.restore();
    softGlow(ctx, CX + 8, CY - 6, 300, SPEC[gi].accent, (0.05 + 0.035 * beat) * secA);
  }

  // ---- specimens: mounted one at a time (crossfade at the boundary, never a hard cut).
  // The scan is a soft light bar + alpha fade (no clipping), so assay text / units are
  // never sliced while a new slide is being mounted.
  for (let i = 0; i < groups.length; i++) {
    const G = groups[i];
    const last = i === groups.length - 1;
    const aIn = i === 0 ? 0.32 + 0.68 * easeOutCubic(clamp((t - sec.start) / 0.24)) : easeOutCubic(clamp((t - (G.start - 0.08)) / 0.16));
    const aOut = last ? 1 - easeInCubic(clamp((t - (sec.end - 0.24)) / 0.12)) : 1 - easeInCubic(clamp((t - (G.end - 0.14)) / 0.12));
    const a = clamp(aIn) * clamp(aOut);
    if (a <= 0.002) continue;
    const spec = SPEC[i];
    const t0 = G.lyrics[1] ? G.lyrics[1].start : G.start + 0.85;
    const trA = t0 + 0.22, trB = G.kwStart + (last ? 0.12 : 0.35);
    const transfer = easeInOutCubic(clamp((t - trA) / Math.max(0.35, trB - trA)));
    const S = { t, sec, D, groups, gi: i, g: G, spec, beat, vocal, transfer, a, secA };
    ctx.save();
    ctx.globalAlpha = a;
    drawPlateHeader(ctx, t, S);
    drawSpecimen(ctx, t, S);
    drawReadoutBlock(ctx, t, S);
    drawTransfer(ctx, t, S);
    drawYouColumn(ctx, t, S);
    drawPlateFooter(ctx, t, S);
    ctx.restore();
    // "specimen mounting" scan: a narrow soft light bar travels the plate once on entry
    const sp = clamp((t - (G.start - 0.08)) / 0.52);
    if (sp > 0.001 && sp < 0.999) {
      const sx = PX0 + 22 + (PX1 - PX0 - 44) * easeInOutCubic(sp);
      const ba = Math.pow(Math.sin(PI * sp), 0.6) * a * 0.85;
      const gr = ctx.createLinearGradient(sx - 82, 0, sx + 82, 0);
      gr.addColorStop(0, rgba(COL.greenHot, 0));
      gr.addColorStop(0.5, rgba(COL.greenHot, 0.05 * ba));
      gr.addColorStop(1, rgba(COL.greenHot, 0));
      ctx.save(); ctx.fillStyle = gr; ctx.fillRect(sx - 82, HEAD_RULE + 4, 164, FOOT_RULE - HEAD_RULE - 8); ctx.restore();
      line(ctx, sx, HEAD_RULE + 8, sx, FOOT_RULE - 8, COL.greenHot, 0.26 * ba, 1.2);
      line(ctx, sx + 5, HEAD_RULE + 8, sx + 5, FOOT_RULE - 8, COL.green, 0.09 * ba, 4);
    }
  }

  // ---- left column: lyric pairs (word-by-word from cues) + ledger
  for (let i = 0; i < groups.length; i++) {
    const G = groups[i];
    const last = i === groups.length - 1;
    const lyrOut = last ? sec.end - 0.26 : G.end - 0.16;
    const colorsByWord = i === 0 ? { you: COL.blue, give: COL.amberHot }
      : i === 1 ? { you: COL.blue, give: COL.amberHot }
        : i === 2 ? { your: COL.blue, purr: COL.amberHot }
          : { "you're": COL.blue, proof: COL.amberHot };
    G.lyrics.forEach((ln, k) => {
      drawLyric(ctx, t, ln, {
        x: 148, y: k === 0 ? 324 : 406,
        size: k === 0 ? 84 : 74,
        maxW: 678,
        hi: COL.greenHot, rest: COL.white,
        colors: colorsByWord,
        keywordColor: COL.greenHot,
        out: lyrOut, outDur: 0.14,
        wordDur: 0.24, rise: 16, tracking: 0.2,
      });
    });
  }
  drawLedger(ctx, t, { sec, groups, gi, beat, secA });

  if (secA > 0.001) {
    overline(ctx, 'AFTER / 09', 'INSTANCE / ORGANIC FORMS', secA, COL.green, 'SPECIMEN SERIES 09.1 — 09.4');
  }

  // ---- bottom OUTPUT band: the big keywords (shared bandKeyword)
  for (let i = 0; i < groups.length; i++) {
    const G = groups[i], spec = SPEC[i];
    const opts = {
      str: G.kw,
      start: G.kwStart,
      out: G.out,
      maxSize: spec.band.maxSize,
      maxW: 1640,
      tracking: spec.band.tracking,
      label: spec.band.label,
      index: spec.band.index,
      color: COL.white,
      accent: i === 3 ? COL.amber : COL.green,
      labelColor: spec.accent,
      indexColor: COL.whiteDim,
    };
    if (i === groups.length - 1) bandKeywordFinal(ctx, t, opts);
    else bandKeyword(ctx, t, opts);
  }
}

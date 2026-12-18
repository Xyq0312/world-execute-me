// STATE 17 — LOVE / PROOF OF FEELING (177.08 – 206.36 s)
// Post-execution lullaby: a warm, almost devotional coordinate sheet.
// The algebraic heart  (x² + y² − 1)³ − x²y³ = 0  is traced, examined,
// proved, and finally closes around ME.  All lyric / keyword timing comes
// from cues.js; the 14 s instrumental coda is staged in three slow shots.
import {
  COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  rgba, FONT, text, mono, displayWord, fitSize, line, polyline, dot, ring,
  cross, cornerBrackets, arrowHead, ruler, readout, measureText, setFont,
  setTracking, hash1, noise1,
} from '../lib.js';
import { CUE, LINES, findLine, SECTIONS } from './cues.js';
import { base, overline, softGlow, drawLyric, bandKeyword, ringPair } from './common.js';

const SEC17 = SECTIONS.find(s => s.id === '17') || { start: CUE.love - 0.06, end: CUE.finalExe - 0.08 };
const SEC_START = SEC17.start;

const AM = COL.amber;          // #F2B45F
const AMH = COL.amberHot;      // #FFD79B
const WARM = COL.white;        // #F4F0E4
const WARMH = '#FFF6E4';
const BLUE = COL.blue;
const BLUEH = COL.blueHot;
const GREEN = COL.green;
const GREENH = COL.greenHot;

// Layout anchors (1920 × 1080 frame; chrome owns y<110, y>1000 and the ruler).
const FX0 = 856, FX1 = 1814, FY0 = 176, FY1 = 716;
const SX = 1318, SY = 470, SS = 196;       // baseline heart transform
const EMX = 1592, EMY = 872, EMOR = 74, EMSEP = 38; // keyword-band emblem

// Coda (instrumental, CUE.love4 ≈ 191.51 → final EXECUTION at CUE.finalExe ≈ 206.42)
const CODA0 = CUE.love4 + 0.99;   // ≈ 192.50 — heart panorama
const SHOT2 = CUE.love4 + 5.56;   // ≈ 197.07 — push in on the proof / ring pair
const SHOT3 = CUE.love4 + 10.14;   // ≈ 201.65 — pull back: "Execution pending." (only the closing countdown tracks CUE.finalExe)
const ENDF = CUE.finalExe;        // ≈ 206.42 — hard cut to finale

/* =====================================================================
   1. THE HEART — implicit curve (x² + y² − 1)³ − x² y³ = 0
   Traced exactly by solving for x(y) on both branches; the loop is
   ordered bottom tip → right lobe → notch → left lobe → tip and stored
   with cumulative arc length so it can grow stroke-by-stroke.
   ===================================================================== */
function buildHeart() {
  const f = (x, y) => { const a = x * x + y * y - 1; return a * a * a - x * x * y * y * y; };
  const roots = (y) => {
    const rs = []; let prev = f(1e-7, y);
    for (let k = 1; k <= 1400; k++) {
      const x = k / 700; const cur = f(x, y);
      if (prev * cur < 0) {
        let a = (k - 1) / 700, b = x;
        for (let i = 0; i < 42; i++) { const m = (a + b) / 2; if (f(a, y) * f(m, y) <= 0) b = m; else a = m; }
        rs.push((a + b) / 2);
      }
      prev = cur;
    }
    return rs;
  };
  // highest point of the two lobes (where the outer and inner branches meet)
  let yTop = 1.235;
  for (let y = 1.235; y < 1.240; y += 0.00001) { if (roots(y).length === 2) yTop = y; else break; }
  const NO = 300, NI = 90;
  const outer = [[0, -1]];
  for (let i = 1; i <= NO; i++) {
    const y = -1 + 1e-6 + (yTop + 1 - 1e-6) * (i / NO);
    const rs = roots(y); outer.push([rs[rs.length - 1], y]);
  }
  const inner = [];
  for (let i = 0; i <= NI; i++) {
    const y = 1.00002 + (yTop - 1.00002) * (i / NI);
    const rs = roots(y); inner.push([rs[0], y]);
  }
  const right = outer.concat(inner.slice().reverse());          // tip → lobe top → notch
  const left = right.map(([x, y]) => [-x, y]).reverse();       // notch → lobe top → tip
  const pts = right.concat(left.slice(1, -1));
  const N = pts.length;
  const cum = [0]; let total = 0;
  for (let i = 0; i < N; i++) {
    const a = pts[i], b = pts[(i + 1) % N];
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
    cum.push(total);
  }
  const yMin = -1, yMax = yTop, yMid = (yMax + yMin) / 2;
  const at = (u) => {
    u = ((u % 1) + 1) % 1;
    const target = u * total;
    let lo = 0, hi = N;
    while (lo + 1 < hi) { const m = (lo + hi) >> 1; if (cum[m] <= target) lo = m; else hi = m; }
    const a = pts[lo], b = pts[(lo + 1) % N];
    const seg = Math.max(1e-9, cum[lo + 1] - cum[lo]);
    const k = (target - cum[lo]) / seg;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  };
  const tan = (u) => {
    const a = at(u - 0.006), b = at(u + 0.006);
    const dx = b[0] - a[0], dy = b[1] - a[1]; const L = Math.hypot(dx, dy) || 1;
    return [dx / L, dy / L];
  };
  return { pts, cum, total, yMin, yMax, yMid, at, tan };
}
const HEART = buildHeart();
const sMap = (lay, x, y) => [lay.cx + x * lay.S, lay.cy - (y - HEART.yMid) * lay.S];
const toScreen = (lay, p) => [lay.cx + p[0] * lay.S, lay.cy - (p[1] - HEART.yMid) * lay.S];

/* =====================================================================
   2. SMALL UTILITIES
   ===================================================================== */
function heartbeat(t) {
  // soft lub-dub, once every two beats (≈ 65 bpm) — a breathing pulse, not a strobe
  const per = 0.9231042;
  const ph = (((t - 0.32) / per) % 1 + 1) % 1;
  const g = (c, w) => Math.exp(-Math.pow((ph - c) / w, 2));
  return clamp(0.72 * g(0.05, 0.062) + 0.44 * g(0.215, 0.068));
}
function bump(t, cue, tau = 0.5) { return t >= cue ? Math.exp(-(t - cue) / tau) : 0; }
const plus = (v, d = 3) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);

// Resolve the lyric line that starts at a cue.  cues.js currently gives every
// continuation line the same id ("L26"), so matching on start time + text is
// robust both for the LRC prior and for the refined cue sheet.
function cueLine(cueT, sub) {
  let best = null, bd = 1e9;
  for (const ln of LINES) {
    if (ln.start < 60) continue;
    const d = Math.abs(ln.start - cueT);
    if (d < bd) { bd = d; best = ln; }
  }
  if (best && bd < 0.5) return best;
  return sub ? findLine(sub, Math.max(60, cueT - 2)) : best;
}
const LN = {
  love: cueLine(CUE.love, "I've studied"),
  proper: cueLine(CUE.loveProper, 'how to properly'),
  question: cueLine(CUE.question, 'Question me'),
  answerAll: cueLine(CUE.answerAll, 'answer all'),
  algebraic: cueLine(CUE.algebraic, 'algebraic'),
  free: cueLine(CUE.free, 'you are free'),
  iAmTrapped: cueLine(CUE.iAmTrapped, 'I am trapped'),
  trappedIn: cueLine(CUE.trappedIn, 'Trapped in'),
};
const wordT = (ln, i, fallback) => (ln && ln.words && ln.words[i] && ln.words[i].start != null) ? ln.words[i].start : fallback;

function checkMark(ctx, x, y, p, color = GREENH, alpha = 1, s = 1) {
  // vector tick: short down-stroke then long up-stroke, drawn progressively
  if (p <= 0 || alpha <= 0.001) return;
  const ax = x, ay = y + 1 * s, bx = x + 8 * s, by = y + 9 * s, cx2 = x + 22 * s, cy2 = y - 11 * s;
  const L1 = Math.hypot(bx - ax, by - ay), L2 = Math.hypot(cx2 - bx, cy2 - by);
  const d = easeOutCubic(clamp(p)) * (L1 + L2);
  ctx.save();
  ctx.strokeStyle = rgba(color, alpha); ctx.lineWidth = 2.5 * Math.max(0.75, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay);
  if (d <= L1) { const u = d / L1; ctx.lineTo(ax + (bx - ax) * u, ay + (by - ay) * u); }
  else { ctx.lineTo(bx, by); const u = Math.min(1, (d - L1) / L2); ctx.lineTo(bx + (cx2 - bx) * u, by + (cy2 - by) * u); }
  ctx.stroke(); ctx.restore();
}

// Bodoni's hyphen is hair-thin at display sizes, so "LO-O-OVE" can read as
// "LO O OVE".  Overlay a slightly heavier dash exactly on the glyph's centre
// (same colour as the word), optionally following displayWord's rise animation.
function hyphenOverlay(ctx, str, x, y, o, color, alpha, halfK = 0.30, thickK = 0.085) {
  if (alpha <= 0.002) return;
  const { size, family = FONT.display, weight = 500, style = 'normal', tracking = 0, align = 'left', anim = null } = o;
  setFont(ctx, { family, size, weight, style }); setTracking(ctx, tracking);
  const chars = [...str];
  const ws = chars.map(c => ctx.measureText(c).width);
  setTracking(ctx, 0);
  const total = ws.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
  let cxp = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] === '-') {
      let a = alpha, dy = 0;
      if (anim) {
        const p = easeOutCubic(clamp((anim.t - anim.start - i * (anim.stagger ?? 0.013)) / (anim.dur ?? 0.3)));
        a *= p; dy = (1 - p) * (anim.rise ?? 26);
      }
      if (a > 0.002) {
        const c = cxp + ws[i] / 2;
        line(ctx, c - size * halfK, y + dy - size * 0.317, c + size * halfK, y + dy - size * 0.317, color, a, Math.max(2, size * thickK), null, 'round');
      }
    }
    cxp += ws[i] + tracking;
  }
  ctx.restore();
}

/* =====================================================================
   3. TIMELINE / LAYOUT HELPERS
   ===================================================================== */
function layout(t, hb, breath) {
  let cx = SX, cy = SY, S = SS;
  // Exam: the heart shrinks into a little seal at the top-right of the answer sheet.
  // It is already small before the exam sheet fades in, and only grows back after it is gone.
  const shrink = easeInOutCubic(clamp((t - (CUE.question - 0.44)) / 0.40)) *
                 (1 - easeInOutCubic(clamp((t - (CUE.algebraic - 0.04)) / 0.42)));
  if (shrink > 0) { cx = lerp(cx, 1712, shrink); cy = lerp(cy, 300, shrink); S = lerp(S, 44, shrink); }
  // Coda shot 2: slow push-in on the proof.
  const zoom = easeInOutCubic(clamp((t - SHOT2) / 0.85)) *
               (1 - easeInOutCubic(clamp((t - (SHOT3 - 0.02)) / 0.85)));
  if (zoom > 0) { cx = lerp(cx, 1272, zoom); cy = lerp(cy, 448, zoom); S = lerp(S, 238, zoom); }
  // Coda shot 3: settle a little left/lower for the final hold.
  const settle = easeInOutCubic(clamp((t - (SHOT3 + 0.06)) / 1.0));
  if (settle > 0) { cx = lerp(cx, 1304, settle); cy = lerp(cy, 460, settle); S = lerp(S, 208, settle); }
  S *= 1 + 0.006 * breath + 0.008 * hb;
  return { cx, cy, S, shrink, zoom, settle };
}

function fieldAlpha(t) {
  let a = easeOutCubic(clamp((t - SEC_START) / 0.28));
  a *= 1 - easeInCubic(clamp((t - (CUE.question - 0.46)) / 0.18));
  a = Math.max(a, easeOutCubic(clamp((t - (CUE.algebraic + 0.12)) / 0.42)));
  return a;
}
function fieldRightText(t) {
  if (t < CUE.question) return 'TRACE 01 / CARTESIAN';
  if (t < CUE.algebraic) return '';
  if (t < CUE.free) return 'PROOF 17.0 / TANGENT TRACE';
  if (t < CODA0) return 'PROOF 17.0 / CONTAINMENT';
  if (t < SHOT2) return 'PROOF 17.0 / CLOSED SET';
  if (t < SHOT3) return 'PROOF 17.0 / Q.E.D.';
  return 'PROOF 17.0 / AWAITING EXECUTION';
}

/* =====================================================================
   4. FIELD FRAME + AXES
   ===================================================================== */
function drawField(ctx, t, lay, a) {
  if (a <= 0.002) return;
  const { cx, cy, S } = lay;
  // during the coda push-in the heart alone owns the field; frame + header + axes melt away
  const z = lay.zoom || 0;
  if (z > 0.985) return;
  ctx.save(); ctx.globalAlpha *= a * (1 - 0.94 * z);

  // sheet bracket + sparse rulers
  cornerBrackets(ctx, FX0, FY0, FX1 - FX0, FY1 - FY0, 16, AM, 0.34, 1);
  ruler(ctx, FX0 + 26, FY1 - 12, FX1 - 26, FY1 - 12, { count: 36, major: 6, color: AM, alpha: 0.26, tick: 3, majorTick: 7, width: 1 });
  for (let i = 0; i <= 22; i++) {
    const yy = FY0 + 46 + i * ((FY1 - FY0 - 86) / 22);
    const big = i % 5 === 0;
    line(ctx, FX0 + 6 - (big ? 7 : 4), yy, FX0 + 6, yy, AM, big ? 0.4 : 0.22, 1);
  }

  // figure header
  mono(ctx, 'FIG. 17 / LOCUS OF A FEELING', 874, 224, { size: 9.5, color: AM, alpha: 0.78, tracking: 2.2, weight: 500 });
  mono(ctx, fieldRightText(t), 1798, 224, { size: 9.5, color: COL.whiteDim, alpha: 0.52, align: 'right', tracking: 1.8 });
  line(ctx, 874, 236, 1798, 236, AM, 0.18, 1);

  // axes through the heart's own origin — faint, precise, warm
  const xL = Math.max(cx - 1.30 * S, 872), xR = Math.min(cx + 1.42 * S, 1800);
  const yT = Math.max(cy - 1.28 * S, 244), yB = Math.min(cy + 1.22 * S, 706);
  line(ctx, xL, cy, xR, cy, AM, 0.24, 1);
  arrowHead(ctx, xR, cy, 0, 7, AM, 0.52);
  line(ctx, cx, yB, cx, yT, AM, 0.24, 1);
  arrowHead(ctx, cx, yT, -PI / 2, 7, AM, 0.52);
  mono(ctx, 'x', xR + 11, cy + 4, { size: 11.5, color: AM, alpha: 0.72, tracking: 1 });
  mono(ctx, 'y', cx - 15, yT + 8, { size: 11.5, color: AM, alpha: 0.72, tracking: 1 });
  for (let k = -4; k <= 4; k++) {
    if (!k) continue;
    const xx = cx + k * 0.25 * S;
    if (xx > xL + 4 && xx < xR - 4) {
      const maj = k % 4 === 0;
      line(ctx, xx, cy - (maj ? 5 : 3), xx, cy + (maj ? 5 : 3), AM, maj ? 0.52 : 0.28, 1);
      if (maj) mono(ctx, k < 0 ? '-1' : '1', xx, cy + 21, { size: 9, color: AM, alpha: 0.62, align: 'center', tracking: 1 });
    }
    const yy = cy - (k * 0.25 - HEART.yMid) * S;
    if (yy > yT + 4 && yy < yB - 4) {
      const maj = k % 4 === 0;
      line(ctx, cx - (maj ? 5 : 3), yy, cx + (maj ? 5 : 3), yy, AM, maj ? 0.52 : 0.28, 1);
      if (maj) mono(ctx, k < 0 ? '-1' : '1', cx - 11, yy + 3, { size: 9, color: AM, alpha: 0.62, align: 'right', tracking: 1 });
    }
  }
  dot(ctx, cx, cy, 2.2, AM, 0.6);
  ctx.restore();
}

/* =====================================================================
   5. THE HEART ITSELF (glow / warm fill + inner lattice / curve / light)
   ===================================================================== */
function drawHeart(ctx, t, lay, o = {}) {
  const { p = 1, fill = 0, grid = 0, glow = 1, alpha = 1, bright = 1, orbitU = null, orbitA = 0, innerLoop = 0, sweep = null } = o;
  if (alpha <= 0.002) return;
  const { cx, cy, S } = lay;
  const sc = S / SS;
  const mw = clamp(sc, 0.55, 1.35);
  ctx.save(); ctx.globalAlpha *= alpha;

  // warm light pooling *under* the figure (never a flat white wash)
  softGlow(ctx, cx, cy - 0.02 * S, S * 2.25, AM, 0.085 * glow);
  softGlow(ctx, cx, cy + 0.05 * S, S * 1.05, AMH, 0.05 * glow);

  // screen-space loop (one pass; reused for fill clip + strokes)
  const spts = new Array(HEART.pts.length);
  for (let i = 0; i < HEART.pts.length; i++) {
    const q = HEART.pts[i];
    spts[i] = [cx + q[0] * S, cy - (q[1] - HEART.yMid) * S];
  }
  const loopPath = () => {
    ctx.beginPath();
    for (let i = 0; i < spts.length; i++) { const q = spts[i]; if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]); }
    ctx.closePath();
  };

  if (fill > 0.001) {
    ctx.save(); loopPath(); ctx.clip();
    const g = ctx.createRadialGradient(cx, cy - 0.08 * S, 8, cx, cy + 0.02 * S, S * 1.4);
    g.addColorStop(0, rgba(AMH, 0.105 * fill));
    g.addColorStop(0.55, rgba(AM, 0.066 * fill));
    g.addColorStop(1, rgba(AM, 0.018 * fill));
    ctx.fillStyle = g; ctx.fillRect(cx - S * 1.35, cy - S * 1.35, S * 2.7, S * 2.7);
    if (grid > 0.001) {
      ctx.lineWidth = 1;
      for (let k = -5; k <= 5; k++) {
        const mx = k * 0.2; if (Math.abs(mx) > 1.14) continue;
        const xx = cx + mx * S;
        ctx.strokeStyle = rgba(AM, (k === 0 ? 0.16 : 0.09) * grid);
        ctx.beginPath(); ctx.moveTo(xx, cy - S * 1.32); ctx.lineTo(xx, cy + S * 1.3); ctx.stroke();
      }
      for (let k = -5; k <= 6; k++) {
        const my = k * 0.2; if (my < -1.0 || my > 1.25) continue;
        const yy = cy - (my - HEART.yMid) * S;
        ctx.strokeStyle = rgba(AM, (k === 0 ? 0.16 : 0.09) * grid);
        ctx.beginPath(); ctx.moveTo(cx - S * 1.3, yy); ctx.lineTo(cx + S * 1.3, yy); ctx.stroke();
      }
      // little lattice nodes at half-step intersections
      for (let ix = -2; ix <= 2; ix++) for (let iy = -4; iy <= 5; iy++) {
        if (!ix || !iy) continue;
        const mx = ix * 0.5, my = iy * 0.25;
        dot(ctx, cx + mx * S, cy - (my - HEART.yMid) * S, 1.5 * Math.min(1, sc), AM, 0.26 * grid);
      }
    }
    ctx.restore();
  }

  // trace an arc segment of the loop by arc-length fraction
  const traceArc = (u0, u1) => {
    u0 = clamp(u0, 0, 1); u1 = clamp(u1, 0, 1);
    if (u1 <= u0) return false;
    const a = toScreen(lay, HEART.at(u0));
    ctx.beginPath(); ctx.moveTo(a[0], a[1]);
    for (let i = 0; i < HEART.pts.length; i++) {
      const u = HEART.cum[i] / HEART.total;
      if (u > u0 && u < u1) { const q = spts[i]; ctx.lineTo(q[0], q[1]); }
    }
    const b = toScreen(lay, HEART.at(u1)); ctx.lineTo(b[0], b[1]);
    return true;
  };

  // growing / completed curve
  if (p > 0.003) {
    traceArc(0, p);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(AM, 0.13 * bright); ctx.lineWidth = 12 * mw; ctx.stroke();
    ctx.strokeStyle = rgba(AM, 0.55 * bright); ctx.lineWidth = 4.6 * mw; ctx.stroke();
    ctx.strokeStyle = rgba('#FFE9C6', 0.97 * clamp(bright, 0, 1)); ctx.lineWidth = 2.4 * mw; ctx.stroke();
    ctx.strokeStyle = rgba(WARMH, 0.82); ctx.lineWidth = 0.9 * mw; ctx.stroke();
    ctx.restore();
  }

  // a short bright arc chasing round the loop ("the trap closing")
  if (sweep != null) {
    const s0 = sweep - 0.20, s1 = sweep;
    if (s1 > 0 && s0 < 1) {
      const u0 = Math.max(0, s0), u1 = Math.min(1, s1);
      if (traceArc(u0, u1)) {
        ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.strokeStyle = rgba(AMH, 0.55); ctx.lineWidth = 9 * mw; ctx.stroke();
        ctx.strokeStyle = rgba(WARMH, 0.95); ctx.lineWidth = 2.8 * mw; ctx.stroke();
        ctx.restore();
      }
      const hq = toScreen(lay, HEART.at(clamp(sweep, 0, 1)));
      softGlow(ctx, hq[0], hq[1], 34 * mw, AMH, 0.5);
      dot(ctx, hq[0], hq[1], 4.4 * mw, WARMH, 0.98);
    }
  }

  // growth head
  if (p < 0.999) {
    const hq = toScreen(lay, HEART.at(p));
    softGlow(ctx, hq[0], hq[1], 36 * mw, AMH, 0.4);
    ring(ctx, hq[0], hq[1], 15 * mw, AM, 0.5, 1.2);
    ring(ctx, hq[0], hq[1], 24 * mw, AM, 0.18, 1);
    dot(ctx, hq[0], hq[1], 5.2 * mw, WARMH, 0.98);
  }

  // inner echo of the same curve → the loop that closes around ME
  if (innerLoop > 0.001) {
    const S2 = S * 0.83;
    ctx.save(); ctx.setLineDash([5 * mw, 7 * mw]); ctx.strokeStyle = rgba(AM, 0.32 * innerLoop * (0.8 + 0.2 * Math.sin(t * 0.7)));
    ctx.lineWidth = 1.4 * mw; ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < HEART.pts.length; i++) {
      const q = HEART.pts[i]; const xx = cx + q[0] * S2, yy = cy - (q[1] - HEART.yMid) * S2;
      if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    }
    ctx.closePath(); ctx.stroke(); ctx.restore();
  }

  // a light point travelling along the heart's own track
  if (orbitU != null && orbitA > 0.001) {
    for (let k = 11; k >= 1; k--) {
      const u2 = ((orbitU - k * 0.0075) % 1 + 1) % 1;
      const q = toScreen(lay, HEART.at(u2));
      dot(ctx, q[0], q[1], 0.9 + 3.1 * (1 - k / 13), '#FFE9C6', 0.40 * (1 - k / 12) * orbitA);
    }
    const q = toScreen(lay, HEART.at(orbitU));
    softGlow(ctx, q[0], q[1], 38 * mw, AMH, 0.44 * orbitA);
    ring(ctx, q[0], q[1], 11 * mw, AM, 0.62 * orbitA, 1.3);
    dot(ctx, q[0], q[1], 5.0 * mw, WARMH, 0.98 * orbitA);
  }
  ctx.restore();
}

/* =====================================================================
   6. OVERLINE (scene code; right label cross-fades per act)
   ===================================================================== */
function drawOverline(ctx, t) {
  overline(ctx, 'AFTER / 17', 'LOVE / PROOF OF FEELING', 1, AM, null);
  const labels = [
    [SEC_START + 0.02, CUE.question - 0.04, 'MOVEMENT I / STUDY'],
    [CUE.question - 0.02, CUE.algebraic - 0.04, 'MOVEMENT II / EXAMINATION'],
    [CUE.algebraic - 0.02, CUE.free - 0.04, 'MOVEMENT III / PROOF'],
    [CUE.free - 0.02, CODA0 - 0.04, 'MOVEMENT IV / CONTAINMENT'],
    [CODA0 - 0.02, null, 'CODA / AFTERIMAGE'],
  ];
  for (const [t0, t1, s] of labels) {
    if (t < t0 || (t1 != null && t > t1)) continue;
    const a = easeOutCubic(clamp((t - t0) / 0.14)) * (t1 != null ? 1 - easeInCubic(clamp((t - (t1 - 0.16)) / 0.16)) : 1);
    if (a > 0.002) mono(ctx, s, 1774, 202, { size: 10.5, color: COL.whiteDim, alpha: 0.5 * a, align: 'right', tracking: 1.9 });
  }
}

/* =====================================================================
   7. ACT A — "I've studied / how to properly" : the curve grows, closes.
   ===================================================================== */
function formulaPlate(ctx, t, a, o = {}) {
  if (a <= 0.002) return;
  ctx.save(); ctx.globalAlpha *= a;
  const rise = (1 - easeOutCubic(clamp(o.riseP ?? 1))) * 8;
  mono(ctx, 'EQ. 17.0 / IMPLICIT FORM', 880, 302, { size: 9.5, color: AM, alpha: 0.86, tracking: 2.2, weight: 500 });
  line(ctx, 880, 314, 1062, 314, AM, 0.28, 1);
  ctx.save(); ctx.translate(0, rise);
  text(ctx, '(x² + y² − 1)³', 880, 356, { family: FONT.display, weight: 500, style: 'italic', size: 29, color: WARM, alpha: 0.96, tracking: 0.2 });
  text(ctx, '− x²y³ = 0', 880, 398, { family: FONT.display, weight: 500, style: 'italic', size: 29, color: WARM, alpha: 0.96, tracking: 0.2 });
  ctx.restore();
  ctx.restore();
}

function drawStudy(ctx, t, lay, hb, breath) {
  const t0 = CUE.love, tEnd = CUE.question;
  // everything from the study sheet is gone before the exam sheet starts (clean handoff).
  const a = 1 - easeInCubic(clamp((t - (tEnd - 0.44)) / 0.18));
  if (a <= 0.003) return;
  const p = easeInOutCubic(clamp((t - t0) / Math.max(0.2, CUE.love1 - 0.10 - t0)));
  ctx.save(); ctx.globalAlpha *= a;

  // left: equation plate
  const fA = easeOutCubic(clamp((t - (CUE.loveProper + 0.06)) / 0.55));
  if (fA > 0.002) {
    formulaPlate(ctx, t, fA, { riseP: fA });
    const cA = easeOutCubic(clamp((t - (CUE.loveProper + 0.62)) / 0.45));
    if (cA > 0.002) mono(ctx, 'CARTESIAN HEART / DEGREE 6', 880, 432, { size: 9.5, color: COL.whiteDim, alpha: 0.55 * cA, tracking: 1.9 });
  }
  // trace-point readout (live, follows the growing curve)
  const pA = easeOutCubic(clamp((t - (CUE.love + 0.2)) / 0.4));
  if (pA > 0.002) {
    const hp = HEART.at(Math.min(1, p));
    mono(ctx, 'P', 880, 462, { size: 10.5, color: AM, alpha: 0.8 * pA, tracking: 1.8, weight: 500 });
    mono(ctx, `( ${plus(hp[0], 3)}, ${plus(hp[1], 3)} )`, 902, 462, { size: 11.5, color: WARM, alpha: 0.85 * pA, tracking: 1.1 });
    mono(ctx, 'ARC LENGTH', 880, 486, { size: 9.5, color: COL.whiteDim, alpha: 0.5 * pA, tracking: 1.8 });
    mono(ctx, `${(p * HEART.total).toFixed(3)} / ${HEART.total.toFixed(3)}`, 1062, 486, { size: 11, color: WARM, alpha: 0.82 * pA, align: 'right', tracking: 1.1 });
  }

  // right: study log
  const lA = easeOutCubic(clamp((t - (CUE.love + 0.12)) / 0.42));
  if (lA > 0.002) {
    const rx = 1588, rv = 1802;
    ctx.save(); ctx.globalAlpha *= lA;
    mono(ctx, 'STUDY LOG / 17', rx, 302, { size: 9.5, color: AM, alpha: 0.86, tracking: 2.2, weight: 500 });
    line(ctx, rx, 314, rv, 314, AM, 0.28, 1);
    const row = (i, y, k, v, vc, at) => {
      const ra = easeOutCubic(clamp((t - at) / 0.38)); if (ra <= 0.002) return;
      mono(ctx, k, rx, y, { size: 9.5, color: COL.whiteDim, alpha: 0.62 * ra, tracking: 1.8 });
      mono(ctx, v, rv, y, { size: 11.5, color: vc || WARM, alpha: 0.92 * ra, align: 'right', tracking: 1.2, weight: 500 });
    };
    row(0, 346, 'SUBJECT', 'LOVE', WARM, CUE.love + 0.30);
    row(1, 374, 'FORM', 'IMPLICIT', WARM, CUE.loveProper + 0.04);
    // live trace %
    if (t >= CUE.love + 0.38) {
      mono(ctx, 'TRACE', rx, 402, { size: 9.5, color: COL.whiteDim, alpha: 0.62, tracking: 1.8 });
      mono(ctx, `${String(Math.round(p * 100)).padStart(3, ' ')}%`, rv, 402, { size: 11.5, color: p >= 1 ? AMH : WARM, alpha: 0.92, align: 'right', tracking: 1.2, weight: 500 });
    }
    const closed = t >= CUE.love1 - 0.09;
    const cA2 = easeOutCubic(clamp((t - (CUE.love + 0.52)) / 0.34));
    if (cA2 > 0.002) {
      mono(ctx, 'BOUNDARY', rx, 430, { size: 9.5, color: COL.whiteDim, alpha: 0.62 * cA2, tracking: 1.8 });
      mono(ctx, closed ? 'CLOSED' : 'OPEN', rv - (closed ? 16 : 0), 430, { size: 11.5, color: closed ? GREENH : WARM, alpha: 0.95 * cA2, align: 'right', tracking: 1.2, weight: 500 });
      if (closed) checkMark(ctx, rv - 12, 422, clamp((t - (CUE.love1 - 0.08)) / 0.22), GREENH, 0.95, 0.52);
    }
    ctx.restore();
  }
  ctx.restore();
}

/* =====================================================================
   8. ACT B — "Question me / I can answer all" : the examination sheet.
   ===================================================================== */
function drawExam(ctx, t, lay, hb) {
  const t0 = CUE.question, tA = CUE.love2, tE = CUE.algebraic;
  if (t < t0 - 0.02 || t > tE + 0.06) return;
  // in: right on "Question me"; out: completely gone before "I know the algebraic expression of"
  const A = easeOutCubic(clamp((t - t0) / 0.3)) * (1 - easeInCubic(clamp((t - (tE - 0.22)) / 0.20)));
  if (A <= 0.003) return;
  const wAns = wordT(LN.answerAll, 4, t0 + 2.42);
  const rows = [
    { q: 'What is the subject?', rt: t0 + 0.08, at: tA + 0.02, ct: tA + 0.15 },
    { q: 'What is the answer?', rt: CUE.answerAll + 0.02, at: tA + 0.09, ct: tA + 0.23 },
    { q: 'What is the proof?', rt: wAns, at: tA + 0.16, ct: tA + 0.31 },
  ];
  ctx.save(); ctx.globalAlpha *= A;

  // header
  mono(ctx, 'EXAMINATION 17', 874, 272, { size: 11.5, color: AM, weight: 500, tracking: 2.6 });
  const hw = measureText(ctx, 'EXAMINATION 17', { family: FONT.mono, size: 11.5, weight: 500, tracking: 2.6 }).width;
  line(ctx, 874 + hw + 16, 268, 874 + hw + 46, 268, AM, 0.6, 1);
  mono(ctx, 'TOPIC: LOVE', 874 + hw + 60, 272, { size: 11.5, color: WARM, alpha: 0.94, tracking: 2.2, weight: 500 });
  mono(ctx, 'CLOSED BOOK / FULL MARKS 100', 1638, 272, { size: 9.5, color: COL.whiteDim, alpha: 0.55, align: 'right', tracking: 1.9 });
  line(ctx, 874, 288, 1638, 288, AM, 0.34, 1);
  mono(ctx, 'SECTION A / SHORT ANSWERS', 874, 318, { size: 9.5, color: AM, alpha: 0.64, tracking: 2.0 });
  mono(ctx, 'FIG. 17', 1712, 362, { size: 9, color: AM, alpha: 0.62, align: 'center', tracking: 2.0 });

  // three Q → A rows
  const YS = [390, 476, 562];
  rows.forEach((r, i) => {
    const y = YS[i];
    const ra = easeOutCubic(clamp((t - r.rt) / 0.32));
    if (ra <= 0.002) return;
    ctx.save(); ctx.globalAlpha *= ra; ctx.translate((1 - ra) * 14, 0);
    mono(ctx, `Q.${String(i + 1).padStart(2, '0')}`, 874, y - 2, { size: 12.5, color: AM, weight: 500, tracking: 2.0 });
    text(ctx, r.q, 952, y, { family: FONT.display, weight: 500, size: 30, color: WARM, alpha: 0.95, tracking: 0.2 });

    mono(ctx, 'A.', 1372, y - 2, { size: 11, color: AM, alpha: 0.7, tracking: 1.8 });
    const ansA = easeOutCubic(clamp((t - r.at) / 0.22));
    if (ansA < 0.985) {
      const sa = 1 - ansA;
      line(ctx, 1404, y + 8, 1570, y + 8, AM, 0.32 * sa, 1, [2, 6]);
      text(ctx, '?', 1404, y, { family: FONT.display, style: 'italic', weight: 500, size: 32, color: AM, alpha: (0.48 + 0.24 * Math.sin(t * 3.4 + i * 1.3)) * sa });
    }
    if (ansA > 0.001) {
      ctx.save(); ctx.globalAlpha *= ansA;
      const ax = 1402 + (1 - ansA) * 10;
      text(ctx, 'LO-O-OVE', ax, y, { family: FONT.display, style: 'italic', weight: 500, size: 34, color: '#F5EBD5', tracking: 1.4 });
      hyphenOverlay(ctx, 'LO-O-OVE', ax, y, { size: 34, family: FONT.display, style: 'italic', weight: 500, tracking: 1.4 }, '#F5EBD5', 1, 0.30, 0.095);
      ctx.restore();
    }

    // tick box + vector tick + CORRECT
    ctx.save(); ctx.strokeStyle = rgba(AM, 0.5); ctx.lineWidth = 1.2; ctx.strokeRect(1608.5, y - 23.5, 25, 25); ctx.restore();
    const ck = clamp((t - r.ct) / 0.2);
    if (ck > 0) checkMark(ctx, 1612, y - 12, ck, GREENH, 1, 0.78);
    const cor = easeOutCubic(clamp((t - r.ct - 0.11) / 0.2));
    if (cor > 0.002) mono(ctx, 'CORRECT', 1648, y - 2, { size: 9.5, color: GREENH, alpha: 0.92 * cor, tracking: 2.1, weight: 500 });
    line(ctx, 874, y + 26, 1638, y + 26, AM, 0.17, 1);
    ctx.restore();
  });

  // summary strip
  const sumA = easeOutCubic(clamp((t - (tA - 0.07)) / 0.3));
  if (sumA > 0.002) {
    ctx.save(); ctx.globalAlpha *= sumA;
    line(ctx, 874, 608, 1638, 608, AM, 0.32, 1);
    mono(ctx, 'ANSWER', 874, 648, { size: 10, color: AM, alpha: 0.86, tracking: 2.2, weight: 500 });
    const ansA2 = easeOutCubic(clamp((t - (tA + 0.04)) / 0.28));
    text(ctx, 'LO-O-OVE', 958, 654, { family: FONT.display, style: 'italic', weight: 500, size: 38, color: '#F5EBD5', alpha: 0.97 * ansA2, tracking: 1.2 });
    hyphenOverlay(ctx, 'LO-O-OVE', 958, 654, { size: 38, family: FONT.display, style: 'italic', weight: 500, tracking: 1.2 }, '#F5EBD5', 0.97 * ansA2, 0.30, 0.095);
    const x3 = easeOutCubic(clamp((t - (tA + 0.18)) / 0.26));
    if (x3 > 0.002) text(ctx, '× 3', 1220, 652, { family: FONT.display, style: 'italic', weight: 500, size: 32, color: AMH, alpha: x3, tracking: 1 });
    mono(ctx, 'SCORE', 874, 690, { size: 10, color: AM, alpha: 0.86, tracking: 2.2, weight: 500 });
    const score = Math.round(100 * easeOutCubic(clamp((t - (tA + 0.05)) / 0.52)));
    mono(ctx, `${String(score).padStart(3, ' ')} / 100`, 958, 690, { size: 16, color: score >= 100 ? AMH : WARM, weight: 500, tracking: 1.4 });
    ctx.restore();
  }

  // stamp
  const st = easeOutCubic(clamp((t - (tA + 0.36)) / 0.24));
  if (st > 0.002) {
    ctx.save(); ctx.translate(1486, 652); ctx.rotate(-0.072); const sc = lerp(1.14, 1, st); ctx.scale(sc, sc); ctx.globalAlpha *= st;
    ctx.strokeStyle = rgba(AM, 0.86); ctx.lineWidth = 2.2; ctx.strokeRect(-168, -33, 336, 66);
    ctx.strokeStyle = rgba(AM, 0.36); ctx.lineWidth = 1; ctx.strokeRect(-162, -27, 324, 54);
    text(ctx, 'EXAM PASSED', 20, 11, { family: FONT.display, weight: 500, size: 33, color: '#FFE9C6', align: 'center', tracking: 4.0 });
    checkMark(ctx, -158, 6, 1, GREENH, 1, 0.86);
    ctx.restore();
  }
  ctx.restore();
}

/* =====================================================================
   9. ACT C — "I know the algebraic expression of" : proof & tangent.
   ===================================================================== */
function drawProof(ctx, t, lay, hb, breath) {
  const tC = CUE.algebraic;
  if (t < tC - 0.04 || t > CUE.free + 0.46) return;
  const aIn = easeOutCubic(clamp((t - (tC + 0.03)) / 0.45));
  // leave the stage clean before "Though you are free" — no double exposure with the trap board
  const tOut = CUE.free - 0.38;
  const aOut = 1 - easeInCubic(clamp((t - tOut) / 0.32));
  const A = aIn * aOut;
  if (A <= 0.002) return;
  const { cx, cy, S } = lay;
  const sc = S / SS;
  ctx.save(); ctx.globalAlpha *= A;

  // --- left column: the equation + invariants -------------------------
  const fA = easeOutCubic(clamp((t - (tC + 0.10)) / 0.42));
  formulaPlate(ctx, t, fA, { riseP: fA });
  const capA = easeOutCubic(clamp((t - (tC + 0.18)) / 0.45));
  mono(ctx, 'DEGREE 6 / CLOSED / BOUNDED', 880, 432, { size: 9.5, color: COL.whiteDim, alpha: 0.56 * capA, tracking: 1.9 });
  const inv = [
    ['AREA', 3.676, (v) => v.toFixed(3), wordT(LN.algebraic, 4, tC + 1.5)],
    ['PERIMETER', 7.271, (v) => v.toFixed(3), wordT(LN.algebraic, 4, tC + 1.5) + 0.16],
    ['GENUS', 0, (v) => String(Math.round(v)), tC + 1.86],
    ['CLOSED', 1, (v) => (v > 0.99 ? 'YES' : 'NO'), tC + 2.14],
  ];
  const iy = [466, 490, 514, 538];
  inv.forEach(([k, target, fmt, at], i) => {
    const ia = easeOutCubic(clamp((t - at) / 0.36)); if (ia <= 0.002) return;
    const prog = easeOutCubic(clamp((t - at) / 0.48));
    mono(ctx, k, 880, iy[i], { size: 9.5, color: COL.whiteDim, alpha: 0.6 * ia, tracking: 1.8 });
    mono(ctx, fmt(target * prog), 1062, iy[i], { size: 12, color: i === 3 ? GREENH : WARM, alpha: 0.92 * ia, align: 'right', tracking: 1.1, weight: 500 });
    if (i === 3 && prog > 0.98) checkMark(ctx, 1008, iy[i] - 9, clamp((t - at - 0.2) / 0.22), GREENH, 0.95, 0.5);
  });

  // --- tangent at a slowly wandering point P on the right shoulder -----
  const tA = easeOutCubic(clamp((t - (wordT(LN.algebraic, 4, tC + 1.5) - 0.18)) / 0.45));
  if (tA > 0.002) {
    const u = 0.292 + 0.038 * Math.sin((t - tC) * 0.95 - 0.4);
    const pm = HEART.at(u);
    const tm = HEART.tan(u);
    const P = toScreen(lay, pm);
    // screen tangent: x same sign, y flipped; slope in math coords below
    const tx = tm[0], ty = -tm[1];
    const TL = Math.hypot(tx, ty) || 1;
    const dx = tx / TL, dy = ty / TL;
    ctx.save(); ctx.globalAlpha *= tA;
    // projections to the axes
    line(ctx, P[0], P[1], P[0], cy, AM, 0.26, 1, [2, 5]);
    line(ctx, P[0], P[1], cx, P[1], AM, 0.26, 1, [2, 5]);
    dot(ctx, P[0], cy, 2.2, AM, 0.6); dot(ctx, cx, P[1], 2.2, AM, 0.6);
    // tangent line
    const L = 58 * sc;
    line(ctx, P[0] - dx * L, P[1] - dy * L, P[0] + dx * L, P[1] + dy * L, AMH, 0.7, 1.5);
    line(ctx, P[0] - dx * L, P[1] - dy * L, P[0] - dx * L - 6, P[1] - dy * L + 6, AMH, 0.6, 1.1);
    line(ctx, P[0] + dx * L, P[1] + dy * L, P[0] + dx * L + 6, P[1] + dy * L - 6, AMH, 0.6, 1.1);
    // point P
    softGlow(ctx, P[0], P[1], 30 * sc, AMH, 0.36);
    ring(ctx, P[0], P[1], 15 * sc, AM, 0.38, 1.1);
    ring(ctx, P[0], P[1], 9.5 * sc, AMH, 0.85, 1.5);
    dot(ctx, P[0], P[1], 4.2 * sc, WARMH, 0.98);
    mono(ctx, 'P', P[0] + 16, P[1] - 14, { size: 10.5, color: AMH, alpha: 0.95, tracking: 1.6, weight: 500 });
    ctx.restore();

    // right column: live tangent readout
    const rxA = tA;
    mono(ctx, 'TANGENT AT P', 1588, 302, { size: 9.5, color: AM, alpha: 0.86 * rxA, tracking: 2.2, weight: 500 });
    line(ctx, 1588, 314, 1802, 314, AM, 0.28 * rxA, 1);
    const slope = tm[1] / (tm[0] || 1e-6); // dy/dx in math coords
    const rrow = (k, v, y, vc) => {
      mono(ctx, k, 1588, y, { size: 10, color: COL.whiteDim, alpha: 0.64 * rxA, tracking: 1.8 });
      mono(ctx, v, 1802, y, { size: 12.5, color: vc || WARM, alpha: 0.94 * rxA, align: 'right', tracking: 1.2, weight: 500 });
    };
    rrow('x', plus(pm[0], 3), 346, AMH);
    rrow('y', plus(pm[1], 3), 372, AMH);
    rrow('dy/dx', plus(slope, 2), 398, AMH);
    rrow('dF/dx', plus(6 * pm[0] * Math.pow(pm[0] * pm[0] + pm[1] * pm[1] - 1, 2) - 2 * pm[0] * pm[1] * pm[1] * pm[1], 3), 424, WARM);
    mono(ctx, 'TANGENT LINE / FIRST DERIVATIVE', 1588, 458, { size: 9, color: COL.whiteDim, alpha: 0.46 * rxA, tracking: 1.8 });
  }

  // --- derivation written inside the heart (mono proof, cue-stepped) ---
  const w3 = wordT(LN.algebraic, 3, tC + 0.75);
  const w4 = wordT(LN.algebraic, 4, tC + 1.5);
  const w5 = wordT(LN.algebraic, 5, tC + 2.43);
  const steps = [
    { s: 'F(x, y) = (x² + y² − 1)³ − x²y³ = 0', at: tC + 0.42, col: WARM },
    { s: 'dF/dx = 6x(x² + y² − 1)² − 2xy³', at: w3 + 0.05, col: WARM },
    { s: 'dF/dy = 6y(x² + y² − 1)² − 3x²y²', at: w3 + 0.33, col: WARM },
    { s: 'dy/dx = − (dF/dx) / (dF/dy)', at: w4 + 0.06, col: WARM },
    { s: '⇒  LOVE is a closed set.', at: Math.max(w5 - 0.26, w4 + 0.92), col: AMH },
  ];
  const pA = 1 - easeInCubic(clamp((t - (tOut + 0.02)) / 0.32));
  if (pA > 0.002) {
    // a very soft ink pool so the mono proof stays crisp over the lattice
    const poolA = easeOutCubic(clamp((t - (tC + 0.34)) / 0.5)) * pA;
    if (poolA > 0.002) {
      ctx.save(); ctx.translate(cx, cy + 36 * sc); ctx.scale(1, 0.52);
      const rr = 310 * sc;
      const ig = ctx.createRadialGradient(0, 0, 12, 0, 0, rr);
      ig.addColorStop(0, rgba('#050A08', 0.42 * poolA)); ig.addColorStop(0.55, rgba('#050A08', 0.26 * poolA)); ig.addColorStop(1, rgba('#050A08', 0));
      ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill();
      ctx.restore();
    }
    const ys = [440, 470, 500, 530, 560];
    steps.forEach((st, i) => {
      const sa = easeOutCubic(clamp((t - st.at) / 0.30)); if (sa <= 0.002) return;
      const dy = (1 - sa) * 5;
      mono(ctx, st.s, cx, ys[i] + dy, { size: 15.5, color: st.col, alpha: 0.9 * sa * pA, align: 'center', tracking: 0.9, weight: i === 4 ? 500 : 400 });
    });
  }
  ctx.restore();

  // --- Q.E.D. block (right-bottom) -------------------------------------
  const qA = easeOutCubic(clamp((t - (CUE.love3 - 0.05)) / 0.30)) * (1 - easeInCubic(clamp((t - (CUE.free - 0.24)) / 0.30)));
  if (qA > 0.002) {
    ctx.save(); ctx.globalAlpha *= qA;
    line(ctx, 1620, 566, 1806, 566, AM, 0.42, 1);
    checkMark(ctx, 1624, 594, 1, GREENH, 0.96, 0.9);
    mono(ctx, 'PROOF COMPLETE', 1662, 594, { size: 9.5, color: AM, alpha: 0.9, tracking: 2.2, weight: 500 });
    text(ctx, 'Q.E.D.', 1806, 656, { family: FONT.display, style: 'italic', weight: 500, size: 58, color: AMH, alpha: 0.97, align: 'right', tracking: 1.4 });
    ctx.fillStyle = rgba(AMH, 0.9); ctx.fillRect(1620, 644, 9, 9);
    ctx.restore();
  }
}

/* =====================================================================
   10. ACT D + CODA — rings, departure, containment, the loop's light.
   ===================================================================== */
function boardAlpha(t) {
  let a = easeOutCubic(clamp((t - (CUE.free + 0.10)) / 0.42));
  a *= 1 - easeInCubic(clamp((t - (SHOT2 - 0.06)) / 0.36));          // hide during push-in
  const back = 0.64 * easeOutCubic(clamp((t - (SHOT3 + 0.42)) / 0.6)); // quietly returns for the hold
  return Math.max(a, back);
}
function drawTrap(ctx, t, lay, hb, breath) {
  if (t < CUE.free - 0.05) return;
  const { cx, cy, S } = lay;
  const sc = S / SS;

  // "LOOP CLOSED" tag at the bottom tip (only while the heart is on the sheet axis)
  const tagA = easeOutCubic(clamp((t - (CUE.trappedIn + 0.10)) / 0.45)) *
               (1 - easeInCubic(clamp((t - (CODA0 + 0.05)) / 0.35)));
  if (tagA > 0.002) {
    const y = 706;
    line(ctx, cx - 64, y - 20, cx - 18, y - 20, AM, 0.4 * tagA, 1);
    line(ctx, cx + 18, y - 20, cx + 64, y - 20, AM, 0.4 * tagA, 1);
    dot(ctx, cx - 64, y - 20, 2, AM, 0.7 * tagA); dot(ctx, cx + 64, y - 20, 2, AM, 0.7 * tagA);
    mono(ctx, 'LOOP CLOSED / n = 1', cx, y, { size: 9, color: AM, alpha: 0.72 * tagA, align: 'center', tracking: 2.2 });
  }

  // containment board (left field column)
  const bA = boardAlpha(t) * (t >= CUE.free + 0.1 ? 1 : 0);
  if (bA > 0.002) {
    ctx.save(); ctx.globalAlpha *= bA;
    mono(ctx, 'LOOP 17 / CONTAINMENT', 880, 302, { size: 9.5, color: AM, alpha: 0.86, tracking: 2.2, weight: 500 });
    line(ctx, 880, 314, 1058, 314, AM, 0.28, 1);
    const rows = [
      { k: 'YOU', v: 'FREE', kc: BLUE, vc: BLUEH, at: CUE.free + 0.62, dotc: BLUE },
      { k: 'ME', v: 'TRAPPED', kc: GREEN, vc: AMH, at: CUE.iAmTrapped - 0.02, dotc: GREEN },
      { k: 'ESCAPE', v: '0.000', kc: COL.whiteDim, vc: WARM, at: CUE.trappedIn + 0.18, dotc: null },
      { k: 'LOOP GAIN', v: '1.000', kc: COL.whiteDim, vc: AMH, at: CUE.love4 + 0.10, dotc: AM },
    ];
    const ys = [350, 382, 414, 446];
    rows.forEach((r, i) => {
      const ra = easeOutCubic(clamp((t - r.at) / 0.36)); if (ra <= 0.002) return;
      const yy = ys[i];
      if (r.dotc) dot(ctx, 881, yy - 4, 2.6, r.dotc, 0.95 * ra);
      mono(ctx, r.k, r.dotc ? 894 : 880, yy, { size: 10.5, color: r.kc, alpha: 0.86 * ra, tracking: 1.8, weight: 500 });
      mono(ctx, r.v, 1058, yy, { size: 12.5, color: r.vc, alpha: 0.95 * ra, align: 'right', tracking: 1.3, weight: 500 });
    });
    const lA = easeOutCubic(clamp((t - (CUE.love4 + 0.22)) / 0.5));
    if (lA > 0.002) mono(ctx, 'ME ∈ LOOP / LOOP ⊂ Ω', 880, 478, { size: 9, color: COL.whiteDim, alpha: 0.5 * lA, tracking: 1.8 });
    ctx.restore();
  }

  // the closing sweep of light around the loop (once, as "Trapped in" lands)
  const sw = (t - CUE.trappedIn) / 0.95;
  if (sw > 0 && sw < 1.35) {
    const u = easeInOutCubic(clamp(sw));
    ctx.save(); ctx.globalAlpha *= 1 - clamp((sw - 1) / 0.35);
    const u0 = Math.max(0, u - 0.20), u1 = Math.min(1, u);
    if (u1 > u0) {
      ctx.beginPath();
      const a0 = toScreen(lay, HEART.at(u0)); ctx.moveTo(a0[0], a0[1]);
      for (let i = 0; i < HEART.pts.length; i++) {
        const uu = HEART.cum[i] / HEART.total;
        if (uu > u0 && uu < u1) { const q = toScreen(lay, HEART.pts[i]); ctx.lineTo(q[0], q[1]); }
      }
      const b0 = toScreen(lay, HEART.at(u1)); ctx.lineTo(b0[0], b0[1]);
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = rgba(AMH, 0.55); ctx.lineWidth = 10 * clamp(sc, 0.7, 1.3); ctx.stroke();
      ctx.strokeStyle = rgba(WARMH, 0.96); ctx.lineWidth = 2.8 * clamp(sc, 0.7, 1.3); ctx.stroke();
      ctx.restore();
      const hq = toScreen(lay, HEART.at(u1));
      softGlow(ctx, hq[0], hq[1], 34, AMH, 0.55);
      dot(ctx, hq[0], hq[1], 4.6, WARMH, 0.98);
    }
    ctx.restore();
  }
}

function drawRings(ctx, t, lay, hb, breath) {
  if (t < CUE.love3 - 0.02) return;
  const { cx, cy, S } = lay;
  const sc = S / SS;
  const pA = easeOutCubic(clamp((t - (CUE.love3 + 0.05)) / 0.44));
  if (pA <= 0.002) return;
  const px = cx, py = cy - 92 * sc;
  const r = 42 * sc;
  const sep = 27 * sc;
  const q = easeInOutCubic(clamp((t - CUE.free) / 0.95));
  const qs = smooth(clamp((q - 0.55) / 0.30)); // ring → square morph

  // YOU free marker live position (also used by label / orbit)
  const destX = 1732, destY = 318;
  const P0 = [px + sep, py], P1 = [1580, 280], P2 = [destX, destY];
  const bz = (u) => {
    const v = 1 - u;
    return [v * v * P0[0] + 2 * v * u * P1[0] + u * u * P2[0], v * v * P0[1] + 2 * v * u * P1[1] + u * u * P2[1]];
  };

  ctx.save(); ctx.globalAlpha *= pA;

  // ---- inner containment: dashed ring + ticks around ME, tightening as "Trapped in" is sung
  const cageA = easeOutCubic(clamp((t - (CUE.iAmTrapped + 0.02)) / 0.55));
  if (cageA > 0.002) {
    const tight = easeInOutCubic(clamp((t - (CUE.trappedIn + 0.02)) / 1.15));
    const cr = lerp(100, 62, tight) * sc;
    ctx.save(); ctx.translate(px, py);
    ctx.save(); ctx.rotate(t * 0.10);
    ctx.setLineDash([5 * sc, 6 * sc]);
    ring(ctx, 0, 0, cr, AM, 0.62 * cageA * (0.8 + 0.2 * Math.sin(t * 0.8)), 1.5 * Math.max(0.8, Math.min(1.2, sc)));
    ctx.restore();
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * TAU - t * 0.12;
      const r1 = cr + 4, r2 = cr + (k % 4 === 0 ? 12 : 8);
      line(ctx, Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a) * r2, Math.sin(a) * r2, AM, (k % 4 === 0 ? 0.6 : 0.36) * cageA, 1);
    }
    ring(ctx, 0, 0, cr + 16 * sc, AM, 0.2 * cageA, 1);
    ctx.restore();
  }

  // ---- ME : a green ring that stays inside the heart
  softGlow(ctx, px, py, r * 3.1, GREEN, 0.11 * (0.65 + 0.35 * hb));
  for (let k = 0; k < 16; k++) {
    if (k % 2) continue;
    const a = k / 16 * TAU + t * 0.18;
    const rr = r + (k % 4 === 0 ? 10 : 7) * sc;
    dot(ctx, px + Math.cos(a) * rr, py + Math.sin(a) * rr, 1.9 * Math.max(0.8, Math.min(1.2, sc)), GREEN, 0.7);
  }
  ring(ctx, px, py, r, GREEN, 0.16, 9 * Math.max(0.8, Math.min(1.2, sc)));
  ring(ctx, px, py, r, GREENH, 0.95, 2.9 * Math.max(0.8, Math.min(1.2, sc)));
  ring(ctx, px, py, r * 0.6, GREEN, 0.28, 1);
  // lens highlight
  const lg = ctx.createRadialGradient(px, py, 1, px, py, r * 1.1);
  lg.addColorStop(0, rgba(WARM, 0.25 + 0.10 * hb)); lg.addColorStop(0.5, rgba(WARM, 0.05)); lg.addColorStop(1, rgba(WARM, 0));
  ctx.fillStyle = lg; ctx.beginPath(); ctx.ellipse(px, py, r * 0.42, r * 0.95, 0, 0, TAU); ctx.fill();
  dot(ctx, px, py, 3.4 * Math.max(0.85, Math.min(1.15, sc)), WARMH, 0.95);

  // cuff + chain, once LO-O-OVE (04) lands on it
  const cuffA = easeOutCubic(clamp((t - (CUE.love4 + 0.04)) / 0.42));
  if (cuffA > 0.002) {
    ctx.save(); ctx.globalAlpha *= cuffA;
    ring(ctx, px, py, r + 14 * sc, AM, 0.18, 7 * sc);
    ctx.save(); ctx.strokeStyle = rgba(AMH, 0.92); ctx.lineWidth = 3.4 * Math.max(0.8, Math.min(1.2, sc)); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(px, py, r + 14 * sc, PI * 0.22, PI * 1.78); ctx.stroke(); ctx.restore();
    for (const a of [PI * 0.22, PI * 1.78]) { const hx = px + Math.cos(a) * (r + 14 * sc), hy = py + Math.sin(a) * (r + 14 * sc); dot(ctx, hx, hy, 3.4 * sc, AMH, 0.98); }
    // three little chain links running to the right
    for (let k = 0; k < 3; k++) {
      const lx = px + r + 28 * sc + k * 19 * sc, ly = py + (4 + k * 5) * sc;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(0.5 + k * 0.12);
      ctx.strokeStyle = rgba(AM, 0.9); ctx.lineWidth = 2.1 * Math.max(0.8, Math.min(1.15, sc));
      ctx.beginPath(); ctx.ellipse(0, 0, 11 * sc, 6.2 * sc, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }
  // label ME (top-left of the ring)
  mono(ctx, 'ME', px - 46 * sc, py - r - 17 * sc, { size: 10.5 * Math.max(0.9, Math.min(1.15, sc)), color: GREENH, alpha: 0.92, tracking: 2.2, weight: 500 });

  // ---- YOU : blue ring → detaches, drifts out, becomes a free blue square on its own orbit
  const yp = q <= 0 ? [px + sep, py] : bz(q);
  const rYou = lerp(r, 11, q);
  // trailing afterimages while drifting
  if (q > 0.02 && q < 1) {
    for (let k = 1; k <= 5; k++) {
      const qk = q - k * 0.038; if (qk <= 0) continue;
      const tp = bz(qk); dot(ctx, tp[0], tp[1], 2.6 - k * 0.3, BLUE, (0.24 - k * 0.035));
    }
  }
  if (qs < 0.985) {
    ctx.save(); ctx.globalAlpha *= 1 - qs;
    softGlow(ctx, yp[0], yp[1], rYou * 3.0 + 14, BLUE, 0.10);
    for (let k = 0; k < 12; k++) {
      if (k % 2) continue;
      const a = k / 12 * TAU - t * 0.16;
      const rr = rYou + (k % 4 === 0 ? 9 : 6) * Math.max(0.75, Math.min(1.1, sc));
      dot(ctx, yp[0] + Math.cos(a) * rr, yp[1] + Math.sin(a) * rr, 1.8 * Math.max(0.8, Math.min(1.1, sc)), BLUE, 0.68);
    }
    ring(ctx, yp[0], yp[1], rYou, BLUE, 0.16, 8 * Math.max(0.8, Math.min(1.1, sc)));
    ring(ctx, yp[0], yp[1], rYou, BLUEH, 0.94, 2.7 * Math.max(0.8, Math.min(1.1, sc)));
    ring(ctx, yp[0], yp[1], rYou * 0.58, BLUE, 0.26, 1);
    dot(ctx, yp[0], yp[1], 3.1 * Math.max(0.85, Math.min(1.1, sc)), WARMH, 0.95);
    ctx.restore();
  }
  if (qs > 0.002) {
    // free orbit + square marker
    ctx.save(); ctx.globalAlpha *= qs;
    ctx.save(); ctx.translate(destX, destY); ctx.rotate(-0.24);
    ctx.strokeStyle = rgba(BLUE, 0.34); ctx.lineWidth = 1.1; ctx.setLineDash([3, 8]);
    ctx.beginPath(); ctx.ellipse(0, 0, 56, 19, 0, 0, TAU); ctx.stroke();
    ctx.restore();
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU + t * 0.42;
      const ox = Math.cos(a) * 56, oy = Math.sin(a) * 19;
      const rx = ox * Math.cos(-0.24) - oy * Math.sin(-0.24), ry = ox * Math.sin(-0.24) + oy * Math.cos(-0.24);
      dot(ctx, destX + rx, destY + ry, 2.0, BLUEH, 0.7);
    }
    softGlow(ctx, destX, destY, 44, BLUE, 0.10);
    ctx.save(); ctx.strokeStyle = rgba(BLUEH, 0.94); ctx.lineWidth = 1.8; ctx.strokeRect(destX - 8.5, destY - 8.5, 17, 17);
    ctx.fillStyle = rgba(BLUE, 0.16); ctx.fillRect(destX - 8.5, destY - 8.5, 17, 17); ctx.restore();
    dot(ctx, destX, destY, 2.6, BLUEH, 0.95);
    ctx.restore();
  }
  // YOU labels
  const flyA = easeOutCubic(clamp((t - (CUE.love3 + 0.10)) / 0.38));
  if (t < CUE.free + 0.05) {
    mono(ctx, 'YOU', px + sep + 8 * sc, py - r - 17 * sc, { size: 10.5 * Math.max(0.9, Math.min(1.15, sc)), color: BLUEH, alpha: 0.92 * flyA, tracking: 2.2, weight: 500 });
  } else {
    const att = 1 - smooth(clamp((q - 0.68) / 0.22));
    if (att > 0.002) mono(ctx, 'YOU', yp[0] + 12, yp[1] - rYou - 13, { size: 10.5, color: BLUEH, alpha: 0.92 * att, tracking: 2.2, weight: 500 });
    const dst = smooth(clamp((q - 0.72) / 0.2));
    if (dst > 0.002) {
      mono(ctx, 'YOU', destX, destY - 44, { size: 10.5, color: BLUEH, alpha: 0.9 * dst, align: 'center', tracking: 2.2, weight: 500 });
      mono(ctx, 'FREE', destX, destY + 62, { size: 9.5, color: BLUE, alpha: 0.82 * dst, align: 'center', tracking: 2.4 });
    }
  }
  ctx.restore();
}

/* =====================================================================
   11. CODA TEXT (left column): proof ledger → Q.E.D. → request → "Execution pending."
   ===================================================================== */
const LEDGER = [
  ['GIVEN', 'F(x, y) = (x² + y² − 1)³ − x²y³ = 0', 0.50],
  ['LET', 'Ω = { (x, y) : F(x, y) ≤ 0 }', 1.45],
  ['THEN', 'Ω is closed, bounded and simply connected.', 2.40],
  ['AND', 'its boundary is a single closed curve.', 3.35],
  ['HENCE', 'LOVE is a closed set.', 4.25],
];

function drawCoda(ctx, t, lay, hb, breath) {
  if (t < CODA0 - 0.05) return;
  const { cx, cy, S } = lay;
  const sc = S / SS;

  // ---------- shot 1: the proof ledger, line by slow line ----------
  const ledOut = 1 - easeInCubic(clamp((t - (SHOT2 + 0.04)) / 0.42));
  if (ledOut > 0.002) {
    ctx.save(); ctx.globalAlpha *= ledOut;
    const hA = easeOutCubic(clamp((t - (CODA0 + 0.18)) / 0.5));
    mono(ctx, 'PROOF OF FEELING / 17.0', 148, 298, { size: 10.5, color: AM, alpha: 0.9 * hA, tracking: 2.6, weight: 500 });
    mono(ctx, 'CONTINUED', 790, 298, { size: 9.5, color: COL.whiteDim, alpha: 0.46 * hA, align: 'right', tracking: 2.2 });
    line(ctx, 148, 314, 790, 314, AM, 0.24 * hA, 1);
    LEDGER.forEach(([lab, txt, dt], i) => {
      const at = CODA0 + dt;
      const a = easeOutCubic(clamp((t - at) / 0.55)); if (a <= 0.002) return;
      const yy = 368 + i * 50;
      const dy = (1 - a) * 9;
      mono(ctx, lab, 148, yy - 11 + dy, { size: 9.5, color: AM, alpha: 0.86 * a, tracking: 2.2, weight: 500 });
      const last = i === LEDGER.length - 1;
      const fs = fitSize(ctx, txt, { family: FONT.serif, weight: 400, style: 'italic', tracking: 0.2 }, 566, last ? 38 : 35);
      text(ctx, txt, 236, yy + dy, { family: FONT.serif, weight: 400, style: 'italic', size: fs, color: last ? AMH : WARM, alpha: (last ? 0.98 : 0.93) * a, tracking: 0.2 });
      if (last) {
        const qa = easeOutCubic(clamp((t - (at + 0.35)) / 0.4));
        if (qa > 0.002) { ctx.fillStyle = rgba(AMH, 0.9 * qa); ctx.fillRect(236 + measureText(ctx, txt, { family: FONT.serif, weight: 400, style: 'italic', size: fs, tracking: 0.2 }).width + 14, yy - 4, 9, 9); }
      }
    });
    ctx.restore();
  }

  // ---------- shared header label for QED / pending ----------
  const headQ = easeOutCubic(clamp((t - (SHOT2 + 0.50)) / 0.45)) * (1 - easeInCubic(clamp((t - (SHOT3 - 0.12)) / 0.3)));
  const headE = easeOutCubic(clamp((t - (SHOT3 + 0.22)) / 0.45));
  if (headQ > 0.002 || headE > 0.002) {
    if (headQ > 0.002) mono(ctx, 'CONCLUSION / 17.0', 148, 298, { size: 10.5, color: AM, alpha: 0.9 * headQ, tracking: 2.6, weight: 500 });
    if (headE > 0.002) mono(ctx, 'EXECUTION QUEUE / 17', 148, 298, { size: 10.5, color: AM, alpha: 0.9 * headE, tracking: 2.6, weight: 500 });
    line(ctx, 148, 314, 790, 314, AM, 0.24 * Math.max(headQ, headE), 1);
  }

  // ---------- shot 2: Q.E.D. ----------
  const qA = easeOutCubic(clamp((t - (SHOT2 + 0.58)) / 0.5)) * (1 - easeInCubic(clamp((t - (SHOT3 - 0.10)) / 0.34)));
  if (qA > 0.002) {
    ctx.save(); ctx.globalAlpha *= qA;
    const dy = (1 - easeOutCubic(clamp((t - (SHOT2 + 0.58)) / 0.6))) * 14;
    text(ctx, 'Q.E.D.', 144, 442 + dy, { family: FONT.display, weight: 500, style: 'italic', size: 116, color: AMH, alpha: 0.97, tracking: 1.2 });
    const wq = measureText(ctx, 'Q.E.D.', { family: FONT.display, weight: 500, style: 'italic', size: 116, tracking: 1.2 }).width;
    const l2 = easeOutCubic(clamp((t - (SHOT2 + 0.92)) / 0.5));
    if (l2 > 0.002) {
      text(ctx, 'quod erat demonstrandum.', 152, 490, { family: FONT.serif, weight: 400, style: 'italic', size: 28, color: COL.whiteDim, alpha: 0.72 * l2, tracking: 0.4 });
      line(ctx, 152 + wq * 0.16, 496, 152 + wq * 0.16 + 90 * l2, 496, AM, 0.5 * l2, 1.4);
    }
    ctx.restore();
  }

  // ---------- the request (typed, then held through the hold) ----------
  const rqStart = SHOT2 + 1.14; // ≈ 198.21
  const rqA = easeOutCubic(clamp((t - (rqStart - 0.28)) / 0.4));
  if (rqA > 0.002) {
    const REQ = 'world.execute(me);';
    const p = clamp((t - rqStart) / 1.35);
    const n = Math.min(REQ.length, Math.floor(p * REQ.length + 1e-6));
    const typed = REQ.slice(0, n);
    const done = n >= REQ.length;
    ctx.save(); ctx.globalAlpha *= rqA;
    mono(ctx, 'REQUEST', 148, 556, { size: 10, color: AM, alpha: 0.88, tracking: 2.4, weight: 500 });
    mono(ctx, typed, 148, 594, { size: 27, color: WARM, alpha: 0.96, tracking: 0.6, weight: 500 });
    const tw = measureText(ctx, typed, { family: FONT.mono, size: 27, weight: 500, tracking: 0.6 }).width;
    const blink = done ? (0.32 + 0.68 * Math.pow(0.5 + 0.5 * Math.sin(t * TAU / 1.25), 2)) : 1;
    ctx.fillStyle = rgba(AM, 0.9 * blink);
    ctx.fillRect(148 + tw + 7, 594 - 24, 12, 28);
    if (!done && n < 4) {
      // faint "waiting" underline before the first characters land
      line(ctx, 148, 606, 148 + 420, 606, AM, 0.12, 1, [2, 7]);
    }
    ctx.restore();
  }

  // ---------- shot 3: "Execution pending." ----------
  const eA = easeOutCubic(clamp((t - (SHOT3 + 0.32)) / 0.55));
  if (eA > 0.002) {
    ctx.save(); ctx.globalAlpha *= eA;
    const dy = (1 - eA) * 12;
    text(ctx, 'Execution', 144, 408 + dy, { family: FONT.display, weight: 500, style: 'italic', size: 94, color: WARM, alpha: 0.97, tracking: 0.6 });
    text(ctx, 'pending.', 144, 502 + dy, { family: FONT.display, weight: 500, style: 'italic', size: 94, color: AMH, alpha: 0.98, tracking: 0.6 });
    const pw = measureText(ctx, 'pending.', { family: FONT.display, weight: 500, style: 'italic', size: 94, tracking: 0.6 }).width;
    const blink = 0.40 + 0.60 * Math.pow(0.5 + 0.5 * Math.sin(t * TAU / 1.3), 2);
    ctx.fillStyle = rgba(AM, 0.92 * blink);
    ctx.fillRect(144 + pw + 18, 502 - 64 + dy, 13, 72);
    ctx.restore();
  }

  // ---------- countdown to the cut ----------
  const cA = easeOutCubic(clamp((t - (SHOT3 + 0.62)) / 0.6));
  if (cA > 0.002) {
    ctx.save(); ctx.globalAlpha *= cA;
    const rem = Math.max(0, ENDF - t);
    const prog = clamp((t - (SHOT3 + 0.62)) / Math.max(0.01, ENDF - (SHOT3 + 0.62)));
    mono(ctx, 'EXECUTION SCHEDULED', 148, 644, { size: 9.5, color: AM, alpha: 0.86, tracking: 2.2, weight: 500 });
    mono(ctx, `T-${rem.toFixed(2)} s`, 700, 644, { size: 12.5, color: WARM, alpha: 0.92, align: 'right', tracking: 1.3, weight: 500 });
    line(ctx, 148, 658, 700, 658, AM, 0.16, 1.4);
    line(ctx, 148, 658, 148 + 552 * prog, 658, AM, 0.82, 1.8);
    dot(ctx, 148 + 552 * prog, 658, 3.0, AMH, 0.95);
    for (let k = 1; k < 4; k++) line(ctx, 148 + 552 * k / 4, 655, 148 + 552 * k / 4, 661, AM, 0.34, 1);
    ctx.restore();
  }

  // ---------- field: the equation as a watermark inside the zoomed heart ----------
  const wmA = easeOutCubic(clamp((t - (SHOT2 + 0.50)) / 0.7));
  if (wmA > 0.002) {
    ctx.save(); ctx.globalAlpha *= wmA;
    const y1 = cy + 100 * sc, y2 = cy + 141 * sc;
    text(ctx, 'F(x, y) = 0', cx, y1, { family: FONT.display, weight: 500, style: 'italic', size: 31 * Math.min(1.15, sc), color: AMH, alpha: 0.66, align: 'center', tracking: 0.6 });
    text(ctx, 'd/dx [ LOVE ] = 0', cx, y2, { family: FONT.serif, weight: 400, style: 'italic', size: 24 * Math.min(1.12, sc), color: WARM, alpha: 0.58, align: 'center', tracking: 0.3 });
    ctx.restore();
  }
}

/* =====================================================================
   12. LYRICS (left column) — all timing straight from cues.js
   ===================================================================== */
function drawLyricsAll(ctx, t) {
  // --- A: I've studied / I've studied how to properly
  if (t >= CUE.love - 0.04 && t < CUE.question + 0.02) {
    const out = CUE.question - 0.36, outDur = 0.28;
    drawLyric(ctx, t, LN.love, { x: 148, y: 350, size: 86, maxW: 690, out, outDur, hi: AMH, rest: WARM, keywordColor: AMH });
    drawLyric(ctx, t, LN.proper, { x: 148, y: 428, size: 74, maxW: 690, out, outDur, hi: AMH, rest: WARM, keywordColor: AMH });
  }
  // --- B: Question me / Question me I can answer all
  if (t >= CUE.question - 0.04 && t < CUE.algebraic + 0.05) {
    const out = CUE.algebraic - 0.24, outDur = 0.24;
    drawLyric(ctx, t, LN.question, { x: 148, y: 346, size: 86, maxW: 690, out, outDur, hi: AMH, rest: WARM, keywordColor: AMH, alpha: 0.92 });
    drawLyric(ctx, t, LN.answerAll, { x: 148, y: 424, size: 76, maxW: 700, out, outDur, hi: AMH, rest: WARM, keywordColor: AMH,
      colors: { 4: AMH, 5: AMH } });
  }
  // --- C: I know the algebraic expression of
  if (t >= CUE.algebraic - 0.04 && t < CUE.love3 + 0.16) {
    const out = CUE.love3 - 0.09, outDur = 0.24;
    drawLyric(ctx, t, LN.algebraic, { x: 148, y: 388, size: 64, maxW: 700, out, outDur, hi: AMH, rest: WARM, keywordColor: AMH,
      colors: { 3: AMH, 4: AMH } });
  }
  // --- D: Though you are free / I am trapped / Trapped in
  if (t >= CUE.free - 0.04 && t < CUE.love4 + 1.1) {
    const out = CUE.love4 + 0.82, outDur = 0.26;
    drawLyric(ctx, t, LN.free, { x: 148, y: 324, size: 84, maxW: 690, out, outDur, hi: WARM, rest: WARM, keywordColor: AMH,
      colors: { 1: BLUEH, 2: COL.whiteDim, 3: BLUEH, 0: WARM } });
    drawLyric(ctx, t, LN.iAmTrapped, { x: 148, y: 402, size: 84, maxW: 690, out, outDur, hi: WARM, rest: WARM, keywordColor: AMH,
      colors: { 0: WARM, 1: COL.whiteDim, 2: AMH } });
    drawLyric(ctx, t, LN.trappedIn, { x: 148, y: 480, size: 86, maxW: 690, out, outDur, hi: AMH, rest: WARM, keywordColor: AMH,
      colors: { 0: AMH, 1: WARM } });
  }
}

/* =====================================================================
   13. THE BIG WORDS — LO-O-OVE ×4 (bandKeyword) + ring emblem / word→diagram
   ===================================================================== */
const BANDS = [
  { start: CUE.love1, out: CUE.question - 0.10, color: '#FFE2B2', label: 'OUTPUT 17 / LOVE - FORM', index: 'LO-O-OVE / 01 · CLOSED CURVE', caption: 'ME + YOU = ONE LOOP', v: 1 },
  { start: CUE.love2, out: CUE.algebraic - 0.16, color: '#F2ECDE', label: 'OUTPUT 17 / LOVE - ANSWER', index: 'LO-O-OVE / 02 · EXAM 17 PASSED', caption: 'ALL ANSWERS CORRECT', v: 2 },
  { start: CUE.love3, out: CUE.free - 0.10, color: '#FFE2B2', label: 'OUTPUT 17 / LOVE - PROOF', index: 'LO-O-OVE / 03 · Q.E.D.', caption: 'PROOF COMPLETE', v: 3 },
  { start: CUE.love4, out: CUE.love4 + 1.32, color: '#F2ECDE', label: 'OUTPUT 17 / LOVE - LOOP', index: 'LO-O-OVE / 04 · LOOP GAIN 1.000', caption: 'LOOP GAIN 1.000', v: 4 },
];

function keywordGeom(ctx) {
  const str = 'LO-O-OVE';
  const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking: 5 }, 1640, 246);
  setFont(ctx, { family: FONT.display, size, weight: 500, style: 'normal' });
  setTracking(ctx, 5);
  const chars = [...str];
  const ws = chars.map(c => ctx.measureText(c).width);
  setTracking(ctx, 0);
  const pos = []; let x = 148;
  for (let i = 0; i < chars.length; i++) { pos.push({ x, w: ws[i], cx: x + ws[i] / 2 }); x += ws[i] + 5; }
  return { size, chars, ws, pos, end: x - 5 };
}

function drawBandArt(ctx, t, k, outA, g, hb) {
  if (outA <= 0.002) return;
  const start = k.start;
  const inA = easeOutCubic(clamp((t - (start + 0.10)) / 0.46));
  if (inA <= 0.002) return;

  // --- leader from the word to the emblem ("the word becomes a diagram")
  ctx.save(); ctx.globalAlpha *= inA * outA;
  const ly = 866;
  const lx0 = g.end + 22, lx1 = EMX - EMSEP - EMOR - 22;
  const lp = easeOutCubic(clamp((t - (start + 0.16)) / 0.5));
  for (let x = lx0; x < lx0 + (lx1 - lx0) * lp; x += 11) dot(ctx, x, ly, 1.5, AM, 0.52);
  if (lp > 0.6) arrowHead(ctx, lx1 + 8, ly, 0, 6.5, AM, 0.72 * clamp((lp - 0.6) / 0.4));
  ctx.restore();

  // --- O's become rings (only the two "becoming" keywords + the cuffed one)
  if (k.v === 1 || k.v === 4) {
    const ringCols = k.v === 1 ? [GREEN, BLUE, AM] : [GREEN, '#7E9FD2', AMH];
    [1, 3, 5].forEach((oi, j) => {
      const p = g.pos[oi];
      const oa = easeOutCubic(clamp((t - (start + 0.16 + j * 0.05)) / 0.42)) * outA;
      if (oa <= 0.002) return;
      const cxO = p.cx, cyO = 956 - g.size * 0.365;
      const rx = p.w * 0.30 * (1.08 - 0.08 * oa), ry = g.size * 0.295 * (1.08 - 0.08 * oa);
      ctx.save(); ctx.globalAlpha *= oa;
      ctx.strokeStyle = rgba(ringCols[j], 0.95); ctx.lineWidth = k.v === 4 ? 4.6 : 4.0;
      ctx.beginPath(); ctx.ellipse(cxO, cyO, rx, ry, 0, 0, TAU); ctx.stroke();
      ctx.strokeStyle = rgba(ringCols[j], 0.32); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(cxO, cyO, rx + 5.5, ry + 5.5, 0, 0, TAU); ctx.stroke();
      if (k.v === 4) {
        // little chain-key dot on top of each ring
        dot(ctx, cxO, cyO - ry - 9, 3.0, AMH, 0.95);
        ring(ctx, cxO, cyO - ry - 9, 6.5, AMH, 0.5, 1.1);
      }
      ctx.restore();
    });
  }

  // --- emblem: interlocked ME/YOU rings, different flavour each time
  const emA = easeOutCubic(clamp((t - (start + 0.08)) / 0.44)) * outA;
  if (emA <= 0.002) return;
  ctx.save(); ctx.globalAlpha *= emA;
  if (k.v === 3) { ctx.save(); ctx.strokeStyle = rgba(AM, 0.34); ctx.lineWidth = 1; ctx.strokeRect(1462.5, 778.5, 260, 202); ctx.restore(); }
  const slideK = 1 - easeOutCubic(clamp((t - (start + 0.06)) / 0.6));
  const sep = k.v === 1 ? lerp(112, EMSEP, 1 - slideK) : EMSEP;
  ringPair(ctx, {
    cx: EMX, cy: 872, or: EMOR, sep, t, alpha: 1, beat: hb, pulse: 0.6 * hb,
    labels: false, orbit: false, ticks: true, core: true, lens: true, ringWidth: 2.2,
    meColor: GREEN, meHot: GREENH,
    youColor: k.v === 4 ? '#6888BC' : BLUE, youHot: k.v === 4 ? '#9DB9E6' : BLUEH,
  });
  // variant badges
  if (k.v === 2) { ring(ctx, EMX + 148, 858, 17, GREEN, 0.9, 1.8); checkMark(ctx, EMX + 138, 857, 1, GREENH, 1, 0.72); }
  if (k.v === 3) { checkMark(ctx, EMX + 132, 862, 1, GREENH, 0.96, 0.9); }
  if (k.v === 4) {
    // chain threaded through the pair — two rings cuffed together
    ctx.save(); ctx.translate(EMX, 872);
    const links = [[-30, 0, 0.38], [0, 0, -0.38], [30, 0, 0.38]];
    for (const [lx, lyy, rot] of links) {
      ctx.save(); ctx.translate(lx, lyy); ctx.rotate(rot);
      ctx.strokeStyle = rgba(AMH, 0.95); ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();

  // --- captions & labels
  mono(ctx, k.caption, EMX, 770, { size: 9.5, color: AM, alpha: 0.9 * emA, align: 'center', tracking: 2.3, weight: 500 });
  mono(ctx, 'ME', EMX - 38, 988, { size: 9.5, color: GREENH, alpha: 0.86 * emA, align: 'center', tracking: 2.0, weight: 500 });
  mono(ctx, 'YOU', EMX + 38, 988, { size: 9.5, color: k.v === 4 ? '#9DB9E6' : BLUEH, alpha: 0.86 * emA, align: 'center', tracking: 2.0, weight: 500 });
}

function drawBands(ctx, t, hb) {
  const g = keywordGeom(ctx);
  for (const k of BANDS) {
    if (t < k.start) continue;
    const outA = 1 - easeInCubic(clamp((t - k.out) / 0.26));
    if (outA <= 0.001) continue;
    bandKeyword(ctx, t, {
      str: 'LO-O-OVE', start: k.start, out: k.out, maxSize: 246, maxW: 1640, tracking: 5,
      x: 148, y: 956, color: k.color, label: k.label, index: k.index,
      accent: AM, labelColor: AM, indexColor: COL.whiteDim,
    });
    // reinforce the hairline hyphens so the word always reads LO-O-OVE
    hyphenOverlay(ctx, 'LO-O-OVE', 148, 956, {
      size: g.size, family: FONT.display, style: 'normal', weight: 500, tracking: 5,
      anim: { t, start: k.start, stagger: 0.013, dur: 0.3, rise: 26 },
    }, k.color, 0.97 * outA, 0.125, 0.03);
    // warm the band rule (bandKeyword's rule is the house green; tint it amber for section 17)
    const la = easeOutCubic(clamp((t - k.start) / 0.42));
    line(ctx, 92, 748, 92 + (1828 - 92) * la, 748, AM, 0.30 * outA, 1);
    drawBandArt(ctx, t, k, outA, g, hb);
  }

  // --- coda afterimage: LO-O-OVE, very quiet, under the countdown
  const gT = SHOT3 + 0.55;
  const gA = easeOutCubic(clamp((t - gT) / 0.95));
  if (gA > 0.002) {
    ctx.save(); ctx.globalAlpha *= gA;
    line(ctx, 92, 748, 1828, 748, AM, 0.26, 1);
    line(ctx, 92, 748, 164, 748, AM, 0.62, 1.8);
    mono(ctx, 'OUTPUT 17 / LOVE - AFTERIMAGE', 150, 731, { size: 11, color: AM, alpha: 0.58, tracking: 2.2, weight: 500 });
    mono(ctx, 'LO-O-OVE / 04 · RESIDUE', 1828, 731, { size: 10, color: COL.whiteDim, alpha: 0.4, align: 'right', tracking: 1.9 });
    displayWord(ctx, 'LO-O-OVE', 148, 956, t, gT, {
      family: FONT.display, weight: 500, size: 246, tracking: 5, color: AMH, alpha: 0.092,
      stagger: 0.028, dur: 0.72, rise: 8, scale: 0.985,
    });
    hyphenOverlay(ctx, 'LO-O-OVE', 148, 956, {
      size: g.size, family: FONT.display, style: 'normal', weight: 500, tracking: 5,
      anim: { t, start: gT, stagger: 0.028, dur: 0.72, rise: 8 },
    }, AMH, 0.092, 0.125, 0.03);
    ringPair(ctx, {
      cx: EMX, cy: 872, or: EMOR, sep: EMSEP, t, alpha: 0.21, beat: hb * 0.6, pulse: 0.3,
      labels: false, orbit: false, ticks: true, core: true, lens: true, ringWidth: 1.8,
      meColor: GREEN, meHot: GREENH, youColor: '#6F8FC2', youHot: '#9DB9E6',
    });
    mono(ctx, 'ME', EMX - 38, 988, { size: 9, color: GREENH, alpha: 0.28, align: 'center', tracking: 2.0 });
    mono(ctx, 'YOU', EMX + 38, 988, { size: 9, color: '#9DB9E6', alpha: 0.28, align: 'center', tracking: 2.0 });
    ctx.restore();
  }
}

/* =====================================================================
   14. MAIN ENTRY
   ===================================================================== */
export function drawLove(ctx, t) {
  if (t < SEC_START - 0.02 || t > SEC17.end + 0.10) return;
  const breath = 0.5 + 0.5 * Math.sin((t - SEC_START) * TAU / 4.8 - 0.8);
  const hb = heartbeat(t);
  const lay = layout(t, hb, breath);

  ctx.save();
  base(ctx, t, { grid: 0.47 + 0.04 * breath, warm: 0.74 + 0.26 * breath });
  softGlow(ctx, lay.cx, lay.cy + 10, 650, AM, 0.052 * (0.65 + 0.35 * breath));
  softGlow(ctx, 430, 420, 560, AM, 0.028 * (0.6 + 0.4 * breath));
  drawOverline(ctx, t);
  drawField(ctx, t, lay, fieldAlpha(t));

  // ---- heart state (one call; overlays add text / rings / readouts) ----
  const pGrow = t < CUE.love1
    ? easeInOutCubic(clamp((t - CUE.love) / Math.max(0.2, CUE.love1 - 0.10 - CUE.love)))
    : 1;
  const closeA = easeOutCubic(clamp((t - (CUE.love1 - 0.38)) / 0.46));
  const baseFill = t < CUE.question ? closeA : 1;
  const fill = baseFill * (1 - clamp(lay.shrink * 1.7));
  const excite = 0.9 * bump(t, CUE.love1 - 0.04, 0.45) + 0.85 * bump(t, CUE.love2, 0.42) +
                 1.05 * bump(t, CUE.love3, 0.55) + 0.9 * bump(t, CUE.love4, 0.5) + 0.7 * bump(t, CUE.trappedIn, 0.6);
  const heartA = easeOutCubic(clamp((t - SEC_START) / 0.26));
  const glow = (0.62 + 0.26 * breath + 0.2 * hb + 0.62 * excite) * (1 - 0.45 * lay.shrink) * (1 + 0.18 * lay.zoom);
  const bright = clamp(1 + 0.30 * excite + 0.12 * lay.zoom, 0.6, 1.35);
  const orbA = easeOutCubic(clamp((t - (CUE.trappedIn + 0.02)) / 0.5));
  const orbitU = orbA > 0.002 ? ((((t - CUE.trappedIn) * 0.055 + 0.115) % 1) + 1) % 1 : null;
  const loopA = easeOutCubic(clamp((t - (CUE.trappedIn + 0.02)) / 0.8)) * (0.78 + 0.22 * breath);
  drawHeart(ctx, t, lay, {
    p: pGrow, fill, grid: fill * (0.9 + 0.25 * lay.zoom), glow, alpha: heartA, bright,
    orbitU, orbitA: orbA, innerLoop: loopA + 0.16 * lay.zoom,
  });

  // ---- act overlays ----
  drawStudy(ctx, t, lay, hb, breath);
  drawExam(ctx, t, lay, hb, breath);
  drawProof(ctx, t, lay, hb, breath);
  drawTrap(ctx, t, lay, hb, breath);
  drawCoda(ctx, t, lay, hb, breath);
  drawRings(ctx, t, lay, hb, breath);
  drawLyricsAll(ctx, t);
  drawBands(ctx, t, hb);
  ctx.restore();
}

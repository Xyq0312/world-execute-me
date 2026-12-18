// v7 — STATE 17A · LOVE / PROOF OF FEELING (I)  177.46 → 192.62 s
//
// One continuous warm 3D chamber. The act is a proof written in light:
//   I   177.46–180.08  STUDY      a flat coordinate plane; the implicit heart curve
//                                  (x²+y²−1)³ − x²y³ = 0 is traced point by point; ME orbits it,
//                                  YOU floats beside; the equation hangs faintly below.
//   II  180.08–184.23  FORM/EXAM  LO-O-OVE #1 inflates the flat curve into a puffed 3D glass
//                                  heart (z-slices + meridians + warm-white contour); 8 orbiting
//                                  question tokens "?" turn into golden ✓ one by one as ME
//                                  answers all; answers stream into the heart.
//   III 184.23–188.59  PROOF      LO-O-OVE #2; ME spirals into the heart's centre; the algebraic
//                                  expression lights up glyph by glyph; LO-O-OVE #3; golden
//                                  orbit rings appear around the heart.
//   IV  188.59–192.62  TRAPPED    YOU is released — the blue cube floats free up-right; gold /
//                                  white rings and an armillary cage close around ME inside the
//                                  heart; LO-O-OVE #4; the closed loop is held for loveB (192.62).
//
// Deterministic (no random / timers). Pure Canvas2D + engine3d; no chrome/story/HUD drawn.
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, rgba, hash1, mixHex,
  easeInCubic, easeOutCubic, easeInOutCubic, easeOutQuad,
  win, FONT, mono, text, setFont, setTracking, fitSize, measureText, line, dot,
} from '../lib.js';
import {
  orbitCam, shakeCam, V3, rotX, rotY, rotZ,
  line3, poly3, glowPoly3, glow3, plane3, ring3, sphere3, dust3, grid3,
} from './engine3d.js';
import { base, drawLyric, overline, bandKeyword } from '../after/common.js';
import { lineOf, pulseAt } from './cues.js';

/* ------------------------------------------------------------------ timing (cues are the only authority) */
const T0 = 177.46, T1 = 192.62;
const LN = {
  studied: lineOf('L110'), proper: lineOf('L111'), love1: lineOf('L112'),
  q: lineOf('L113'), ans: lineOf('L114'), love2: lineOf('L115'),
  alg: lineOf('L116'), love3: lineOf('L117'), free: lineOf('L118'),
  trap: lineOf('L119'), trapin: lineOf('L120'), love4: lineOf('L121'),
};
const T_LOVE1 = LN.love1.start;   // 180.08
const T_ANS = LN.ans.start;       // 182.17
const T_LOVE2 = LN.love2.start;   // 184.23
const T_ALG = LN.alg.start;       // 185.21
const T_LOVE3 = LN.love3.start;   // 187.90
const T_FREE = LN.free.start;     // 188.59
const T_TRAP = LN.trap.start;     // 190.10
const T_TRAPIN = LN.trapin.start; // 190.94
const T_LOVE4 = LN.love4.start;   // 191.62

/* ------------------------------------------------------------------ the implicit heart  (x²+y²−1)³ − x²y³ = 0
   solved in polar form for r(θ):  (r²−1)³ = r⁵ cos²θ sin³θ,  r ≥ 1 above, r < 1 below.
   The flat curve is the 2D "theorem"; the puffed 3D heart is the same curve lofted in z:
   P(k, z) = C + [x(θ)·s, y(θ)·s, z·D],  s = (1 − z²)^0.42  → z-slices + meridians + glass. */
const HEART_N = 144;
const HEART_PTS = (() => {
  const pts = [];
  for (let k = 0; k < HEART_N; k++) {
    const th = (k / HEART_N) * TAU;
    const c = Math.cos(th), s = Math.sin(th);
    let r = 1;
    if (Math.abs(s) > 1e-5) {
      let lo, hi;
      if (s > 0) { lo = 1; hi = 2.2; } else { lo = 0.02; hi = 1; }
      for (let it = 0; it < 38; it++) {
        const m = (lo + hi) * 0.5;
        const f = Math.pow(m * m - 1, 3) - Math.pow(m, 5) * c * c * s * s * s;
        if (f > 0) hi = m; else lo = m;
      }
      r = (lo + hi) * 0.5;
    }
    pts.push([c * r, s * r]);
  }
  return pts;
})();
const HEART_S = 1.0, HEART_D = 0.56;
const HEART_C = [0, 0.10, 0];
function heartWorld(k, ze) {
  const s = Math.pow(Math.max(0.0001, 1 - ze * ze), 0.42);
  const p = HEART_PTS[((k % HEART_N) + HEART_N) % HEART_N];
  return [HEART_C[0] + p[0] * HEART_S * s, HEART_C[1] + p[1] * HEART_S * s, HEART_C[2] + ze * HEART_D];
}
const HEART_SLICES = [0.97, 0.90, 0.80, 0.68, 0.54, 0.38, 0.20, 0, -0.20, -0.38, -0.54, -0.68, -0.80, -0.90, -0.97];

/* ------------------------------------------------------------------ camera spline (one continuous move) */
// [t, targetX, targetY, targetZ, radius, azim, elev, roll]
const CAM_KEYS = [
  [177.40, 0.14, 0.10, 0.00, 8.15, -0.36, 0.20, 0.000],
  [178.20, 0.14, 0.10, 0.00, 7.95, -0.26, 0.21, 0.000],
  [179.50, 0.14, 0.10, 0.00, 7.55, -0.12, 0.23, 0.000],
  [180.08, 0.14, 0.10, 0.00, 7.25, -0.02, 0.25, 0.000],
  [181.15, 0.14, 0.10, 0.00, 7.15, 0.12, 0.24, 0.000],
  [182.17, 0.14, 0.10, 0.00, 7.05, 0.20, 0.24, 0.000],
  [184.23, 0.14, 0.10, 0.00, 6.95, 0.26, 0.25, 0.000],
  [185.21, 0.14, 0.10, 0.00, 7.05, 0.22, 0.23, 0.000],
  [187.90, 0.14, 0.10, 0.00, 6.95, 0.14, 0.24, 0.000],
  [188.59, 0.14, 0.10, 0.00, 6.90, 0.18, 0.24, 0.000],
  [190.10, 0.14, 0.10, 0.00, 6.78, 0.28, 0.24, 0.018],
  [190.94, 0.14, 0.10, 0.00, 6.68, 0.32, 0.24, 0.034],
  [191.62, 0.14, 0.12, 0.00, 6.60, 0.34, 0.24, 0.050],
  [192.62, 0.14, 0.12, 0.00, 6.60, 0.34, 0.24, 0.050],
];
function sampleCam(t) {
  const K = CAM_KEYS, n = K.length;
  let i = 0;
  while (i < n - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1];
  const dt = Math.max(1e-5, b[0] - a[0]);
  const u = clamp((t - a[0]) / dt), u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const p = K[Math.max(0, i - 1)], q = K[Math.min(n - 1, i + 2)];
  const o = [];
  for (let c = 1; c <= 7; c++) {
    const m0 = i === 0 ? (b[c] - a[c]) / dt : (b[c] - p[c]) / Math.max(1e-5, b[0] - p[0]);
    const m1 = i + 2 >= n ? (b[c] - a[c]) / dt : (q[c] - a[c]) / Math.max(1e-5, q[0] - a[0]);
    o[c - 1] = h00 * a[c] + h10 * dt * m0 + h01 * b[c] + h11 * dt * m1;
  }
  return o;
}
function camAt(t) {
  const [tx, ty, tz, r, az, el, roll] = sampleCam(t);
  let cam = orbitCam({ target: [tx, ty, tz], r, azim: az, elev: el, f: 1350, cx: 1140, cy: 470, roll, near: 0.6, far: 34 });
  const beat = clamp(pulseAt(t, 0.12, ['kick', 'snare'], 0.7));
  let bump = 0.0022 * beat;
  for (const [te, amp] of [[T_LOVE1, 0.006], [T_LOVE2, 0.005], [T_LOVE3, 0.006], [T_TRAPIN, 0.010], [T_LOVE4, 0.007]]) {
    bump += amp * Math.exp(-Math.pow((t - te) / 0.11, 2));
  }
  const push = smooth(clamp((t - 190.6) / 1.6));
  bump += 0.03 * push * push;
  if (bump > 0.0012) cam = shakeCam(cam, t, bump, 7.1);
  return cam;
}

/* ------------------------------------------------------------------ small helpers */
function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0]) return lerp(a[1], b[1], smooth(clamp((t - a[0]) / (b[0] - a[0]))));
  }
  return keys[keys.length - 1][1];
}
function rp(x, y, r, col, al) {
  if (al <= 0.004) return;
  const g = ctxRef.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, 0.5 * al)); g.addColorStop(0.36, rgba(col, 0.16 * al)); g.addColorStop(1, rgba(col, 0));
  ctxRef.fillStyle = g; ctxRef.beginPath(); ctxRef.arc(x, y, r, 0, TAU); ctxRef.fill();
}
let ctxRef = null;          // set per frame (used by the tiny screen-glow helper)

/* ME (green orb) and YOU (blue cube) paths */
function mePos(t) {
  const T_IN = 184.30, T_LAND = 185.46;
  const a = 0.03 + 0.58 * (Math.min(t, T_IN) - 177.46);
  const orb = [HEART_C[0] + Math.cos(a) * 1.62, HEART_C[1] + 0.02 + Math.sin(a) * 1.06, -0.26 + 0.24 * Math.sin(2 * a + 0.6)];
  const home = [-0.10, 0.10, -0.30];
  if (t <= T_IN) return orb;
  const u = easeInOutCubic(clamp((t - T_IN) / (T_LAND - T_IN)));
  return [lerp(orb[0], home[0], u), lerp(orb[1], home[1], u) + 0.014 * Math.sin(t * 1.6) * u, lerp(orb[2], home[2], u)];
}
function youPos(t) {
  const p0 = [-2.05, 0.78, 0.06], p1 = [-1.75, 0.74, 0.02];
  const p2 = [-1.90, 1.20, -0.20], p3 = [-1.98, 1.26, -0.21];
  let p;
  if (t < T_LOVE2) p = p0.slice();
  else if (t < T_FREE) {
    const u = smooth(clamp((t - T_LOVE2) / 1.4));
    p = [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u)];
  } else {
    const u = easeOutCubic(clamp((t - T_FREE) / 1.6));
    const v = smooth(clamp((t - T_FREE - 1.6) / 2.4));
    p = [lerp(p1[0], p2[0], u) + (p3[0] - p2[0]) * v, lerp(p1[1], p2[1], u) + (p3[1] - p2[1]) * v, lerp(p1[2], p2[2], u) + (p3[2] - p2[2]) * v];
  }
  p[0] += 0.03 * Math.cos(t * 0.85);
  p[1] += 0.045 * Math.sin(t * 1.15);
  return p;
}
function youHalf(t) {
  return lerp(0.185, 0.125, smooth(clamp((t - T_FREE) / 1.8)));
}

/* ------------------------------------------------------------------ atmosphere / light */
function drawAtmosphere(ctx, t) {
  const warm = smooth(clamp((t - T0) / 0.5));
  const heat = smooth(clamp((t - T_LOVE3) / 0.9)) * 0.5 + smooth(clamp((t - T_FREE) / 1.2)) * 0.5;
  const em = smooth(clamp((t - 192.20) / 0.40));          // end morph: dim the room glow toward loveB's level
  let pulse = 0;
  for (const te of [T_LOVE1, T_LOVE2, T_LOVE3, T_LOVE4]) pulse += Math.exp(-Math.pow((t - te) / 0.24, 2));
  pulse += 0.8 * Math.exp(-Math.pow((t - T_TRAPIN) / 0.18, 2));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // warm room glow
  let g = ctx.createRadialGradient(1165, 438, 30, 1165, 438, 820);
  g.addColorStop(0, rgba(COL.amber, 0.115 * warm * (0.75 + 0.5 * heat + 0.25 * pulse) * (1 - 0.06 * em)));
  g.addColorStop(0.42, rgba(COL.amber, 0.05 * warm * (0.8 + 0.4 * heat) * (1 - 0.06 * em)));
  g.addColorStop(1, rgba(COL.amber, 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // bloom flash: warm-white takeover at 177.46 (red → warm), then soft pulses on LO-O-OVE
  const flash = Math.exp(-Math.pow((t - 177.46) / 0.115, 2));
  if (flash > 0.01) {
    g = ctx.createRadialGradient(1168, 445, 10, 1168, 445, 760);
    g.addColorStop(0, rgba('#FFF6E6', 0.46 * flash));
    g.addColorStop(0.45, rgba(COL.amberHot, 0.18 * flash));
    g.addColorStop(1, rgba(COL.amberHot, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (pulse > 0.02) {
    g = ctx.createRadialGradient(1165, 440, 10, 1165, 440, 700);
    g.addColorStop(0, rgba('#FFF1D6', 0.10 * pulse));
    g.addColorStop(0.5, rgba(COL.amberHot, 0.045 * pulse));
    g.addColorStop(1, rgba(COL.amberHot, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function drawFloor(ctx, cam, t) {
  const warm = smooth(clamp((t - T0) / 0.6));
  const em = smooth(clamp((t - 192.20) / 0.40));
  // warm floor grid + a soft pool of light under the heart
  grid3(ctx, cam, { y: -1.62, x0: -9, x1: 9, z0: -5, z1: 9, nx: 16, nz: 16, color: COL.amberDim, alpha: 0.24 * warm, width: 1, fogMin: 0.06 });
  const cp = cam.project([0.0, -0.9, 0.0]);
  if (cp) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.save(); ctx.translate(cp[0], 700); ctx.scale(1, 0.19);
    const g = ctx.createRadialGradient(0, 0, 12, 0, 0, 330);
    g.addColorStop(0, rgba(COL.amberHot, 0.20 * warm * (1 - 0.15 * em))); g.addColorStop(0.5, rgba(COL.amber, 0.08 * warm * (1 - 0.15 * em))); g.addColorStop(1, rgba(COL.amber, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 330, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.restore();
  }
}

// faint drifting math glyphs + dust (warm) — the "study" atmosphere
const GLYPHS = ['x²', 'y²', '∂f', 'dx', 'dy', '=', '0', '+', '−', '∞', 'Σ', '∫', '³', 'π', 'dy/dx', 'lim'];
function drawDust(ctx, cam, t) {
  const a = smooth(clamp((t - 177.5) / 0.6));
  if (a <= 0.01) return;
  dust3(ctx, cam, t, { n: 70, spread: [13, 7, 9], center: [0.1, 0.5, -0.6], color: COL.amberHot, alpha: 0.36 * a, size: 1.5, drift: 0.13, seed: 4.1 });
  dust3(ctx, cam, t, { n: 36, spread: [15, 8, 10], center: [0.4, 0.8, -1.8], color: COL.white, alpha: 0.24 * a, size: 1.0, drift: 0.08, seed: 8.6 });
  // floating glyph particles (3D billboards, deterministic)
  const fade = (1 - 0.5 * smooth(clamp((t - T_FREE) / 1.4))) * (1 - smooth(clamp((t - 192.05) / 0.45)));
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const h1 = hash1(i * 5.13 + 4.2), h2 = hash1(i * 9.71 + 1.7), h3 = hash1(i * 3.37 + 8.9);
    const ang = 0.32 * (t - T0) + i * 0.7;
    const R = 2.15 + 0.9 * h1;
    const P = [HEART_C[0] + Math.cos(ang + h3 * 5.0) * R, HEART_C[1] - 0.15 + (h2 - 0.5) * 2.7 + 0.10 * Math.sin(t * 0.7 + i), 0.4 + 0.9 * (h3 - 0.5) + 0.22 * Math.sin(t * 0.5 + i * 1.7)];
    const p = cam.project(P);
    if (!p) continue;
    const k = clamp(7.0 / p[2], 0.5, 1.5);
    const al = (0.10 + 0.16 * h1) * a * fade;
    text(ctx, GLYPHS[i % GLYPHS.length], p[0], p[1], { family: FONT.serif, style: 'italic', size: 20 * k, color: i % 4 === 0 ? COL.white : COL.amberHot, alpha: al, align: 'center', tracking: 0.4 });
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ the algebraic expression, floating in 3D */
const FORMULA = '(x² + y² − 1)³ − x² y³ = 0';
let _form = null;
function formulaLayout(ctx) {
  if (_form) return _form;
  const ref = 64;
  setFont(ctx, { family: FONT.serif, size: ref, style: 'italic', weight: 400 });
  setTracking(ctx, 0);
  const chars = [...FORMULA];
  const ws = chars.map(ch => ctx.measureText(ch).width);
  const pxToW = (41 / ref) / 204;              // glyphs drawn at 41 px; 1 px at ref depth ≈ 1/204 world
  const adv = ws.map(w => w * pxToW);
  const total = adv.reduce((s, v) => s + v, 0);
  let cx = -total * 0.5;
  const glyphs = [];
  for (let i = 0; i < chars.length; i++) {
    glyphs.push({ ch: chars[i], x: cx + adv[i] * 0.5, i });
    cx += adv[i];
  }
  _form = { glyphs, total };
  return _form;
}
function drawFormula(ctx, cam, t) {
  const baseA = smooth(clamp((t - 177.78) / 0.55)) * (1 - smooth(clamp((t - 188.90) / 0.6)));
  if (baseA <= 0.01) return;
  const L = formulaLayout(ctx);
  const n = L.glyphs.length;
  const yw = -1.06, zw = 0.34;
  ctx.save();
  for (const g of L.glyphs) {
    if (g.ch === ' ') continue;
    const xw = -g.x * 1.32;                    // world +x is screen-left in this camera → mirror so it reads L→R
    const P = [HEART_C[0] + xw, yw, zw + xw * 0.10];
    const p = cam.project(P);
    if (!p) continue;
    const k = clamp(6.9 / p[2], 0.8, 1.25);
    const lit = smooth(clamp((t - T_ALG - 0.18 - g.i * 0.072) / 0.24));
    const litA = 1 - smooth(clamp((t - T_FREE - 0.05) / 0.5));
    const a = baseA * (0.22 + 0.78 * lit * litA);
    const col = mixHex(mixHex(COL.amberHot, COL.white, 0.35), '#FFF8EA', lit);
    text(ctx, g.ch, p[0], p[1], { family: FONT.serif, style: 'italic', size: 41 * k, color: col, alpha: a, align: 'center', tracking: 0.4 });
  }
  ctx.restore();
  return baseA;
}

/* ------------------------------------------------------------------ the heart: flat trace → 3D puffed glass volume */
function drawHeart(ctx, cam, t) {
  if (t < 177.46) return;
  const plotP = clamp((t - 177.54) / 2.25);
  const puff = smooth(clamp((t - T_LOVE1) / 0.46));
  const studyFade = 1 - smooth(clamp((t - T_LOVE1 - 0.04) / 0.42));
  const heat = smooth(clamp((t - T_LOVE3) / 0.9));
  const trap = smooth(clamp((t - T_FREE) / 1.4));
  const glow = 0.72 + 0.25 * heat + 0.18 * trap;

  // ---- I · STUDY: coordinate plane + partial trace + plot head
  if (studyFade > 0.01 && t < T_LOVE1 + 0.6) {
    const pa = studyFade * smooth(clamp((t - 177.46) / 0.3));
    for (let i = -4; i <= 4; i++) line3(ctx, cam, [i * 0.36, -1.08, 0], [i * 0.36, 1.38, 0], { color: COL.amber, alpha: 0.09 * pa, width: 1, fogMin: 0.25 });
    for (let j = -3; j <= 4; j++) line3(ctx, cam, [-1.48, j * 0.36, 0], [1.48, j * 0.36, 0], { color: COL.amber, alpha: 0.09 * pa, width: 1, fogMin: 0.25 });
    line3(ctx, cam, [-1.68, 0, 0], [1.76, 0, 0], { color: COL.amberHot, alpha: 0.40 * pa, width: 1.15, fogMin: 0.3 });
    line3(ctx, cam, [0, -1.24, 0], [0, 1.62, 0], { color: COL.amberHot, alpha: 0.40 * pa, width: 1.15, fogMin: 0.3 });
    // tick marks on the axes
    for (let i = -4; i <= 4; i++) {
      if (!i) continue;
      line3(ctx, cam, [i * 0.36, -0.05, 0], [i * 0.36, 0.05, 0], { color: COL.amberHot, alpha: 0.42 * pa, width: 1, fogMin: 0.3 });
      line3(ctx, cam, [-0.05, i * 0.36, 0], [0.05, i * 0.36, 0], { color: COL.amberHot, alpha: 0.42 * pa, width: 1, fogMin: 0.3 });
    }
    const pax = cam.project([1.84, 0, 0]);
    if (pax) text(ctx, 'x', pax[0], pax[1] + 7, { family: FONT.serif, style: 'italic', size: 27, color: COL.amberHot, alpha: 0.72 * pa, align: 'center' });
    const pay = cam.project([0, 1.73, 0]);
    if (pay) text(ctx, 'y', pay[0], pay[1] + 9, { family: FONT.serif, style: 'italic', size: 27, color: COL.amberHot, alpha: 0.72 * pa, align: 'center' });
    const kMax = Math.min(HEART_N, Math.floor(plotP * HEART_N));
    if (kMax >= 2) {
      const pts = [];
      for (let k = 0; k <= kMax; k++) pts.push(heartWorld(k % HEART_N, 0));
      glowPoly3(ctx, cam, pts, { color: COL.amberHot, alpha: 0.92 * pa, width: 2.1, under: 0.26, fogMin: 0.4, core: COL.white });
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k <= kMax; k += 3) {
        const P = heartWorld(k % HEART_N, 0);
        glow3(ctx, cam, P, (k % 12 === 0) ? 2.5 : 1.5, (k % 12 === 0) ? COL.white : COL.amberHot, 0.82 * pa, { fade: false });
      }
      if (plotP < 1) {
        glow3(ctx, cam, heartWorld(kMax % HEART_N, 0), 5.0, COL.white, 0.95 * pa, { fade: false, scale: 1.4 });
      }
      ctx.restore();
    }
  }

  // ---- II–IV · the puffed heart volume
  if (t >= T_LOVE1 - 0.02) {
    const ov = 0.72;
    // End morph (192.20 → 192.60, em 0→1): the bold glowing gold heart + glass eases into loveB's
    // opening look — 28px amber glow → 19px faint glow; 6.4px amber bar → gone; white-gold 2.25px
    // line → PALE 0.96@2.3 + white hairline 0.55@1.0; slice fills dim to fine-line glass; ribs whiten.
    // (cage opening/fade lives in drawCage; band / overline / readouts already fade by 192.60.)
    const em = smooth(clamp((t - 192.20) / 0.40));
    const cp = cam.project([HEART_C[0], HEART_C[1] + 0.10, 0]);
    if (cp) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const halo = ctx.createRadialGradient(cp[0], cp[1], 20, cp[0], cp[1], 370);
      halo.addColorStop(0, rgba(COL.amberHot, 0.11 * glow * ov * puff * (1 - 0.35 * trap) * (1 + 0.05 * em)));
      halo.addColorStop(0.45, rgba(COL.amber, 0.05 * glow * ov * puff * (1 - 0.30 * trap) * (1 + 0.05 * em)));
      halo.addColorStop(1, rgba(COL.amber, 0));
      ctx.fillStyle = halo; ctx.fillRect(cp[0] - 370, cp[1] - 370, 740, 740);
      ctx.restore();
    }
    if (puff > 0.002) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // z-slices far → near: glass fills + outlines (fills dim toward the fine-line opening)
      for (const z of HEART_SLICES) {
        const ze = z * puff;
        const pts = [];
        for (let k = 0; k < HEART_N; k++) pts.push(heartWorld(k, ze));
        const P = pts.map(p => cam.project(p));
        if (P.some(p => !p)) continue;
        const near = 1 - Math.abs(z);
        ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.closePath();
        ctx.fillStyle = rgba(mixHex(COL.amber, COL.amberHot, near), (0.006 + 0.014 * near) * puff * (0.72 + 0.3 * heat) * (1 - 0.93 * em));
        ctx.fill();
        const oc = mixHex(mixHex(COL.amber, COL.white, 0.22 + 0.62 * near), '#FFEBC8', 0.55 * em);
        ctx.strokeStyle = rgba(oc, (0.09 + 0.20 * near) * puff * (0.72 + 0.36 * heat) * (1 - 0.30 * em));
        ctx.lineWidth = (0.85 + 0.95 * near) * (1 - 0.10 * em); ctx.lineJoin = 'round';
        ctx.stroke();
      }
      // meridians (ribs of the loft) — light cage of the surface; whiten & lift slightly at the end
      for (let k = 0; k < HEART_N; k += 12) {
        const pts = [];
        for (let s = 0; s <= 8; s++) pts.push(heartWorld(k, lerp(-0.95, 0.95, s / 8) * puff));
        poly3(ctx, cam, pts, { color: mixHex(COL.amberHot, '#FFEBC8', 0.55 * em), alpha: (0.15 + 0.09 * heat) * puff * (1 + 0.35 * em), width: 1.05, fade: false, fogMin: 0.3 });
      }
      ctx.restore();
      // equator contour = the implicit heart curve — bold gold → loveB's cream outline.
      const eq = [];
      for (let k = 0; k < HEART_N; k++) eq.push(heartWorld(k, 0));
      poly3(ctx, cam, eq, { color: COL.amber, alpha: 0.32 * glow * puff * (1 - 0.66 * em), width: lerp(28, 19, em), closed: true, fogMin: 0.5 });
      if (em < 0.985) poly3(ctx, cam, eq, { color: COL.amber, alpha: 0.32 * glow * puff * (1 - em), width: lerp(6.4, 2.2, em), closed: true, fogMin: 0.5 });
      glowPoly3(ctx, cam, eq, {
        color: mixHex(COL.amberHot, '#FFEBC8', em), alpha: 0.96, width: lerp(2.25, 2.30, em),
        under: lerp(0.30, 0.27, em), closed: true, fogMin: 0.5,
        core: mixHex(COL.white, '#FFEBC8', em),
      });
      poly3(ctx, cam, eq, { color: COL.white, alpha: lerp(0.24, 0.55, em), width: lerp(0.5, 1.0, em), closed: true, fogMin: 0.5 });
    }
  }
}

/* ------------------------------------------------------------------ EXAM: 8 orbiting "?" → golden ✓, answers stream into the heart */
const Q_N = 8;
const Q_FLIP = [0.00, 0.24, 0.42, 0.60, 0.78, 1.02, 1.24, 1.44];
const Q_OFF = [0.0, 0.6, 1.4, 2.1, 2.7, 3.4, 4.0, 4.7];
function qTokPos(k, t) {
  const a = 0.55 + k * (TAU / Q_N) + 0.16 * (t - LN.q.start);
  return [HEART_C[0] + Math.cos(a) * 1.84, HEART_C[1] + 0.05 + Math.sin(a) * 1.14, 0.24 + 0.32 * Math.sin(a + 0.4)];
}
function drawExam(ctx, cam, t) {
  const app = smooth(clamp((t - 181.08) / 0.36)) * (1 - easeInCubic(clamp((t - (LN.love2.start - 0.10)) / 0.24)));
  if (app <= 0.01) return;
  const hc = cam.project([HEART_C[0] - 0.06, HEART_C[1] + 0.02, -0.30]);
  for (let k = 0; k < Q_N; k++) {
    const P = qTokPos(k, t);
    const p = cam.project(P);
    if (!p || !hc) continue;
    const kk = clamp(6.9 / p[2], 0.6, 1.6);
    const ft = T_ANS + Q_FLIP[k];
    const fk = clamp((t - ft) / 0.22);
    const fke = easeOutCubic(fk);
    const q = clamp((t - ft) / 0.52);
    const flipPulse = q > 0 && q < 1 ? Math.pow(1 - q, 1.6) : 0;
    const pulse = 0.78 + 0.22 * Math.sin(t * 3.4 + Q_OFF[k] * 2.0);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // glow behind the token
    const gc = fk > 0.5 ? COL.amberHot : COL.blueHot;
    rp(p[0], p[1], 30 * kk, gc, (0.26 + 0.3 * flipPulse + 0.12 * (1 - fk)) * app);
    // token ring
    ctx.strokeStyle = rgba(mixHex(COL.blueHot, COL.amberHot, fk), (0.42 + 0.4 * fk) * app * pulse);
    ctx.lineWidth = 1.3 * kk;
    ctx.beginPath(); ctx.arc(p[0], p[1], 16.5 * kk, 0, TAU); ctx.stroke();
    // little four ticks on the token ring (instrument feel)
    for (let d = 0; d < 4; d++) {
      const an = d * (PI / 2) + PI / 4;
      line(ctx, p[0] + Math.cos(an) * 20 * kk, p[1] + Math.sin(an) * 20 * kk, p[0] + Math.cos(an) * 24 * kk, p[1] + Math.sin(an) * 24 * kk, mixHex(COL.blueHot, COL.amberHot, fk), 0.5 * app * pulse, 1.1);
    }
    // "?" (before flip)
    if (fk < 0.999) {
      text(ctx, '?', p[0], p[1] + 9 * kk, { family: FONT.serif, style: 'italic', size: 30 * kk, color: COL.blueHot, alpha: app * (1 - fke) * (0.72 + 0.28 * pulse), align: 'center' });
    }
    // golden ✓ (after flip)
    if (fk > 0.001) {
      const sc = 16.5 * kk;
      ctx.strokeStyle = rgba(COL.amberHot, app * fke);
      ctx.lineWidth = 2.6 * kk; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(p[0] - 0.46 * sc, p[1] + 0.02 * sc); ctx.lineTo(p[0] - 0.14 * sc, p[1] + 0.36 * sc); ctx.lineTo(p[0] + 0.52 * sc, p[1] - 0.36 * sc); ctx.stroke();
      ctx.strokeStyle = rgba(COL.white, app * fke * 0.6);
      ctx.lineWidth = 1.0 * kk; ctx.stroke();
    }
    // flip burst
    if (flipPulse > 0.01) {
      ctx.strokeStyle = rgba(COL.amberHot, 0.6 * app * flipPulse);
      ctx.lineWidth = 1.6 * kk;
      ctx.beginPath(); ctx.arc(p[0], p[1], (17 + 34 * easeOutCubic(q)) * kk, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    // answer beam: token → heart centre, with a travelling spark
    if (fk > 0.15) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const ba = 0.18 * fke * app;
      line(ctx, p[0], p[1], hc[0], hc[1], COL.amberHot, ba, 1.1);
      const u = ((t - ft) * 0.78) % 1;
      rp(lerp(p[0], hc[0], u), lerp(p[1], hc[1], u), 11 * kk, COL.amberHot, 0.9 * app * fke);
      ctx.restore();
    }
  }
}

/* ------------------------------------------------------------------ golden orbit rings around the heart (from LO-O-OVE #3) */
const RINGS = [
  { t0: T_LOVE3, r: 1.62, n: [0.72, 0.60, 0.36], col: COL.amberHot, al: 0.60, w: 1.35, sp: 0.35, beads: 2 },
  { t0: T_LOVE3 + 0.16, r: 1.95, n: [0.42, 0.82, 0.38], col: COL.amber, al: 0.46, w: 1.15, sp: -0.22, beads: 3 },
  { t0: T_FREE + 0.05, r: 1.34, n: [0.16, 0.95, 0.26], col: COL.amberHot, al: 0.34, w: 0.9, sp: 0.24, beads: 1 },
];
function ringBasis(normal) {
  const n = V3.norm(normal);
  const helper = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = V3.norm(V3.cross(n, helper));
  const v = V3.norm(V3.cross(n, u));
  return [u, v];
}
function drawRings(ctx, cam, t) {
  const c = [HEART_C[0], HEART_C[1] + 0.07, 0.02];
  const pre = t - T_LOVE3;
  ctx.save();
  for (const R of RINGS) {
    const ra = smooth(clamp((t - R.t0) / 0.55));
    if (ra <= 0.01) continue;
    const spin = 0.35 + pre * R.sp;
    ring3(ctx, cam, { c, r: R.r, normal: R.n, spin, color: R.col, alpha: R.al * ra * (0.85 + 0.25 * smooth(clamp((t - T_FREE) / 1.0))), width: R.w, seg: 150 });
    // orbiting beads on the ring
    const [u, v] = ringBasis(R.n);
    for (let b = 0; b < R.beads; b++) {
      const a = spin + b * (TAU / R.beads) + 0.4 + pre * 0.5 * (b % 2 ? -1 : 1);
      const P = [c[0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * R.r, c[1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * R.r, c[2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * R.r];
      glow3(ctx, cam, P, 2.6, COL.white, 0.85 * ra, { fade: false });
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ ME (green orb) */
function drawME(ctx, cam, t) {
  const p = mePos(t);
  const pp = cam.project(p);
  if (!pp) return;
  const mrad = 0.165 + 0.032 * smooth(clamp((t - T_FREE) / 1.6));   // grows to ≈0.20 world (≈40 px) at the end
  const rpx = mrad * cam.f / pp[2];
  const trap = smooth(clamp((t - T_FREE) / 1.3));
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  // halo
  let g = ctx.createRadialGradient(pp[0], pp[1], 0, pp[0], pp[1], rpx * 4.3);
  g.addColorStop(0, rgba(COL.green, 0.40)); g.addColorStop(0.32, rgba(COL.green, 0.15)); g.addColorStop(1, rgba(COL.green, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pp[0], pp[1], rpx * 4.3, 0, TAU); ctx.fill();
  ctx.restore();
  // body — painted in normal mode so ME stays unmistakably GREEN inside the amber heart
  ctx.save();
  g = ctx.createRadialGradient(pp[0] - rpx * 0.32, pp[1] - rpx * 0.34, rpx * 0.06, pp[0], pp[1], rpx * 1.08);
  g.addColorStop(0, 'rgba(248,255,246,0.98)');
  g.addColorStop(0.26, rgba(COL.greenHot, 0.98));
  g.addColorStop(0.62, rgba('#7BEA9F', 0.97));
  g.addColorStop(0.86, rgba(COL.green, 0.92));
  g.addColorStop(1, rgba(COL.green, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pp[0], pp[1], rpx * 1.08, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  sphere3(ctx, cam, p, mrad, { color: COL.greenHot, alpha: 0.34 + 0.14 * trap, width: 0.9, lat: 4, lon: 8, halo: 0 });
  rp(pp[0] - rpx * 0.34, pp[1] - rpx * 0.36, rpx * 0.85, COL.white, 0.7);
  ctx.restore();
}

/* ------------------------------------------------------------------ YOU (blue cube) — floats, then slips free at 188.59 */
function drawYOU(ctx, cam, t) {
  const c = youPos(t);
  const h = youHalf(t);
  const ry = 0.45 + 0.32 * t + 0.9 * smooth(clamp((t - T_FREE) / 1.6));
  const rx = 0.26 + 0.20 * t;
  // local cube → world
  const V = [];
  for (let i = 0; i < 8; i++) {
    const sx = (i & 1) ? 1 : -1, sy = (i & 2) ? 1 : -1, sz = (i & 4) ? 1 : -1;
    const q = rotX(rotY([sx * h, sy * h, sz * h], ry), rx);
    V.push([c[0] + q[0], c[1] + q[1], c[2] + q[2]]);
  }
  const E = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  const F = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
  const freeA = smooth(clamp((t - T_FREE) / 1.4));
  const al = (0.95 - 0.30 * freeA);
  // soft blue halo
  const cp = cam.project(c);
  if (cp) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    rp(cp[0], cp[1], 150 * clamp(6.6 / cp[2], 0.5, 1.2), COL.blue, (0.30 - 0.12 * freeA));
    ctx.restore();
  }
  // glass faces (additive, very low)
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const f of F) plane3(ctx, cam, f.map(i => V[i]), { fill: COL.blue, fillAlpha: 0.028 * al, strokeAlpha: 0, width: 0 });
  ctx.restore();
  // edges
  for (const [a, b] of E) {
    glowPoly3(ctx, cam, [V[a], V[b]], { color: COL.blue, alpha: 0.92 * al, width: 1.65, under: 0.24, fogMin: 0.3, core: COL.blueHot });
  }
  // core glint + tiny "YOU" cross
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glow3(ctx, cam, c, 7.5, COL.blueHot, 0.72 * al, { fade: false });
  glow3(ctx, cam, c, 2.6, COL.white, 0.9 * al, { fade: false });
  ctx.restore();
  // free-flight trail (from T_FREE on): small blue sparks left behind along the path
  if (t > T_FREE) {
    const age = t - T_FREE;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) {
      const back = 0.22 + i * 0.15;
      const tt = t - back;
      if (tt < T_FREE) break;
      const P = youPos(tt);
      const p = cam.project([P[0] + Math.sin(i * 2.1) * 0.07, P[1] + Math.cos(i * 1.7) * 0.06, P[2] + 0.04 * Math.sin(i * 1.3)]);
      if (!p) continue;
      const a = (1 - i / 16) * 0.55 * smooth(clamp(age / 0.4));
      rp(p[0], p[1], 9 + 3 * (i % 3), i % 3 === 0 ? COL.white : COL.blueHot, a);
      dot(ctx, p[0], p[1], 1.4, COL.blueHot, a);
    }
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ the gold / white cage closing around ME */
const CAGE_RINGS = [
  { n: [0, 1, 0], col: COL.amberHot, al: 0.92, w: 2.0 },
  { n: [1, 0, 0], col: COL.amber, al: 0.78, w: 1.7 },
  { n: [0, 0, 1], col: COL.amberHot, al: 0.72, w: 1.55 },
  { n: [0.78, 0.62, 0.18], col: COL.amber, al: 0.64, w: 1.4 },
  { n: [-0.52, 0.48, 0.72], col: COL.white, al: 0.56, w: 1.3 },
];
function cageR(t) {
  return kf(t, [[T_FREE, 1.22], [189.20, 0.98], [190.10, 0.71], [190.55, 0.61], [T_TRAPIN, 0.50], [191.62, 0.44], [192.62, 0.44]]);
}
function drawCage(ctx, cam, t) {
  // 192.20 → 192.60: the cage opens (R ×1→1.55) and fades to ≈5 % — gone by the loveB cut.
  const em = smooth(clamp((t - 192.20) / 0.40));
  const a0 = smooth(clamp((t - T_FREE) / 0.5)) * (1 - 0.95 * em);
  if (a0 <= 0.01) return;
  const base = mePos(t);
  const lock = smooth(clamp((t - 190.20) / 0.75));
  const bump = 1 + 0.07 * Math.exp(-Math.pow((t - T_TRAPIN) / 0.10, 2));
  const R = cageR(t) * bump * (1 + 0.55 * em);
  const spin = 0.24 * (t - T_FREE);
  // rings
  for (let i = 0; i < CAGE_RINGS.length; i++) {
    const rg = CAGE_RINGS[i];
    ring3(ctx, cam, { c: base, r: R, normal: rg.n, spin: spin * (i % 2 ? -1 : 1) + i * 0.55, color: rg.col, alpha: rg.al * a0 * (0.68 + 0.5 * lock), width: rg.w, seg: 110 });
  }
  // 8 meridian arcs (armillary)
  for (let m = 0; m < 8; m++) {
    const phi = m * (PI / 8) + spin * 0.6;
    const pts = [];
    for (let s = 0; s <= 16; s++) {
      const th = -PI / 2 + PI * (s / 16);
      pts.push([base[0] + Math.cos(phi) * Math.sin(th) * R, base[1] + Math.cos(th) * R, base[2] + Math.sin(phi) * Math.sin(th) * R]);
    }
    poly3(ctx, cam, pts, { color: m % 2 ? COL.amber : COL.amberHot, alpha: (0.48 + 0.32 * lock) * a0, width: 1.25, fogMin: 0.3 });
  }
  // equator beads on the cage
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let m = 0; m < 8; m++) {
    const ang = m * (PI / 4) + spin;
    const P = [base[0] + Math.cos(ang) * R, base[1] + 0.015, base[2] + Math.sin(ang) * R];
    glow3(ctx, cam, P, 2.4 + 0.9 * lock, COL.amberHot, 0.95 * a0, { fade: false });
  }
  // top / bottom poles
  glow3(ctx, cam, [base[0], base[1] + R, base[2]], 2.4, COL.white, 0.8 * a0, { fade: false });
  glow3(ctx, cam, [base[0], base[1] - R, base[2]], 2.4, COL.white, 0.8 * a0, { fade: false });
  ctx.restore();
  // locking pulse at "Trapped in" (190.94)
  const dt = t - T_TRAPIN;
  if (dt > 0 && dt < 0.66) {
    const q = dt / 0.66;
    const p = cam.project(base);
    if (p) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const rr = R * cam.f / p[2] * (1.0 + 1.15 * easeOutCubic(q));
      ctx.strokeStyle = rgba(COL.amberHot, 0.55 * Math.pow(1 - q, 1.6)); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }
}

/* ------------------------------------------------------------------ typography: readouts / overline / lyrics / bands */
function roRow(ctx, y, k, v, a, vc = COL.white) {
  if (a <= 0.01) return;
  const vw = measureText(ctx, v, { family: FONT.mono, size: 11, weight: 500, tracking: 1.6 }).width;
  mono(ctx, v, 1830, y, { size: 11, color: vc, alpha: 0.94 * a, align: 'right', tracking: 1.6, weight: 500 });
  mono(ctx, k, 1830 - vw - 12, y, { size: 10, color: COL.whiteDim, alpha: 0.52 * a, align: 'right', tracking: 1.9 });
}
function drawReadouts(ctx, t) {
  const x = 1830;
  // STUDY
  {
    const a = smooth(clamp((t - 177.75) / 0.35)) * (1 - smooth(clamp((t - 180.02) / 0.14)));
    if (a > 0.01) {
      roRow(ctx, 628, 'CURVE', 'f(x, y) = 0', a, COL.amberHot);
      roRow(ctx, 648, 'TRACE', `${String(Math.round(clamp((t - 177.54) / 2.25) * 144)).padStart(3, '0')} / 144`, a, COL.white);
      roRow(ctx, 668, 'CLOSURE', t > 179.70 ? 'CLOSED' : 'OPEN', a, t > 179.70 ? COL.greenHot : COL.whiteDim);
    }
  }
  // EXAM
  {
    const a = smooth(clamp((t - 181.12) / 0.22)) * (1 - smooth(clamp((t - (T_LOVE2 - 0.12)) / 0.16)));
    if (a > 0.01) {
      let solved = 0;
      for (let k = 0; k < Q_N; k++) if (t >= T_ANS + Q_FLIP[k] + 0.1) solved++;
      roRow(ctx, 628, 'QUERY', '01', a, COL.blueHot);
      roRow(ctx, 648, 'ANSWERED', `${String(solved).padStart(2, '0')} / 08`, a, solved >= 8 ? COL.amberHot : COL.white);
      roRow(ctx, 668, 'SCORE', solved >= 8 ? '100.000' : `${(solved * 12.5).toFixed(3)}`, a, solved >= 8 ? COL.amberHot : COL.whiteDim);
    }
  }
  // ALGEBRAIC
  {
    const a = smooth(clamp((t - (T_ALG + 0.1)) / 0.25)) * (1 - smooth(clamp((t - (T_LOVE3 - 0.10)) / 0.16)));
    if (a > 0.01) {
      const lit = smooth(clamp((t - (T_ALG + 0.5)) / 0.5));
      roRow(ctx, 628, 'FORM', 'IMPLICIT', a, COL.amberHot);
      roRow(ctx, 648, 'TERMS', 'x²  y²  x²y³', a, COL.white);
      roRow(ctx, 668, 'EXPRESSION', t > 187.55 ? 'KNOWN' : '…', a, t > 187.55 ? COL.amberHot : COL.whiteDim);
    }
  }
  // TRAPPED
  {
    const a = smooth(clamp((t - (T_FREE + 0.35)) / 0.3)) * (1 - smooth(clamp((t - 192.40) / 0.18)));
    if (a > 0.01) {
      const emR = smooth(clamp((t - 192.20) / 0.40));
      roRow(ctx, 628, 'YOU', t > T_FREE + 0.9 ? 'FREE' : 'NEAR', a, COL.blueHot);
      roRow(ctx, 648, 'ME', t > T_TRAP - 0.1 ? 'BOUND' : 'HELD', a, COL.amberHot);
      roRow(ctx, 668, 'CAGE', `${(cageR(t) * (1 + 0.55 * emR)).toFixed(2)} r`, a, COL.amberHot);
      roRow(ctx, 688, 'LOOP', 'CLOSED', a, COL.white);
    }
  }
}

const OV = [
  [T0 - 0.1, T_LOVE1 - 0.04, '17.0', 'LOVE / PROOF OF FEELING', 'MOVEMENT I / STUDY'],
  [T_LOVE1 - 0.04, T_LOVE2 - 0.04, '17.1', 'LOVE / PROOF OF FEELING', 'MOVEMENT II / EXAMINATION'],
  [T_LOVE2 - 0.04, T_FREE - 0.04, '17.2', 'LOVE / PROOF OF FEELING', 'MOVEMENT III / PROOF'],
  [T_FREE - 0.04, 192.50, '17.3', 'LOVE / PROOF OF FEELING', 'MOVEMENT IV / CONTAINMENT'],
];
function drawOverlines(ctx, t) {
  for (const [a, b, code, label, right] of OV) {
    const al = smooth(clamp((t - a) / 0.12)) * (1 - smooth(clamp((t - b) / 0.12)));
    if (al > 0.01) overline(ctx, code, label, al, COL.amberHot, right);
  }
}

function drawLyrics(ctx, t) {
  // 177.46–180.08  I've studied / I've studied how to properly
  if (t >= T0 && t < 180.22) {
    const out = 180.00, outDur = 0.14;
    drawLyric(ctx, t, 'L110', { x: 148, y: 336, size: 86, maxW: 680, out, outDur, keywordColor: COL.amberHot, hi: COL.white, colors: { "I've": COL.white, studied: COL.amberHot } });
    drawLyric(ctx, t, 'L111', { x: 148, y: 416, size: 66, maxW: 716, out, outDur, keywordColor: COL.amberHot, hi: COL.white, colors: { "I've": COL.amberHot, properly: COL.amberHot } });
  }
  // 181.15–184.23  Question me / Question me I can answer all
  if (t >= 181.08 && t < 184.36) {
    drawLyric(ctx, t, 'L113', { x: 148, y: 346, size: 86, maxW: 690, out: 184.10, outDur: 0.12, keywordColor: COL.blueHot, hi: COL.white, colors: { Question: COL.blueHot, me: COL.white } });
    drawLyric(ctx, t, 'L114', { x: 148, y: 426, size: 70, maxW: 712, out: 184.14, outDur: 0.12, keywordColor: COL.amberHot, hi: COL.white, colors: { Question: COL.blueHot, me: COL.blueHot, answer: COL.amberHot, all: COL.amberHot } });
  }
  // 185.21–187.90  I know the algebraic expression of
  if (t >= 185.15 && t < 188.02) {
    drawLyric(ctx, t, 'L116', { x: 148, y: 392, size: 68, maxW: 704, out: 187.84, outDur: 0.12, keywordColor: COL.amberHot, hi: COL.white, colors: { algebraic: COL.amberHot, expression: COL.amberHot, of: COL.amberHot } });
  }
  // 188.59–191.62  Though you are free / I am trapped / Trapped in
  if (t >= T_FREE - 0.02 && t < 192.30) {
    drawLyric(ctx, t, 'L118', { x: 148, y: 330, size: 86, maxW: 700, out: 190.02, outDur: 0.12, keywordColor: COL.blueHot, hi: COL.white, colors: { you: COL.blueHot, free: COL.blueHot } });
    drawLyric(ctx, t, 'L119', { x: 148, y: 410, size: 86, maxW: 690, out: 190.86, outDur: 0.12, keywordColor: COL.amberHot, hi: COL.amberHot, colors: { I: COL.white, am: COL.white, trapped: COL.amberHot } });
    drawLyric(ctx, t, 'L120', { x: 148, y: 490, size: 86, maxW: 690, out: 191.54, outDur: 0.12, keywordColor: COL.amberHot, hi: COL.amberHot, colors: { Trapped: COL.amberHot, in: COL.amberHot } });
  }
}

const BANDS = [
  { start: T_LOVE1, out: LN.q.start - 0.10, color: '#FFE7BF', label: 'OUTPUT 17 / LOVE — FORM', index: 'LO-O-OVE / 01 · CLOSED CURVE' },
  { start: T_LOVE2, out: T_ALG - 0.16, color: '#F6EFDF', label: 'OUTPUT 17 / LOVE — ANSWER', index: 'LO-O-OVE / 02 · EXAM 17 PASSED' },
  { start: T_LOVE3, out: T_FREE - 0.10, color: '#FFE7BF', label: 'OUTPUT 17 / LOVE — PROOF', index: 'LO-O-OVE / 03 · Q.E.D.' },
  { start: T_LOVE4, out: 192.42, outDur: 0.18, color: '#F6EFDF', label: 'OUTPUT 17 / LOVE — LOOP', index: 'LO-O-OVE / 04 · LOOP GAIN 1.000' },
];
function drawKeywords(ctx, t) {
  for (const k of BANDS) {
    if (t < k.start) continue;
    const outDur = k.outDur || 0.22;
    const outA = 1 - easeInCubic(clamp((t - k.out) / outDur));
    if (outA <= 0.001) continue;
    bandKeyword(ctx, t, {
      str: 'LO-O-OVE', start: k.start, out: k.out, outDur, maxSize: 246, maxW: 1640, tracking: 5,
      x: 148, y: 956, color: k.color, label: k.label, index: k.index,
      accent: COL.amber, labelColor: COL.amberHot, indexColor: COL.amberHot,
    });
    // reinforce the hair-thin Bodoni hyphens so the word always reads LO-O-OVE
    {
      const size = fitSize(ctx, 'LO-O-OVE', { family: FONT.display, weight: 500, style: 'normal', tracking: 5 }, 1640, 246);
      setFont(ctx, { family: FONT.display, size, weight: 500, style: 'normal' }); setTracking(ctx, 5);
      const chars = [...'LO-O-OVE']; const ws = chars.map(c => ctx.measureText(c).width); setTracking(ctx, 0);
      let cxp = 148;
      ctx.save(); ctx.lineCap = 'round';
      for (let i = 0; i < chars.length; i++) {
        if (chars[i] === '-') {
          const p = easeOutCubic(clamp((t - k.start - i * 0.013) / 0.3));
          const a = p * outA * 0.92;
          if (a > 0.003) {
            const c = cxp + ws[i] / 2, dy = (1 - p) * 26;
            line(ctx, c - size * 0.105, 956 + dy - size * 0.29, c + size * 0.105, 956 + dy - size * 0.29, k.color, a, Math.max(4.4, size * 0.047), null, 'round');
          }
        }
        cxp += ws[i] + 5;
      }
      ctx.restore();
    }
    // warm the band rule (bandKeyword's rule is the house green; section 17 is amber)
    const la = easeOutCubic(clamp((t - k.start) / 0.42));
    ctx.save();
    line(ctx, 92, 748, 92 + 1736 * la, 748, COL.amber, 0.34 * outA, 1);
    line(ctx, 92, 748, 92 + 72 * la, 748, COL.amberHot, 0.9 * outA, 1.8);
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ render */
export function drawLoveA(ctx, t) {
  const tt = clamp(t, T0, T1 - 0.001);
  const cam = camAt(tt);
  ctxRef = ctx;
  const em0 = smooth(clamp((tt - 192.20) / 0.40));       // end morph: base warm tint eases slightly
  ctx.save();
  base(ctx, tt, { grid: 0.40, warm: 0.9 - 0.10 * em0 });

  drawAtmosphere(ctx, tt);
  drawFloor(ctx, cam, tt);
  drawDust(ctx, cam, tt);
  drawFormula(ctx, cam, tt);
  drawHeart(ctx, cam, tt);
  drawRings(ctx, cam, tt);
  drawME(ctx, cam, tt);
  drawCage(ctx, cam, tt);
  drawYOU(ctx, cam, tt);
  drawExam(ctx, cam, tt);

  // ---------- typography layer
  drawReadouts(ctx, tt);
  drawOverlines(ctx, tt);
  drawLyrics(ctx, tt);
  drawKeywords(ctx, tt);

  ctx.restore();
  ctxRef = null;
}

// v3 — ACT 01: SIMULATION / WORLD ONLINE / FINDING YOU (15.09 — 29.86 s, instrumental)
// The beloved world shot stays the anchor: identical camera/globe/terrain/rings/ME-YOU
// markers at the 15.09 boot handoff and through ~18.85. On top of it: a neural attention
// constellation behind the globe, a deeper sky/data-centre horizon, drifting dust, and an
// authored low-angle orbit after 18.85.
// P2: the detached 22-segment per-marker "trail" loops are GONE; only a short bright arc
//      ON the orbit, attached to the marker, remains as a motion tail.
// P3: the old flat dial is replaced by a 3D orrery story: YOU is the blue star at the
//      centre, ME is the green orbiter closing the distance; attention arcs run from ME to
//      YOU; plain-language readouts (SEARCHING FOR YOU / TARGET: YOU / DISTANCE BETWEEN ME
//      AND YOU / ATTENTION 100% / I WILL CLOSE THE GAP) carry the beat; at 29.3–29.86 the
//      gap closes to 0.0° and the whole orrery implodes into a burst that hands to geometry.
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeOutQuart, easeOutQuint,
  easeInOutCubic, easeInOutQuint, easeOutExpo, win, fadeIn, fadeOut, rgba, mixHex,
  FONT, text, mono, sans, displayWord, fitSize, line, polyline, dot, ring, cross, cornerBrackets,
  arrowHead, readout, ruler, measureText, setFont, setTracking, hash1, hash2, noise1, makeDotGrid,
} from '../lib.js';
import { CUE, SECTION, pulseAt, energyAt, ACCENTS_SORTED, BEATS } from '../timeline.js';
import { makeCamera, V3, rotX, rotY, rotZ, line3, poly3, glow3, ring3, cube3, dust3 } from './engine3d.js';
import { neuralField, attentionArcs, lossCurve } from './neural.js';

let VIG = null, DOTS = null;
export function initWorld(vignette, dots) { VIG = vignette; DOTS = dots; }

const C_GLOBE = [2.05, 1.78, 7.6];
const R_GLOBE = 2.12;
const ORBIT_N = [0.42, 1.0, 0.16];

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// thin wrapper around engine3d's camera so neural.js / line3 / glow3 can share the same cam.
// Projection is identical to the old local camera (same right/up basis); near = 0.2.
function makeCam(pos, target, f, o = {}) {
  return makeCamera({ pos, target, f, cx: o.cx ?? 960, cy: o.cy ?? 540, roll: o.roll ?? 0, near: 0.2, far: 46 });
}

function overline(ctx, code, label, t, a, b, color = COL.green) {
  const alpha = win(t, a, b, 0.3, 0.25);
  if (alpha <= 0) return;
  const x = 150, y = 202;
  ctx.save(); ctx.globalAlpha = alpha;
  dot(ctx, x + 4, y - 4, 3, color, 0.95);
  ctx.save(); ctx.strokeStyle = rgba(color, 0.32); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + 4, y - 4, 7.5, 0, TAU); ctx.stroke(); ctx.restore();
  mono(ctx, code, x + 20, y, { size: 12, color, weight: 500, tracking: 2.6 });
  const cw = measureText(ctx, code, { family: FONT.mono, size: 12, weight: 500, tracking: 2.6 }).width;
  line(ctx, x + 20 + cw + 14, y - 4, x + 20 + cw + 44, y - 4, color, 0.6, 1);
  mono(ctx, label, x + 20 + cw + 58, y, { size: 11.5, color: COL.whiteDim, alpha: 0.78, tracking: 2.2 });
  ctx.restore();
}

// typed deterministic cursor (no clock): on while expected work is happening
function typed(ctx, str, x, y, p, o = {}) {
  const { size = 23, color = COL.white, accent = COL.green, alpha = 1, weight = 400, tracking = 0.3, cursorOn = null } = o;
  if (p <= 0 || alpha <= 0) return 0;
  setFont(ctx, { family: FONT.mono, size, weight, style: 'normal' }); setTracking(ctx, tracking);
  const fullW = ctx.measureText(str).width;
  const visW = fullW * clamp(p);
  ctx.save();
  ctx.beginPath(); ctx.rect(x - 4, y - size * 1.18, visW + 8, size * 1.8); ctx.clip();
  ctx.fillStyle = rgba(color, alpha); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.restore();
  if (p < 1 || cursorOn) {
    ctx.save(); ctx.fillStyle = rgba(accent, alpha * 0.92);
    ctx.fillRect(x + visW + 2, y - size * 0.85, size * 0.56, size * 1.03); ctx.restore();
  }
  setTracking(ctx, 0);
  return fullW;
}

/* ============================================================
   PHASE 1 — the world field (15.09 → 22.84)
   ============================================================ */
function terrainH(x, z, t, energy) {
  const d = Math.hypot(x - 2.0, z - 7.6);
  let h = 0.24 * Math.sin(0.62 * x + 0.82 * z - t * 1.18);
  h += 0.18 * Math.sin(1.02 * z + 0.32 * x - t * 0.86 + 1.3);
  h += 0.15 * Math.sin(0.46 * x - 0.62 * z + t * 0.72 + 0.4);
  h += 0.30 * Math.exp(-((x - 2.0) ** 2) / 22 - ((z - 9.4) ** 2) / 34) * (0.72 + 0.28 * Math.sin(t * 1.45 + 0.3));
  h += 0.10 * Math.sin(d * 1.55 - t * 2.4) * Math.exp(-d * 0.24);
  return -0.64 + h * (0.78 + 0.38 * energy);
}

function ringBasis(n) {
  const a = Math.abs(n[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0];
  const u = norm3(cross3(n, a));
  const v = norm3(cross3(n, u));
  return [u, v];
}

function ring3DPoint(C, r, u, v, ang) {
  return [C[0] + (u[0] * Math.cos(ang) + v[0] * Math.sin(ang)) * r,
          C[1] + (u[1] * Math.cos(ang) + v[1] * Math.sin(ang)) * r,
          C[2] + (u[2] * Math.cos(ang) + v[2] * Math.sin(ang)) * r];
}

// Draw a 3D ring in two passes (behind / in front of the central sphere).
function ringPass(ctx, cam, C, r, normal, spin, pass, o = {}) {
  const { color = COL.green, alpha = 0.5, width = 1.2, segs = 150, tickEvery = 0, tickLen = 0.055, dash = null, fixedAlpha = null } = o;
  const n = norm3(normal);
  const [u, v] = ringBasis(n);
  const zcC = cam.depth(C);
  const toDraw = [];
  for (let i = 0; i < segs; i++) {
    const a0 = spin + (i / segs) * TAU, a1 = spin + ((i + 1) / segs) * TAU;
    const A = ring3DPoint(C, r, u, v, a0), B = ring3DPoint(C, r, u, v, a1);
    const za = cam.depth(A), zb = cam.depth(B);
    const zmid = (za + zb) / 2;
    if (pass === 'back' && zmid < zcC) continue;
    if (pass === 'front' && zmid >= zcC) continue;
    const pa = cam.project(A), pb = cam.project(B);
    if (!pa || !pb) continue;
    const near = pass === 'front';
    const a = fixedAlpha != null ? fixedAlpha : alpha * (near ? 1.0 : 0.42);
    toDraw.push({ x1: pa[0], y1: pa[1], x2: pb[0], y2: pb[1], a });
  }
  ctx.save(); ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  for (const s of toDraw) {
    ctx.strokeStyle = rgba(color, s.a); ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
  }
  ctx.restore();
  if (tickEvery > 0) {
    const step = TAU / tickEvery;
    for (let i = 0; i < tickEvery; i++) {
      const a = spin + i * step;
      const A = ring3DPoint(C, r, u, v, a), B = ring3DPoint(C, r * (1 + tickLen), u, v, a);
      const zmid = (cam.depth(A) + cam.depth(B)) / 2;
      if (pass === 'back' && zmid < zcC) continue;
      if (pass === 'front' && zmid >= zcC) continue;
      const pa = cam.project(A), pb = cam.project(B);
      if (!pa || !pb) continue;
      const big = i % 5 === 0;
      line(ctx, pa[0], pa[1], pb[0], pb[1], color, (pass === 'front' ? 0.75 : 0.35) * (big ? 1 : 0.55), big ? 1.4 : 1);
    }
  }
}

function drawWorldSphere(ctx, cam, C, R, t, beat, markerPhase, trail = 1) {
  const pC = cam.project(C);
  if (!pC) return null;
  const rS = (R / pC[2]) * cam.f;
  const cx = pC[0], cy = pC[1];
  // --- back rings ---
  const rings = [
    { r: R * 1.62, n: [0.42, 1.0, 0.16], spin: t * 0.09 + 0.5, o: { color: COL.green, alpha: 0.6, width: 1.5, tickEvery: 60, tickLen: 0.042 } },
    { r: R * 1.86, n: [0.42, 1.0, 0.16], spin: -t * 0.045 + 1.7, o: { color: COL.greenMid, alpha: 0.4, width: 1, dash: [5, 12] } },
    { r: R * 1.38, n: [-0.65, 0.65, 0.38], spin: t * 0.13, o: { color: COL.blue, alpha: 0.52, width: 1.2, tickEvery: 36, tickLen: 0.035 } },
    { r: R * 1.28, n: [0.15, 1.0, -0.2], spin: -t * 0.06, o: { color: COL.green, alpha: 0.42, width: 1 } },
  ];
  for (const rg of rings) ringPass(ctx, cam, C, rg.r, rg.n, rg.spin, 'back', rg.o);

  // --- dark world silhouette ---
  ctx.save();
  const rg = ctx.createRadialGradient(cx - rS * 0.38, cy - rS * 0.42, rS * 0.05, cx + rS * 0.1, cy + rS * 0.14, rS * 1.2);
  rg.addColorStop(0, '#10291F'); rg.addColorStop(0.42, '#091914'); rg.addColorStop(0.8, '#04100C'); rg.addColorStop(1, '#020705');
  ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, rS * 0.995, 0, TAU); ctx.fill();
  ctx.restore();
  // halo
  ctx.save();
  const halo = ctx.createRadialGradient(cx, cy, rS * 0.9, cx, cy, rS * 1.55);
  halo.addColorStop(0, rgba(COL.green, 0.16 + 0.08 * beat)); halo.addColorStop(0.45, rgba(COL.green, 0.055)); halo.addColorStop(1, rgba(COL.green, 0));
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, rS * 1.55, 0, TAU); ctx.fill();
  ctx.restore();

  // --- globe wireframe ---
  const zcC = cam.depth(C);
  const segs = 110;
  function drawGlobeCircle(pts3, col, baseA, width) {
    let prev = null;
    for (let i = 0; i < pts3.length; i++) {
      const P = pts3[i]; const pp = cam.project(P);
      if (pp) {
        const far = cam.depth(P) > zcC;
        const a = baseA * (far ? 0.3 : 1.0);
        if (prev) {
          ctx.strokeStyle = rgba(col, a); ctx.lineWidth = width;
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pp[0], pp[1]); ctx.stroke();
        }
        prev = pp;
      } else prev = null;
    }
  }
  ctx.save(); ctx.lineCap = 'round';
  // latitudes
  for (let k = 1; k <= 7; k++) {
    const lat = -PI / 2 + k * PI / 8;
    const rr = R * Math.cos(lat), yy = R * Math.sin(lat);
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const a = i / segs * TAU;
      pts.push([C[0] + Math.cos(a) * rr, C[1] + yy, C[2] + Math.sin(a) * rr]);
    }
    drawGlobeCircle(pts, COL.green, k === 4 ? 0.85 : 0.52, k === 4 ? 1.6 : 1.05);
  }
  // longitudes
  for (let k = 0; k < 8; k++) {
    const phi = k * PI / 8;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const a = i / segs * TAU;
      pts.push([C[0] + Math.cos(a) * R * Math.cos(phi), C[1] + Math.sin(a) * R, C[2] + Math.cos(a) * R * Math.sin(phi)]);
    }
    drawGlobeCircle(pts, k === 0 ? COL.blue : COL.green, k === 0 ? 0.62 : 0.42, k === 0 ? 1.5 : 1);
  }
  // subtle axis sweep
  const sweep = (t * 0.5) % TAU;
  const sweepPts = [];
  for (let i = 0; i <= 55; i++) {
    const a = sweep + (i / 55) * 1.25;
    sweepPts.push([C[0] + Math.cos(a) * R * 0.42, C[1] + Math.sin(a) * R, C[2] + Math.sin(a) * R * 0.96]);
  }
  drawGlobeCircle(sweepPts, COL.greenHot, 0.52, 2.0);
  // meridian glow arc
  const gl = [];
  for (let i = 0; i <= 60; i++) {
    const a = -PI * 0.86 + (i / 60) * 1.25;
    gl.push([C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R * 0.98, C[2] + 0.25 * Math.cos(a)]);
  }
  drawGlobeCircle(gl, COL.greenHot, 0.85, 2.2);
  ctx.restore();

  // rim rings
  ring(ctx, cx, cy, rS, COL.green, 0.82, 1.9);
  ring(ctx, cx, cy, rS + 7, COL.green, 0.18 + 0.12 * beat, 1.2);
  ring(ctx, cx, cy, rS + 18 + 8 * beat, COL.green, 0.12 + 0.10 * beat, 1, 0, TAU, [2, 9]);
  // terminator arcs
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(COL.greenHot, 0.92); ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.arc(cx, cy, rS, -PI * 0.94, -PI * 0.56); ctx.stroke();
  ctx.strokeStyle = rgba(COL.blue, 0.7); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, rS, PI * 0.16, PI * 0.52); ctx.stroke();
  ctx.restore();

  // --- front rings ---
  for (const rg of rings) ringPass(ctx, cam, C, rg.r, rg.n, rg.spin, 'front', rg.o);

  // --- orbiting entities ---
  const orbitN = norm3(ORBIT_N);
  const [ou, ov] = ringBasis(orbitN);
  const orbitR = R * 1.62;
  const mk = (ang, col, square) => {
    const O = ring3DPoint(C, orbitR, ou, ov, ang);
    const pp = cam.project(O);
    if (!pp) return null;
    // P2 fix: no detached 22-segment trail loop. Only a short bright arc ON the orbit
    // behind the marker (drawn below, after both markers), so it stays visibly connected.
    const far = cam.depth(O) > zcC;
    dot(ctx, pp[0], pp[1], 14, col, 0.16);
    if (square) {
      ctx.save(); ctx.translate(pp[0], pp[1]); ctx.rotate(PI / 4 + t * 0.3); ctx.strokeStyle = rgba(COL.blueHot, 0.98); ctx.lineWidth = 2; ctx.fillStyle = rgba(COL.blue, 0.9); ctx.fillRect(-5.5, -5.5, 11, 11); ctx.strokeRect(-5.5, -5.5, 11, 11); ctx.restore();
    } else {
      dot(ctx, pp[0], pp[1], 6, COL.greenHot, 0.98);
      ring(ctx, pp[0], pp[1], 12 + 2 * beat, COL.green, 0.7, 1.4);
    }
    return pp;
  };
  const a0 = markerPhase;
  const pm = mk(a0, COL.green, false);
  const py = mk(a0 + 2.45, COL.blue, true);

  // connected motion tail: a short arc lying exactly on the main orbit (same radius/plane),
  // fading out behind each marker. No floating loops.
  if (trail > 0.01) {
    const tails = [
      { ang: a0, len: 0.64, col: COL.greenHot, w: 2.8, a: 0.80 },
      { ang: a0 + 2.45, len: 0.40, col: COL.blueHot, w: 2.0, a: 0.62 },
    ];
    ctx.save(); ctx.lineCap = 'round';
    for (const tl of tails) {
      let prev = null;
      const n = 20;
      for (let k = 0; k <= n; k++) {
        const q = k / n;
        const P = ring3DPoint(C, orbitR, ou, ov, tl.ang - tl.len * (1 - q));
        const pp = cam.project(P);
        if (pp && prev) {
          const fa = (1 - 0.35 * (cam.depth(P) > zcC ? 1 : 0));
          ctx.strokeStyle = rgba(tl.col, tl.a * trail * fa * q * q);
          ctx.lineWidth = tl.w * (0.35 + 0.65 * q);
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pp[0], pp[1]); ctx.stroke();
        }
        prev = pp;
      }
    }
    ctx.restore();
  }

  // chord + labels
  if (pm && py) {
    ctx.save(); ctx.setLineDash([3, 8]); ctx.strokeStyle = rgba(COL.whiteDim, 0.42); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pm[0], pm[1]); ctx.lineTo(py[0], py[1]); ctx.stroke(); ctx.restore();
    // label ME
    const lx = pm[0] + 30, ly = pm[1] - 22;
    line(ctx, pm[0] + 9, pm[1] - 8, lx - 5, ly + 5, COL.green, 0.5, 1);
    mono(ctx, 'ME', lx, ly, { size: 13, color: COL.greenHot, alpha: 0.96, weight: 500, tracking: 2.4 });
    mono(ctx, '01', lx + 38, ly, { size: 10.5, color: COL.greenMid, alpha: 0.8, tracking: 1.6 });
    // label YOU
    const ux = py[0] - 42, uy = py[1] + 30;
    line(ctx, py[0] - 8, py[1] + 8, ux + 26, uy - 6, COL.blue, 0.5, 1);
    mono(ctx, 'YOU', ux - 12, uy, { size: 13, color: COL.blueHot, alpha: 0.96, weight: 500, tracking: 2.4, align: 'right' });
    mono(ctx, '02', ux - 50, uy, { size: 10.5, color: COL.blueMid, alpha: 0.8, tracking: 1.6, align: 'right' });
  }
  return { cx, cy, rS };
}

/* ---- field camera: identical to the v2 anchor until 18.85, then a low-angle orbit ---- */
function fieldCamera(t) {
  const u = smooth(clamp((t - SECTION.world) / 7.14));
  const basePos = [0.75 * Math.sin(u * 1.5 + 0.2), 2.28 - 0.2 * u, -4.9 + 2.35 * easeInOutCubic(u)];
  const baseTgt = [0.62, 1.06 + 0.08 * u, 7.3];
  const baseF = 1060 + 130 * u;
  if (t <= 18.85) return makeCam(basePos, baseTgt, baseF);
  // authored low-angle orbit around the globe, starting from the base dolly with zero delta
  const v = clamp((t - 18.85) / (22.25 - 18.85));
  const e = easeInOutCubic(v);
  const w = smooth(clamp((t - 18.85) / 0.9));
  const rel = sub(basePos, C_GLOBE);
  const r0 = Math.hypot(rel[0], rel[1], rel[2]);
  const az0 = Math.atan2(rel[0], -rel[2]);
  const el0 = Math.asin(clamp(rel[1] / r0, -1, 1));
  // gentle orbit to the front-right + low push: keeps all four armillary rings readable
  // (a big left swing put the blue ring nearly edge-on as a long stray-looking line at 21.5)
  const az = az0 + 0.46 * e + 0.030 * Math.sin(t * 0.90 + 0.4) * e;
  const el = el0 - 0.145 * e + 0.018 * Math.sin(t * 1.25 + 1.1) * e;
  const rr = r0 * (1 - 0.16 * e) + 0.05 * Math.sin(t * 0.8) * e;
  const pos = [
    C_GLOBE[0] + rr * Math.cos(el) * Math.sin(az),
    C_GLOBE[1] + rr * Math.sin(el),
    C_GLOBE[2] - rr * Math.cos(el) * Math.cos(az),
  ];
  const tgt = [lerp(baseTgt[0], 1.72, w), lerp(baseTgt[1], 1.60, w) + 0.04 * Math.sin(t * 0.9 + 0.2) * e, lerp(baseTgt[2], 7.6, w)];
  const f = lerp(baseF, 1260, w) + 26 * e;
  const cx = lerp(960, 1115, w) + 8 * Math.sin(t * 0.7 + 0.5) * e;
  const cy = lerp(540, 524, w) + 5 * Math.sin(t * 0.83 + 0.2) * e;
  const roll = 0.040 * e + 0.008 * Math.sin(t * 1.1) * e;
  return makeCam(pos, tgt, f, { cx, cy, roll });
}

const CONSTELLATIONS = [
  { p: [[1438, 150], [1498, 118], [1548, 158], [1612, 132], [1658, 180], [1704, 148], [1718, 213]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6]], col: COL.blue, ph: 0.3 },
  { p: [[226, 148], [276, 112], [322, 150], [372, 126], [398, 172], [342, 186]], e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 2]], col: COL.green, ph: 1.7 },
  { p: [[1248, 124], [1298, 100], [1344, 128], [1382, 106]], e: [[0, 1], [1, 2], [2, 3]], col: COL.green, ph: 2.9 },
];
function drawConstellations(ctx, t, a) {
  if (a <= 0.01) return;
  ctx.save();
  for (let g = 0; g < CONSTELLATIONS.length; g++) {
    const c = CONSTELLATIONS[g];
    const dx = 7 * Math.sin(t * 0.15 + c.ph), dy = 4 * Math.cos(t * 0.12 + c.ph * 1.7);
    const P = c.p.map((p, i) => [p[0] + dx + 2.2 * Math.sin(t * 0.5 + i * 1.3 + c.ph), p[1] + dy + 1.6 * Math.cos(t * 0.42 + i * 0.9)]);
    for (const [i, j] of c.e) line(ctx, P[i][0], P[i][1], P[j][0], P[j][1], c.col, a * 0.22, 1);
    for (let i = 0; i < P.length; i++) {
      const tw = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * (0.8 + hash1(i + g * 7) * 0.9) + i * 1.9 + c.ph));
      const big = i % 3 === 0;
      dot(ctx, P[i][0], P[i][1], big ? 2.1 : 1.3, i % 2 ? c.col : COL.white, a * (big ? 0.85 : 0.55) * tw);
      if (big) ring(ctx, P[i][0], P[i][1], 5.5 + 2.0 * tw, c.col, a * 0.26 * tw, 1);
    }
  }
  ctx.restore();
}

// far data-centre skyline: a row of dim server pylons standing along the horizon behind the field
function drawFarSkyline(ctx, cam, t, a) {
  if (a <= 0.01) return;
  ctx.save();
  for (let i = 0; i < 22; i++) {
    const x = -13 + i * 1.44 + hash1(i * 3.7 + 1.3) * 0.55;
    const z = 24.2 + hash1(i * 5.3 + 2.4) * 3.4;
    const base = terrainH(x, z, t, 0.8);
    const h = 0.36 + hash1(i * 7.1 + 4.2) * 0.95;
    const A = cam.project([x, base + 0.05, z]), B = cam.project([x, base + h, z]);
    if (!A || !B) continue;
    const al = a * (0.09 + 0.20 * hash1(i * 2.3 + 8.1));
    line(ctx, A[0], A[1], B[0], B[1], i % 4 === 0 ? COL.blue : COL.green, al, 1.1);
    if (i % 3 === 0) {
      const tw = 0.5 + 0.5 * Math.sin(t * (0.8 + hash1(i) * 0.7) + i * 1.9);
      line(ctx, B[0] - 3.5, B[1], B[0] + 3.5, B[1], COL.greenMid, al * 0.9, 1);
      dot(ctx, B[0], B[1] - 1, 1.7, i % 2 ? COL.blueHot : COL.greenHot, al * 2.4 * (0.55 + 0.45 * tw));
      dot(ctx, B[0], B[1] - 1, 5.5, i % 2 ? COL.blue : COL.green, al * 0.5);
    }
  }
  ctx.restore();
}

// soft drifting foreground dust / bokeh (2D, deterministic, low alpha)
function drawMotes(ctx, t, a, n = 46, seed = 3.1, yMax = 960) {
  if (a <= 0.01) return;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const h1 = hash1(i * 7.13 + seed), h2 = hash1(i * 4.71 + seed * 3.1 + 1.7), h3 = hash1(i * 2.39 + seed * 5.3);
    const dir = i % 2 ? 1 : -1;
    const x = ((h1 * (W + 160) + dir * t * (6 + 16 * h3) + 34 * Math.sin(t * 0.24 + i * 1.9)) % (W + 160) + (W + 160)) % (W + 160) - 80;
    const y = 86 + h2 * (yMax - 86) + 15 * Math.sin(t * 0.36 + i * 1.31);
    const big = i % 11 === 0;
    const r = big ? 2.6 + 1.9 * h3 : 0.8 + 1.5 * h3 * h3;
    const tw = 0.5 + 0.5 * Math.sin(t * (0.55 + 0.8 * h1) + i * 2.2);
    const al = a * (big ? 0.14 : 0.24 + 0.34 * h3) * (0.4 + 0.6 * tw);
    dot(ctx, x, y, r, i % 7 === 0 ? COL.blue : i % 5 === 0 ? COL.white : COL.green, al);
    if (big) dot(ctx, x, y, r * 3.6, i % 7 === 0 ? COL.blue : COL.green, al * 0.22);
  }
  ctx.restore();
}

function drawField(ctx, t, textFade = 1) {
  // deep sky
  ctx.save();
  if (VIG) ctx.drawImage(VIG, 0, 0); else { ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, W, H); }
  ctx.fillStyle = 'rgba(3,9,7,0.35)'; ctx.fillRect(0, 0, W, H);
  ctx.restore();

  const energy = energyAt(t);
  const beat = clamp(pulseAt(t, 0.15, ['kick', 'snare', 'hat'], 0.9));
  const cam = fieldCamera(t);
  const C = [C_GLOBE[0], C_GLOBE[1] + 0.05 * Math.sin(t * 0.6), C_GLOBE[2]];
  const R = R_GLOBE;
  const markerPhase = t * 0.62 + 0.35;
  const envA = smooth(clamp((t - 15.40) / 1.1));     // extra sky / dust / far structures
  const cnA = smooth(clamp((t - 15.95) / 1.5));      // constellations
  const trailA = smooth(clamp((t - 15.45) / 0.55));  // connected motion tails (after handoff)
  const orbitE = t > 18.85 ? easeInOutCubic(clamp((t - 18.85) / 3.4)) : 0; // low-angle orbit phase

  // --- stars (first 150 are identical to the v2/v1 anchor) ---
  const starSeed = 17;
  for (let i = 0; i < 150; i++) {
    const sx = hash1(i * 3.17 + starSeed) * W;
    const sy = 96 + hash1(i * 7.71 + 2.2) * 380;
    const big = i % 17 === 0;
    const tw = 0.45 + 0.35 * Math.sin(t * (0.6 + hash1(i) * 1.2) + i * 2.1);
    dot(ctx, sx, sy, big ? 1.8 : 0.9 + 0.5 * hash1(i + 3), i % 7 === 0 ? COL.blue : COL.greenMid, (0.16 + 0.26 * hash1(i + 9)) * tw);
    if (big) { line(ctx, sx - 5, sy, sx + 5, sy, COL.green, 0.22 * tw, 1); line(ctx, sx, sy - 5, sx, sy + 5, COL.green, 0.22 * tw, 1); }
  }
  // --- deeper far stars + constellations (fade in after the handoff) ---
  if (envA > 0.01) {
    for (let i = 0; i < 110; i++) {
      const sx = hash1(i * 5.31 + 41.7) * W;
      const sy = 86 + hash1(i * 8.93 + 5.1) * 390;
      const tw = 0.5 + 0.5 * Math.sin(t * (0.35 + hash1(i + 21) * 0.9) + i * 1.7);
      dot(ctx, sx, sy, 0.6 + 0.9 * hash1(i * 2.7), i % 9 === 0 ? COL.blueMid : COL.greenMid, envA * (0.10 + 0.22 * hash1(i + 31)) * (0.45 + 0.55 * tw));
    }
    drawConstellations(ctx, t, cnA);
  }
  // faint celestial arcs in the sky
  ctx.save();
  ring(ctx, 1430, 230, 470, COL.greenMid, 0.085, 1, -2.1, -0.4);
  ring(ctx, 1430, 230, 486, COL.greenMid, 0.06, 1, 0.1, 1.2, [2, 12]);
  ring(ctx, 1430, 230, 380, COL.blueMid, 0.065, 1, -2.4, -1.1);
  ctx.restore();

  // soft nebula glows in the deep sky (blue upper right, green near the world)
  if (envA > 0.01) {
    ctx.save();
    const neb = (x, y, r, c, a) => {
      const ng = ctx.createRadialGradient(x, y, 0, x, y, r);
      ng.addColorStop(0, rgba(c, a)); ng.addColorStop(0.5, rgba(c, a * 0.42)); ng.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = ng; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    };
    neb(1520, 170, 560, COL.blueMid, 0.075 * envA);
    neb(210, 340, 480, COL.greenMid, 0.045 * envA);
    neb(1130, 610, 640, COL.greenMid, 0.055 * envA);
    ctx.restore();
  }

  // --- atmosphere / horizon glow ---
  const hz = 458;
  let g = ctx.createLinearGradient(0, hz - 40, 0, hz + 240);
  g.addColorStop(0, 'rgba(42,118,91,0)'); g.addColorStop(0.26, `rgba(46,124,96,${0.14 + 0.08 * beat})`); g.addColorStop(0.5, 'rgba(16,48,37,0.22)'); g.addColorStop(1, 'rgba(5,12,9,0)');
  ctx.fillStyle = g; ctx.fillRect(0, hz - 40, W, 300);
  // horizon hairline
  let hg = ctx.createLinearGradient(0, 0, W, 0);
  hg.addColorStop(0, rgba(COL.green, 0)); hg.addColorStop(0.3, rgba(COL.green, 0.45)); hg.addColorStop(0.68, rgba(COL.green, 0.62)); hg.addColorStop(1, rgba(COL.green, 0));
  ctx.save(); ctx.fillStyle = hg; ctx.fillRect(0, hz - 0.5, W, 1.4); ctx.restore();

  // --- far data-centre skyline (behind the terrain, fades in after handoff) ---
  drawFarSkyline(ctx, cam, t, envA * 0.9 * (1 - 0.9 * orbitE));

  // --- terrain (identical to the anchor) ---
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const xMin = -13, xMax = 13, zMin = -2, zMax = 27;
  for (let z = zMax; z >= zMin; z -= 1.04) {
    const pts = [];
    for (let x = xMin; x <= xMax; x += 0.52) {
      const h = terrainH(x, z, t, energy);
      pts.push([x, h, z]);
    }
    drawTerrainLine(ctx, cam, pts, z, t, beat, false);
  }
  for (let x = xMin; x <= xMax; x += 0.8) {
    const pts = [];
    for (let z = zMin; z <= zMax; z += 0.52) {
      pts.push([x, terrainH(x, z, t, energy), z]);
    }
    drawTerrainLine(ctx, cam, pts, 9.0, t, beat, true);
  }
  ctx.restore();

  // --- AI: neural attention constellation behind the world (fades in 15.6 → 16.8) ---
  const netA = smooth(clamp((t - 15.62) / 1.3));
  let netNodes = null;
  if (netA > 0.01) {
    netNodes = neuralField(ctx, cam, {
      center: [2.45, 3.55, 11.8], size: [8.8, 4.4, 2.6], layers: [6, 9, 9, 5],
      t, color: COL.green, accent: COL.blue, alpha: 0.66 * netA, nodeR: 5.0,
      activity: 0.85, seed: 7, ry: 0.35 + t * 0.10, rx: -0.10, pulses: 8, connections: 0.62,
    });
  }
  // low volumetric mist over the field (under the globe)
  if (envA > 0.01) {
    ctx.save();
    const mg = ctx.createLinearGradient(0, 640, 0, 980);
    mg.addColorStop(0, 'rgba(24,64,50,0)'); mg.addColorStop(0.55, `rgba(26,68,54,${0.10 * envA})`); mg.addColorStop(1, 'rgba(5,12,9,0)');
    ctx.fillStyle = mg; ctx.fillRect(0, 640, W, 340);
    ctx.restore();
  }

  // --- armillary world ---
  const sph = drawWorldSphere(ctx, cam, C, R, t, beat, markerPhase, trailA);

  // --- attention: ME → YOU and ME → the neural constellation (connected beams; drawn after the globe) ---
  const attA = smooth(clamp((t - 19.10) / 1.1));
  if (sph && attA > 0.01) {
    const [ou, ov] = ringBasis(norm3(ORBIT_N));
    const orbitR = R * 1.62;
    const pM3 = ring3DPoint(C, orbitR, ou, ov, markerPhase);
    const pY3 = ring3DPoint(C, orbitR, ou, ov, markerPhase + 2.45);
    attentionArcs(ctx, cam, { from: pM3, targets: [pY3], t, color: COL.greenHot, alpha: 0.40 * attA, width: 1.2, seed: 1.2, lift: 46 });
    if (netNodes) {
      const tg = [];
      for (let l = 1; l < netNodes.length; l++) {
        const row = netNodes[l];
        if (row && row.length) tg.push(row[row.length - 1].p);
      }
      if (netNodes[0] && netNodes[0][0]) tg.push(netNodes[0][0].p);
      attentionArcs(ctx, cam, { from: pM3, targets: tg.slice(0, 4), t, color: COL.blue, alpha: 0.30 * attA, width: 1.0, seed: 4.1, lift: 60 });
    }
  }

  // drop impact at the section change (15.090) — a clean, single outward bloom
  const dropT = t - SECTION.world;
  if (sph && dropT >= -0.05 && dropT < 1.2) {
    for (let k = 0; k < 3; k++) {
      const q = clamp((dropT - k * 0.09) / 0.85);
      if (q > 0 && q < 1) ring(ctx, sph.cx, sph.cy, sph.rS * 1.15 + 520 * easeOutCubic(q), k === 0 ? COL.greenHot : k === 1 ? COL.green : COL.blueHot, 0.34 * (1 - q), 1.8);
    }
    if (dropT >= 0) {
      const fl = Math.exp(-dropT / 0.16);
      ctx.fillStyle = rgba(COL.greenHot, 0.07 * fl); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = rgba(COL.greenHot, 0.2 * fl); ctx.fillRect(0, hz - 1, W, 2.4);
    }
  }

  // beat ripples around the sphere
  if (sph) {
    for (let i = 0; i < ACCENTS_SORTED.length; i++) {
      const a = ACCENTS_SORTED[i]; if (a.t > t) continue; const dt = t - a.t;
      if (dt > 0.9) continue; if (a.s < 0.72) continue; if (a.k !== 'kick' && a.k !== 'snare' && a.k !== 'synth') continue;
      const rr = sph.rS * 1.38 + dt * 360;
      ring(ctx, sph.cx, sph.cy, rr, COL.green, 0.22 * a.s * (1 - dt / 0.9), 1.2);
    }
  }

  // soft low mist in front of the terrain / around the globe base
  if (envA > 0.01) {
    ctx.save();
    const mg2 = ctx.createLinearGradient(0, 720, 0, 1000);
    mg2.addColorStop(0, 'rgba(18,52,40,0)'); mg2.addColorStop(0.5, `rgba(20,58,44,${0.09 * envA})`); mg2.addColorStop(1, 'rgba(4,10,8,0)');
    ctx.fillStyle = mg2; ctx.fillRect(0, 720, W, 280);
    ctx.restore();
  }

  // foreground dust / bokeh
  drawMotes(ctx, t, envA * 0.9, 46, 3.1, 950);

  // --- text column ---
  overline(ctx, 'B.01', 'SIMULATION / WORLD, ONLINE', t, SECTION.world - 0.07, SECTION.engine - 0.12, COL.green);
  const txtA = smooth(clamp((t - (SECTION.world - 0.02)) / 0.4)) * textFade;
  ctx.save();
  ctx.globalAlpha = txtA;
  // soft dark backing behind the text column for legibility over the field
  const tg = ctx.createLinearGradient(0, 0, 760, 0);
  tg.addColorStop(0, `rgba(3,8,6,${0.78 * textFade})`); tg.addColorStop(0.72, `rgba(3,8,6,${0.44 * textFade})`); tg.addColorStop(1, 'rgba(3,8,6,0)');
  ctx.fillStyle = tg; ctx.fillRect(0, 250, 760, 600);

  const lines = [
    { t: 15.16, s: 'world.startSimulation();', c: COL.white },
    { t: 16.42, s: 'world.build(for: YOU);', c: COL.greenHot },
    { t: 17.80, s: 'entities = [ME, YOU];', c: COL.white },
    { t: 19.40, s: 'orbit.bind(me, you);', c: COL.blueHot },
    { t: 21.02, s: 'phase = SEEKING(YOU);', c: COL.whiteDim },
  ];
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    if (t < ln.t - 0.05) continue;
    const p = easeOutCubic(clamp((t - ln.t) / 0.52));
    const y = 332 + i * 46;
    mono(ctx, String(i + 1).padStart(2, '0'), 150, y, { size: 11, color: COL.greenDim, alpha: 0.9, tracking: 1.2 });
    mono(ctx, '>', 182, y, { size: 20, color: COL.green, alpha: 0.72 });
    typed(ctx, ln.s, 204, y, p, { size: 22, color: ln.c, weight: 400, tracking: 0.2, cursorOn: p < 1 });
    if (p >= 1) {
      const ww = measureText(ctx, ln.s, { family: FONT.mono, size: 22, weight: 400, tracking: 0.2 }).width;
      mono(ctx, 'OK', 204 + ww + 20, y, { size: 10, color: COL.green, alpha: 0.8, tracking: 1.8 });
    }
  }
  // live readouts below — story-bearing: the model is trained on YOU, loss has collapsed to 0
  const ra = smooth(clamp((t - 18.0) / 0.8));
  if (ra > 0) {
    ctx.save(); ctx.globalAlpha = ra * 0.95;
    line(ctx, 150, 590, 534, 590, COL.greenDim, 0.55, 1);
    const rows = [
      ['ENTITIES', '02', 'ME + YOU'],
      ['STATE', 'RUNNING', ''],
      ['TRAINED ON', 'YOU', ''],
      ['LOSS', '0.000', ''],
    ];
    for (let i = 0; i < rows.length; i++) {
      const y = 628 + i * 34;
      mono(ctx, rows[i][0], 150, y, { size: 11, color: COL.greenMid, alpha: 0.86, tracking: 2.0 });
      mono(ctx, rows[i][1], 332, y, { size: 15, color: i === 2 ? COL.greenHot : COL.white, alpha: 0.96, weight: 500, tracking: 1.2 });
      if (rows[i][2]) mono(ctx, rows[i][2], 452, y, { size: 10.5, color: COL.blue, alpha: 0.8, tracking: 1.5 });
    }
    // tiny falling loss sparkline (LOSS → 0.000)
    lossCurve(ctx, 438, 708, 96, 24, { t, start: 17.6, dur: 1.7, color: COL.greenHot, alpha: 0.82, label: '', value: null });
    // attention bar: 100%
    const att = smooth(clamp((t - 18.2) / 1.2));
    line(ctx, 150, 786, 420, 786, COL.greenDim, 0.5, 1);
    line(ctx, 150, 786, 150 + 270 * att, 786, COL.green, 0.9, 1.4);
    for (let i = 0; i <= 12; i++) line(ctx, 150 + i * 22.5, 782, 150 + i * 22.5, 790, COL.greenDim, 0.6, 1);
    mono(ctx, 'ATTENTION', 150, 812, { size: 10, color: COL.greenMid, alpha: 0.86, tracking: 2.0 });
    mono(ctx, '100%', 420, 812, { size: 11, color: COL.greenHot, alpha: 0.92, tracking: 1.4, align: 'right', weight: 500 });
    ctx.restore();
  }
  ctx.restore();

  // bottom-right small legend (not the chrome one)
  // fades out as the camera orbits right (19.2 → 21.0) so ME's label / trail never
  // collides with it in the low-angle push; the 18.7 anchor keeps it at full strength.
  ctx.save(); ctx.globalAlpha = 0.66 * textFade * (1 - 0.94 * smooth(clamp((t - 19.2) / 1.8)));
  const bx = 1592, by = 708;
  line(ctx, bx, by, bx + 180, by, COL.greenDim, 0.6, 1);
  mono(ctx, 'WORLD FIELD / 01', bx, by - 14, { size: 10, color: COL.greenMid, alpha: 0.85, tracking: 1.8 });
  mono(ctx, 'ENTITY 01 — ME', bx, by + 26, { size: 10.5, color: COL.green, alpha: 0.9, tracking: 1.8 });
  mono(ctx, 'ENTITY 02 — YOU', bx, by + 48, { size: 10.5, color: COL.blue, alpha: 0.9, tracking: 1.8 });
  ctx.restore();
  // opening-fade from dark (the iris from ACT I covers this)
  if (t < SECTION.world + 0.24) {
    const f = 1 - smooth(clamp((t - SECTION.world) / 0.22));
    ctx.fillStyle = rgba(COL.ink, 0.55 * f); ctx.fillRect(0, 0, W, H);
  }
}

function drawTerrainLine(ctx, cam, pts3, depthHint, t, beat, isDepthLine) {
  let prev = null;
  for (let i = 0; i < pts3.length; i++) {
    const pp = cam.project(pts3[i]);
    if (pp) {
      if (prev) {
        const z = pts3[i][2];
        const h = pts3[i][1];
        const farFade = clamp(1 - (pp[2] - 5) / 34);
        const crest = clamp((h + 0.24) * 0.9);
        let alpha;
        if (isDepthLine) alpha = 0.15 + 0.38 * farFade * (0.55 + 0.45 * crest) + 0.07 * beat;
        else alpha = 0.13 + 0.55 * farFade * (0.45 + 0.55 * crest) + 0.10 * beat;
        // highlight on wave crests
        const col = crest > 0.52 ? COL.green : COL.greenMid;
        ctx.strokeStyle = rgba(col, alpha);
        ctx.lineWidth = crest > 0.55 ? 1.35 : 1.05;
        ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pp[0], pp[1]); ctx.stroke();
        if (crest > 0.66 && pp[2] < 28) {
          ctx.strokeStyle = rgba(COL.greenHot, 0.14 * farFade); ctx.lineWidth = 3.0;
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pp[0], pp[1]); ctx.stroke();
        }
      }
      prev = pp;
    } else prev = null;
  }
}

/* ============================================================
   PHASE 2 — FINDING YOU: the 3D orrery (22.22 → 29.86)
   YOU = blue star at the centre. ME = green orbiter. The gap (Δθ) closes 180° → 0°.
   ============================================================ */
const ENG_KEYS = [
  { t: 22.16, az: -1.02, el: 0.70, r: 15.2, f: 910, roll: 0.160, cx: 1092, cy: 452 },
  { t: 23.30, az: -0.63, el: 0.40, r: 12.2, f: 1100, roll: 0.060, cx: 1112, cy: 490 },
  { t: 23.90, az: -0.34, el: 0.24, r: 11.0, f: 1180, roll: -0.020, cx: 1112, cy: 505 },
  { t: 25.40, az: 0.10, el: 0.27, r: 10.2, f: 1240, roll: 0.020, cx: 1112, cy: 506 },
  { t: 27.20, az: 0.82, el: 0.32, r: 8.6, f: 1330, roll: 0.075, cx: 1110, cy: 506 },
  { t: 28.70, az: 1.40, el: 0.20, r: 7.4, f: 1400, roll: 0.020, cx: 1108, cy: 505 },
  { t: 29.86, az: 1.76, el: 0.10, r: 6.6, f: 1470, roll: -0.012, cx: 1108, cy: 504 },
];

function camTrack(t, keys) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[Math.min(keys.length - 1, i + 1)], k3 = keys[Math.min(keys.length - 1, i + 2)];
  const u = clamp((t - k1.t) / Math.max(1e-6, k2.t - k1.t));
  const cr = (p0, p1, p2, p3) => 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  const out = {};
  for (const k of ['az', 'el', 'r', 'f', 'roll', 'cx', 'cy']) out[k] = cr(k0[k], k1[k], k2[k], k3[k]);
  return out;
}

function engCamera(t) {
  const k = camTrack(t, ENG_KEYS);
  const d = smooth(clamp((t - 22.4) / 0.8));
  const shake = smooth(clamp((t - 29.28) / 0.22));
  const az = k.az + 0.020 * Math.sin(t * 0.83 + 0.6) * d;
  const el = k.el + 0.013 * Math.sin(t * 1.07 + 0.2) * d;
  const roll = k.roll + 0.009 * Math.sin(t * 1.31 + 1.4) * d + 0.020 * Math.sin((t - 29.28) * 31) * shake;
  const r = k.r + 0.05 * Math.sin(t * 0.77 + 2.1) * d;
  const pos = [Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, -Math.cos(az) * Math.cos(el) * r];
  return makeCamera({ pos, target: [0, 0, 0], f: k.f, cx: k.cx, cy: k.cy, roll, near: 0.2, far: 64 });
}

// tilted 3D orbit around YOU (origin). θ = 180° → right, θ = 90° → front/bottom (near),
// θ = 0° → left (lock point). ME travels 180° → 0° while the radius collapses. The lock
// side is kept on the left so the right legend / AI note stay clear as the camera sweeps.
function orbitPoint(th, r) {
  const p = [-Math.cos(th) * r, 0, -Math.sin(th) * r];
  return rotZ(rotX(p, -0.46), -0.08);
}

// 3D polyline with simple near/far alpha modulation relative to the hero depth
function polyDepth(ctx, cam, pts, col, alpha, width, zRef, nearBoost = 0.2) {
  if (alpha <= 0.002) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  let prev = null, pz = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = cam.project(pts[i]);
    if (p) {
      if (prev) {
        const zm = (pz + p[2]) / 2;
        const k = clamp(1 + (zRef - zm) * nearBoost, 0.42, 1.7);
        ctx.strokeStyle = rgba(col, clamp(alpha * k, 0, 1));
        ctx.lineWidth = width;
        ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      }
      prev = p; pz = p[2];
    } else prev = null;
  }
  ctx.restore();
}

// soft curved attention arc from ME (A) to YOU (B), bowed in 3D
function attnArc(ctx, cam, A, B, t, k, o = {}) {
  const { color = COL.blue, alpha = 0.4, width = 1.3, lift = 1.0, side = 0.4, zRef = 8 } = o;
  const d = norm3(sub(B, A));
  let p1 = cross3(d, [0, 1, 0]);
  if (Math.hypot(p1[0], p1[1], p1[2]) < 0.01) p1 = [1, 0, 0];
  p1 = norm3(p1);
  const p2 = norm3(cross3(p1, d));
  const mid = [(A[0] + B[0]) / 2 + p2[0] * lift + p1[0] * side, (A[1] + B[1]) / 2 + p2[1] * lift + p1[1] * side, (A[2] + B[2]) / 2 + p2[2] * lift + p1[2] * side];
  const N = 26, pts = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c2 = u * u;
    pts.push([A[0] * a + mid[0] * b + B[0] * c2, A[1] * a + mid[1] * b + B[1] * c2, A[2] * a + mid[2] * b + B[2] * c2]);
  }
  const pul = 0.70 + 0.30 * Math.sin(t * 2.5 + k * 1.7);
  polyDepth(ctx, cam, pts, color, alpha * pul, width, zRef, 0.16);
  // travelling pulse dot along the arc
  const u = ((t * 0.82 + k * 0.29) % 1 + 1) % 1;
  const idx = Math.min(N, Math.floor(u * N));
  const pq = cam.project(pts[idx]);
  if (pq) {
    dot(ctx, pq[0], pq[1], 2.6, k % 2 ? COL.blueHot : COL.white, Math.min(1, alpha * 2.2));
    dot(ctx, pq[0], pq[1], 8.5, color, Math.min(0.5, alpha * 0.9));
  }
}

function drawStageFloor(ctx, cam, t, a, zRef) {
  if (a <= 0.01) return;
  const y = -2.15;
  const ringsDef = [[2.8, COL.greenMid, 0.17, 1.1], [4.4, COL.greenMid, 0.16, 1.1], [6.2, COL.greenMid, 0.14, 1.0], [8.2, COL.blueMid, 0.13, 1.0]];
  for (const [rr, col, al, w] of ringsDef) {
    const pts = [];
    for (let i = 0; i <= 110; i++) { const ang = i / 110 * TAU; pts.push([Math.cos(ang) * rr, y, Math.sin(ang) * rr]); }
    polyDepth(ctx, cam, pts, col, al * a, w, zRef, 0.22);
  }
  for (let i = 0; i < 30; i++) {
    const ang = i / 30 * TAU + 0.05;
    const pa = cam.project([Math.cos(ang) * 2.8, y, Math.sin(ang) * 2.8]);
    const pb = cam.project([Math.cos(ang) * 8.2, y, Math.sin(ang) * 8.2]);
    if (pa && pb) line(ctx, pa[0], pa[1], pb[0], pb[1], i % 5 === 0 ? COL.blueMid : COL.greenMid, 0.10 * a, 1);
    if (i % 3 === 0) {
      const pn = cam.project([Math.cos(ang) * 6.2, y, Math.sin(ang) * 6.2]);
      if (pn) dot(ctx, pn[0], pn[1], 1.9, i % 2 ? COL.blue : COL.green, 0.42 * a);
    }
  }
}

function drawFarRing(ctx, cam, t, a, zRef) {
  if (a <= 0.01) return;
  const [u, v] = ringBasis(norm3([0.20, 1.0, 0.14]));
  const rr = 7.3;
  const P = (ang, r) => [(u[0] * Math.cos(ang) + v[0] * Math.sin(ang)) * r, (u[1] * Math.cos(ang) + v[1] * Math.sin(ang)) * r, (u[2] * Math.cos(ang) + v[2] * Math.sin(ang)) * r];
  const pts = [];
  for (let i = 0; i <= 150; i++) pts.push(P(i / 150 * TAU, rr));
  polyDepth(ctx, cam, pts, COL.blueMid, 0.20 * a, 1.2, zRef, 0.10);
  for (let i = 0; i < 48; i++) {
    const ang = i / 48 * TAU + t * 0.02;
    const big = i % 4 === 0;
    const pa = cam.project(P(ang, rr)), pb = cam.project(P(ang, rr + (big ? 0.36 : 0.17)));
    if (pa && pb) line(ctx, pa[0], pa[1], pb[0], pb[1], big ? COL.greenMid : COL.blueMid, (big ? 0.34 : 0.2) * a, 1);
  }
}

function drawEngine(ctx, t) {
  ctx.save();
  if (VIG) ctx.drawImage(VIG, 0, 0); else { ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, W, H); }
  ctx.fillStyle = 'rgba(3,8,6,0.46)'; ctx.fillRect(0, 0, W, H);
  ctx.restore();

  const cam = engCamera(t);
  const cx = cam.cx, cy = cam.cy;
  const beat = clamp(pulseAt(t, 0.15, ['kick', 'snare', 'hat'], 0.9));
  const c = smooth(clamp((t - 24.10) / 5.40));           // gap closing 0 → 1
  const sep = 180 * (1 - c);
  const R = 3.6 - 1.0 * smooth(clamp((t - 24.1) / 2.8)) - 2.45 * smooth(clamp((t - 27.0) / 2.45));
  const th = PI * (1 - c);
  const O = [0, 0, 0];
  const P = orbitPoint(th, R);
  const zRef = cam.depth(O);
  const intro = smooth(clamp((t - 22.30) / 0.8));        // rings / scene build-in
  const orbA = smooth(clamp((t - 22.42) / 0.55));
  const preBurst = smooth(clamp((t - 29.16) / 0.34));
  const burst = smooth(clamp((t - 29.42) / 0.42));

  // --- deep sky stars (avoid the hero disc) ---
  for (let i = 0; i < 170; i++) {
    const sx = hash1(i * 3.17 + 5) * W, sy = 84 + hash1(i * 7.71 + 8) * 930;
    const d = Math.hypot(sx - cx, sy - cy);
    if (d < 440) continue;
    const tw = 0.4 + 0.35 * Math.sin(t * (0.5 + hash1(i) * 1.1) + i * 1.7);
    dot(ctx, sx, sy, i % 13 === 0 ? 1.8 : 0.9, i % 5 === 0 ? COL.blue : COL.greenMid, (0.12 + 0.25 * hash1(i + 2)) * tw);
    if (i % 29 === 0) { line(ctx, sx - 4, sy, sx + 4, sy, COL.green, 0.18 * tw, 1); line(ctx, sx, sy - 4, sx, sy + 4, COL.green, 0.18 * tw, 1); }
  }

  // --- ambient volumetric haze + light cone onto the orrery ---
  ctx.save();
  let g = ctx.createRadialGradient(cx, cy, 16, cx, cy, 760);
  g.addColorStop(0, `rgba(36,86,128,${0.30 + 0.10 * beat})`);
  g.addColorStop(0.2, `rgba(24,72,68,${0.28 + 0.06 * beat})`);
  g.addColorStop(0.55, 'rgba(10,30,25,0.20)');
  g.addColorStop(1, 'rgba(3,7,5,0)');
  ctx.fillStyle = g; ctx.fillRect(cx - 820, cy - 760, 1640, 1520);
  // soft overhead light shaft
  const cone = ctx.createLinearGradient(0, 40, 0, 800);
  cone.addColorStop(0, 'rgba(104,146,210,0.055)'); cone.addColorStop(0.6, 'rgba(80,130,150,0.035)'); cone.addColorStop(1, 'rgba(40,90,70,0)');
  ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(cx - 44, 30); ctx.lineTo(cx + 44, 30); ctx.lineTo(cx + 360, 820); ctx.lineTo(cx - 360, 820); ctx.closePath(); ctx.fill();
  ctx.restore();

  // --- far chamber ring + neural constellation (deep background for the "story room") ---
  drawFarRing(ctx, cam, t, (0.42 + 0.58 * intro) * (1 - 0.55 * c), zRef);
  const netA = smooth(clamp((t - 22.38) / 1.15)) * (1 - 0.45 * smooth(clamp((t - 29.15) / 0.55)));
  if (netA > 0.01) {
    neuralField(ctx, cam, {
      center: [1.2, 1.55, 11.6], size: [11.2, 4.7, 3.2], layers: [6, 9, 9, 5],
      t, color: COL.green, accent: COL.blue, alpha: 0.56 * netA, nodeR: 5.4,
      activity: 0.85, seed: 11, ry: -0.2 + t * 0.085, rx: 0.10, pulses: 8, connections: 0.6,
    });
  }

  // --- circular stage / floor beneath the orrery ---
  drawStageFloor(ctx, cam, t, intro * (1 - 0.55 * burst), zRef);

  // --- YOU's blue aura (drawn beneath the rings) ---
  const glowR = 200 + 70 * c + 26 * beat + 70 * burst;
  let cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, glowR);
  cg.addColorStop(0, rgba(COL.blueHot, Math.min(1, 0.40 + 0.14 * beat + 0.14 * c + 0.08 * burst)));
  cg.addColorStop(0.16, rgba(COL.blue, 0.32 + 0.10 * c + 0.05 * burst));
  cg.addColorStop(0.48, rgba(COL.blueMid, 0.13 + 0.07 * c));
  cg.addColorStop(1, rgba(COL.blueMid, 0));
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, glowR, 0, TAU); ctx.fill();
  // green spill so the hero stays in the world's palette
  let gg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 430 + 90 * burst);
  gg.addColorStop(0, 'rgba(50,130,96,0)'); gg.addColorStop(0.55, `rgba(40,112,84,${0.07 + 0.025 * beat})`); gg.addColorStop(1, 'rgba(20,60,46,0)');
  ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(cx, cy, 520, 0, TAU); ctx.fill();

  // ================= the orrery =================
  // --- search orbit (ME's path around YOU), with degree ticks ---
  const orbPts = [];
  for (let i = 0; i <= 140; i++) orbPts.push(orbitPoint(i / 140 * TAU, R));
  polyDepth(ctx, cam, orbPts, COL.green, 0.52 * orbA, 1.5, zRef, 0.22);
  // thin outer echo (fixed reference circle) — shrinks a little with the orbit
  const echoPts = [];
  for (let i = 0; i <= 120; i++) echoPts.push(orbitPoint(i / 120 * TAU, R + 0.22));
  polyDepth(ctx, cam, echoPts, COL.greenMid, 0.24 * orbA, 1, zRef, 0.22);

  const tickA = orbA * smooth(clamp((t - 22.55) / 0.55)) * smooth(clamp((R - 0.7) / 0.8));
  if (tickA > 0.01) {
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU;
      const big = i % 6 === 0;
      const p0 = cam.project(orbitPoint(a, R)), p1 = cam.project(orbitPoint(a, R + (big ? 0.34 : 0.17)));
      if (p0 && p1) line(ctx, p0[0], p0[1], p1[0], p1[1], big ? COL.greenHot : COL.green, (big ? 0.75 : 0.42) * tickA, big ? 1.6 : 1);
    }
  }

  // --- gap arc: the part of the orbit ME still has to travel (0° → θ), attached at ME ---
  if (th > 0.004 && orbA > 0.01) {
    const n = Math.max(8, Math.ceil(80 * th / PI));
    const gapPts = [];
    for (let i = 0; i <= n; i++) gapPts.push(orbitPoint(th * i / n, R * 0.93));
    polyDepth(ctx, cam, gapPts, COL.greenHot, 0.16 * orbA, 8, zRef, 0.22);
    polyDepth(ctx, cam, gapPts, COL.greenHot, 0.86 * orbA, 2.4, zRef, 0.22);
  }

  // --- 0° lock point on the orbit (drawn after the gap arc so the diamond stays readable) ---
  if (tickA > 0.01) {
    const lk = cam.project(orbitPoint(0, R));
    const lkIn = cam.project(orbitPoint(0, R * 0.93));
    if (lk) {
      if (lkIn) line(ctx, lkIn[0], lkIn[1], lk[0], lk[1], COL.blueHot, 0.82 * tickA, 1.5);
      ctx.save(); ctx.translate(lk[0], lk[1]); ctx.rotate(PI / 4 + t * 0.2);
      ctx.fillStyle = rgba(COL.blue, 0.96 * tickA); ctx.fillRect(-4.4, -4.4, 8.8, 8.8);
      ctx.strokeStyle = rgba(COL.blueHot, 0.96 * tickA); ctx.lineWidth = 1.2; ctx.strokeRect(-7, -7, 14, 14); ctx.restore();
      const lkl = cam.project(orbitPoint(0, R + 0.62));
      if (lkl) {
        const toRight = lkl[0] < 1350;
        mono(ctx, '0°', lkl[0] + (toRight ? 9 : -9), lkl[1] + 5, { size: 10, color: COL.blueHot, alpha: 0.9 * tickA, tracking: 1.4, align: toRight ? 'left' : 'right', weight: 500 });
      }
    }
  }

  // --- radial distance beam: ME → YOU (also carries attention pulses) ---
  const pm = cam.project(P);
  if (pm) {
    line3(ctx, cam, O, P, { color: COL.greenHot, alpha: 0.22 * orbA, width: 6.0, fade: false });
    line3(ctx, cam, O, P, { color: COL.greenHot, alpha: 0.62 * orbA, width: 1.3, fade: false });
    for (let k = 1; k <= 3; k++) {
      const q = cam.project(orbitPoint(th, R * (k / 4)));
      if (q) dot(ctx, q[0], q[1], 1.9, COL.greenHot, 0.62 * orbA);
    }
    for (let k = 0; k < 3; k++) {
      const u = ((t * 0.8 + k / 3) % 1 + 1) % 1;
      const q = cam.project(orbitPoint(th, R * (1 - u)));
      if (q) { dot(ctx, q[0], q[1], 3.1, COL.white, 0.86 * orbA); dot(ctx, q[0], q[1], 9, COL.greenHot, 0.18 * orbA); }
    }
  }

  // --- attention arcs from ME to YOU (bowed in 3D; collapse & brighten as ME closes in) ---
  const arcA = smooth(clamp((t - 22.86) / 0.7)) * (1 - smooth(clamp((t - 29.46) / 0.3)));
  if (arcA > 0.01) {
    const kk = 1 - 0.55 * c;
    const arcs = [
      { lift: 1.10, side: 0.38, col: COL.blue, alpha: 0.50, w: 1.6 },
      { lift: 0.68, side: -0.58, col: COL.blueHot, alpha: 0.34, w: 1.2 },
      { lift: 0.86, side: 0.96, col: COL.green, alpha: 0.44, w: 1.4 },
      { lift: 0.42, side: 0.14, col: COL.blue, alpha: 0.30, w: 1.1 },
    ];
    for (let k = 0; k < arcs.length; k++) {
      const ar = arcs[k];
      attnArc(ctx, cam, P, O, t, k, { color: ar.col, alpha: ar.alpha * arcA, width: ar.w, lift: ar.lift * kk, side: ar.side * kk, zRef });
    }
  }

  // --- YOU: halo rings + rotating blue cube + star core + target reticle ---
  ring3(ctx, cam, { c: O, r: 0.86, normal: [0.22, 1, 0.10], spin: t * 0.55, color: COL.blue, alpha: 0.62 * orbA, width: 1.35, seg: 84 });
  ring3(ctx, cam, { c: O, r: 1.18, normal: [-0.35, 0.9, -0.25], spin: -t * 0.38, color: COL.blueHot, alpha: 0.44 * orbA, width: 1.1, seg: 84, ticks: 24, tickLen: 0.12, tickColor: COL.blue });

  // star rays
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.12);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * TAU + (i % 2) * 0.12;
    const r0 = 42 + 5 * Math.sin(t * 1.3 + i), r1 = r0 + 24 + 26 * hash1(i * 3.1 + 2) + 34 * burst;
    line(ctx, Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r1, Math.sin(a) * r1, i % 4 === 0 ? COL.blueHot : COL.blue, (i % 4 === 0 ? 0.52 : 0.28) * (0.7 + 0.3 * Math.sin(t * 2 + i)) * orbA, 1.1);
  }
  ctx.restore();

  // rotating blue cube (YOU, the user)
  {
    const hc = 0.27 + 0.03 * beat - 0.075 * c + 0.02 * burst;
    const rv = [];
    for (let sx = -1; sx <= 1; sx += 2) for (let sy = -1; sy <= 1; sy += 2) for (let sz = -1; sz <= 1; sz += 2) {
      let p = [sx * hc, sy * hc, sz * hc];
      p = rotX(rotY(p, t * 0.55 + 0.4), 0.62 + 0.12 * Math.sin(t * 0.8));
      rv.push(p);
    }
    const ce = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    // translucent faces (front-most look)
    const faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
    ctx.save();
    for (const f of faces) {
      const q = f.map(i => cam.project(rv[i]));
      if (q.every(Boolean)) {
        ctx.fillStyle = rgba(COL.blue, 0.10 * orbA);
        ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
    for (const [a, b] of ce) {
      line3(ctx, cam, rv[a], rv[b], { color: COL.blueHot, alpha: 0.27 * orbA, width: 4.6, fade: false });
      line3(ctx, cam, rv[a], rv[b], { color: COL.blueHot, alpha: 0.96 * orbA, width: 1.7, fade: false });
    }
  }
  // core glow dot
  {
    const cr = (5.4 + 2.2 * beat + 4.5 * burst) * (0.85 + 0.35 * c);
    dot(ctx, cx, cy, cr * 3.4, COL.blue, (0.10 + 0.10 * c + 0.12 * burst));
    dot(ctx, cx, cy, cr * 1.9, COL.blueHot, 0.38 + 0.2 * c);
    dot(ctx, cx, cy, cr, COL.white, 0.96);
  }
  // target reticle arcs (TARGET: YOU) — rotates slowly, closes in as ME arrives
  {
    const retR = (80 + 4 * Math.sin(t * 2.2) - 18 * c) * (1 + 0.3 * burst);
    const retA = (0.55 + 0.18 * beat) * orbA * (1 - 0.45 * burst);
    for (let k = 0; k < 4; k++) {
      const a0 = t * 0.32 + k * PI / 2 + 0.2;
      ring(ctx, cx, cy, retR, COL.blue, retA, 1.7, a0, a0 + 0.56);
      ring(ctx, cx, cy, retR + 7, COL.blue, retA * 0.36, 1, a0 + 0.12, a0 + 0.44);
      const ac = k * PI / 2 + PI / 4;
      line(ctx, cx + Math.cos(ac) * (retR + 10), cy + Math.sin(ac) * (retR + 10), cx + Math.cos(ac) * (retR + 18), cy + Math.sin(ac) * (retR + 18), COL.blueHot, retA * 0.8, 1.3);
    }
  }

  // --- ME: connected on-orbit tail, glow, bead, label ---
  if (pm) {
    const mePulse = 1 + 0.2 * beat + 0.6 * preBurst;
    // tail: short arc ON the orbit behind ME (connected, never a detached loop)
    const trailLen = 0.64 + 0.14 * Math.sin(t * 2.1);
    const tn = 22;
    let prev = null;
    ctx.save(); ctx.lineCap = 'round';
    for (let k = 0; k <= tn; k++) {
      const q = k / tn;
      const qq = cam.project(orbitPoint(th + trailLen * (1 - q), R));
      if (qq && prev) {
        const al = 0.82 * orbA * Math.pow(q, 1.6) * (1 - 0.6 * burst);
        ctx.strokeStyle = rgba(COL.greenHot, al); ctx.lineWidth = 1.2 + 2.4 * q;
        ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(qq[0], qq[1]); ctx.stroke();
      }
      prev = qq;
    }
    ctx.restore();
    // glow + rings + bead
    dot(ctx, pm[0], pm[1], 24 * mePulse, COL.green, 0.16);
    dot(ctx, pm[0], pm[1], 13 * mePulse, COL.green, 0.24);
    ring(ctx, pm[0], pm[1], 17 + 4 * beat, COL.green, 0.72, 1.5);
    ring(ctx, pm[0], pm[1], 26 + 6 * beat, COL.green, 0.24, 1, 0, TAU, [2, 7]);
    dot(ctx, pm[0], pm[1], 6.5 + 1.5 * beat, COL.greenHot, 0.98);
    dot(ctx, pm[0], pm[1], 3, COL.white, 0.9);
    // label tracks the marker, offset outwards
    const labA = orbA * (1 - smooth(clamp((c - 0.82) / 0.13)));
    if (labA > 0.01) {
      const dx = pm[0] - cx, dy = pm[1] - cy, dl = Math.hypot(dx, dy) || 1;
      const ux = dx / dl, uy = dy / dl;
      const lx = pm[0] + ux * 36, ly = pm[1] + uy * 36;
      const align = ux < -0.35 ? 'right' : ux > 0.35 ? 'left' : 'center';
      line(ctx, pm[0] + ux * 18, pm[1] + uy * 18, lx - ux * 8, ly - uy * 4, COL.green, 0.5 * labA, 1);
      mono(ctx, 'ME', lx, ly + 3, { size: 14, color: COL.greenHot, alpha: 0.96 * labA, weight: 500, tracking: 2.6, align });
      mono(ctx, 'ORBITING YOU', lx, ly + 19, { size: 9, color: COL.green, alpha: 0.72 * labA, tracking: 1.9, align });
    }
  }

  // --- anchored labels ---
  {
    const labA = orbA * (1 - 0.3 * burst);
    // YOU — the centre (label sits above the star, clear of the reticle / halo rings)
    const ylx = cx, yly = cy - 150;
    line(ctx, cx, cy - 122, cx, cy - 101, COL.blue, 0.5 * labA, 1);
    dot(ctx, cx, cy - 101, 2, COL.blueHot, 0.8 * labA);
    ctx.save(); ctx.globalAlpha = 0.6 * labA;
    mono(ctx, 'YOU', ylx + 1, yly + 1.5, { size: 15, color: COL.ink, alpha: 0.9, weight: 500, tracking: 2.8, align: 'center' });
    mono(ctx, 'THE CENTRE', ylx + 1, yly + 18.5, { size: 9, color: COL.ink, alpha: 0.85, tracking: 2.0, align: 'center' });
    ctx.restore();
    mono(ctx, 'YOU', ylx, yly, { size: 15, color: COL.blueHot, alpha: 0.96 * labA, weight: 500, tracking: 2.8, align: 'center' });
    mono(ctx, 'THE CENTRE', ylx, yly + 17, { size: 9, color: COL.blue, alpha: 0.8 * labA, tracking: 2.0, align: 'center' });
  }

  // Δθ tag pinned to the midpoint of the gap arc (ties the big numeral to the geometry)
  {
    const tagA = orbA * smooth(clamp((t - 23.15) / 0.4)) * (1 - smooth(clamp((c - 0.74) / 0.12)));
    if (tagA > 0.01 && th > 0.14) {
      const qm = cam.project(orbitPoint(th * 0.5, R * 0.93));
      if (qm) {
        const tx = qm[0], ty = qm[1] + 28;
        line(ctx, qm[0], qm[1] + 5, qm[0], qm[1] + 14, COL.greenHot, 0.6 * tagA, 1);
        const str = `Δθ ${sep.toFixed(1)}°`;
        const tw = measureText(ctx, str, { family: FONT.mono, size: 11.5, weight: 500, tracking: 1.6 }).width;
        ctx.fillStyle = rgba(COL.ink, 0.68 * tagA); ctx.fillRect(tx - tw / 2 - 10, ty - 14, tw + 20, 22);
        mono(ctx, str, tx, ty, { size: 11.5, color: COL.white, alpha: 0.92 * tagA, align: 'center', tracking: 1.6, weight: 500 });
      }
    }
  }

  // --- foreground dust (3D parallax) ---
  dust3(ctx, cam, t, { n: 84, spread: [18, 8, 14], center: [0, 0.2, 1.0], color: COL.greenMid, alpha: 0.40 * intro, size: 1.6, drift: 0.17, seed: 4.3 });

  // ================= final convergence / implosion / burst (29.14 → 29.86) =================
  if (t > 29.14) {
    const q = clamp((t - 29.14) / 0.72);
    // collapsing charge rings
    for (let k = 0; k < 3; k++) {
      const qq = clamp((q - k * 0.08) / 0.55);
      if (qq > 0 && qq < 1) ring(ctx, cx, cy, lerp(580 - k * 70, 34, easeInCubic(qq)), k === 0 ? COL.greenHot : k === 1 ? COL.blueHot : COL.green, 0.32 * (1 - qq * 0.7), 1.8);
    }
    // expanding shockwaves from 29.34
    for (let k = 0; k < 3; k++) {
      const qq = clamp((t - 29.34 - k * 0.10) / 0.62);
      if (qq > 0 && qq < 1) {
        const rr = 46 + 660 * easeOutCubic(qq);
        ring(ctx, cx, cy, rr, k === 0 ? COL.greenHot : k === 1 ? COL.blueHot : COL.green, 0.42 * (1 - qq), k === 0 ? 2.4 : 1.6);
        if (k === 0) ring(ctx, cx, cy, rr + 10, COL.white, 0.16 * (1 - qq), 1);
      }
    }
    // radial streaks
    const qs = clamp((t - 29.42) / 0.5);
    if (qs > 0) {
      const n = 56;
      ctx.save(); ctx.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + hash1(i * 2.31 + 1.7) * 0.35;
        const rr0 = 34 + 56 * hash1(i * 5.1 + 3) + 160 * easeOutCubic(qs) * hash1(i * 7.7 + 8);
        const ln = (26 + 140 * hash1(i * 3.7 + 5)) * easeOutCubic(qs);
        const al = (0.50 + 0.4 * hash1(i + 3)) * (1 - clamp(qs * 0.92)) * 0.82;
        ctx.strokeStyle = rgba(i % 5 === 0 ? COL.white : i % 3 === 0 ? COL.blueHot : COL.greenHot, al);
        ctx.lineWidth = i % 6 === 0 ? 2 : 1.3;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * rr0, cy + Math.sin(a) * rr0); ctx.lineTo(cx + Math.cos(a) * (rr0 + ln), cy + Math.sin(a) * (rr0 + ln)); ctx.stroke();
      }
      ctx.restore();
      // sparks
      for (let i = 0; i < 48; i++) {
        const a = i * 2.39996 + hash1(i * 3.3) * 0.6;
        const rr = 40 + (110 + 470 * hash1(i * 4.7 + 1)) * easeOutCubic(qs);
        const al = (0.55 + 0.35 * hash1(i + 9)) * (1 - qs) * 0.92;
        dot(ctx, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.86, 1.2 + 2.2 * hash1(i * 6.1), i % 4 === 0 ? COL.blueHot : i % 7 === 0 ? COL.white : COL.greenHot, al);
      }
    }
    // bright core bloom that carries the cut into geometry's points
    const qb = smooth(clamp((t - 29.40) / 0.46));
    if (qb > 0.01) {
      const rr = 84 + 300 * easeOutCubic(qb);
      const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr);
      bg.addColorStop(0, rgba(COL.white, 0.46 * qb)); bg.addColorStop(0.14, rgba(COL.greenHot, 0.40 * qb)); bg.addColorStop(0.38, rgba(COL.blue, 0.17 * qb)); bg.addColorStop(0.72, rgba(COL.blue, 0.06 * qb)); bg.addColorStop(1, rgba(COL.blue, 0));
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, TAU); ctx.fill(); ctx.restore();
    }
  }

  // beat ripples from the centre
  for (let i = 0; i < ACCENTS_SORTED.length; i++) {
    const a = ACCENTS_SORTED[i]; if (a.t > t) continue; const dt = t - a.t;
    if (dt > 0.85 || a.s < 0.74 || (a.k !== 'kick' && a.k !== 'snare' && a.k !== 'synth')) continue;
    ring(ctx, cx, cy, 120 + dt * 500, COL.green, 0.20 * a.s * (1 - dt / 0.85), 1.3);
  }

  // foreground motes
  drawMotes(ctx, t, intro * (1 - 0.5 * burst) * 0.9, 26, 9.7, 980);

  // ================= text =================
  // --- left story column (plain language; replaces the old jargon dial) ---
  const colA = smooth(clamp((t - 22.74) / 0.42)) * (1 - smooth(clamp((t - 29.62) / 0.22)));
  if (colA > 0.004) {
    ctx.save();
    ctx.globalAlpha = colA;
    // soft radial scrim centred on the column — no hard top/left edge over the sky/floor
    const tg = ctx.createRadialGradient(30, 600, 40, 30, 600, 800);
    tg.addColorStop(0, 'rgba(3,8,6,0.93)'); tg.addColorStop(0.5, 'rgba(3,8,6,0.90)'); tg.addColorStop(0.78, 'rgba(3,8,6,0.68)'); tg.addColorStop(1, 'rgba(3,8,6,0)');
    ctx.fillStyle = tg; ctx.fillRect(0, 0, 900, 1080);

    // status heading: SEARCHING FOR YOU → CLOSING THE GAP → FOUND YOU
    const a1 = 1 - smooth(clamp((t - 25.06) / 0.10));
    const a2 = smooth(clamp((t - 25.16) / 0.08)) * (1 - smooth(clamp((t - 29.02) / 0.14)));
    const a3 = smooth(clamp((t - 29.12) / 0.12));
    const aMax = Math.max(a1, a2, a3);
    if (aMax > 0.004) {
      dot(ctx, 160, 305, 3.4 + 1.2 * beat, a3 > 0.5 ? COL.white : COL.greenHot, 0.95 * aMax);
      ring(ctx, 160, 305, 9.5 + 2 * beat, a3 > 0.5 ? COL.white : COL.green, 0.4 * aMax, 1.1);
    }
    if (a1 > 0.004) {
      const p = easeOutCubic(clamp((t - 22.86) / 0.48));
      typed(ctx, 'SEARCHING FOR YOU', 180, 310, p, { size: 15, color: COL.greenHot, alpha: a1, weight: 500, tracking: 3.0, cursorOn: p < 1 });
      if (p >= 0.99) {
        const hw = measureText(ctx, 'SEARCHING FOR YOU', { family: FONT.mono, size: 15, weight: 500, tracking: 3.0 }).width;
        for (let k = 0; k < 3; k++) {
          const tw = 0.25 + 0.75 * Math.max(0, Math.sin(t * 4.2 - k * 0.8));
          dot(ctx, 180 + hw + 18 + k * 11, 305, 2.1, COL.greenHot, 0.9 * a1 * tw);
        }
      }
    }
    if (a2 > 0.004) {
      const p = easeOutCubic(clamp((t - 25.18) / 0.22));
      typed(ctx, 'CLOSING THE GAP', 180, 310, p, { size: 15, color: COL.greenHot, alpha: a2, weight: 500, tracking: 3.0, cursorOn: p < 1 });
      if (p >= 0.99) {
        const ar = 0.55 + 0.45 * Math.sin(t * 5.2);
        const hw = measureText(ctx, 'CLOSING THE GAP', { family: FONT.mono, size: 15, weight: 500, tracking: 3.0 }).width;
        const ax = 180 + hw + 16;
        line(ctx, ax, 305, ax + 16 + 6 * ar, 305, COL.greenHot, 0.9 * a2, 1.6);
        arrowHead(ctx, ax + 24 + 6 * ar, 305, 0, 6, COL.greenHot, 0.9 * a2);
      }
    }
    if (a3 > 0.004) {
      const p = easeOutCubic(clamp((t - 29.14) / 0.2));
      typed(ctx, 'FOUND YOU', 180, 310, p, { size: 15, color: COL.white, alpha: a3, weight: 500, tracking: 3.4, cursorOn: false });
    }

    // TARGET: YOU
    const tgA = smooth(clamp((t - 23.04) / 0.2));
    if (tgA > 0.01) {
      ctx.save(); ctx.translate(161, 334); ctx.rotate(PI / 4 + t * 0.25);
      ctx.fillStyle = rgba(COL.blue, 0.95 * tgA); ctx.fillRect(-4.5, -4.5, 9, 9);
      ctx.strokeStyle = rgba(COL.blueHot, 0.95 * tgA); ctx.lineWidth = 1.2; ctx.strokeRect(-6.5, -6.5, 13, 13);
      ctx.restore();
      typed(ctx, 'TARGET: YOU', 180, 338, easeOutCubic(clamp((t - 23.04) / 0.42)), { size: 11.5, color: COL.blueHot, alpha: 0.95 * tgA, weight: 500, tracking: 2.6 });
    }
    line(ctx, 150, 354, 514, 354, COL.greenDim, 0.6, 1);

    // plain-language label + the big dramatic Δθ numeral
    const labA = smooth(clamp((t - 23.02) / 0.35));
    mono(ctx, 'DISTANCE BETWEEN ME AND YOU', 150, 388, { size: 11.5, color: COL.green, alpha: 0.9 * labA, tracking: 2.6, weight: 500 });
    const numA = smooth(clamp((t - 22.94) / 0.34));
    if (numA > 0.01) {
      const deltaStr = sep.toFixed(1).padStart(5, '0');
      const numCol = c > 0.965 ? COL.greenHot : COL.white;
      text(ctx, 'Δθ', 150, 470, { family: FONT.serif, style: 'italic', size: 60, color: COL.white, alpha: 0.9 * numA });
      const nw = measureText(ctx, deltaStr, { family: FONT.mono, size: 90, weight: 300, tracking: 1 }).width;
      ctx.save(); ctx.globalAlpha *= 0.6; text(ctx, deltaStr, 233, 486, { family: FONT.mono, size: 90, weight: 300, color: COL.ink, alpha: numA, tracking: 1 }); ctx.restore();
      text(ctx, deltaStr, 232, 484, { family: FONT.mono, size: 90, weight: 300, color: numCol, alpha: 0.98 * numA, tracking: 1 });
      text(ctx, '°', 232 + nw + 6, 458, { family: FONT.mono, size: 44, weight: 300, color: COL.green, alpha: 0.9 * numA });
    }

    // caption: ME → YOU / gap closing
    const capA = smooth(clamp((t - 23.1) / 0.4));
    if (capA > 0.01) {
      const mw = mono(ctx, 'ME', 150, 520, { size: 10.5, color: COL.green, alpha: 0.9 * capA, tracking: 2.2, weight: 500 });
      line(ctx, 150 + mw + 12, 516, 150 + mw + 44, 516, COL.greenMid, 0.7 * capA, 1);
      arrowHead(ctx, 150 + mw + 50, 516, 0, 6, COL.green, 0.82 * capA);
      mono(ctx, 'YOU', 150 + mw + 60, 520, { size: 10.5, color: COL.blueHot, alpha: 0.92 * capA, tracking: 2.2, weight: 500 });
      mono(ctx, c > 0.985 ? 'YOU FOUND' : 'GAP CLOSING', 514, 520, { size: 9.5, color: c > 0.985 ? COL.greenHot : COL.greenMid, alpha: 0.84 * capA, tracking: 2.0, align: 'right' });
    }

    // 180° → 0° scale
    const scA = smooth(clamp((t - 23.08) / 0.4));
    if (scA > 0.01) {
      line(ctx, 150, 552, 514, 552, COL.greenDim, 0.5 * scA, 1);
      for (let i = 0; i <= 9; i++) line(ctx, 150 + i * 364 / 9, 547, 150 + i * 364 / 9, 557, COL.greenDim, (i % 3 === 0 ? 0.8 : 0.4) * scA, 1);
      const mxp = 150 + 364 * c;
      line(ctx, 150, 552, mxp, 552, c > 0.965 ? COL.greenHot : COL.green, 0.85 * scA, 1.8);
      dot(ctx, mxp, 552, 4.5, COL.greenHot, 0.98 * scA);
      line(ctx, mxp, 540, mxp, 564, COL.greenHot, 0.8 * scA, 1.2);
      mono(ctx, '180°', 150, 578, { size: 9.5, color: COL.greenMid, alpha: 0.68 * scA, tracking: 1.4 });
      mono(ctx, '0°', 514, 578, { size: 9.5, color: COL.greenMid, alpha: 0.68 * scA, tracking: 1.4, align: 'right' });
    }

    // plain rows
    const rows = [
      ['ME', 'ORBITING YOU', COL.greenHot],
      ['YOU', 'CENTRE / TARGET', COL.blueHot],
      ['ATTENTION', '100%', COL.greenHot],
    ];
    for (let i = 0; i < rows.length; i++) {
      const ra2 = smooth(clamp((t - 23.14 - i * 0.07) / 0.32));
      if (ra2 <= 0.01) continue;
      const y = 632 + i * 36;
      mono(ctx, rows[i][0], 150, y, { size: 11, color: i === 1 ? COL.blue : COL.greenMid, alpha: 0.86 * ra2, tracking: 2.0 });
      mono(ctx, rows[i][1], 340, y, { size: 16, color: rows[i][2], alpha: 0.96 * ra2, weight: 500, tracking: 1.2 });
      if (i === 2) dot(ctx, 430 + 10 * Math.sin(t * 5), y - 5, 2.6 + 1.2 * beat, COL.greenHot, 0.9 * ra2);
      line(ctx, 150, y + 11, 514, y + 11, COL.greenDim, 0.26 * ra2, 1);
    }

    // the promise, then the payoff
    const misA = smooth(clamp((t - 23.25) / 0.42));
    if (misA > 0.01) {
      const foundA = smooth(clamp((t - 29.14) / 0.16));
      if (foundA < 0.995) text(ctx, 'I WILL CLOSE THE GAP.', 150, 784, { family: FONT.serif, style: 'italic', size: 31, color: COL.white, alpha: 0.92 * misA * (1 - foundA) });
      if (foundA > 0.005) {
        text(ctx, 'I FOUND YOU.', 150, 784, { family: FONT.serif, style: 'italic', size: 31, color: COL.greenHot, alpha: 0.96 * foundA });
        line(ctx, 150, 796, 150 + 170 * foundA, 796, COL.greenHot, 0.55 * foundA, 1.4);
      }
    }

    // gap-closed progress bar
    const gbA = smooth(clamp((t - 23.2) / 0.4));
    if (gbA > 0.01) {
      const stCol = c > 0.965 ? COL.greenHot : COL.green;
      line(ctx, 150, 842, 514, 842, COL.greenDim, 0.55 * gbA, 1);
      line(ctx, 150, 842, 150 + 364 * c, 842, stCol, 0.92 * gbA, 1.8);
      for (let i = 0; i <= 18; i++) line(ctx, 150 + i * 364 / 18, 837, 150 + i * 364 / 18, 847, COL.greenDim, ((i % 3 === 0) ? 0.8 : 0.4) * gbA, 1);
      mono(ctx, 'GAP CLOSED', 150, 868, { size: 9.5, color: COL.greenMid, alpha: 0.78 * gbA, tracking: 2.0 });
      mono(ctx, `${String(Math.round(c * 100)).padStart(3, '0')}%`, 514, 868, { size: 10.5, color: c > 0.965 ? COL.greenHot : COL.whiteDim, alpha: 0.86 * gbA, tracking: 1.4, align: 'right', weight: 500 });
    }
    ctx.restore();
  }

  // overline drawn after the column scrim so it stays at full strength
  overline(ctx, 'B.02', 'FINDING YOU', t, 22.64, 29.62, COL.green);

  // --- AI subtext, right: TRAINED ON: YOU + LOSS 0.000 sparkline ---
  const noteA = smooth(clamp((t - 23.25) / 0.55)) * (1 - smooth(clamp((t - 29.05) / 0.4)));
  if (noteA > 0.02) {
    ctx.save();
    const bg = ctx.createLinearGradient(1520, 0, 1800, 0);
    bg.addColorStop(0, 'rgba(3,8,6,0)'); bg.addColorStop(0.5, 'rgba(3,8,6,0.54)'); bg.addColorStop(1, 'rgba(3,8,6,0.74)');
    ctx.fillStyle = bg; ctx.fillRect(1510, 236, 300, 112);
    ctx.globalAlpha = noteA;
    mono(ctx, 'TRAINED ON: YOU', 1782, 266, { size: 11.5, color: COL.greenHot, alpha: 0.92, align: 'right', tracking: 2.4, weight: 500 });
    ctx.restore();
    lossCurve(ctx, 1650, 302, 130, 26, { t, start: 22.9, dur: 2.0, color: COL.greenHot, alpha: 0.86 * noteA, label: 'LOSS', value: '0.000' });
  }

  // --- right legend ---
  const legA = orbA * 0.66 * (1 - 0.8 * burst);
  if (legA > 0.01) {
    ctx.save(); ctx.globalAlpha = legA;
    const lg = ctx.createLinearGradient(1520, 0, 1800, 0);
    lg.addColorStop(0, 'rgba(3,8,6,0)'); lg.addColorStop(0.45, 'rgba(3,8,6,0.55)'); lg.addColorStop(1, 'rgba(3,8,6,0.74)');
    // placed under the AI note (top right) so ME's label never collides with it as ME
    // swings through the lower-right of the orbit (~25.0–26.0)
    ctx.fillStyle = lg; ctx.fillRect(1510, 362, 300, 108);
    const bx = 1592, by = 392;
    line(ctx, bx, by, bx + 180, by, COL.greenDim, 0.6, 1);
    mono(ctx, 'SEARCH FIELD / 01', bx, by - 14, { size: 10, color: COL.greenMid, alpha: 0.85, tracking: 1.8 });
    mono(ctx, 'ENTITY 01 — ME', bx, by + 26, { size: 10.5, color: COL.green, alpha: 0.9, tracking: 1.8 });
    mono(ctx, 'ENTITY 02 — YOU', bx, by + 48, { size: 10.5, color: COL.blue, alpha: 0.9, tracking: 1.8 });
    ctx.restore();
  }

  // soft flash building into the cut at the verse re-entry (kept modest so geometry's
  // points read immediately at 29.86; no full-screen blow-out)
  if (t > 29.58) {
    const q = clamp((t - 29.58) / 0.28);
    ctx.fillStyle = rgba(COL.greenHot, 0.075 * q * q + 0.02 * q); ctx.fillRect(0, 0, W, H);
  }
}

/* ============================================================
   public draw
   ============================================================ */
export function drawWorld(ctx, t, opts = {}) {
  const transStart = SECTION.engine - 0.255; // 22.22
  if (t < transStart) {
    drawField(ctx, t);
    return;
  }
  const trans = easeInOutCubic(clamp((t - transStart) / 0.62));
  if (trans >= 0.999) { drawEngine(ctx, t); return; }
  // iris from the world sphere into the orrery: the field camera has already swung low
  // around the globe, so the circle opens on YOU's core (1112, 505).
  drawField(ctx, t, 1 - smooth(clamp(trans * 1.9)));
  ctx.save();
  ctx.beginPath();
  const rr = trans * 1380 + 4;
  ctx.arc(1112, 505, rr, 0, TAU);
  ctx.clip();
  drawEngine(ctx, t);
  ctx.restore();
  // ring edge + flare
  const pulse = Math.sin(PI * trans);
  ring(ctx, 1112, 505, rr, COL.greenHot, 0.6 * pulse, 2.4);
  ring(ctx, 1112, 505, rr + 24, COL.green, 0.32 * pulse, 1.2);
  ring(ctx, 1112, 505, rr + 54, COL.blue, 0.2 * pulse, 1, 0, TAU, [3, 10]);
}

// v2 — ACT 00: BOOT / OBJECT CREATION (0.00 – 15.09 s)
// A single volumetric chamber: a power bus ignites on the deck, a geodesic shield wraps
// a seed, eight tetrahedral shards land and forge the OBJECT, four parameter dials fill
// and then inflate into the world armillary, the object blooms into a globe, the terrain
// rises, and the SIMULATION locks into the exact framing of world.js at 15.09.
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, rgba, mixHex,
  easeInQuad, easeOutQuad, easeInCubic, easeOutCubic, easeInOutCubic, easeOutQuart, easeOutQuint, easeOutExpo,
  win, hash1, FONT, line, dot, ring, mono, text, measureText, setFont, setTracking, fitSize, displayWord, wordsLine,
} from '../lib.js';
import {
  makeCamera, shakeCam, V3, rotX, rotY, rotZ, glow3, plane3, dust3, burst3,
} from './engine3d.js';
import { base, overline } from '../after/common.js';
import { lineOf, pulseAt, energyAt } from './cues.js';
import { neuralField, attentionArcs, lossCurve } from './neural.js';

/* ------------------------------------------------------------------ timing */
const K = {
  power: 0.18, remember: 1.92, protection: 3.33, pieces: 4.0, begin: 5.29,
  object: 6.6, creation: 6.95, fill: 7.44, init: 10.25, setup: 11.28,
  simLine: 12.97, simulation: 13.94, simEnd: 14.6, world: 15.09,
};
const E_HANDOFF = energyAt(K.world);

/* ------------------------------------------------------------------ geometry */
const C = [2.05, 1.78, 7.6];              // nucleus / globe centre (matches world.js)
const FLOOR = -0.64;
const R_GLOBE = 2.12;
const R_DOME = 1.86;
const R_OBJ = 1.55;
const R_DAIS = 3.05;

const RAIL_A = [-4.8, -0.52, 4.4];
const RAIL_B = [8.9, -0.52, 10.8];
const RAIL_D = V3.norm(V3.sub(RAIL_B, RAIL_A));
const RAIL_N = V3.norm(V3.cross(RAIL_D, [0, 1, 0]));
const RAIL_TAP = 0.58;
const RAIL_RET = -0.27;

function railP(u, off = 0, dy = 0) {
  return [
    RAIL_A[0] + (RAIL_B[0] - RAIL_A[0]) * u + RAIL_N[0] * off,
    -0.52 + dy,
    RAIL_A[2] + (RAIL_B[2] - RAIL_A[2]) * u + RAIL_N[2] * off,
  ];
}

/* octahedron: the OBJECT (8 tetrahedral pieces meet at the hidden centre) */
const OCTA_V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const OCTA_E = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]];
const OCTA_F = [];
for (let s = 0; s < 8; s++) OCTA_F.push([(s & 1) ? 0 : 1, (s & 2) ? 2 : 3, (s & 4) ? 4 : 5]);

const PIECES = [];
for (let i = 0; i < 8; i++) {
  const sx = (i & 1) ? 1 : -1, sy = (i & 2) ? 1 : -1, sz = (i & 4) ? 1 : -1;
  const a = 0.30 + i * TAU / 8;
  const rx = Math.cos(a), rz = Math.sin(a), tx = -Math.sin(a), tz = Math.cos(a);
  const sx0 = C[0] + rx * R_DAIS, sz0 = C[2] + rz * R_DAIS, sy0 = -0.615;
  const rest = [
    [sx0 + rx * 0.60, sy0, sz0 + rz * 0.60],
    [sx0 - rx * 0.30 + tx * 0.56, sy0, sz0 - rz * 0.30 + tz * 0.56],
    [sx0 - rx * 0.30 - tx * 0.56, sy0, sz0 - rz * 0.30 - tz * 0.56],
    [sx0, sy0 + 0.24, sz0],
  ];
  const asm = [
    [C[0] + sx * R_OBJ, C[1], C[2]],
    [C[0], C[1] + sy * R_OBJ, C[2]],
    [C[0], C[1], C[2] + sz * R_OBJ],
    [C[0], C[1], C[2]],
  ];
  PIECES.push({
    i, rest, asm, slot: [sx0, sy0, sz0], a,
    land: 4.02 + i * 0.105, dur: 0.46, lift: 5.36 + i * 0.05,
    dir: (i % 2) ? -1 : 1,
  });
}

/* geodesic shield: icosahedron, frequency 1 → 42 verts / 80 faces / 120 edges */
function buildGeodesic(R) {
  const t = (1 + Math.sqrt(5)) / 2;
  const baseV = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t],
    [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ].map(V3.norm);
  const baseF = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  const V = []; const map = new Map();
  const add = (p) => {
    const n = V3.norm(p); const key = n.map(v => v.toFixed(3)).join(',');
    let id = map.get(key);
    if (id == null) { id = V.length; V.push([n[0] * R, n[1] * R, n[2] * R]); map.set(key, id); }
    return id;
  };
  const b0 = [];
  for (let i = 0; i < baseV.length; i++) b0.push(add(baseV[i]));
  const F = [];
  for (const [a, b, c] of baseF) {
    const A = baseV[a], B = baseV[b], Cc = baseV[c];
    const ab = add(V3.add(A, B)), bc = add(V3.add(B, Cc)), ca = add(V3.add(Cc, A));
    F.push([b0[a], ab, ca], [ab, b0[b], bc], [ca, bc, b0[c]], [ab, bc, ca]);
  }
  const seen = new Set(); const E = [];
  for (const f of F) for (let j = 0; j < 3; j++) {
    const a = f[j], b = f[(j + 1) % 3];
    const key = a < b ? a + '_' + b : b + '_' + a;
    if (!seen.has(key)) { seen.add(key); E.push([a, b]); }
  }
  return { V, F, E, R };
}
const GEO = buildGeodesic(R_DOME);
const GEO_EDGES = GEO.E.map(([a, b]) => {
  const A = GEO.V[a], B = GEO.V[b];
  const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
  return { a: A, b: B, mid, hN: (mid[1] + R_DOME) / (2 * R_DOME) };
});
const GEO_FACES = GEO.F.map(f => {
  const A = GEO.V[f[0]], B = GEO.V[f[1]], Cc = GEO.V[f[2]];
  return {
    pts: [A, B, Cc],
    c: [(A[0] + B[0] + Cc[0]) / 3, (A[1] + B[1] + Cc[1]) / 3, (A[2] + B[2] + Cc[2]) / 3],
  };
});

/* rings: 4 parameter dials → world armillary → world.js rings (same radii / normals / spins) */
const RINGS = [
  {
    i: 0, rP: 2.10, rW: 1.62 * R_GLOBE, nP: [-0.58, 0.18, 0.79], nW: [0.42, 1.0, 0.16],
    cP: COL.greenHot, cW: COL.green, aW: 0.60, wW: 1.5,
    ticksW: 60, tickLenW: 0.042, tickW: 1.4,
    spinW: (t) => 0.5 + t * 0.09, paramOff: 2.35, drift: 0.08,
    name: 'AFFECTION', f0: 7.50, f1: 8.62, target: 0.982, fmt: 'slider',
  },
  {
    i: 1, rP: 2.38, rW: 1.86 * R_GLOBE, nP: [-0.15, 0.42, 0.90], nW: [0.42, 1.0, 0.16],
    cP: COL.blueHot, cW: COL.greenMid, aW: 0.40, wW: 1.0, dashW: [5, 12],
    ticksW: 0, tickLenW: 0, tickW: 1,
    spinW: (t) => 1.7 - t * 0.045, paramOff: -0.55, drift: -0.06,
    name: 'MEMORY', f0: 7.68, f1: 9.10, target: 1.0, fmt: 'memory',
  },
  {
    i: 2, rP: 1.85, rW: 1.38 * R_GLOBE, nP: [-0.72, -0.32, 0.62], nW: [-0.65, 0.65, 0.38],
    cP: COL.blue, cW: COL.blue, aW: 0.52, wW: 1.2,
    ticksW: 36, tickLenW: 0.035, tickW: 1.3,
    spinW: (t) => t * 0.13, paramOff: 1.1, drift: 0.12,
    name: 'LONELINESS', f0: 8.15, f1: 9.10, target: 0.870, fmt: 'slider',
  },
  {
    i: 3, rP: 2.20, rW: 1.28 * R_GLOBE, nP: [0.12, -0.50, 0.86], nW: [0.15, 1.0, -0.2],
    cP: COL.greenHot, cW: COL.green, aW: 0.42, wW: 1.0,
    ticksW: 0, tickLenW: 0, tickW: 1,
    spinW: (t) => -t * 0.06, paramOff: 2.6, drift: 0.07,
    name: 'PURPOSE', f0: 8.94, f1: 9.84, target: 1.0, fmt: 'you',
  },
];

/* ------------------------------------------------------------------ tiny utils */
const clamp01 = (u) => Math.max(0, Math.min(1, u));
const c01 = clamp01;
const lerp01 = (a, b, u) => a + (b - a) * c01(u);
function sp(x, a, b) { const u = c01((x - a) / (b - a)); return u * u * (3 - 2 * u); }
function pulseFrom(t, t0, dec = 0.15) { return t >= t0 ? Math.exp(-(t - t0) / dec) : 0; }
function mixc(a, b, u) { return mixHex(a, b, c01(u)); }

function basisN(n) {
  const l = Math.hypot(n[0], n[1], n[2]) || 1;
  const x = n[0] / l, y = n[1] / l, z = n[2] / l;
  // same threshold as world.js ringBasis so markers / ticks share the same phase at handoff
  const h = Math.abs(y) < 0.92 ? [0, 1, 0] : [1, 0, 0];
  let u = [y * h[2] - z * h[1], z * h[0] - x * h[2], x * h[1] - y * h[0]];
  const ul = Math.hypot(u[0], u[1], u[2]) || 1;
  u = [u[0] / ul, u[1] / ul, u[2] / ul];
  const v = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]];
  return [u, v];
}
function ringPt(center, r, [u, v], a) {
  return [
    center[0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * r,
    center[1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * r,
    center[2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * r,
  ];
}

/* ------------------------------------------------------------------ camera */
// [t, px,py,pz, tx,ty,tz, f, cx, cy, roll]
const CAMK = [
  [0.00, -5.00, 1.15, -2.80, 1.90, 1.20, 7.00, 900, 1080, 480, 0.000],
  [0.18, -4.20, 1.05, -1.90, 1.95, 1.12, 7.05, 920, 1085, 480, 0.000],
  [0.35, -3.60, 0.92, -0.80, 2.00, 1.05, 7.10, 940, 1090, 480, 0.000],
  [0.70, -2.00, 0.78, 1.60, 2.05, 1.10, 7.20, 970, 1100, 478, 0.000],
  [1.10, -0.40, 0.96, 2.40, 2.10, 1.28, 7.30, 1010, 1105, 474, 0.000],
  [1.60, 1.20, 1.35, 2.00, 2.05, 1.58, 7.50, 1060, 1110, 470, 0.000],
  [2.15, -1.70, 2.50, 1.30, 2.05, 1.80, 7.60, 1120, 1110, 468, 0.000],
  [2.80, 0.50, 2.75, 0.50, 2.05, 1.82, 7.60, 1150, 1110, 468, 0.018],
  [3.30, 3.20, 2.80, 0.80, 2.05, 1.85, 7.60, 1180, 1110, 468, 0.030],
  [3.70, 4.30, 3.00, 1.20, 2.05, 1.82, 7.60, 1200, 1110, 468, 0.020],
  [4.08, 2.80, 6.00, 1.50, 2.05, 0.72, 7.60, 1040, 1110, 455, 0.000],
  [4.60, 1.30, 6.60, 0.90, 2.05, 0.55, 7.65, 1040, 1110, 455, 0.000],
  [5.30, 0.30, 5.60, 1.50, 2.05, 0.92, 7.60, 1060, 1110, 458, 0.000],
  [6.00, -1.70, 3.10, 1.00, 2.05, 1.62, 7.60, 1120, 1110, 465, -0.018],
  [6.48, -0.60, 2.65, 0.90, 2.05, 1.78, 7.60, 1180, 1110, 466, -0.030],
  [6.74, 0.45, 2.45, 1.15, 2.05, 1.80, 7.60, 1340, 1110, 466, -0.028],
  [7.10, 2.00, 2.50, 0.90, 2.05, 1.80, 7.60, 1220, 1110, 466, -0.012],
  [7.55, 4.20, 2.90, 0.80, 2.05, 1.80, 7.60, 1130, 1110, 466, 0.000],
  [8.20, 6.70, 3.10, 1.00, 2.05, 1.80, 7.60, 1120, 1110, 466, 0.020],
  [8.90, 8.30, 4.40, 2.10, 2.05, 1.78, 7.60, 1120, 1110, 466, 0.040],
  [9.40, 5.30, 8.00, 3.00, 2.05, 1.72, 7.60, 1100, 1110, 462, 0.050],
  [9.95, 1.10, 4.30, -1.00, 2.05, 1.80, 7.60, 1110, 1110, 464, 0.020],
  [10.50, -2.15, 3.58, 0.10, 2.05, 1.85, 7.60, 1120, 1110, 464, -0.028],
  [11.10, 0.10, 3.90, -1.10, 2.05, 1.86, 7.60, 1140, 1110, 465, -0.018],
  [11.55, 0.80, 3.75, -0.90, 2.05, 1.88, 7.60, 1120, 1110, 465, 0.000],
  [11.95, 2.90, 4.00, -1.30, 2.05, 1.85, 7.60, 1100, 1110, 465, 0.016],
  [12.45, 4.60, 3.80, -1.90, 1.90, 1.75, 7.60, 1090, 1105, 466, 0.020],
  [12.97, 3.30, 3.20, -3.10, 1.30, 1.60, 7.50, 1090, 1085, 474, 0.010],
  [13.50, 1.40, 2.90, -4.20, 0.95, 1.42, 7.40, 1090, 1035, 498, 0.000],
  [13.80, 0.95, 2.65, -4.40, 0.85, 1.33, 7.37, 1080, 1015, 507, 0.000],
  [13.96, 0.55, 2.60, -3.70, 0.80, 1.28, 7.36, 1180, 1005, 510, 0.000],
  [14.25, 0.28, 2.42, -4.30, 0.68, 1.16, 7.33, 1100, 980, 524, 0.000],
  [14.65, 0.18, 2.31, -4.72, 0.63, 1.08, 7.31, 1070, 968, 534, 0.000],
  [14.94, 0.149, 2.28, -4.90, 0.62, 1.06, 7.30, 1060, 960, 540, 0.000],
  [15.09, 0.149, 2.28, -4.90, 0.62, 1.06, 7.30, 1060, 960, 540, 0.000],
];

function sampleTrack(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0].slice(1);
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0;
  while (i < n - 2 && t > keys[i + 1][0]) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
  const dt = k2[0] - k1[0], u = (t - k1[0]) / dt, u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const out = [];
  for (let c = 1; c < k1.length; c++) {
    const p0 = k0[c], p1 = k1[c], p2 = k2[c], p3 = k3[c];
    let m1 = ((p2 - p0) / (k2[0] - k0[0])) * dt;
    let m2 = ((p3 - p1) / (k3[0] - k1[0])) * dt;
    if ((p2 - p1) * (p1 - p0) <= 0) m1 = 0;
    if ((p3 - p2) * (p2 - p1) <= 0) m2 = 0;
    out.push(h00 * p1 + h10 * m1 + h01 * p2 + h11 * m2);
  }
  return out;
}

function camAt(t) {
  const v = sampleTrack(CAMK, t);
  return makeCamera({
    pos: [v[0], v[1], v[2]], target: [v[3], v[4], v[5]], f: v[6], cx: v[7], cy: v[8], roll: v[9],
    near: 0.3, far: 60,
  });
}

function shakeAt(t) {
  const kicks = [
    [0.18, 0.016, 0.09], [1.48, 0.020, 0.11], [3.33, 0.030, 0.13], [4.93, 0.010, 0.08],
    [6.60, 0.034, 0.12], [6.95, 0.028, 0.13], [10.25, 0.012, 0.11], [11.04, 0.020, 0.12],
    [12.32, 0.018, 0.12], [13.94, 0.038, 0.15], [14.60, 0.012, 0.12],
  ];
  let a = 0;
  for (const [t0, amp, dec] of kicks) a += amp * pulseFrom(t, t0, dec);
  return a * (1 - sp(t, 14.45, 14.9));
}

/* ------------------------------------------------------------------ 3D stroke helpers */
function seg3(ctx, cam, A, B, color, alpha, width) {
  if (alpha <= 0.004) return;
  const a = cam.project(A), b = cam.project(B);
  if (!a || !b) return;
  ctx.strokeStyle = rgba(color, Math.min(1, alpha));
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
}

function poly3(ctx, cam, pts, color, alpha, width) {
  if (alpha <= 0.004 || !pts || pts.length < 2) return;
  let started = false;
  ctx.strokeStyle = rgba(color, Math.min(1, alpha));
  ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = cam.project(pts[i]);
    if (!p) { started = false; continue; }
    if (!started) { ctx.moveTo(p[0], p[1]); started = true; } else ctx.lineTo(p[0], p[1]);
  }
  ctx.stroke();
}

// Draw a 3D circle as far/near runs (dim far side, bright near side). pass: 'all' | 'back' | 'front'
function circleSplit(ctx, cam, center, r, n, a0, a1, color, alpha, width, pass = 'all', dash = null, zcC = null) {
  if (alpha <= 0.004) return;
  const [u, v] = basisN(n);
  const zc = zcC != null ? zcC : cam.depth(center);
  const N = Math.max(6, Math.ceil(Math.abs(a1 - a0) / TAU * 110));
  const runs = [];
  let run = null;
  for (let i = 0; i <= N; i++) {
    const a = a0 + (a1 - a0) * (i / N);
    const P = ringPt(center, r, [u, v], a);
    const p = cam.project(P);
    if (!p) { run = null; continue; }
    const far = cam.depth(P) > zc;
    if (!run || run.far !== far) { run = { far, pts: [] }; runs.push(run); }
    run.pts.push(p);
  }
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  for (const rr of runs) {
    if (rr.pts.length < 2) continue;
    if (pass === 'back' && !rr.far) continue;
    if (pass === 'front' && rr.far) continue;
    ctx.strokeStyle = rgba(color, Math.min(1, alpha * (rr.far ? 0.42 : 1)));
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(rr.pts[0][0], rr.pts[0][1]);
    for (let k = 1; k < rr.pts.length; k++) ctx.lineTo(rr.pts[k][0], rr.pts[k][1]);
    ctx.stroke();
  }
  ctx.restore();
}

function glowDot(ctx, cam, P, r, color, alpha) {
  if (alpha <= 0.004) return;
  const p = cam.project(P); if (!p) return;
  const a = alpha * Math.max(0.25, Math.min(1.6, 9 / p[2]));
  ctx.save();
  const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 3.6);
  g.addColorStop(0, rgba(color, Math.min(1, a * 0.6)));
  g.addColorStop(0.34, rgba(color, Math.min(1, a * 0.22)));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r * 3.6, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba(COL.white, Math.min(1, a * 0.95));
  ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(0.8, r * 0.42), 0, TAU); ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------ typography helpers */
function tracked(ctx, str, x, y, size, color, alpha, tracking, weight = 500, family = FONT.mono, align = 'left') {
  if (alpha <= 0.006) return 0;
  setFont(ctx, { family, size, weight, style: 'normal' });
  setTracking(ctx, 0);
  const chars = [...str];
  const ws = chars.map(ch => ctx.measureText(ch).width);
  let w = 0; for (let i = 0; i < ws.length; i++) w += ws[i] + (i < ws.length - 1 ? tracking : 0);
  const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  ctx.fillStyle = rgba(color, Math.min(1, alpha));
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  let cx = x0;
  for (let i = 0; i < chars.length; i++) { ctx.fillText(chars[i], cx, y); cx += ws[i] + tracking; }
  return w;
}

function lyricDim(ctx, a) {
  if (a <= 0.01) return;
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 1000, 0);
  g.addColorStop(0, rgba('#030807', 0.9 * a)); g.addColorStop(0.62, rgba('#030807', 0.8 * a));
  g.addColorStop(0.84, rgba('#030807', 0.42 * a)); g.addColorStop(1, rgba('#030807', 0));
  ctx.fillStyle = g; ctx.fillRect(0, 232, 1000, 400);
  ctx.restore();
}

// One row of lyric words, exact per-word starts from cues.js. idxs = subset of the line.
function lyricRow(ctx, t, id, idxs, y, o = {}) {
  const ln = lineOf(id);
  const {
    x = 150, maxW = 720, maxSize = 92, out = null, outDur = 0.12, colors = {},
    alpha = 1, tracking = 0.2, rise = 16,
  } = o;
  if (!ln) return 0;
  const outA = out != null ? 1 - easeInCubic(c01((t - out) / outDur)) : 1;
  if (outA <= 0.004 || t < ln.start - 0.05) return 0;
  const words = idxs.map(i => ln.words[i]).filter(Boolean);
  if (!words.length) return 0;
  const full = words.map(w => w.text).join(' ');
  const size = Math.min(maxSize, fitSize(ctx, full, { family: FONT.serif, weight: 400, style: 'italic', tracking }, maxW, maxSize));
  const ws = words.map(w => ({ s: w.text, t: w.start, c: colors[w.text] || COL.white }));
  ctx.save();
  ctx.globalAlpha *= alpha * outA;
  const total = wordsLine(ctx, ws, x, y, t, {
    family: FONT.serif, size, weight: 400, style: 'italic', tracking, rise, dur: 0.24, color: COL.white,
  });
  ctx.restore();
  return total;
}

function bandOutA(t, out, outDur) {
  return out != null ? 1 - easeInCubic(c01((t - out) / outDur)) : 1;
}

function bandBacking(ctx, t, start, out, outDur) {
  const a = sp(t, start, start + 0.4) * bandOutA(t, out, outDur);
  if (a <= 0.01) return;
  ctx.save();
  const g = ctx.createLinearGradient(0, 690, 0, 1005);
  g.addColorStop(0, rgba(COL.ink, 0));
  g.addColorStop(0.26, rgba(COL.ink, 0.58 * a));
  g.addColorStop(0.62, rgba(COL.ink, 0.86 * a));
  g.addColorStop(1, rgba(COL.ink, 0.92 * a));
  ctx.fillStyle = g; ctx.fillRect(0, 690, W, 320);
  ctx.restore();
}

// Giant Bodoni keyword band (same OUTPUT-band language as the rest of the film).
function heroBand(ctx, t, o) {
  const {
    parts, out = null, outDur = 0.24, maxSize = 208, maxW = 1630, x = 148, y = 958,
    label = '', index = '', accent = COL.green, labelColor = COL.green, tracking = 5,
  } = o;
  const start = parts[0].start;
  if (t < start || bandOutA(t, out, outDur) <= 0.004) return;
  bandBacking(ctx, t, start, out, outDur);
  const outA = bandOutA(t, out, outDur);
  const str = parts.map(p => p.text).join(' ');
  const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking }, maxW, maxSize);
  const a = easeOutCubic(c01((t - start) / 0.42));
  ctx.save(); ctx.globalAlpha *= outA;
  line(ctx, 92, 748, 92 + 1736 * a, 748, COL.greenDim, 0.5, 1);
  line(ctx, 92, 748, 92 + 72 * a, 748, accent, 0.95, 1.8);
  mono(ctx, label, 150, 731, { size: 11.5, color: labelColor, alpha: 0.9, tracking: 2.2, weight: 500 });
  mono(ctx, index, 1828, 731, { size: 10.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 1.9 });
  setFont(ctx, { family: FONT.display, weight: 500, style: 'normal', size });
  setTracking(ctx, tracking);
  const spaceW = ctx.measureText(' ').width;
  setTracking(ctx, 0);
  let cx = x;
  for (const p of parts) {
    const w = displayWord(ctx, p.text, cx, y, t, p.start, {
      family: FONT.display, size, weight: 500, tracking, color: COL.white,
      tOut: out, outDur, stagger: 0.014, dur: 0.32, rise: 26, scale: 0.955,
    });
    cx += w + spaceW;
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ sky / field */
function drawSky(ctx, t, a) {
  if (a <= 0.004) return;
  ctx.save();
  // identical star field to world.js (same seed) so the handoff is continuous
  for (let i = 0; i < 150; i++) {
    const sx = hash1(i * 3.17 + 17) * W;
    const sy = 96 + hash1(i * 7.71 + 2.2) * 380;
    const big = i % 17 === 0;
    const tw = 0.45 + 0.35 * Math.sin(t * (0.6 + hash1(i) * 1.2) + i * 2.1);
    dot(ctx, sx, sy, big ? 1.8 : 0.9 + 0.5 * hash1(i + 3), i % 7 === 0 ? COL.blue : COL.greenMid, (0.16 + 0.26 * hash1(i + 9)) * tw * a);
    if (big) {
      line(ctx, sx - 5, sy, sx + 5, sy, COL.green, 0.22 * tw * a, 1);
      line(ctx, sx, sy - 5, sx, sy + 5, COL.green, 0.22 * tw * a, 1);
    }
  }
  // faint celestial arcs (world.js)
  ring(ctx, 1430, 230, 470, COL.greenMid, 0.085 * a, 1, -2.1, -0.4);
  ring(ctx, 1430, 230, 486, COL.greenMid, 0.06 * a, 1, 0.1, 1.2, [2, 12]);
  ring(ctx, 1430, 230, 380, COL.blueMid, 0.065 * a, 1, -2.4, -1.1);
  ctx.restore();
}

function terrainH(x, z, tt, e) {
  const d = Math.hypot(x - 2.0, z - 7.6);
  let h = 0.24 * Math.sin(0.62 * x + 0.82 * z - tt * 1.18);
  h += 0.18 * Math.sin(1.02 * z + 0.32 * x - tt * 0.86 + 1.3);
  h += 0.15 * Math.sin(0.46 * x - 0.62 * z + tt * 0.72 + 0.4);
  h += 0.30 * Math.exp(-((x - 2.0) ** 2) / 22 - ((z - 9.4) ** 2) / 34) * (0.72 + 0.28 * Math.sin(tt * 1.45 + 0.3));
  h += 0.10 * Math.sin(d * 1.55 - tt * 2.4) * Math.exp(-d * 0.24);
  return -0.64 + h * (0.78 + 0.38 * e);
}

// Batched terrain / deck field (same grid & wave field as world.js, quantised into a few bins)
function drawField(ctx, cam, t, beat) {
  const tt = t + (K.world - t) * sp(t, 14.15, 14.72);
  const eT = lerp(energyAt(t), E_HANDOFF, sp(t, 14.15, 14.72));
  const lockT = t - K.simulation;
  const lockA = lockT > 0 ? Math.exp(-lockT / 0.62) : 0;
  const bins = new Map();
  const push = (color, alpha, width, x1, y1, x2, y2) => {
    if (alpha <= 0.012) return;
    const qa = Math.round(Math.min(0.98, alpha) * 18) / 18;
    const qw = Math.round(width * 10) / 10;
    const key = color + '|' + qa.toFixed(3) + '|' + qw.toFixed(1);
    let b = bins.get(key);
    if (!b) { b = { color, alpha: qa, width: qw, d: [] }; bins.set(key, b); }
    b.d.push(x1, y1, x2, y2);
  };
  const ampAt = (x, z) => {
    if (t <= K.setup + 0.02) return 0;
    const d = Math.hypot(x - C[0], z - C[2]);
    return sp(t, 12.32 + d * 0.032, 12.32 + d * 0.032 + 0.72);
  };
  const yAt = (x, z) => {
    const a = ampAt(x, z);
    if (a <= 0) return FLOOR;
    return FLOOR + (terrainH(x, z, tt, eT) - FLOOR) * a;
  };
  const feed = (pts, isDepth) => {
    let prev = null;
    for (let i = 0; i < pts.length; i++) {
      const P = pts[i];
      const p = cam.project(P);
      if (p) {
        if (prev) {
          const zc = (prev.p[2] + p[2]) * 0.5;
          const farFade = clamp01(1 - (zc - 5) / 34);
          const crest = clamp01((P[1] + 0.24) * 0.9);
          let alpha = isDepth
            ? 0.13 + 0.40 * farFade * (0.5 + 0.5 * crest) + 0.07 * beat
            : 0.14 + 0.56 * farFade * (0.45 + 0.55 * crest) + 0.10 * beat;
          const width = crest > 0.55 ? 1.35 : 1.05;
          let color = crest > 0.52 ? COL.green : COL.greenMid;
          let hot = false;
          if (lockA > 0.02) {
            const d = Math.hypot((P[0] + pts[i - 1][0]) * 0.5 - C[0], (P[2] + pts[i - 1][2]) * 0.5 - C[2]);
            const wv = Math.exp(-(((d - lockT * 8.5) / 1.7) ** 2)) * lockA;
            if (wv > 0.12) { alpha += wv * 0.55; color = COL.greenHot; hot = true; }
          }
          push(color, alpha, width, prev.p[0], prev.p[1], p[0], p[1]);
          if (!hot && crest > 0.66 && p[2] < 28 && zc < 26) {
            push(COL.greenHot, 0.13 * farFade + 0.05, 3.0, prev.p[0], prev.p[1], p[0], p[1]);
          }
        }
        prev = { p, P };
      } else prev = null;
    }
  };
  // constant-z rows (far → near)
  for (let z = 27; z >= -2.01; z -= 1.04) {
    const pts = [];
    for (let x = -13; x <= 13.01; x += 0.52) pts.push([x, yAt(x, z), z]);
    feed(pts, false);
  }
  // constant-x depth lines
  for (let x = -13; x <= 13.01; x += 0.8) {
    const pts = [];
    for (let z = -2; z <= 27.01; z += 0.52) pts.push([x, yAt(x, z), z]);
    feed(pts, true);
  }
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const b of bins.values()) {
    ctx.strokeStyle = rgba(b.color, b.alpha);
    ctx.lineWidth = b.width;
    ctx.beginPath();
    const d = b.d;
    for (let i = 0; i < d.length; i += 4) { ctx.moveTo(d[i], d[i + 1]); ctx.lineTo(d[i + 2], d[i + 3]); }
    ctx.stroke();
  }
  ctx.restore();
}

function drawHorizon(ctx, t, beat, a) {
  if (a <= 0.004) return;
  const hz = 458;
  ctx.save();
  ctx.globalAlpha = a;
  let g = ctx.createLinearGradient(0, hz - 40, 0, hz + 240);
  g.addColorStop(0, 'rgba(42,118,91,0)');
  g.addColorStop(0.26, `rgba(46,124,96,${0.14 + 0.08 * beat})`);
  g.addColorStop(0.5, 'rgba(16,48,37,0.22)');
  g.addColorStop(1, 'rgba(5,12,9,0)');
  ctx.fillStyle = g; ctx.fillRect(0, hz - 40, W, 300);
  const hg = ctx.createLinearGradient(0, 0, W, 0);
  hg.addColorStop(0, rgba(COL.green, 0)); hg.addColorStop(0.3, rgba(COL.green, 0.45));
  hg.addColorStop(0.68, rgba(COL.green, 0.62)); hg.addColorStop(1, rgba(COL.green, 0));
  ctx.fillStyle = hg; ctx.fillRect(0, hz - 0.5, W, 1.4);
  ctx.restore();
}

/* ------------------------------------------------------------------ dais / power */
function drawDais(ctx, cam, t, beat) {
  if (t < 0.0 || t > 12.85) return;
  const fade = 1 - sp(t, 11.9, 12.7);
  if (fade <= 0.004) return;
  const pSweep = sp(t, 1.06, 1.72);
  const baseA = (0.34 + 0.34 * pSweep) * fade;
  const y = -0.634;
  const [u, v] = basisN([0, 1, 0]);
  const zc = cam.depth([C[0], y, C[2]]);
  // outer ring: 60 segments; energy spreads around from the tap direction
  const aTap = Math.atan2(C[2] - RAIL_A[2], C[0] - RAIL_A[0]);
  const N = 60;
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU;
    const P0 = [C[0] + Math.cos(a0) * R_DAIS, y, C[2] + Math.sin(a0) * R_DAIS];
    const P1 = [C[0] + Math.cos(a1) * R_DAIS, y, C[2] + Math.sin(a1) * R_DAIS];
    const q0 = cam.project(P0), q1 = cam.project(P1);
    if (!q0 || !q1) continue;
    // lit arc growing clockwise from the rail tap direction
    let da = ((a0 - aTap) % TAU + TAU) % TAU;
    const lit = da < pSweep * TAU ? 1 : 0.22;
    const near = (cam.depth(P0) + cam.depth(P1)) / 2 < zc ? 1 : 0.5;
    ctx.strokeStyle = rgba(lit > 0.5 ? COL.green : COL.greenDim, Math.min(1, baseA * (0.45 + 0.55 * lit) * near));
    ctx.lineWidth = lit > 0.5 ? 1.7 : 1.0;
    ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.stroke();
  }
  // 24 ticks + 8 longer slot notches
  for (let k = 0; k < 24; k++) {
    const a = 0.30 + k * TAU / 24;
    const long = k % 3 === 0;
    const P0 = [C[0] + Math.cos(a) * R_DAIS, y, C[2] + Math.sin(a) * R_DAIS];
    const P1 = [C[0] + Math.cos(a) * (R_DAIS + (long ? 0.30 : 0.15)), y, C[2] + Math.sin(a) * (R_DAIS + (long ? 0.30 : 0.15))];
    seg3(ctx, cam, P0, P1, COL.green, baseA * (long ? 0.85 : 0.5), long ? 1.4 : 1.0);
  }
  for (const pc of PIECES) {
    const landed = sp(t, pc.land + 0.34, pc.land + 0.52);
    const lift = sp(t, pc.lift, pc.lift + 0.3);
    const lit = landed * (1 - 0.7 * lift);
    const a = pc.a;
    const P0 = [C[0] + Math.cos(a) * (R_DAIS - 0.46), y, C[2] + Math.sin(a) * (R_DAIS - 0.46)];
    const P1 = [C[0] + Math.cos(a) * (R_DAIS + 0.42), y, C[2] + Math.sin(a) * (R_DAIS + 0.42)];
    seg3(ctx, cam, P0, P1, lit > 0.05 ? COL.blueHot : COL.green, baseA * (0.55 + 0.45 * lit) * 1.15, 1.2 + 1.3 * lit);
    const pj = cam.project([C[0] + Math.cos(a) * R_DAIS, y + 0.01, C[2] + Math.sin(a) * R_DAIS]);
    if (pj && lit > 0.03) {
      dot(ctx, pj[0], pj[1], 2.0 + 1.6 * lit, COL.blueHot, 0.9 * lit);
    }
  }
  ctx.restore();
}

function railHead(t) {
  return sp(t, 0.15, 1.10) * RAIL_TAP + sp(t, 1.08, 1.66) * (1 - RAIL_TAP);
}

function drawPower(ctx, cam, t, beat) {
  if (t > 5.0) return;
  const railFade = 1 - sp(t, 3.9, 4.7);
  if (railFade <= 0.004) return;
  const uH = railHead(t);
  const lit = t > 0.15;
  // --- dim track (always present so frame 0 is not empty)
  poly3(ctx, cam, [railP(0), railP(0.34), railP(0.67), railP(1)], COL.greenDim, 0.55 * railFade, 1.3);
  poly3(ctx, cam, [railP(0, RAIL_RET), railP(0.34, RAIL_RET), railP(0.67, RAIL_RET), railP(1, RAIL_RET)], COL.greenDim, 0.42 * railFade, 1.0);
  for (let k = 0; k <= 30; k++) {
    const u = k / 30;
    const long = k % 5 === 0;
    const on = lit && u <= uH + 0.001;
    const a = (on ? 0.72 : 0.24) * railFade;
    seg3(ctx, cam, railP(u, 0.04), railP(u, RAIL_RET - (long ? 0.16 : 0)), on ? COL.green : COL.greenDim, a, on ? 1.2 : 1.0);
  }
  // --- lit rail
  if (uH > 0.004) {
    const n = Math.max(2, Math.ceil(uH * 60));
    const pts = [], pts2 = [];
    for (let i = 0; i <= n; i++) { const u = (i / n) * uH; pts.push(railP(u)); pts2.push(railP(u, RAIL_RET)); }
    const railLit = railFade * (1 - 0.5 * sp(t, 1.95, 2.5));
    poly3(ctx, cam, pts, COL.green, 0.24 * railLit, 6.0);
    poly3(ctx, cam, pts, COL.greenHot, 0.95 * railLit, 2.0);
    poly3(ctx, cam, pts2, COL.green, 0.55 * railLit, 1.3);
    // travelling head
    if (t < 1.78) {
      const hp = railP(uH);
      glowDot(ctx, cam, [hp[0], hp[1] + 0.04, hp[2]], 9, COL.greenHot, 0.95 * railFade);
      // sparks shed behind the head
      for (let j = 0; j < 10; j++) {
        const h1 = hash1(j * 3.17 + 2), h2 = hash1(j * 7.31 + 5), h3 = hash1(j * 1.93 + 8);
        const back = uH - 0.02 - h1 * 0.22;
        if (back < 0) continue;
        const P = railP(back, (h2 - 0.5) * 0.5, 0.05 + Math.abs(Math.sin(t * 13 + j * 1.7)) * (0.06 + 0.2 * h3));
        const p = cam.project(P);
        if (!p) continue;
        dot(ctx, p[0], p[1], 1.3 + 1.4 * h2, j % 3 === 0 ? COL.white : COL.greenHot, 0.75 * railFade * (0.4 + 0.6 * h3));
      }
    }
  }
  // --- switch gate at A
  const gateLit = sp(t, 0.16, 0.32);
  const postA = (off, col, a, w) => seg3(ctx, cam, [RAIL_A[0] + RAIL_N[0] * off, FLOOR, RAIL_A[2] + RAIL_N[2] * off], [RAIL_A[0] + RAIL_N[0] * off, 0.30, RAIL_A[2] + RAIL_N[2] * off], col, a, w);
  postA(-0.34, gateLit > 0.3 ? COL.green : COL.greenDim, (0.3 + 0.55 * gateLit) * railFade, 1.4);
  postA(0.34, gateLit > 0.3 ? COL.green : COL.greenDim, (0.3 + 0.55 * gateLit) * railFade, 1.4);
  seg3(ctx, cam, [RAIL_A[0] - RAIL_N[0] * 0.34, 0.30, RAIL_A[2] - RAIL_N[2] * 0.34], [RAIL_A[0] + RAIL_N[0] * 0.34, 0.30, RAIL_A[2] + RAIL_N[2] * 0.34], gateLit > 0.3 ? COL.greenHot : COL.greenDim, (0.35 + 0.55 * gateLit) * railFade, 1.7);
  const swDrop = 1 - sp(t, 0.14, 0.26);
  seg3(ctx, cam, [RAIL_A[0], 0.30, RAIL_A[2]], [RAIL_A[0] + RAIL_N[0] * 0.22 * swDrop, 0.30 + 0.55 * swDrop, RAIL_A[2] + RAIL_N[2] * 0.22 * swDrop], COL.white, (0.5 + 0.45 * gateLit) * railFade, 2.0);
  if (gateLit > 0.02) glowDot(ctx, cam, [RAIL_A[0], 0.36, RAIL_A[2]], 6.5, COL.greenHot, 0.9 * gateLit * railFade);
  // --- collector mast at B
  const bLit = sp(t, 1.50, 1.68);
  const postB = (off, col, a, w) => seg3(ctx, cam, [RAIL_B[0] + RAIL_N[0] * off, FLOOR, RAIL_B[2] + RAIL_N[2] * off], [RAIL_B[0] + RAIL_N[0] * off, 1.20, RAIL_B[2] + RAIL_N[2] * off], col, a, w);
  postB(-0.3, bLit > 0.3 ? COL.green : COL.greenDim, (0.26 + 0.6 * bLit) * railFade, 1.4);
  postB(0.3, bLit > 0.3 ? COL.green : COL.greenDim, (0.26 + 0.6 * bLit) * railFade, 1.4);
  seg3(ctx, cam, [RAIL_B[0] - RAIL_N[0] * 0.3, 1.20, RAIL_B[2] - RAIL_N[2] * 0.3], [RAIL_B[0] + RAIL_N[0] * 0.3, 1.20, RAIL_B[2] + RAIL_N[2] * 0.3], bLit > 0.3 ? COL.greenHot : COL.greenDim, (0.32 + 0.6 * bLit) * railFade, 1.7);
  if (bLit > 0.02) glowDot(ctx, cam, [RAIL_B[0], 1.26, RAIL_B[2]], 7.5, COL.greenHot, 0.9 * bLit * railFade);
  // --- v7: ONE clean riser from the bus tap up to the nucleus (the seed / centre of the dome).
  // 1.06–1.48 the line grows from the tap to C while its head climbs; 1.48–3.3 pulses keep running
  // up into the seed; it stays through the dome build and yields softly to the PROTECTION wave.
  {
    const rise = sp(t, 1.06, 1.48);
    const riseFade = 1 - sp(t, 3.12, 3.88);
    if (rise > 0.004 && riseFade > 0.004) {
      const tap = railP(RAIL_TAP, 0, 0.02);
      const rp = (s0) => [
        lerp(tap[0], C[0], s0) + 0.30 * Math.sin(PI * s0) * (1 - 0.30 * s0),
        lerp(tap[1], C[1], s0) + 0.07 * Math.sin(PI * s0),
        lerp(tap[2], C[2], s0) - 0.46 * Math.sin(PI * s0),
      ];
      const n = Math.max(2, Math.ceil(rise * 28));
      const pts = [];
      for (let i = 0; i <= n; i++) pts.push(rp((i / n) * rise));
      const hot = 0.78 + 0.22 * rise;
      poly3(ctx, cam, pts, COL.green, 0.26 * riseFade, 6.4);
      poly3(ctx, cam, pts, COL.green, 0.50 * riseFade, 3.2);
      poly3(ctx, cam, pts, COL.greenHot, 0.95 * hot * riseFade, 1.9);
      poly3(ctx, cam, pts, COL.white, 0.52 * riseFade, 0.8);
      // tap junction node on the bus
      glowDot(ctx, cam, [tap[0], tap[1] + 0.03, tap[2]], 5.5, COL.greenHot, 0.85 * riseFade);
      // travelling current after arrival: bright pulses run tap -> seed (1.48 → 3.3)
      const flow = sp(t, 1.46, 1.58) * (1 - sp(t, 3.20, 3.52));
      if (flow > 0.01) {
        for (let k = 0; k < 2; k++) {
          const s0 = ((t - 1.48) * 0.82 + k * 0.5 + 0.04) % 1;
          if (s0 < 0.03 || s0 > 0.965) continue;
          for (let j = 0; j < 5; j++) {
            const ss = s0 - j * 0.03;
            if (ss <= 0) break;
            glowDot(ctx, cam, rp(ss), 3.4 - j * 0.5, j === 0 ? COL.white : COL.greenHot, flow * (0.95 - j * 0.17));
          }
        }
      }
      // head of the growing line
      if (rise < 0.999) {
        const hq = pts[pts.length - 1];
        glowDot(ctx, cam, hq, 8.5, COL.greenHot, 0.95 * riseFade);
        const h2 = cam.project(hq);
        if (h2) ring(ctx, h2[0], h2[1], 9 + 5 * Math.sin(t * 14), COL.greenHot, 0.5 * riseFade, 1.2);
      }
    }
  }
  // --- switch / endpoint bursts
  const b1 = (t - 0.18) / 0.55;
  if (b1 > 0 && b1 < 1.1) burst3(ctx, cam, [RAIL_A[0], 0.36, RAIL_A[2]], { n: 16, radius: 1.2, progress: b1, color: COL.greenHot, alpha: 0.85, size: 2.0, seed: 4, gravity: 0.2 });
  const b2 = (t - 1.50) / 0.6;
  if (b2 > 0 && b2 < 1.1) burst3(ctx, cam, [RAIL_B[0], 1.26, RAIL_B[2]], { n: 18, radius: 1.4, progress: b2, color: COL.greenHot, alpha: 0.8, size: 2.0, seed: 9, gravity: 0.1 });
  // --- readout tag riding the power head
  const tagA = sp(t, 0.30, 0.56) * (1 - sp(t, 1.72, 1.94));
  if (tagA > 0.01) {
    const hp = railP(uH);
    const pp = cam.project([hp[0], hp[1] + 0.06, hp[2]]);
    if (pp) tagKV(ctx, pp[0], pp[1], 22, -26, 'BUS', (uH * 240).toFixed(0).padStart(3, '0') + ' V', COL.greenHot, tagA * railFade, false);
  }
}

/* ------------------------------------------------------------------ shield + seed */
function drawShield(ctx, cam, t, beat) {
  if (t < 1.92 || t > 4.22) return;
  // v7: the geodesic dome now grows bottom → top over 1.96 → 3.08 (was 0.88 s); an illuminated leading
  // ring + sparks sweep up the surface and each freshly lit edge flashes before settling.
  const bU = clamp01((t - 1.96) / 1.12);
  const build = bU * bU * (3 - 2 * bU);
  const buildOn = sp(t, 1.96, 2.06) * (1 - sp(t, 3.00, 3.12));
  const front = bU;
  const fade = 1 - sp(t, 3.95, 4.16);
  if (fade <= 0.004) return;
  const pC = cam.project(C); if (!pC) return;
  const rS = (R_DOME / pC[2]) * cam.f;
  const zcC = cam.depth(C);
  const wv = (t - K.protection) / 0.48;
  const waveY = -R_DOME + 2 * R_DOME * clamp01(wv);
  const hit = wv > 0 && wv < 1.3 ? 1 : 0;
  const hitDecay = hit ? clamp01(1 - (wv - 0.9) / 0.4) : 0;

  // --- geodesic edges
  ctx.save(); ctx.lineCap = 'round';
  for (const e of GEO_EDGES) {
    const t0 = 1.96 + 0.92 * e.hN + 0.05 * hash1(e.hN * 91.7 + e.mid[0] * 13.1 + 3.3);
    const appear = sp(t, t0, t0 + 0.16);
    if (appear <= 0.004) continue;
    const fl = appear * (1 - sp(t, t0 + 0.12, t0 + 0.48));          // freshly lit edge
    const s = Math.exp(-(((e.mid[1] - waveY) / 0.42) ** 2)) * hit;
    const far = cam.depth(e.mid) > zcC;
    let a = (far ? 0.34 : 0.84) * appear * fade * (0.75 + 0.25 * build);
    a = Math.min(1, a + (far ? 0.25 : 0.42) * s + 0.38 * fl * (far ? 0.66 : 1));
    let col = s > 0.25 ? mixHex(COL.green, COL.greenHot, Math.min(1, s)) : (far ? COL.greenMid : COL.green);
    col = mixHex(col, COL.greenHot, Math.min(1, 0.78 * fl + 0.4 * s));
    seg3(ctx, cam, [C[0] + e.a[0], C[1] + e.a[1], C[2] + e.a[2]], [C[0] + e.b[0], C[1] + e.b[1], C[2] + e.b[2]], col, a, 1.05 + 0.9 * s + (far ? 0 : 0.15) + 0.85 * fl);
  }
  ctx.restore();

  // --- v7: the build front — a bright ring sweeping up the dome, with ticks and sparks
  if (buildOn > 0.004 && front > 0.006 && front < 0.994) {
    const yF = -R_DOME + 2 * R_DOME * front;
    const rrF = Math.sqrt(Math.max(0.0004, R_DOME * R_DOME - yF * yF));
    const cF = [C[0], C[1] + yF, C[2]];
    const leadA = buildOn * (0.62 + 0.38 * Math.sin(t * 13));
    circleSplit(ctx, cam, cF, rrF * 1.012, [0.05, 1, 0.08], 0, TAU, COL.green, 0.26 * buildOn, 6.5, 'all');
    circleSplit(ctx, cam, cF, rrF * 1.012, [0.05, 1, 0.08], 0, TAU, COL.greenHot, 0.9 * leadA, 2.1, 'all');
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * TAU + t * 0.9;
      const P0 = [cF[0] + Math.cos(a) * rrF, cF[1], cF[2] + Math.sin(a) * rrF];
      const P1 = [cF[0] + Math.cos(a) * rrF * 1.045, cF[1] + 0.05, cF[2] + Math.sin(a) * rrF * 1.045];
      seg3(ctx, cam, P0, P1, k % 3 === 0 ? COL.white : COL.greenHot, 0.6 * buildOn * (0.45 + 0.55 * Math.abs(Math.sin(t * 9 + k * 1.3))), k % 3 === 0 ? 1.6 : 1.0);
    }
    for (let j = 0; j < 16; j++) {
      const h1 = hash1(j * 5.3 + 2), h2 = hash1(j * 2.7 + 7);
      const a = h1 * TAU + Math.sin(t * 1.7 + j) * 0.35;
      const P = [cF[0] + Math.cos(a) * rrF * (1.03 + 0.10 * h2), cF[1] + 0.05 + 0.30 * h2 * Math.abs(Math.sin(t * 5.2 + j * 1.9)), cF[2] + Math.sin(a) * rrF * (1.03 + 0.10 * h2)];
      const pp = cam.project(P); if (!pp) continue;
      dot(ctx, pp[0], pp[1], 1.5 + 1.9 * h2, j % 4 === 0 ? COL.white : COL.greenHot, 0.85 * buildOn * (0.35 + 0.65 * Math.abs(Math.sin(t * 6 + j * 2.3))));
    }
  }

  // --- glass faces (cool translucent dome; light wave at PROTECTION)
  if (t > 2.70) {
    const faceOn = sp(t, 2.70, 3.06) * fade;
    for (const f of GEO_FACES) {
      const far = cam.depth(f.c) > zcC;
      if (far) continue;
      const s = Math.exp(-(((f.c[1] - waveY) / 0.50) ** 2)) * hit;
      const a = faceOn * (0.016 + 0.085 * s + 0.055 * hitDecay * (0.5 + 0.5 * Math.sin(t * 5 + f.c[0] * 3)));
      if (a <= 0.008) continue;
      plane3(ctx, cam, f.pts.map(p => [C[0] + p[0], C[1] + p[1], C[2] + p[2]]), {
        fill: s > 0.3 ? COL.greenHot : COL.green, fillAlpha: a, strokeAlpha: 0,
      });
    }
  }

  // --- generator band (equator, 24 ticks + scan arc)
  const bandA = sp(t, 2.30, 2.88) * fade;
  if (bandA > 0.004) {
    const n = [0.24, 1.0, 0.10];
    circleSplit(ctx, cam, C, R_DOME * 1.09, n, 0, TAU, COL.green, 0.34 * bandA, 1.2, 'all');
    const scanA = (t * 0.9) % TAU;
    circleSplit(ctx, cam, C, R_DOME * 1.09, n, scanA, scanA + 0.8, COL.greenHot, 0.8 * bandA, 2.0, 'all');
    const [u, v] = basisN(n);
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * TAU;
      const P0 = ringPt(C, R_DOME * 1.09, [u, v], a);
      const P1 = ringPt(C, R_DOME * 1.09 * 1.045, [u, v], a);
      seg3(ctx, cam, P0, P1, k % 3 === 0 ? COL.greenHot : COL.green, (k % 3 === 0 ? 0.7 : 0.4) * bandA, k % 3 === 0 ? 1.4 : 1.0);
    }
  }

  // --- screen rim arcs
  const rimA = sp(t, 2.40, 3.04) * fade;
  if (rimA > 0.004) {
    ctx.save(); ctx.lineCap = 'round';
    const rr = rS;
    ctx.strokeStyle = rgba(COL.greenHot, 0.85 * rimA + 0.15 * hitDecay * rimA);
    ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(pC[0], pC[1], rr, -PI * 0.94, -PI * 0.56); ctx.stroke();
    ctx.strokeStyle = rgba(COL.blue, 0.7 * rimA); ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.arc(pC[0], pC[1], rr, PI * 0.16, PI * 0.52); ctx.stroke();
    ctx.strokeStyle = rgba(COL.green, 0.34 * rimA); ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(pC[0], pC[1], rr + 1, 0, TAU); ctx.stroke();
    // scan sweep tick on the rim
    const sa = (t * 1.1) % TAU;
    ctx.strokeStyle = rgba(COL.greenHot, 0.75 * rimA); ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(pC[0], pC[1], rr + 9, sa, sa + 0.55); ctx.stroke();
    ctx.restore();
    // expanding wave at PROTECTION
    if (hit) {
      for (let k = 0; k < 3; k++) {
        const q = clamp01((t - K.protection - k * 0.07) / 0.62);
        if (q > 0 && q < 1) ring(ctx, pC[0], pC[1], rr + 20 + 250 * easeOutCubic(q), k === 0 ? COL.greenHot : COL.green, 0.42 * (1 - q) * (1 - 0.4 * k), k === 0 ? 2.2 : 1.2);
      }
    }
  }
}

function drawSeed(ctx, cam, t, beat) {
  if (t < 1.24 || t > 6.62) return;
  const on = sp(t, 1.24, 1.48);
  const off = 1 - sp(t, 6.46, 6.62);
  const a = on * off;
  if (a <= 0.004) return;
  const r = t < 5.3 ? 0.50 : lerp(0.50, 0.92, sp(t, 5.3, 6.56));
  const ang = t * 0.9 + sp(t, 1.3, 2.0) * 1.2;
  const tilt = 0.32;
  const vs = OCTA_V.map(v => {
    const q = rotY(rotX([v[0] * r, v[1] * r, v[2] * r], tilt), ang);
    return [C[0] + q[0], C[1] + q[1], C[2] + q[2]];
  });
  const p1 = t - 1.48, p2 = t - K.protection;
  const burstA = (p1 > 0 ? Math.exp(-p1 / 0.13) : 0) + (p2 > 0 ? Math.exp(-p2 / 0.16) : 0);
  // v7: while the dome is being generated (1.96–3.08) the seed throbs and gives out energy; it pulses
  // hardest when the build front passes the equator (≈2.52) and when the top closes (≈3.06).
  const bAct = sp(t, 1.96, 2.06) * (1 - sp(t, 3.04, 3.22));
  const bEq = Math.max(0, 1 - Math.abs(t - 2.52) / 0.20);
  const bTop = Math.max(0, 1 - Math.abs(t - 3.06) / 0.16);
  const throb = 0.55 + 0.45 * Math.sin(t * 9.4);
  glowDot(ctx, cam, C, 14 + 7 * on + 6 * burstA + 2.5 * beat + (2.2 + 1.6 * throb + 5 * bEq + 4 * bTop) * bAct, COL.greenHot, Math.min(1, (0.42 + 0.38 * burstA + 0.12 * beat + (0.10 + 0.12 * throb + 0.22 * bEq + 0.16 * bTop) * bAct) * a));
  for (const [x, y] of OCTA_E) seg3(ctx, cam, vs[x], vs[y], COL.greenHot, Math.min(1, (0.55 + 0.35 * burstA + (0.12 + 0.16 * bEq + 0.12 * bTop) * bAct) * a), 1.3 + 0.4 * bEq * bAct);
  // inner nucleus
  const pC = cam.project(C);
  if (pC) {
    ctx.save();
    ctx.fillStyle = rgba(COL.white, 0.92 * a);
    ctx.beginPath(); ctx.arc(pC[0], pC[1], 2.6 + 1.6 * on, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ pieces + object */
function pieceState(pc, t) {
  // returns { pts:[4 world], alpha, u, mode }
  const sw = 0.75;
  if (t < pc.land) return null;
  if (t < pc.lift) {
    const r = (t - pc.land) / pc.dur;
    const e = easeInCubic(clamp01(r));
    const bounce = r > 1 ? 0.15 * Math.sin((r - 1) * 15) * Math.exp(-(r - 1) * 7) : 0;
    const pts = pc.rest.map(A => {
      const q = rotY([(A[0] - C[0]) * (1.18 - 0.18 * e), A[1] - C[1], (A[2] - C[2]) * (1.18 - 0.18 * e)], (1 - e) * sw);
      return [C[0] + q[0], C[1] + q[1] + (1 - e) * 3.6 + bounce, C[2] + q[2]];
    });
    // blend from flight frame to exact rest pose at e=1 (avoid any lift of landed piece)
    if (e >= 0.999) return { pts: pc.rest, alpha: 1, u: 0, mode: 'land' };
    return { pts, alpha: sp(r, 0, 0.16), u: 0, mode: 'drop', r };
  }
  const q = clamp01((t - pc.lift) / (K.object - pc.lift));
  if (q >= 0.9995) return null;
  const u = easeInOutCubic(q);
  const ang = q * TAU * pc.dir;
  const pts = [];
  for (let j = 0; j < 4; j++) {
    const A = pc.rest[j], B = pc.asm[j];
    const loc = rotY([lerp(A[0] - C[0], B[0] - C[0], u), lerp(A[1] - C[1], B[1] - C[1], u), lerp(A[2] - C[2], B[2] - C[2], u)], ang);
    pts.push([C[0] + loc[0], C[1] + loc[1] + Math.sin(PI * q) * 0.82, C[2] + loc[2]]);
  }
  return { pts, alpha: 1, u, q, mode: 'lift' };
}

function drawPieces(ctx, cam, t, beat) {
  if (t < 3.98 || t > 6.62) return;
  // landing streaks / flashes (behind pieces)
  for (const pc of PIECES) {
    const dt = t - (pc.land + pc.dur);
    if (dt > 0 && dt < 0.55) {
      const q = clamp01(dt / 0.55);
      const P = [pc.slot[0], 0.02, pc.slot[2]];
      glowDot(ctx, cam, P, 13 + 6 * (1 - q), COL.blueHot, 0.65 * (1 - q) * (1 - q));
      const pj = cam.project(P);
      if (pj) ring(ctx, pj[0], pj[1], 8 + 46 * easeOutCubic(q), COL.blueHot, 0.66 * (1 - q), 1.6);
    }
    // drop guide line while falling
    if (t >= pc.land && t < pc.land + pc.dur) {
      const r = (t - pc.land) / pc.dur;
      const e = easeInCubic(clamp01(r));
      const pj = cam.project([pc.slot[0], 0.02, pc.slot[2]]);
      const top = cam.project([pc.slot[0], 0.02 + (1 - e) * 3.6 + 0.35, pc.slot[2]]);
      if (pj && top) {
        const g = ctx.createLinearGradient(pj[0], pj[1], top[0], top[1]);
        g.addColorStop(0, rgba(COL.blueHot, 0.55 * e)); g.addColorStop(1, rgba(COL.blueHot, 0));
        ctx.save(); ctx.strokeStyle = g; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(pj[0], pj[1]); ctx.lineTo(top[0], top[1]); ctx.stroke(); ctx.restore();
      }
    }
  }
  for (const pc of PIECES) {
    const st = pieceState(pc, t);
    if (!st) continue;
    const P = st.pts;
    const lifting = st.mode !== 'drop' && st.mode !== 'land';
    const u = st.u || 0;
    const col = lifting ? mixHex(COL.blue, COL.greenHot, u) : COL.blue;
    const colHot = lifting ? mixHex(COL.blueHot, COL.white, u) : COL.blueHot;
    const a = st.alpha;
    // glassy face
    if (a > 0.02) {
      plane3(ctx, cam, [P[0], P[1], P[2]], {
        fill: lifting ? mixHex(COL.blue, COL.green, u) : COL.blue,
        fillAlpha: (0.11 + 0.05 * (lifting ? u : 0)) * a, strokeAlpha: 0,
      });
    }
    // outer edges
    for (const [x, y] of [[0, 1], [1, 2], [2, 0]]) {
      seg3(ctx, cam, P[x], P[y], st.mode === 'drop' ? COL.blue : colHot, (0.9 - 0.1 * u) * a, 1.4 + 0.35 * u);
    }
    // edges to the hidden centre fade out as the object closes
    const innerA = a * (1 - 0.92 * sp(u, 0.45, 0.92)) * 0.8;
    if (innerA > 0.02) {
      for (const x of [0, 1, 2]) seg3(ctx, cam, P[x], P[3], col, innerA, 1.2);
    }
    // faint face glow at the piece centre
    const cx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4;
    const cy = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4;
    const cz = (P[0][2] + P[1][2] + P[2][2] + P[3][2]) / 4;
    if (st.mode === 'drop' && a > 0.05) glowDot(ctx, cam, [cx, cy, cz], 4.5, COL.blueHot, 0.55 * a);
    if (lifting) glowDot(ctx, cam, [cx, cy, cz], 4.0 + 2.5 * u, COL.greenHot, 0.5 * a * (0.4 + 0.6 * u));
  }
}

function objAng(t) {
  return 0.50 * (t - K.object) + 1.75 * sp(t, K.object, 7.35) + 1.25 * sp(t, 10.25, 11.0);
}

function objectVerts(t, rMul = 1) {
  const ang = objAng(t);
  const sc = R_OBJ * rMul * (1 + 0.10 * sp(t, 11.2, 11.9));
  return OCTA_V.map(v => {
    let q = rotZ([v[0] * sc, v[1] * sc, v[2] * sc], 0.12);
    q = rotX(q, 0.34);
    q = rotY(q, ang);
    return [C[0] + q[0], C[1] + q[1] + 0.04 * Math.sin(t * 1.5), C[2] + q[2]];
  });
}

function drawObject(ctx, cam, t, beat) {
  if (t < K.object - 0.02 || t > 12.4) return;
  const inA = sp(t, 6.58, 6.66);
  const fade = 1 - sp(t, 11.45, 12.15);
  const a = inA * fade;
  if (a <= 0.004) return;
  const p0 = t - K.object, p1 = t - K.creation;
  const snap = p0 >= 0 ? Math.exp(-p0 / 0.13) : 0;
  const cre = p1 >= 0 ? Math.exp(-p1 / 0.17) : 0;
  const V = objectVerts(t, 1 + 0.09 * snap + 0.05 * cre);
  const pC = cam.project(C);
  // creation shockwaves
  if (pC) {
    if (p0 >= 0 && p0 < 0.75) {
      const q = clamp01(p0 / 0.75);
      for (let k = 0; k < 2; k++) {
        const qq = clamp01((p0 - k * 0.07) / 0.66);
        if (qq > 0 && qq < 1) ring(ctx, pC[0], pC[1], 30 + 330 * easeOutCubic(qq), k === 0 ? COL.greenHot : COL.green, 0.62 * (1 - qq), k === 0 ? 2.4 : 1.4);
      }
    }
    if (p1 >= 0 && p1 < 0.9) {
      const q = clamp01(p1 / 0.9);
      for (let k = 0; k < 2; k++) {
        const qq = clamp01((p1 - k * 0.08) / 0.8);
        if (qq > 0 && qq < 1) ring(ctx, pC[0], pC[1], 40 + 400 * easeOutCubic(qq), k === 0 ? COL.greenHot : COL.blueHot, 0.55 * (1 - qq), k === 0 ? 2.2 : 1.2);
      }
    }
  }
  // glass faces (front-facing only)
  const faceA = (0.045 + 0.10 * cre + 0.05 * snap) * a;
  for (const f of OCTA_F) {
    const A = V[f[0]], B = V[f[1]], Cc = V[f[2]];
    const mid = [(A[0] + B[0] + Cc[0]) / 3, (A[1] + B[1] + Cc[1]) / 3, (A[2] + B[2] + Cc[2]) / 3];
    const ny = mid[1] - C[1], nx = mid[0] - C[0], nz = mid[2] - C[2];
    // face normal ≈ radial direction for a convex octahedron around C; keep those facing camera
    const vx = cam.pos[0] - mid[0], vy = cam.pos[1] - mid[1], vz = cam.pos[2] - mid[2];
    if (nx * vx + ny * vy + nz * vz <= 0) continue;
    plane3(ctx, cam, [A, B, Cc], { fill: cre > 0.2 ? COL.greenHot : COL.green, fillAlpha: faceA * (0.6 + 0.8 * Math.abs(Math.sin(t * 2.1 + f[0]))), strokeAlpha: 0 });
  }
  // edges
  const w = 1.7 + 0.8 * cre + 0.5 * snap;
  for (const [x, y] of OCTA_E) seg3(ctx, cam, V[x], V[y], cre > 0.35 ? COL.white : COL.greenHot, (0.86 + 0.12 * cre) * a, w);
  // vertices
  for (const P of V) glowDot(ctx, cam, P, 4.6 + 2.2 * cre, COL.greenHot, (0.62 + 0.3 * cre) * a);
  // nucleus
  glowDot(ctx, cam, C, 13 + 7 * cre + 2 * beat, COL.greenHot, (0.42 + 0.32 * cre + 0.1 * beat) * a);
}

/* ------------------------------------------------------------------ rings (dials → armillary → world) */
function zoomOf(p) { return Math.max(0.3, Math.min(1.9, 7.5 / Math.max(0.1, p[2]))); }

function ringFrac(info, t) {
  const raw = c01((t - info.f0) / (info.f1 - info.f0));
  return info.target * easeOutCubic(raw);
}

function drawRingPass(ctx, cam, t, pass) {
  if (t < 7.42) return;
  const zcC = cam.depth(C);
  // v4 lifecycle (per user feedback p7):
  //   7.44–10.25  four parameter dials (planes open toward the camera)
  //   10.25–10.97 they inflate into the INITIALIZATION armillary (world radii, same open planes),
  //               arcs close + ticks ignite; brightness boost peaks at 10.6–10.85
  //   10.84–11.06 the armillary dissolves completely (slight implosion + fade) → nothing 11.06–11.28
  //   12.05–13.05 the NEW WORLD's own rings draw on (world radii / world planes / world spins / world alphas;
  //               arcs sweep on, 60+36 ticks ignite 12.35–13.05) → exact world.js look from 13.10 to 15.09
  const armOn = 1 - sp(t, 10.84, 11.06);
  const worldOn = t >= 11.2 ? 1 : 0;
  if (armOn <= 0.004 && worldOn <= 0.0) return;
  for (const info of RINGS) {
    const i = info.i;
    if (t < 11.2) {
      if (armOn <= 0.004) continue;
      const wR = sp(t, 10.30 + i * 0.05, 10.30 + i * 0.05 + 0.62);
      const r = lerp(info.rP, info.rW, wR) * (1 - 0.09 * (1 - armOn));
      const n = V3.norm(info.nP);
      const spin = info.spinW(t) + (1 - wR) * (info.paramOff + info.drift * (t - 10.25));
      const frac = lerp(ringFrac(info, t), 1, wR);
      const cTrack = mixHex(info.cP, info.cW, wR);
      const cArc = i === 1 ? mixHex(COL.blueHot, COL.greenMid, wR) : mixHex(info.cP, info.cW, wR);
      // full track (dim in the dial phase; dashed for MEMORY)
      if (info.dashW) {
        const trA = lerp(0.26, info.aW, wR);
        circleSplit(ctx, cam, C, r, n, spin, spin + TAU, info.cW, trA * armOn * (pass === 'back' ? 0.42 : 1), info.wW, pass, info.dashW, zcC);
      } else {
        const trA = 0.22 * (1 - wR) * armOn;
        if (trA > 0.004) circleSplit(ctx, cam, C, r, n, spin, spin + TAU, cTrack, trA, 1.1, pass, null, zcC);
      }
      // bright filled arc
      let arcA;
      if (i === 1) arcA = 0.92 * (1 - smooth(clamp01((wR - 0.45) / 0.55)));
      else arcA = Math.min(1, lerp(0.92, info.aW, wR) + 0.36 * (1 - sp(t, 10.88, 11.72)));
      arcA *= armOn;
      const aEnd = spin + frac * TAU;
      if (frac > 0.004 && arcA > 0.004) {
        const ww = lerp(2.0, info.wW, wR) * (pass === 'back' ? 0.9 : 1);
        if (arcA > 0.12) circleSplit(ctx, cam, C, r, n, spin, aEnd, cArc, Math.min(1, arcA * 0.22), ww * 4.6, pass, null, zcC);
        circleSplit(ctx, cam, C, r, n, spin, aEnd, cArc, arcA, ww, pass, null, zcC);
      }
      // degree ticks ignite around the armillary during INITIALIZATION (10.32 → 10.9)
      if (info.ticksW > 0 && t > 10.30) {
        const [u, v] = basisN(n);
        const N = info.ticksW;
        for (let k = 0; k < N; k++) {
          const aa = spin + (k / N) * TAU;
          const turn = sp(t, 10.32 + (k / N) * 0.52, 10.32 + (k / N) * 0.52 + 0.16);
          if (turn <= 0.004) continue;
          const P0 = ringPt(C, r, [u, v], aa);
          const far = cam.depth(P0) > zcC;
          if ((pass === 'back') !== far) continue;
          const big = k % 5 === 0;
          const P1 = ringPt(C, r * (1 + info.tickLenW), [u, v], aa);
          const a = Math.min(1, (far ? 0.34 : 0.74) * (big ? 1 : 0.56) * turn * lerp(0.8, 1, wR) * (1 + 0.45 * (1 - sp(t, 10.88, 11.72))) * armOn);
          seg3(ctx, cam, P0, P1, info.cW, a, big ? info.tickW : 1.0);
        }
      }
    } else {
      // ===== the new world's own armillary (world radii / planes / spins / alphas)
      const inA = sp(t, 12.05 + i * 0.05, 12.85 + i * 0.05);
      if (inA <= 0.004) continue;
      const r = info.rW, n = info.nW, spin = info.spinW(t);
      const [u, v] = basisN(n);
      if (info.dashW) {
        // MEMORY ring: world's dashed orbit fades in
        circleSplit(ctx, cam, C, r, n, spin, spin + TAU, info.cW, info.aW * inA * (pass === 'back' ? 0.42 : 1), info.wW, pass, info.dashW, zcC);
      } else {
        const sweep = sp(t, 12.15 + i * 0.06, 12.85 + i * 0.06);
        if (sweep > 0.002) {
          const aEnd = spin + sweep * TAU;
          const arcA = info.aW * inA;
          if (arcA > 0.12) circleSplit(ctx, cam, C, r, n, spin, aEnd, info.cW, Math.min(1, arcA * 0.22), info.wW * 4.6, pass, null, zcC);
          circleSplit(ctx, cam, C, r, n, spin, aEnd, info.cW, arcA, info.wW, pass, null, zcC);
          if (sweep < 0.995) {
            const hp = ringPt(C, r, [u, v], aEnd);
            const far = cam.depth(hp) > zcC;
            if ((pass === 'back') === far) glowDot(ctx, cam, hp, 5, COL.greenHot, 0.8 * (1 - sweep));
          }
        }
      }
      // world ticks ignite as the armillary draws on (12.35 → 13.05)
      if (info.ticksW > 0) {
        const N = info.ticksW;
        for (let k = 0; k < N; k++) {
          const aa = spin + (k / N) * TAU;
          const turn = sp(t, 12.35 + (k / N) * 0.52, 12.35 + (k / N) * 0.52 + 0.16);
          if (turn <= 0.004) continue;
          const P0 = ringPt(C, r, [u, v], aa);
          const far = cam.depth(P0) > zcC;
          if ((pass === 'back') !== far) continue;
          const big = k % 5 === 0;
          const P1 = ringPt(C, r * (1 + info.tickLenW), [u, v], aa);
          const a = (far ? 0.34 : 0.74) * (big ? 1 : 0.56) * turn;
          seg3(ctx, cam, P0, P1, info.cW, a, big ? info.tickW : 1.0);
        }
      }
    }
  }
}

// dial knobs, data motes and the 4 anchored read-out tags (parameter phase only)
function drawDials(ctx, cam, t, beat) {
  if (t < 7.42 || t > 10.8) return;
  const pC = cam.project(C) || [1110, 470, 9];
  const zcC = cam.depth(C);
  const fadeIn = sp(t, 7.44, 7.62);
  // normal v2 fade: dial labels/knobs hold through 10.25 then leave over 0.2 s (no 10.0 glint anymore)
  const fadeOut = 1 - sp(t, 10.25, 10.45);
  const kn = fadeIn * fadeOut;
  for (const info of RINGS) {
    const w = 0, spin = info.spinW(t) + info.paramOff + info.drift * (t - 10.25);
    const n = V3.norm(info.nP);
    const [u, v] = basisN(n);
    const frac = ringFrac(info, t);
    const r = info.rP;
    // data motes streaming along the filled arc into the knob
    if (frac > 0.03 && kn > 0.01) {
      for (let j = 0; j < 7; j++) {
        const ph = ((t * 0.55 + j / 7) % 1);
        const aa = spin + frac * TAU * ph;
        const P = ringPt(C, r, [u, v], aa);
        const p = cam.project(P);
        if (!p) continue;
        const far = cam.depth(P) > zcC;
        ctx.save();
        ctx.fillStyle = rgba(info.cP, Math.min(1, (0.45 + 0.4 * ph) * kn * (far ? 0.45 : 1)));
        ctx.beginPath(); ctx.arc(p[0], p[1], 1.3 + 1.2 * ph, 0, TAU); ctx.fill();
        ctx.restore();
      }
      // knob at arc head
      const aK = spin + frac * TAU;
      const KP = ringPt(C, r, [u, v], aK);
      const far = cam.depth(KP) > zcC;
      const aK2 = kn * (far ? 0.55 : 1);
      glowDot(ctx, cam, KP, 6.5 + 2.0 * beat, info.cP, 0.9 * aK2);
      // small tangent cursor tick
      const T1 = ringPt(C, r * 1.11, [u, v], aK - 0.035);
      const T2 = ringPt(C, r * 1.11, [u, v], aK + 0.035);
      seg3(ctx, cam, T1, T2, info.cP, 0.85 * aK2, 2.0);
    }
    // anchored label
    const la = kn * sp(t, info.f0 + 0.10, info.f0 + 0.38);
    if (la > 0.01) {
      const aK = spin + Math.max(frac, 0.02) * TAU;
      const KP = ringPt(C, lerp(r, r * 1.045, 0.6), [u, v], aK);
      const kp = cam.project(KP); if (!kp) continue;
      const val = info.fmt === 'slider' ? (info.target * c01((t - info.f0) / (info.f1 - info.f0))).toFixed(3)
        : info.fmt === 'memory' ? fmtInt(Math.round(65536 * c01((t - info.f0) / (info.f1 - info.f0))))
        : info.fmt === 'you' ? 'YOU' : '';
      // offsets chosen per ring so tags sit clear of the lyric column and the band
      const offs = [[52, -34, 1], [26, -40, 1], [44, 30, 1], [42, -30, 0]];
      const off = offs[info.i];
      let side = off[2] ? 1 : -1;
      // try to keep tags in the right-hand arena
      if (off[2] === 0 && kp[0] > 1230) side = 1;
      tagKV(ctx, kp[0], kp[1], side * Math.abs(off[0]), off[1], info.name, val, info.cP, la, side > 0, { xMin: 900, xMax: 1830, yMin: 252, yMax: 716 });
    }
  }
}

function fmtInt(n) {
  const s = String(Math.max(0, n)); let out = '';
  for (let i = 0; i < s.length; i++) { if (i > 0 && (s.length - i) % 3 === 0) out += ','; out += s[i]; }
  return out;
}

function tagKV(ctx, x, y, dx, dy, name, val, color, alpha, right, bounds) {
  if (alpha <= 0.01) return;
  setFont(ctx, { family: FONT.mono, size: 10.5, weight: 500 }); setTracking(ctx, 0);
  let nw = 0; for (const ch of name) nw += ctx.measureText(ch).width + 1.9; nw -= 1.9;
  setFont(ctx, { family: FONT.mono, size: 13.5, weight: 500 }); setTracking(ctx, 0);
  let vw = 0; for (const ch of val) vw += ctx.measureText(ch).width + 0.7; vw -= 0.7;
  const gap = 10, total = nw + gap + vw;
  let tx = x + dx, ty = y + dy;
  if (bounds) {
    ty = Math.max(bounds.yMin, Math.min(bounds.yMax, ty));
    if (right) tx = Math.min(bounds.xMax - total, Math.max(bounds.xMin, tx));
    else tx = Math.min(bounds.xMax, Math.max(bounds.xMin + total, tx));
  }
  const x0 = right ? tx : tx - total;
  ctx.save();
  // leader
  const ex = right ? x0 - 7 : x0 + total + 7;
  line(ctx, x, y, ex, ty - 4, color, 0.5 * alpha, 1);
  dot(ctx, x, y, 2.4, color, 0.95 * alpha);
  // subtle ink plate so the tag holds over the ring lines
  ctx.fillStyle = rgba('#030807', 0.5 * alpha);
  ctx.fillRect(x0 - 7, ty - 15, total + 14, 21);
  tracked(ctx, name, x0, ty, 10.5, color, 0.86 * alpha, 1.9, 500);
  tracked(ctx, val, x0 + nw + gap, ty, 13.5, COL.white, 0.97 * alpha, 0.7, 500);
  ctx.restore();
}

/* ------------------------------------------------------------------ globe */
function drawGlobe(ctx, cam, t, o = {}) {
  const { build = 1, spin = 0, alpha = 1, silA = 1, worldLook = false, beat = 0 } = o;
  if (alpha <= 0.004) return;
  const pC = cam.project(C); if (!pC) return;
  const rS = (R_GLOBE / pC[2]) * cam.f;
  const zcC = cam.depth(C);
  const cx = pC[0], cy = pC[1];
  const hotD = t - K.simulation;
  const hot = hotD >= 0 ? Math.exp(-hotD / 0.42) : 0;
  const rimA = smooth(clamp01((t - 11.55) / 0.55)) * alpha;

  const rotP = (p) => {
    if (!spin) return p;
    const q = rotY([p[0] - C[0], p[1] - C[1], p[2] - C[2]], spin);
    return [C[0] + q[0], C[1] + q[1], C[2] + q[2]];
  };
  const depthCircle = (pts, color, baseA, width) => {
    const runs = []; let run = null;
    for (let i = 0; i < pts.length; i++) {
      const P = pts[i]; const p = cam.project(P);
      if (!p) { run = null; continue; }
      const far = cam.depth(P) > zcC;
      if (!run || run.far !== far) { run = { far, pts: [] }; runs.push(run); }
      run.pts.push(p);
    }
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(color, 1);
    for (const rr of runs) {
      if (rr.pts.length < 2) continue;
      ctx.globalAlpha = Math.min(1, baseA * (rr.far ? 0.3 : 1));
      ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(rr.pts[0][0], rr.pts[0][1]);
      for (let k = 1; k < rr.pts.length; k++) ctx.lineTo(rr.pts[k][0], rr.pts[k][1]);
      ctx.stroke();
    }
    ctx.restore();
  };

  // --- dark silhouette + halo
  if (silA > 0.004) {
    ctx.save(); ctx.globalAlpha = silA * alpha;
    const rg = ctx.createRadialGradient(cx - rS * 0.38, cy - rS * 0.42, rS * 0.05, cx + rS * 0.1, cy + rS * 0.14, rS * 1.2);
    rg.addColorStop(0, '#10291F'); rg.addColorStop(0.42, '#091914'); rg.addColorStop(0.8, '#04100C'); rg.addColorStop(1, '#020705');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, rS * 0.995, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.save();
    const halo = ctx.createRadialGradient(cx, cy, rS * 0.9, cx, cy, rS * 1.55);
    halo.addColorStop(0, rgba(COL.green, (0.16 + 0.08 * beat + 0.12 * hot) * silA * alpha));
    halo.addColorStop(0.45, rgba(COL.green, 0.055 * silA * alpha));
    halo.addColorStop(1, rgba(COL.green, 0));
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, rS * 1.55, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // --- latitudes (7) — build from equator up/down as the shell is woven
  for (let k = 1; k <= 7; k++) {
    const lat = -PI / 2 + k * PI / 8;
    const cR = Math.cos(lat), yy = Math.sin(lat);
    let pp = 1;
    if (build < 1) pp = clamp01((build - 0.20 - (k - 1) * 0.05) / 0.30);
    if (pp <= 0.004) continue;
    const n = 90;
    const pts = [];
    const lim = Math.round(n * pp);
    for (let i = 0; i <= lim; i++) {
      const a = (i / n) * TAU;
      pts.push(rotP([C[0] + Math.cos(a) * cR * R_GLOBE, C[1] + yy * R_GLOBE, C[2] + Math.sin(a) * cR * R_GLOBE]));
    }
    const baseA = (k === 4 ? 0.85 : 0.52) * alpha * sp(pp, 0.0, 0.25) * (smA(build, k, 0.20, 0.05, 0.30));
    depthCircle(pts, COL.green, baseA, k === 4 ? 1.5 : 1.05);
  }
  // --- longitudes (8)
  for (let k = 0; k < 8; k++) {
    const phi = k * PI / 8;
    let pp = 1;
    if (build < 1) pp = clamp01((build - 0.02 - k * 0.072) / 0.34);
    if (pp <= 0.004) continue;
    const n = 96;
    const lim = Math.max(2, Math.round(n * pp));
    const pts = [];
    for (let i = 0; i <= lim; i++) {
      const a = (i / n) * TAU;
      const x = Math.cos(a) * Math.cos(phi) * R_GLOBE, z = Math.cos(a) * Math.sin(phi) * R_GLOBE;
      pts.push(rotP([C[0] + x, C[1] + Math.sin(a) * R_GLOBE, C[2] + z]));
    }
    const baseA = (k === 0 ? 0.62 : 0.42) * alpha * sp(pp, 0.0, 0.18) * (smA(build, k, 0.02, 0.072, 0.34));
    depthCircle(pts, k === 0 ? COL.blue : COL.green, baseA, k === 0 ? 1.45 : 1.0);
  }
  // --- lit meridian sweep at SIMULATION
  if (hot > 0.01) {
    const phiH = -PI * 0.5 + hotD * 5.0;
    const pts = [];
    for (let i = 0; i <= 70; i++) {
      const a = (i / 70) * TAU;
      pts.push([C[0] + Math.cos(a) * Math.cos(phiH) * R_GLOBE, C[1] + Math.sin(a) * R_GLOBE, C[2] + Math.cos(a) * Math.sin(phiH) * R_GLOBE]);
    }
    depthCircle(pts, COL.greenHot, 0.9 * hot, 2.8);
  }
  // --- sweep arc + glow meridian (world.js, exact)
  const look = worldLook ? 1 : sp(t, 11.9, 12.7);
  if (look > 0.004) {
    const sweep = (t * 0.5) % TAU;
    const sPts = [];
    for (let i = 0; i <= 55; i++) {
      const a = sweep + (i / 55) * 1.25;
      sPts.push(rotP([C[0] + Math.cos(a) * R_GLOBE * 0.42, C[1] + Math.sin(a) * R_GLOBE, C[2] + Math.sin(a) * R_GLOBE * 0.96]));
    }
    depthCircle(sPts, COL.greenHot, (0.52 + 0.4 * hot) * look * alpha, 2.0 + 0.8 * hot);
    const gl = [];
    for (let i = 0; i <= 60; i++) {
      const a = -PI * 0.86 + (i / 60) * 1.25;
      gl.push(rotP([C[0] + Math.cos(a) * R_GLOBE, C[1] + Math.sin(a) * R_GLOBE * 0.98, C[2] + 0.25 * Math.cos(a)]));
    }
    depthCircle(gl, COL.greenHot, 0.85 * look * alpha, 2.2);
  }
  // --- rim + terminator arcs
  if (rimA > 0.004) {
    ctx.save();
    ring(ctx, cx, cy, rS, COL.green, 0.82 * rimA + 0.12 * hot * alpha, 1.9 + 0.8 * hot);
    ring(ctx, cx, cy, rS + 7, COL.green, (0.18 + 0.12 * beat) * rimA + 0.1 * hot * alpha, 1.2);
    ring(ctx, cx, cy, rS + 18 + 8 * beat, COL.green, (0.12 + 0.10 * beat) * rimA + 0.08 * hot * alpha, 1, 0, TAU, [2, 9]);
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(COL.greenHot, 0.92 * rimA); ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(cx, cy, rS, -PI * 0.94, -PI * 0.56); ctx.stroke();
    ctx.strokeStyle = rgba(COL.blue, 0.7 * rimA); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, rS, PI * 0.16, PI * 0.52); ctx.stroke();
    ctx.restore();
  }
  // --- build flash ring when the shell closes
  const sh = t - 12.36;
  if (sh > 0 && sh < 0.9) {
    const q = clamp01(sh / 0.9);
    for (let k = 0; k < 2; k++) {
      const qq = clamp01((sh - k * 0.08) / 0.8);
      if (qq > 0 && qq < 1) ring(ctx, cx, cy, rS * 1.1 + 260 * easeOutCubic(qq), k === 0 ? COL.greenHot : COL.blueHot, 0.36 * (1 - qq), k === 0 ? 2.0 : 1.2);
    }
  }
}

function smA(build, k, off, step, dur) { return sp(build, off + k * step, off + k * step + dur * 0.35); }

/* --- ME / YOU markers, chord & labels (world.js exact) --- */
function drawMarkers(ctx, cam, t, alpha) {
  if (alpha <= 0.004) return;
  const pC = cam.project(C); if (!pC) return;
  const zcC = cam.depth(C);
  const orbitN = V3.norm([0.42, 1.0, 0.16]);
  const [ou, ov] = basisN(orbitN);
  const orbitR = R_GLOBE * 1.62;
  const a0 = t * 0.62 + 0.35;
  ctx.save(); ctx.globalAlpha *= alpha;
  const mk = (ang, col, square) => {
    const O = ringPt(C, orbitR, [ou, ov], ang);
    const pp = cam.project(O);
    if (!pp) return;
    // v3: the detached 22-segment "trail loop" was removed on both sides of the 15.09 cut
    // (world.js P2 fix) — only the orbit ring, chord and markers remain.
    dot(ctx, pp[0], pp[1], 14, col, 0.16);
    if (square) {
      ctx.save(); ctx.translate(pp[0], pp[1]); ctx.rotate(PI / 4 + t * 0.3);
      ctx.strokeStyle = rgba(COL.blueHot, 0.98); ctx.lineWidth = 2; ctx.fillStyle = rgba(COL.blue, 0.9);
      ctx.fillRect(-5.5, -5.5, 11, 11); ctx.strokeRect(-5.5, -5.5, 11, 11); ctx.restore();
    } else {
      dot(ctx, pp[0], pp[1], 6, COL.greenHot, 0.98);
      ring(ctx, pp[0], pp[1], 12, COL.green, 0.7, 1.4);
    }
    return pp;
  };
  const pm = mk(a0, COL.green, false);
  const py = mk(a0 + 2.45, COL.blue, true);
  if (pm && py) {
    ctx.save(); ctx.setLineDash([3, 8]); ctx.strokeStyle = rgba(COL.whiteDim, 0.42); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pm[0], pm[1]); ctx.lineTo(py[0], py[1]); ctx.stroke(); ctx.restore();
    const lx = pm[0] + 30, ly = pm[1] - 22;
    line(ctx, pm[0] + 9, pm[1] - 8, lx - 5, ly + 5, COL.green, 0.5, 1);
    mono(ctx, 'ME', lx, ly, { size: 13, color: COL.greenHot, alpha: 0.96, weight: 500, tracking: 2.4 });
    mono(ctx, '01', lx + 38, ly, { size: 10.5, color: COL.greenMid, alpha: 0.8, tracking: 1.6 });
    const ux = py[0] - 42, uy = py[1] + 30;
    line(ctx, py[0] - 8, py[1] + 8, ux + 26, uy - 6, COL.blue, 0.5, 1);
    mono(ctx, 'YOU', ux - 12, uy, { size: 13, color: COL.blueHot, alpha: 0.96, weight: 500, tracking: 2.4, align: 'right' });
    mono(ctx, '02', ux - 50, uy, { size: 10.5, color: COL.blueMid, alpha: 0.8, tracking: 1.6, align: 'right' });
  }
  ctx.restore();
}

/* ================================================================== v3: AI prelude, deep background, memory glints */
const PRE = {
  center: [4.0, 2.7, 8.9], size: [4.7, 2.0, 2.2], layers: [5, 8, 8, 2], ry: 0.52, rx: -0.08,
};
const FARNETS = [
  { center: [11.5, 2.2, 22.0], size: [11, 3.2, 4.2], layers: [4, 7, 7, 3], ry: 0.5, rx: -0.08, alpha: 0.34, seed: 27 },
  { center: [19.5, 3.4, 29.0], size: [12, 4.0, 4.5], layers: [4, 6, 6, 3], ry: 0.55, rx: -0.06, alpha: 0.24, seed: 31 },
];
const SPIRES = [
  [5.0, 15.0, 1.6, 0], [7.2, 14.0, 2.4, 1], [9.4, 16.0, 1.8, 0], [11.6, 15.0, 2.8, 0],
  [13.8, 17.0, 2.0, 1], [16.0, 16.0, 3.0, 0], [18.4, 18.0, 2.2, 1], [20.8, 17.0, 2.6, 0],
  [23.2, 19.0, 3.2, 0], [25.6, 18.0, 2.0, 1], [28.0, 21.0, 3.4, 0], [30.4, 20.0, 2.4, 0],
];

// 0 – 2.04: the program wakes. Layer activation wave → attention reaches the blue YOU node →
// training loss falls / reward rises; the rail ignition at 0.18 feeds the network from below.
function drawPrelude(ctx, cam, t, beat) {
  if (t > 2.06) return;
  // v5: the network arrives LATE. 0.00–0.80 is only ink / deck / the straight power bus / the switch
  // gate (0.566 = Switch + bus + grid only; 0.733 still empty); nodes/edges grow layer by layer over
  // 0.86–1.50; read-outs arrive 1.10–1.45, loss curve 1.12→1.78, REWARD 1.48–1.65, fade 1.58–1.86.
  const fade = 1 - sp(t, 1.58, 1.86);
  const grow = sp(t, 0.86, 1.50);
  const a = (0.05 * sp(t, 0.80, 0.92) + 0.95 * grow) * fade;
  if (a <= 0.004) return;
  const act = 0.22 + 0.78 * sp(t, 0.84, 1.42);
  const nodes = neuralField(ctx, cam, {
    center: PRE.center, size: PRE.size, layers: PRE.layers, t,
    color: COL.green, accent: COL.blue, alpha: 1.45 * a,
    nodeR: 2.5, activity: 0.45 + 0.55 * act, seed: 11, ry: PRE.ry, rx: PRE.rx,
    pulses: 10, connections: 0.85,
  });
  if (!nodes || !nodes.length) return;
  // per-layer activation wave (layer 0 → 3)
  for (let l = 0; l < nodes.length; l++) {
    const la = sp(t, 0.90 + l * 0.13, 0.90 + l * 0.13 + 0.22);
    if (la <= 0.01) continue;
    for (const nd of nodes[l]) {
      const p = cam.project(nd.p); if (!p) continue;
      const col = l === nodes.length - 1 ? COL.blueHot : COL.greenHot;
      dot(ctx, p[0], p[1], 2.2 + 2.0 * la, col, 0.5 * la * a * (0.55 + 0.45 * Math.sin(t * 4 + nd.i * 1.7 + l)));
    }
  }
  // YOU beacon: blue cube at the output layer
  const outL = nodes[nodes.length - 1];
  const youP = [
    (outL[0].p[0] * 0.35 + outL[outL.length - 1].p[0] * 0.65) + 0.3,
    (outL[0].p[1] * 0.35 + outL[outL.length - 1].p[1] * 0.65) + 0.05,
    (outL[0].p[2] * 0.35 + outL[outL.length - 1].p[2] * 0.65) + 0.3,
  ];
  const youA = sp(t, 1.15, 1.45) * fade;
  if (youA > 0.004) {
    const s = 0.21, ang = 0.45 + t * 0.75;
    const cv = [];
    for (let bx = -1; bx <= 1; bx += 2) for (let by = -1; by <= 1; by += 2) for (let bz = -1; bz <= 1; bz += 2) cv.push([bx * s, by * s, bz * s]);
    const cw = cv.map(v => { const q = rotY(rotX(v, 0.55), ang); return [youP[0] + q[0], youP[1] + q[1], youP[2] + q[2]]; });
    const ce = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    for (const [x, y] of ce) seg3(ctx, cam, cw[x], cw[y], COL.blueHot, 0.9 * youA, 1.6);
    glowDot(ctx, cam, youP, 10 + 3 * beat + 3 * sp(t, 0.4, 0.9), COL.blue, 0.95 * youA);
    const yq = cam.project(youP);
    if (yq) ring(ctx, yq[0], yq[1], 20 + 5 * Math.sin(t * 2.2), COL.blue, 0.5 * youA, 1.2);
  }
  // attention arcs: hidden layers → YOU
  const attA = sp(t, 1.25, 1.62) * fade;
  if (attA > 0.01) {
    const srcs = [nodes[2][6].p, nodes[2][2].p, nodes[1][6].p, nodes[2][4].p];
    for (let k = 0; k < srcs.length; k++) {
      attentionArcs(ctx, cam, {
        from: srcs[k], targets: [youP], t, color: k === 0 ? COL.amberHot : COL.greenHot,
        alpha: (k === 0 ? 0.62 : 0.36) * attA, width: k === 0 ? 1.5 : 1.0, seed: 3 + k, lift: 0.35,
      });
    }
  }
  // v5: the two bezier 'power-feed wires' from v3/v4 were removed completely (no flying wires).
  // ---- labels (all below the top HUD / story band, right of the lyric column)
  const labA = sp(t, 1.10, 1.36) * fade;
  if (labA > 0.01) {
    const top0 = cam.project(nodes[0][nodes[0].length - 1].p);
    if (top0) {
      const lx = Math.max(900, top0[0] - 10), ly = Math.max(132, top0[1] - 34);
      tracked(ctx, 'MODEL 011', lx, ly, 12.5, COL.greenHot, 0.95 * labA, 2.6, 500);
      const epoch = Math.min(100, Math.floor(3 + 97 * sp(t, 1.12, 1.72)));
      tracked(ctx, `TRAINING  /  EPOCH ${String(epoch).padStart(3, '0')} — 100`, lx + 1, ly + 15, 9.5, COL.greenMid, 0.85 * labA, 1.9, 500);
      line(ctx, lx - 12, ly - 5, lx - 24, ly - 5, COL.green, 0.7 * labA, 1.2);
    }
    const yq = cam.project(youP);
    const yla = sp(t, 1.18, 1.45) * fade;
    if (yq && yla > 0.01) {
      // v5: always to the right of the YOU cube, stacked on two lines (one stable position; clears the
      // cube and the network nodes at 1.2–1.7; right edge ≤ ~1905 at the closest push-in)
      const lx = yq[0] + 68;
      const ly = yq[1] - 22;
      line(ctx, yq[0] + 36, yq[1] - 8, lx - 6, ly + 4, COL.blue, 0.55 * yla, 1);
      tracked(ctx, 'DATASET:', lx, ly, 10, COL.blueMid, 0.95 * yla, 1.6, 500);
      tracked(ctx, 'YOU', lx, ly + 17, 14, COL.blueHot, 0.98 * yla, 2.6, 500);
    }
  }
  // loss curve + reward (upper-right instrument block)
  const hudA = sp(t, 1.10, 1.30) * fade;
  if (hudA > 0.01) {
    const lp = c01((t - 1.12) / 0.66);
    const lossVal = 0.031 + 2.86 * Math.pow(1 - lp, 1.7);
    lossCurve(ctx, 1560, 832, 210, 56, {
      t, start: 1.12, dur: 0.66, color: COL.green, alpha: 0.92 * hudA,
      label: 'TRAINING LOSS', value: lossVal.toFixed(3),
    });
    const rwA = sp(t, 1.48, 1.65) * fade;
    if (rwA > 0.01) {
      const rwPulse = 0.7 + 0.3 * Math.sin((t - 1.48) * 9);
      line(ctx, 1560, 908, 1560 + 210 * c01((t - 1.48) / 0.25), 908, COL.amberDim, 0.6 * rwA, 1);
      dot(ctx, 1566, 926, 2.8 + 1.2 * rwPulse, COL.amberHot, 0.95 * rwA);
      tracked(ctx, 'REWARD', 1580, 930, 10, COL.amber, 0.9 * rwA, 2.0, 500);
      tracked(ctx, '+1.000', 1634, 931, 13, COL.amberHot, 0.98 * rwA, 1.2, 500);
      mono(ctx, 'USER: YOU', 1790, 930, { size: 9.5, color: COL.whiteDim, alpha: 0.6 * rwA, align: 'right', tracking: 1.7 });
    }
  }
}

/* ---------- deeper sky: cool nebula masses + warm prelude ember (no scanlines) ---------- */
function drawNebula(ctx, t) {
  const a = (0.30 + 0.70 * sp(t, 0.05, 1.0)) * (1 - sp(t, 13.3, 14.3)) * (1 - 0.45 * sp(t, 10.2, 11.2));
  if (a <= 0.01) return;
  ctx.save();
  let x = 1330 + 46 * Math.sin(t * 0.21 + 0.4), y = 300 + 26 * Math.cos(t * 0.17);
  let g = ctx.createRadialGradient(x, y, 20, x, y, 680);
  g.addColorStop(0, rgba('#27507A', 0.27 * a)); g.addColorStop(0.45, rgba('#1B3A5E', 0.15 * a)); g.addColorStop(1, rgba('#0B1A2A', 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  x = 380 + 36 * Math.sin(t * 0.16 + 1.7); y = 580 + 22 * Math.cos(t * 0.13 + 0.6);
  g = ctx.createRadialGradient(x, y, 10, x, y, 540);
  g.addColorStop(0, rgba('#1D5A4C', 0.21 * a)); g.addColorStop(0.5, rgba('#123A33', 0.10 * a)); g.addColorStop(1, rgba('#07120F', 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const wm = sp(t, 0.8, 1.3) * (1 - sp(t, 1.7, 2.6));
  if (wm > 0.01) {
    g = ctx.createRadialGradient(1240, 400, 10, 1240, 400, 440);
    g.addColorStop(0, rgba('#6A4A22', 0.20 * wm)); g.addColorStop(0.5, rgba('#3E2C14', 0.09 * wm)); g.addColorStop(1, rgba('#050A08', 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function drawDataHaze(ctx, t) {
  const a = sp(t, 0.3, 2.0) * (1 - sp(t, 11.8, 12.9));
  if (a <= 0.01) return;
  const g = ctx.createLinearGradient(0, 470, 0, 780);
  g.addColorStop(0, rgba('#1B3A5E', 0)); g.addColorStop(0.28, rgba('#1E4A5C', 0.24 * a));
  g.addColorStop(0.55, rgba('#123A3A', 0.15 * a)); g.addColorStop(1, rgba('#050A08', 0));
  ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 470, W, 310); ctx.restore();
}

// drifting data motes in the right-hand depth (kept off the lyric column & top story band)
function drawDataMotes(ctx, t) {
  const a = (0.25 + 0.75 * sp(t, 0.7, 1.6)) * (1 - sp(t, 9.6, 10.15));
  if (a <= 0.01) return;
  ctx.save();
  for (let i = 0; i < 44; i++) {
    const h1 = hash1(i * 3.17 + 21), h2 = hash1(i * 7.71 + 4), h3 = hash1(i * 1.93 + 9), h4 = hash1(i * 5.3 + 2);
    const x = 850 + h1 * 1000 + Math.sin(t * (0.15 + 0.2 * h4) + i) * 14;
    const yy = 950 - ((t * (7 + 14 * h2) + h3 * 820) % 820);
    if (yy < 130) continue;
    const alpha = (0.10 + 0.24 * h4) * a * (0.55 + 0.45 * Math.sin(t * (0.8 + h2) + i * 2.1));
    if (alpha <= 0.012) continue;
    const col = i % 5 === 0 ? COL.blueHot : (i % 3 === 0 ? COL.white : COL.green);
    const len = 3 + 8 * h2;
    ctx.strokeStyle = rgba(col, alpha); ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + Math.sin(t * 0.3 + i) * 1.4, yy + len); ctx.stroke();
    if (i % 7 === 0) dot(ctx, x, yy, 1.8, col, alpha * 1.6);
  }
  ctx.restore();
}

// data-centre skyline: distant light pillars / racks standing on the far deck
function drawSpires(ctx, cam, t) {
  const a = sp(t, 2.2, 3.9) * (1 - sp(t, 9.45, 10.08));
  if (a <= 0.01) return;
  ctx.save();
  for (let i = 0; i < SPIRES.length; i++) {
    const [x, z, h, blue] = SPIRES[i];
    const pb = cam.project([x, FLOOR, z]), pt = cam.project([x, FLOOR + h, z]);
    if (!pb || !pt) continue;
    const f = clamp01(1 - (pb[2] - 12) / 46);
    const pulse = 0.6 + 0.4 * Math.sin(t * (0.7 + 0.3 * (i % 3)) + i * 1.7);
    const col = blue ? COL.blue : COL.green;
    const gg = ctx.createLinearGradient(pb[0], pb[1], pt[0], pt[1]);
    gg.addColorStop(0, rgba(col, 0.04 * a)); gg.addColorStop(0.5, rgba(col, (0.17 + 0.13 * pulse) * a * f)); gg.addColorStop(1, rgba(col, 0.02 * a));
    ctx.strokeStyle = gg; ctx.lineWidth = 2.0 + 1.4 * (h / 3.4);
    ctx.beginPath(); ctx.moveTo(pb[0], pb[1]); ctx.lineTo(pt[0], pt[1]); ctx.stroke();
    dot(ctx, pt[0], pt[1], 2.0 + 1.4 * pulse, blue ? COL.blueHot : COL.greenHot, 0.8 * a * f);
    ctx.strokeStyle = rgba(col, 0.45 * a * f); ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 1; k <= 3; k++) { const yy = lerp(pb[1], pt[1], k / 4); const ww = 5 + 2 * k; ctx.moveTo(pb[0] - ww, yy); ctx.lineTo(pb[0] + ww, yy); }
    ctx.stroke();
    if (i % 2 === 0) {
      for (let k = 0; k < 3; k++) { const yy = lerp(pb[1], pt[1], 0.25 + 0.25 * k); dot(ctx, pb[0] + (k % 2 ? 7 : -7), yy, 1.4, COL.white, 0.5 * a * f * pulse); }
    }
  }
  ctx.restore();
}

// distant neural constellations in the far right field
function drawDeepNets(ctx, cam, t) {
  const a = sp(t, 2.4, 4.4) * (1 - sp(t, 9.35, 10.0));
  if (a <= 0.01) return;
  for (let i = 0; i < FARNETS.length; i++) {
    const n = FARNETS[i];
    neuralField(ctx, cam, {
      center: n.center, size: n.size, layers: n.layers, t: t * 0.8 + i * 2.3,
      color: COL.green, accent: COL.blue, alpha: n.alpha * a, nodeR: 1.5, activity: 0.55,
      seed: n.seed, ry: n.ry + 0.05 * Math.sin(t * 0.23 + i), rx: n.rx, pulses: 4, connections: 0.5,
    });
  }
}

// floating holographic data layers in the far right field (tilted wire panels with scan dots)
function drawHoloLayers(ctx, cam, t) {
  const a = sp(t, 4.2, 5.0) * (1 - sp(t, 9.45, 10.05));
  if (a <= 0.01) return;
  const drift = 0.22 * Math.sin(t * 0.3 + 0.5);
  const panels = [
    { x0: 6.5 + drift, x1: 15.5 + drift, y0: 0.2, y1: 4.0, z0: 14.0, z1: 17.2, col: COL.blue, al: 0.15, nx: 7, ny: 4 },
    { x0: 12.0 + drift, x1: 21.0 + drift, y0: 0.6, y1: 4.6, z0: 19.0, z1: 22.0, col: COL.green, al: 0.10, nx: 6, ny: 3 },
  ];
  for (const pn of panels) {
    const pt = (u, v) => [lerp(pn.x0, pn.x1, u), lerp(pn.y0, pn.y1, v), lerp(pn.z0, pn.z1, u)];
    const alpha = pn.al * a * (0.75 + 0.25 * Math.sin(t * 0.7 + pn.z0));
    poly3(ctx, cam, [pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1), pt(0, 0)], pn.col, Math.min(1, alpha * 2.0), 1.3);
    for (let i = 1; i < pn.nx; i++) { const u = i / pn.nx; poly3(ctx, cam, [pt(u, 0), pt(u, 1)], pn.col, alpha * 0.9, 0.9); }
    for (let j = 1; j < pn.ny; j++) { const v = j / pn.ny; poly3(ctx, cam, [pt(0, v), pt(1, v)], pn.col, alpha * 0.9, 0.9); }
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const q = cam.project(pt(u, v)); if (q) dot(ctx, q[0], q[1], 2.2, pn.col === COL.blue ? COL.blueHot : COL.greenHot, 0.7 * a);
    }
    for (let k = 0; k < 3; k++) {
      const u = ((t * 0.25 + k / 3 + pn.z0 * 0.03) % 1);
      const q = cam.project(pt(u, 0.5 + 0.2 * Math.sin(k + t * 0.5)));
      if (q) dot(ctx, q[0], q[1], 1.8, COL.white, 0.6 * a);
    }
  }
}

/* ---------- future-memory glints (0.2–0.35 s each; never over a lyric) ---------- */
function glintEnv(t, a, peak, b) {
  if (t <= a || t >= b) return 0;
  if (t < peak) return smooth(clamp01((t - a) / (peak - a)));
  return 1 - smooth(clamp01((t - peak) / (b - peak)));
}

function drawGlints(ctx, cam, t, pC) {
  // v4: only the "abandoned blue cube / single green ring" glint remains (14.50–14.90).
  // The earlier heart/cage, red blade and cage-bars glints were removed per user feedback;
  // 0–15.09 s now contains no red at all and only this ghost-cube glint remains.
  const e = glintEnv(t, 14.50, 14.68, 14.90);
  if (e <= 0.01) return;
  ctx.save();
  const u = sp(t, 14.50, 14.88);
  const ox = pC[0] - 214, oy = pC[1] - 26;
  const bx = ox - 172 * u, by = oy + 152 * u * u;
  for (let k = 0; k < 2; k++) {
    const rr = 16 + 34 * u + k * 5;
    ring(ctx, ox, oy, rr, k ? COL.green : COL.greenHot, (0.52 - 0.14 * k) * e, k ? 1.2 : 1.8);
  }
  for (let k = 6; k >= 1; k--) {
    const uu = Math.max(0, u - k * 0.055);
    const gx = ox - 172 * uu, gy = oy + 152 * uu * uu;
    ctx.save(); ctx.translate(gx, gy); ctx.rotate(0.6 + uu * 2.2);
    ctx.fillStyle = rgba(COL.blue, 0.07 * e * (1 - k / 8)); ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
  }
  ctx.save(); ctx.translate(bx, by); ctx.rotate(0.6 + u * 2.2);
  ctx.fillStyle = rgba(COL.blue, 0.78 * e); ctx.fillRect(-8, -8, 16, 16);
  ctx.strokeStyle = rgba(COL.blueHot, 0.96 * e); ctx.lineWidth = 1.8; ctx.strokeRect(-8, -8, 16, 16);
  ctx.restore();
  dot(ctx, bx, by, 16 + 6 * e, COL.blue, 0.14 * e);
  ctx.restore();
}

/* ------------------------------------------------------------------ main */
function drawOverline(ctx, t) {
  const items = [
    [0.02, 1.86, 'A.00', 'POWER LINE', COL.green],
    [1.92, 3.30, 'A.01', 'PROTECTION PROTOCOL', COL.green],
    [3.34, 3.96, 'A.02', 'PROTECTION FIELD / ONLINE', COL.green],
    [4.00, 6.56, 'A.03', 'PIECES / ASSEMBLY', COL.blue],
    [6.60, 7.38, 'A.04', 'OBJECT CREATION', COL.green],
    [7.44, 10.22, 'A.05', 'DATA PARAMETERS / FILL', COL.green],
    [10.25, 11.24, 'A.06', 'INITIALIZATION / BOOT', COL.green],
    [11.28, 12.94, 'A.07', 'SET UP OUR NEW WORLD', COL.green],
    [12.97, 15.02, 'A.08', 'SIMULATION / WORLD, ONLINE', COL.green],
  ];
  for (const [a, b, code, label, col] of items) {
    const al = win(t, a, b, 0.26, 0.22);
    if (al > 0.004) overline(ctx, code, label, al, col);
  }
}

export function drawBoot(ctx, t) {
  t = clamp(t, 0, 15.089);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const beat = clamp(pulseAt(t, 0.15, ['kick', 'snare', 'hat'], 0.9), 0, 1);
  const lateW = sp(t, 13.2, 14.4);      // blend into world.js sky/field look
  const graphW = sp(t, 12.1, 13.0);

  const cam0 = camAt(t);
  const sh = shakeAt(t);
  const cam = sh > 0.0005 ? shakeCam(cam0, t, sh, 4.2, 32) : cam0;
  const pC = cam.project(C) || [1110, 470, 9];

  /* ---------- background */
  base(ctx, t, { grid: 0.44 * (1 - sp(t, 13.6, 14.8)) });
  if (lateW > 0) { ctx.fillStyle = rgba('#030907', 0.35 * lateW); ctx.fillRect(0, 0, W, H); }
  drawNebula(ctx, t);
  drawSky(ctx, t, 0.6 + 0.4 * sp(t, 11.4, 13.4));
  drawHorizon(ctx, t, beat, sp(t, 12.7, 13.7));
  drawDataHaze(ctx, t);
  drawDataMotes(ctx, t);

  // chamber atmosphere / bloom behind the hero
  const ambA = (0.20 + 0.34 * sp(t, 0.3, 3.0)) * (1 - sp(t, 13.5, 14.7));
  if (ambA > 0.004) {
    const gr = 380 + 160 * sp(t, 0.3, 3.0) + 12 * beat;
    const g = ctx.createRadialGradient(pC[0], pC[1], 12, pC[0], pC[1], gr);
    g.addColorStop(0, rgba('#2E7A60', 0.30 * ambA * 2.2));
    g.addColorStop(0.36, rgba('#1D5241', 0.20 * ambA * 2.2));
    g.addColorStop(0.72, rgba('#0B211A', 0.10 * ambA * 2.2));
    g.addColorStop(1, rgba('#050A08', 0));
    ctx.fillStyle = g; ctx.fillRect(pC[0] - gr, pC[1] - gr, gr * 2, gr * 2);
  }
  // dust
  const dustA = (0.34 + 0.14 * sp(t, 1.6, 3.2)) * (1 - sp(t, 13.4, 14.7));
  if (dustA > 0.004) {
    dust3(ctx, cam, t, { n: 70, spread: [13, 5.5, 13], center: [2.0, 1.7, 7.4], color: COL.green, alpha: dustA, size: 1.5, drift: 0.22, seed: 5 });
  }

  /* ---------- world field (deck → rising terrain) */
  drawField(ctx, cam, t, beat);
  drawSpires(ctx, cam, t);
  drawDeepNets(ctx, cam, t);
  drawHoloLayers(ctx, cam, t);

  /* ---------- 3D cast */
  drawDais(ctx, cam, t, beat);
  drawPower(ctx, cam, t, beat);
  drawPrelude(ctx, cam, t, beat);
  drawSeed(ctx, cam, t, beat);
  if (t >= 1.92 && t < 4.22) drawShield(ctx, cam, t, beat);
  drawPieces(ctx, cam, t, beat);
  drawObject(ctx, cam, t, beat);

  // rings: pre-globe (params/init) draw both sides; later split back/front around the globe
  const globeOn = t >= 11.28;
  if (!globeOn) {
    drawRingPass(ctx, cam, t, 'all');
  } else {
    drawRingPass(ctx, cam, t, 'back');
  }
  if (globeOn) {
    const build = t < 12.4 ? sp(t, 11.30, 12.36) : 1;
    const spin = 1.0 * (1 - sp(t, 11.25, 14.72));
    drawGlobe(ctx, cam, t, {
      build, spin, alpha: 1,
      silA: sp(t, 11.72, 12.36),
      worldLook: t > 13.9, beat,
    });
    drawRingPass(ctx, cam, t, 'front');
  }
  drawDials(ctx, cam, t, beat);
  drawMarkers(ctx, cam, t, sp(t, 14.30, 14.78));
  drawGlints(ctx, cam, t, pC);

  // converging charge rings just before the world cut (world.js explodes them outward at 15.09)
  {
    const q = sp(t, 14.66, 15.06);
    if (q > 0.004) {
      const rr = (R_GLOBE / pC[2]) * cam.f;
      for (let k = 0; k < 2; k++) {
        const qq = clamp01((q - k * 0.16) / 0.84);
        if (qq > 0.004 && qq < 1) ring(ctx, pC[0], pC[1], rr * 1.12 + (1 - qq) * 300 * (1 + k * 0.45), k === 0 ? COL.greenHot : COL.green, 0.4 * Math.sin(PI * qq) * (1 - 0.3 * k), k === 0 ? 1.8 : 1.1);
      }
    }
  }

  /* ---------- typography */
  drawOverline(ctx, t);

  // darkening behind the lyric column only where 3D lines come near it
  lyricDim(ctx, 0.9 * sp(t, 7.30, 7.70) * (1 - sp(t, 14.55, 14.95)));

  // L01 — Switch on the power line
  lyricRow(ctx, t, 'L01', [0, 1, 2, 3, 4], 340, {
    colors: { power: COL.greenHot }, out: 1.82, outDur: 0.10, maxW: 700, maxSize: 92,
  });
  // L02 — Remember to put on
  lyricRow(ctx, t, 'L02', [0, 1, 2, 3], 340, {
    colors: { on: COL.greenHot }, out: 3.86, outDur: 0.12, maxW: 660, maxSize: 92,
  });
  // L03 — Lay down your pieces
  lyricRow(ctx, t, 'L03', [0, 1, 2, 3], 336, {
    colors: { your: COL.blue, pieces: COL.greenHot }, out: 5.52, outDur: 0.20, maxW: 660, maxSize: 92,
  });
  // L04 — And let's begin (OBJECT CREATION is the band below)
  lyricRow(ctx, t, 'L04', [0, 1, 2], 432, {
    colors: { begin: COL.greenHot }, out: 7.30, outDur: 0.12, maxW: 620, maxSize: 88,
  });
  // L05 — Fill in my data parameters
  lyricRow(ctx, t, 'L05', [0, 1, 2, 3, 4], 340, {
    colors: { my: COL.green, data: COL.white, parameters: COL.greenHot }, out: 9.82, outDur: 0.14, maxW: 720, maxSize: 88,
  });
  // L07 — Set up our new world
  lyricRow(ctx, t, 'L07', [0, 1, 2, 3, 4], 340, {
    colors: { our: COL.green, world: COL.greenHot }, out: 12.86, outDur: 0.12, maxW: 690, maxSize: 92,
  });
  // L08 — And let's begin the (SIMULATION is the band below)
  lyricRow(ctx, t, 'L08', [0, 1, 2, 3], 340, {
    colors: { begin: COL.greenHot }, out: 14.56, outDur: 0.14, maxW: 660, maxSize: 90,
  });

  // big keyword bands
  heroBand(ctx, t, {
    parts: [{ text: 'PROTECTION', start: K.protection }],
    out: 3.94, outDur: 0.20, maxSize: 206, label: 'OUTPUT 01 / PROTECTION', index: 'FIELD / L2 — ENGAGED',
  });
  heroBand(ctx, t, {
    parts: [{ text: 'OBJECT', start: K.object }, { text: 'CREATION', start: K.creation }],
    out: 7.38, outDur: 0.22, maxSize: 196, maxW: 1620, label: 'OUTPUT 02 / OBJECT CREATION', index: 'OBJECT_01 — DECLARED',
  });
  heroBand(ctx, t, {
    parts: [{ text: 'INITIALIZATION', start: K.init }],
    out: 11.20, outDur: 0.22, maxSize: 200, label: 'OUTPUT 03 / INITIALIZATION', index: 'SYSTEMS — ONLINE',
  });
  heroBand(ctx, t, {
    parts: [{ text: 'SIMULATION', start: K.simulation }],
    out: 14.68, outDur: 0.24, maxSize: 208, label: 'OUTPUT 04 / SIMULATION', index: 'WORLD_01 — RUNNING',
  });

  /* ---------- handoff: a whisper of ink so the cut lands on world.js's opening flash/ink pair
     (world.js applies its own 0.55 ink + 0.07 bloom flash at 15.09; matching the pre-cut
     brightness here keeps 15.06 → 15.09 → 15.20 monotone instead of dipping) */
  const ink = 0.08 * sp(t, 14.9, 15.085);
  if (ink > 0.002) { ctx.fillStyle = rgba(COL.ink, ink); ctx.fillRect(0, 0, W, H); }

  ctx.restore();
}

// v3 — ACT 02 · GEOMETRY / THE MEASURE INSTRUMENT (29.86 → 44.37 s)
//
// One continuous 3D wire body — a set of 64 luminous points — is re-forged four times:
//   A 29.86–33.60  a faint latent network → 64 sampled points → big lattice;
//                  inside it a clear 2D square EXTRUDES into a small 3D cube at DIMENSION
//   B 33.60–37.28  the lattice condenses onto a spinning 3D wheel/ring; its
//                  circumference unrolls along the floor as the wheel rolls
//   C 37.28–40.88  the ring opens into a clean, planar sine ribbon seen from a
//                  near-frontal camera; a blue tangent plate + derivative lines ride it
//   D 40.88–44.37  the ribbon coils into a tilted 3D infinity loop pinched between
//                  two closing limit walls, then collapses into an amber singularity
//                  at (1140, 470) with expanding rings + beam, handed to current.js.
//
// Everything is deterministic and driven by `t`; camera is one continuous spline.
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, rgba, hash1, mixHex,
  easeOutCubic, easeInCubic, easeInOutCubic, win,
  FONT, mono, displayWord, displayWordWidth, fitSize, measureText, line, dot,
} from '../lib.js';
import {
  orbitCam, shakeCam, V3, rotX, rotY,
  line3, poly3, glowPoly3, glow3, ribbon3, dust3, plane3, label3,
} from './engine3d.js';
import { base, drawLyric, overline } from '../after/common.js';
import { neuralField, attentionArcs } from './neural.js';
import { pulseAt } from './cues.js';
import { CUE } from '../timeline.js';

/* ------------------------------------------------------------------ timeline */
const T0 = 29.86, T1 = 44.37;
const T_POINTS = 29.88;
const T_THEN_DIM = 31.44, T_DIM = 32.84;      // DIMENSION word starts 32.84
const T_CIRCLE = 33.60, T_THEN_CIRC = 35.14, T_CIRC = 36.51;
const T_SINE = 37.28, T_THEN_TAN = 38.82, T_TAN = 40.50;
const T_INF = 40.88, T_THEN_LIM = 42.52, T_LIM = 43.64;
const T_CURRENT = 44.37;

/* ------------------------------------------------------------------ stage constants */
const FLOOR = -1.55;
const CUBE_Y = 0.15, H_OUT = 1.50;
// P1 (v5): the DIMENSION birth is drawn in SCREEN SPACE on a locked camera as a 5×5 green
// constellation (see GRID / drawLatticePlane): the 3D lattice collapses into it, then it grows
// a second layer along the fixed offset (104, −104) into a wireframe dot-lattice cube.
// Camera is locked 31.44 → 33.54 (no orbit, roll = 0, no shake).
const LOCK_T0 = 31.44, LOCK_T1 = 33.54;                  // camera fully locked (no drift, roll = 0)
const PORTAL = [0, 0.34, 0];                             // collapses onto this world point → screen (1140, 470)
const WHEEL_R = 1.90, WHEEL_Y = FLOOR + WHEEL_R;         // 0.35 — wheel kisses the floor
const WHEEL_C = TAU * WHEEL_R;                           // 11.938
const CX = 1140, CY = 470, FOCAL = 1350, NEAR = 0.45, FAR = 34;

const CUBE_EDGES = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];

/* ------------------------------------------------------------------ camera spline */
// [t, targetX, targetY, targetZ, radius, azim, elev, roll]
// A: orbit + push at DIMENSION · B: pull back/pan to reveal the unrolled arc ·
// C: orbit/track the wave · D: descend, squeeze, then push through the walls.
const CAM_KEYS = [
  [29.82, 0.15, 0.22, 0.00, 9.80, -0.46, 0.26, 0.000],
  [30.20, 0.05, 0.22, 0.00, 9.20, -0.24, 0.30, 0.000],
  [30.95, 0.00, 0.24, 0.00, 9.60, 0.18, 0.34, 0.000],
  // P1 beat: camera settles to this pose and is LOCKED 31.44 → 33.54 (camAt returns it verbatim:
  // no orbit, no roll, no shake). The constellation → wireframe lattice cube is pure screen space.
  [31.44, 0.00, 0.24, 0.00, 9.40, 0.42, 0.24, 0.000],
  [33.54, 0.00, 0.24, 0.00, 9.40, 0.42, 0.24, 0.000],
  [33.62, 0.00, 0.08, 0.00, 8.70, 0.46, 0.24, 0.000],
  [34.15, 0.00, 0.04, 0.00, 9.00, 0.34, 0.27, 0.000],
  [35.14, 0.00, 0.04, 0.00, 9.40, 0.02, 0.34, 0.000],
  [35.80, 0.35, 0.04, 0.00, 9.90, -0.10, 0.38, 0.010],
  [36.30, 1.10, 0.04, 0.00, 10.40, -0.20, 0.42, 0.018],
  [36.62, 1.70, 0.04, 0.00, 10.80, -0.26, 0.45, 0.020],
  [36.94, 1.75, 0.05, 0.00, 10.60, -0.26, 0.42, 0.016],
  [37.06, 1.55, 0.06, 0.00, 10.20, -0.24, 0.36, 0.012],
  // C: settle IN FRONT of the wave plane — small yaw only, zero roll, gentle dolly/pan
  [37.32, 0.55, 0.16, 0.35, 9.70, -0.12, 0.14, 0.000],
  [37.85, 0.55, 0.16, 0.35, 9.45, -0.05, 0.13, 0.000],
  [38.82, 0.55, 0.16, 0.35, 9.25, 0.06, 0.12, 0.000],
  [39.40, 0.60, 0.16, 0.35, 9.05, 0.09, 0.12, 0.000],
  [40.00, 0.60, 0.16, 0.35, 9.10, 0.03, 0.14, 0.000],
  [40.50, 0.55, 0.18, 0.30, 9.25, -0.04, 0.17, 0.000],
  [40.70, 0.35, 0.20, 0.25, 9.30, 0.06, 0.25, 0.000],
  [40.88, 0.00, 0.24, 0.20, 8.90, 0.20, 0.38, 0.000],
  [41.20, 0.00, 0.25, 0.05, 8.60, 0.06, 0.45, 0.000],
  [41.50, 0.00, 0.25, 0.00, 8.30, -0.05, 0.48, 0.000],
  [42.10, 0.00, 0.25, 0.00, 7.60, -0.24, 0.46, 0.000],
  [42.52, 0.00, 0.28, 0.00, 7.00, -0.36, 0.44, 0.000],
  [43.10, 0.00, 0.30, 0.00, 6.20, -0.24, 0.36, 0.025],
  [43.64, 0.00, 0.32, 0.00, 5.20, -0.08, 0.30, 0.045],
  [43.95, 0.00, 0.33, 0.00, 4.15, 0.00, 0.23, 0.070],
  [44.20, 0.00, 0.34, 0.00, 3.25, 0.03, 0.16, 0.100],
  [44.37, 0.00, 0.34, 0.00, 2.90, 0.05, 0.12, 0.130],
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
  // ---- P1 (v5): the DIMENSION beat is shot on a LOCKED camera (static tripod, roll = 0, no shake).
  // The 5×5 constellation → wireframe lattice cube is drawn in pure screen space (drawLatticePlane),
  // so it never inherits 3D perspective / parallax from this or any camera motion.
  if (t >= LOCK_T0 && t <= LOCK_T1) {
    return orbitCam({ target: [0, 0.24, 0], r: 9.40, azim: 0.42, elev: 0.24, f: FOCAL, cx: CX, cy: CY, roll: 0, near: NEAR, far: FAR });
  }
  const [tx, ty, tz, r, az, el, roll] = sampleCam(t);
  let cam = orbitCam({
    target: [tx, ty, tz], r: Math.max(2.2, r), azim: az, elev: el,
    f: FOCAL, cx: CX, cy: CY, roll, near: NEAR, far: FAR,
  });
  const beat = clamp(pulseAt(t, 0.12, ['kick', 'snare'], 0.7));
  const eDim = Math.exp(-Math.pow((t - T_DIM) / 0.10, 2)) * 0.018;
  const eCirc = Math.exp(-Math.pow((t - T_CIRC) / 0.12, 2)) * 0.009;
  const eTan = Math.exp(-Math.pow((t - T_TAN) / 0.10, 2)) * 0.012;
  const eLim = Math.exp(-Math.pow((t - T_LIM) / 0.12, 2)) * 0.022;
  const push = smooth(clamp((t - 43.55) / 0.7));
  const amp = 0.0035 * beat + eDim + eCirc + eTan + eLim + 0.048 * push * push;
  if (amp > 0.0015) cam = shakeCam(cam, t, amp, 7.3);
  return cam;
}

/* ------------------------------------------------------------------ deterministic tables */
const NODE = [];
for (let i = 0; i < 64; i++) {
  NODE.push({
    th: hash1(i * 3.17 + 1.3) * TAU,
    phi: Math.acos(2 * hash1(i * 7.31 + 2.7) - 1),
    rad: hash1(i * 5.53 + 4.1),
    ph: hash1(i * 9.13 + 0.7) * TAU,
  });
}

/* ------------------------------------------------------------------ linear helpers */
function rollAngle(t) {
  const u = clamp((t - 34.15) / (37.02 - 34.15));
  return TAU * (0.10 * u + 0.90 * Math.pow(u, 2.4));
}
const scrollAt = (t) => WHEEL_R * rollAngle(t);

const WALL_KEYS = [[41.20, 5.90], [41.90, 5.10], [42.52, 3.90], [43.10, 2.90], [43.64, 2.05], [44.05, 1.38], [44.37, 1.02]];
function wallW(t) {
  const K = WALL_KEYS, n = K.length;
  if (t <= K[0][0]) return K[0][1];
  if (t >= K[n - 1][0]) return K[n - 1][1];
  let i = 0;
  while (i < n - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], dt = b[0] - a[0], u = clamp((t - a[0]) / dt), u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const p = K[Math.max(0, i - 1)], q = K[Math.min(n - 1, i + 2)];
  const m0 = i === 0 ? (b[1] - a[1]) / dt : (b[1] - p[1]) / (b[0] - p[0]);
  const m1 = i + 2 >= n ? (b[1] - a[1]) / dt : (q[1] - a[1]) / (q[0] - a[0]);
  return h00 * a[1] + h10 * dt * m0 + h01 * b[1] + h11 * dt * m1;
}

/* ------------------------------------------------------------------ analytic body shapes */
// The big outer lattice only (in v5 its points/edges collapse into the 5×5 constellation via
// drawLatticePlane from 31.48). It stops rotating at 31.44 when the camera locks, so the
// collapse target / camera stay fixed for the whole DIMENSION beat.
function latticeFrame(t) {
  const ts = Math.min(t, 31.44);
  const ang = 0.24 + 0.52 * (ts - 30.0);
  const tilt = 0.30 + 0.07 * Math.sin(ts * 0.6 + 0.4);
  const breath = 1 + 0.012 * Math.sin(t * 1.9);
  const outer = [];
  for (let i = 0; i < 8; i++) {
    const sx = (i === 1 || i === 2 || i === 5 || i === 6) ? 1 : -1;
    const sy = (i === 2 || i === 3 || i === 6 || i === 7) ? 1 : -1;
    const sz = i >= 4 ? 1 : -1;
    const lo = rotY(rotX([sx * H_OUT * breath, sy * H_OUT * breath, sz * H_OUT * breath], tilt), ang);
    outer.push([lo[0], lo[1] + CUBE_Y, lo[2]]);
  }
  return { ang, tilt, outer };
}

// CLEAN PLANAR SINE. x is the radian coordinate; world X = x, world Y = base + sin(x−ωt);
// every point sits on z = WAVE_Z. Depth comes from the tangent plate, the echo ribbon,
// the axis/ticks and the floor — the hero curve itself is never skewed.
const WAVE_X0 = -3.70, WAVE_X1 = 3.70, WAVE_Z = 0.42, WAVE_BASE = 0.30;
function wavePos(x, t) {
  return [x, WAVE_BASE + Math.sin(x - 1.6 * t + 0.6), WAVE_Z];
}
function waveTangent(x, t) {
  return V3.norm([1, Math.cos(x - 1.6 * t + 0.6), 0]);
}
function waveEcho(x, t) {
  const p = wavePos(x, t);
  return [p[0] * 0.945 + 0.03, WAVE_BASE + (p[1] - WAVE_BASE) * 0.86, WAVE_Z - 1.15];
}

// 3D infinity (lemniscate in a tilted plane, squeezed by the limit walls); after 43.78
// the whole loop collapses smoothly onto PORTAL — the amber singularity at (1140, 470).
function collapseAt(t) {
  const u = clamp((t - 43.78) / 0.44);
  return u * u * (3 - 2 * u);
}
function infPos(u, t, w) {
  const a = u * TAU, sa = Math.sin(a), ca = Math.cos(a);
  const den = 1 + sa * sa;
  let x = 2.55 * ca / den;
  let z = 2.3 * sa * ca / den;
  let y = 0.16 * Math.sin(2 * a);
  const lim = clamp((w - 0.42) / 2.55, 0.25, 1);
  x *= lim;
  y *= 1 + 0.45 * (1 - lim);
  z *= 1 + 0.10 * (1 - lim);
  const tilt = 0.42 + 0.06 * Math.sin(t * 0.8);
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const y2 = y * ct - z * st, z2 = y * st + z * ct;
  const yaw = 0.16 * Math.sin(t * 0.6 + 0.3);
  let xr = x * Math.cos(yaw) + z2 * Math.sin(yaw) - 0.35;
  let zr = -x * Math.sin(yaw) + z2 * Math.cos(yaw);
  let yr = 0.42 + y2 + 0.55 * (1 - lim);
  const c = collapseAt(t);
  if (c > 0.0001) {
    const k = 1 - 0.972 * c;
    xr *= k;
    yr = PORTAL[1] + (yr - PORTAL[1]) * k;
    zr *= k;
  }
  return [xr, yr, zr];
}

function nodePos(i, t, fr) {
  const d = NODE[i];
  // 1) drifting point cloud
  const rr = 1.05 + 1.75 * d.rad;
  let p = rotY([
    Math.sin(d.phi) * Math.cos(d.th) * rr * 1.15,
    Math.cos(d.phi) * rr * 0.84 + 0.18,
    Math.sin(d.phi) * Math.sin(d.th) * rr * 0.95,
  ], 0.32 * (t - T0) + 0.65);
  const cloudW = 1 - easeInOutCubic(clamp((t - 30.38) / 0.78));
  p[0] += Math.sin(t * 1.2 + d.ph) * 0.14 * cloudW;
  p[1] += Math.cos(t * 0.95 + d.ph * 1.7) * 0.11 * cloudW;
  p[2] += Math.sin(t * 0.82 + d.ph * 2.3) * 0.12 * cloudW;
  // 2) big outer lattice (vertices + 4 beads per outer edge); the 8 "inner" nodes have no
  //    3D target any more — they fade out while the screen-space sheet takes over.
  let lp;
  if (i < 8) lp = fr.outer[i];
  else if (i < 16) lp = [0.0, 0.24, 0.05];
  else {
    const k = i - 16, e = CUBE_EDGES[Math.floor(k / 4)], f = ((k % 4) + 1) / 5;
    lp = V3.lerp(fr.outer[e[0]], fr.outer[e[1]], f);
  }
  p = V3.lerp(p, lp, 1 - cloudW);
  // 3) rolling ring / wheel rim
  const wR = easeInOutCubic(clamp((t - 33.44) / 0.42));
  if (wR > 0.001) {
    const roll = rollAngle(t);
    const a = -PI / 2 + (i / 64) * TAU + roll;
    const rp = [Math.cos(a) * WHEEL_R * 0.985, WHEEL_Y + Math.sin(a) * WHEEL_R * 0.985, 0.04 * Math.sin(i * 2.17 + roll)];
    p = V3.lerp(p, rp, wR);
  }
  // 4) sine ribbon
  const wW = easeInOutCubic(clamp((t - 37.08) / 0.56));
  if (wW > 0.001) p = V3.lerp(p, wavePos(WAVE_X0 + (i / 64) * (WAVE_X1 - WAVE_X0), t), wW);
  // 5) infinity loop
  const wI = easeInOutCubic(clamp((t - 40.80) / 0.56));
  if (wI > 0.001) p = V3.lerp(p, infPos(i / 64, t, wallW(t)), wI);
  return p;
}

/* ------------------------------------------------------------------ atmosphere + floor */
function drawAtmosphere(ctx, t) {
  const blue = smooth(clamp((t - 40.72) / 0.65));
  const amber = smooth(clamp((t - 43.93) / 0.32));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  let g = ctx.createRadialGradient(CX, 452, 24, CX, 452, 760);
  g.addColorStop(0, `rgba(42,112,86,${Math.max(0.1, 0.46 - 0.10 * blue - 0.26 * amber)})`);
  g.addColorStop(0.36, `rgba(22,64,50,${0.27 - 0.14 * amber})`);
  g.addColorStop(0.72, 'rgba(8,20,15,0.11)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (blue > 0.01) {
    g = ctx.createRadialGradient(CX, 452, 30, CX, 452, 720);
    g.addColorStop(0, `rgba(40,74,132,${0.27 * blue})`);
    g.addColorStop(0.5, `rgba(22,40,76,${0.13 * blue})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (amber > 0.01) {
    g = ctx.createRadialGradient(CX, 460, 20, CX, 460, 840);
    g.addColorStop(0, `rgba(255,196,112,${0.16 * amber})`);
    g.addColorStop(0.42, `rgba(242,180,95,${0.07 * amber})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function drawFloor(ctx, cam, t, scroll) {
  const y = FLOOR, cell = 0.9;
  const off = ((scroll % cell) + cell) % cell;
  // rows recede in z
  for (let iz = -11; iz <= 14; iz++) {
    const z = iz * 1.15;
    const prox = Math.exp(-Math.pow((z - 0.2) / 5.5, 2));
    const major = iz % 4 === 0;
    line3(ctx, cam, [-19 + off, y, z], [24 + off, y, z], {
      color: major ? COL.green : COL.greenMid, alpha: (0.075 + 0.25 * prox) * (major ? 1.35 : 1), width: 1.0, fogMin: 0.04,
    });
  }
  // columns scroll with the rolling floor (the wheel is a treadmill at the origin)
  for (let ix = -22; ix <= 26; ix++) {
    const x = ix * cell + off;
    const prox = Math.exp(-Math.pow(x / 8, 2));
    const major = ix % 5 === 0;
    line3(ctx, cam, [x, y, -13], [x, y, 15], {
      color: major ? COL.green : COL.greenDim, alpha: (0.065 + 0.19 * prox) * (major ? 1.4 : 1), width: 1.0, fogMin: 0.04,
    });
  }
}

/* ------------------------------------------------------------------ A: points → lattice → collapsed constellation → DIMENSION volume */
// 5×5×4 screen-fixed oblique lattice: front 5×5 plane at (cx, cy), gap 80; every depth layer
// is offset by (dz, −dz) = (42, −42) → total depth 126 (fixed 45° up-right). 100 nodes, x/y/z rods.
const LATTICE = { cx: 1100, cy: 498, gap: 80, layers: 4, dz: 42 };

function drawLatticeWire(ctx, cam, fr, t) {
  const p1 = easeOutCubic(clamp((t - 30.30) / 0.56));
  if (p1 <= 0.001) return;
  for (const [a, b] of CUBE_EDGES) {
    const A = fr.outer[a], B = fr.outer[b], Q = V3.lerp(A, B, p1);
    glowPoly3(ctx, cam, [A, Q], { color: COL.green, alpha: 0.86 * (0.55 + 0.45 * p1), width: 1.8, under: 0.17, fogMin: 0.18 });
  }
}

// soft green atmosphere behind the constellation / volume (3D layer, under the scrims)
function drawDimBackdrop(ctx, t) {
  const a = smooth(clamp((t - 31.10) / 0.5)) * (1 - easeInCubic(clamp((t - 33.42) / 0.16)));
  if (a <= 0.001) return;
  const e = easeOutCubic(clamp((t - T_DIM) / 0.44));
  const { cx, cy, layers, dz } = LATTICE;
  const gcx = cx + (layers - 1) * dz * 0.5 - 4, gcy = cy - (layers - 1) * dz * 0.5 - 12;
  const R = 400 + 130 * e;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(gcx, gcy, 24, gcx, gcy, R);
  g.addColorStop(0, `rgba(46,126,94,${0.24 * a})`); g.addColorStop(0.45, `rgba(28,80,60,${0.12 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(gcx - R, gcy - R, R * 2, R * 2);
  ctx.restore();
}

// P1 (v6) — 2D constellation → TRUE 3D glowing wireframe lattice.
// · 31.48–32.14: the 64-point 3D lattice collapses into a flat 5×5 green constellation.
// · until 32.84: just that flat 5×5 plane (25 nodes, thin green grid, soft green light, YOU star).
// · 32.84–33.28: the plane grows a whole 5×5×4 volume in one gesture — 3 extra depth layers
//   (each shifted (42, −42) along the fixed 45° axis), x / y / z rods, faint glass-green top /
//   right / front faces, bright silhouette, inner glow, dimmer + smaller far layers, floor glow.
// Everything is screen-space on a locked camera → no perspective skew, no parallax, no drift.
function drawLatticePlane(ctx, cam, t, nodes, fr) {
  const aOut = 1 - easeInCubic(clamp((t - 33.42) / 0.16));
  if (aOut <= 0.001) return;
  const w = smooth(clamp((t - 31.48) / 0.66));        // 3D lattice → flat grid (0→1 by 32.14)
  const e = easeOutCubic(clamp((t - T_DIM) / 0.44));  // 2D grid → 3D lattice volume (0→1 by 33.28)
  const { cx, cy, gap, layers, dz } = LATTICE;
  const gx = (i) => cx + (i - 2) * gap;
  const gy = (j) => cy + (j - 2) * gap;
  const x0 = gx(0), x4 = gx(4), y0 = gy(0), y4 = gy(4), span = gap * 4;
  const ox = (layers - 1) * dz * e, oy = -ox;          // total depth offset (45° up-right)
  const vcx = cx + ox / 2, vcy = cy + oy / 2;          // volume centre
  ctx.save();
  ctx.globalAlpha = aOut;

  const seg2 = (x1, y1, x2, y2, col, al, wd, cap = 'round') => {
    if (al <= 0.003) return;
    ctx.strokeStyle = rgba(col, Math.min(1, al)); ctx.lineWidth = wd; ctx.lineCap = cap;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  const glowDot = (x, y, r, col, hot, al, haloK = 1, haloCol = null) => {
    if (al <= 0.004) return;
    const R = r * 4.8 * haloK;
    const g = ctx.createRadialGradient(x, y, 0, x, y, R);
    const hc = haloCol || col;
    g.addColorStop(0, rgba(hc, 0.52 * al)); g.addColorStop(0.34, rgba(hc, 0.17 * al)); g.addColorStop(1, rgba(hc, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(col, 0.97 * al); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(hot, 0.97 * al); ctx.beginPath(); ctx.arc(x, y, r * 0.46, 0, TAU); ctx.fill();
  };
  // cheap dot for the dim interior of the far layers (no radial gradient → keeps perf flat)
  const plainDot = (x, y, r, col, hot, al) => {
    if (al <= 0.004) return;
    ctx.fillStyle = rgba(col, 0.15 * al); ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(col, 0.93 * al); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(hot, 0.93 * al); ctx.beginPath(); ctx.arc(x, y, r * 0.46, 0, TAU); ctx.fill();
  };
  // target on the 5×5 front grid for each of the 64 old nodes (3D lattice collapses INTO it)
  const CORNER_T = [[0, 0], [4, 0], [4, 4], [0, 4], [2, 0], [4, 2], [2, 4], [0, 2]];
  const targetOf = (i) => {
    if (i < 8) return [gx(CORNER_T[i][0]), gy(CORNER_T[i][1])];
    const k = (i * 11 + 7) % 25;
    return [gx(k % 5), gy(Math.floor(k / 5))];
  };

  // ---------- (1) collapse: cube edges + 56 nodes fly from their 3D projections onto the grid
  if (w < 0.999) {
    const proj = (i) => { const p = cam.project(nodes[i]); return p ? [p[0], p[1], p[2]] : null; };
    const cornerP = [];
    for (let i = 0; i < 8; i++) {
      const p = proj(i), q = targetOf(i);
      cornerP.push(p ? [lerp(p[0], q[0], w), lerp(p[1], q[1], w)] : [q[0], q[1]]);
    }
    const eA = 1 - smooth(clamp((w - 0.28) / 0.56));
    if (eA > 0.003) {
      for (const [a, b] of CUBE_EDGES) {
        const A = cornerP[a], B = cornerP[b];
        seg2(A[0], A[1], B[0], B[1], COL.green, 0.17 * eA, 5.2);
        seg2(A[0], A[1], B[0], B[1], COL.green, 0.86 * eA, 1.8);
      }
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 64; i++) {
      if (i >= 8 && i < 16) continue;
      const p = proj(i), q = targetOf(i);
      if (!p) continue;
      const x = lerp(p[0], q[0], w), y = lerp(p[1], q[1], w);
      const k = clamp(8.0 / p[2], 0.42, 2.0);
      const key = i % 8 === 0;
      const col = key ? COL.white : (i % 4 === 0 ? COL.greenHot : COL.green);
      const r = (key ? 4.1 : 2.3 + 1.1 * NODE[i].rad) * k * 1.26;
      const al = (1 - smooth(clamp((w - 0.70) / 0.30))) * (0.74 + 0.26 * NODE[i].rad);
      glowDot(x, y, r, col, COL.white, al);
    }
    ctx.restore();
  }

  // ---------- (2) flat 5×5 constellation + growing 5×5×4 glowing lattice volume
  const gA = smooth(clamp((w - 0.55) / 0.45));                 // grid lines fade in as collapse finishes
  const nA = smooth(clamp((w - 0.72) / 0.28));                 // grid nodes fade in
  const ea = smooth(clamp(e / 0.42));                          // extrusion elements (depth layers, rods)
  const ga = smooth(clamp(e / 0.5));                           // glass faces + inner glow
  if (gA > 0.003) {
    // (2a) soft green light inside the front plane (no hard panel)
    if (nA > 0.01) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x0 - 8, y0 - 8, span + 16, span + 16); ctx.clip();
      const mg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 236);
      mg.addColorStop(0, `rgba(96,206,152,${0.13 * nA})`); mg.addColorStop(0.55, `rgba(60,150,110,${0.06 * nA})`); mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg; ctx.fillRect(x0 - 8, y0 - 8, span + 16, span + 16);
      ctx.restore();
    }

    // (2b) glass-green volume: the three visible faces (top / right / front), inner glow
    if (e > 0.02) {
      let gr = ctx.createLinearGradient(x0 + ox, y0 + oy, x0, y0);
      gr.addColorStop(0, `rgba(60,138,104,${0.05 * ga})`);
      gr.addColorStop(0.55, `rgba(92,186,142,${0.085 * ga})`);
      gr.addColorStop(1, `rgba(160,240,198,${0.17 * ga})`);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x4, y0); ctx.lineTo(x4 + ox, y0 + oy); ctx.lineTo(x0 + ox, y0 + oy); ctx.closePath();
      ctx.fillStyle = gr; ctx.fill();
      gr = ctx.createLinearGradient(x4 + ox, y0 + oy, x4, y0);
      gr.addColorStop(0, `rgba(48,116,88,${0.035 * ga})`);
      gr.addColorStop(1, `rgba(110,200,154,${0.12 * ga})`);
      ctx.beginPath(); ctx.moveTo(x4, y0); ctx.lineTo(x4, y4); ctx.lineTo(x4 + ox, y4 + oy); ctx.lineTo(x4 + ox, y0 + oy); ctx.closePath();
      ctx.fillStyle = gr; ctx.fill();
      gr = ctx.createLinearGradient(x0, y0, x0, y4);
      gr.addColorStop(0, `rgba(104,200,152,${0.075 * ga})`);
      gr.addColorStop(0.55, `rgba(58,134,102,${0.045 * ga})`);
      gr.addColorStop(1, `rgba(30,78,60,${0.02 * ga})`);
      ctx.fillStyle = gr; ctx.fillRect(x0, y0, span, span);
      // inner soft glow at the volume centre
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const ig = ctx.createRadialGradient(vcx, vcy, 6, vcx, vcy, 165);
      ig.addColorStop(0, `rgba(176,248,210,${0.22 * ga})`);
      ig.addColorStop(0.4, `rgba(96,198,152,${0.10 * ga})`);
      ig.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ig; ctx.fillRect(vcx - 165, vcy - 165, 330, 330);
      ctx.restore();
    }

    // (2c) depth layers k = 3, 2, 1 (far → near): dimmer + smaller, x / y rods + nodes
    if (e > 0.03) {
      for (let k = layers - 1; k >= 1; k--) {
        const kx = k * dz * e, ky = -kx;
        const dA = 1 - 0.17 * k;                        // 0.49 / 0.66 / 0.83
        const dS = 1 - 0.075 * k;                       // 0.775 / 0.85 / 0.925
        const la = ea * dA;
        for (let j = 0; j < 5; j++) {
          const bnd = j === 0 || j === 4, y = gy(j) + ky;
          for (let i = 0; i < 4; i++) {
            seg2(gx(i) + kx, y, gx(i + 1) + kx, y, bnd ? COL.greenHot : COL.green, (bnd ? 0.42 : 0.24) * la, bnd ? 1.25 : 0.9);
          }
        }
        for (let i = 0; i < 5; i++) {
          const bnd = i === 0 || i === 4, x = gx(i) + kx;
          for (let j = 0; j < 4; j++) {
            seg2(x, gy(j) + ky, x, gy(j + 1) + ky, bnd ? COL.greenHot : COL.green, (bnd ? 0.42 : 0.24) * la, bnd ? 1.25 : 0.9);
          }
        }
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const pulse = 0.82 + 0.18 * Math.sin(t * 2.0 - k * 0.5);
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
          const corner = (i === 0 || i === 4) && (j === 0 || j === 4);
          const cross = i === 2 || j === 2;
          const centre = i === 2 && j === 2;
          const bnd = i === 0 || i === 4 || j === 0 || j === 4;
          const x = gx(i) + kx, y = gy(j) + ky;
          let r = (corner ? 4.2 : cross ? 3.2 : 2.5 + 0.45 * hash1(i * 7.1 + j * 3.3)) * dS;
          let col = corner || cross ? COL.greenHot : COL.green;
          let hot = COL.white, haloK = 1, hcol = null, al = (bnd ? 0.94 : 0.78) * la * pulse;
          if (centre) {
            if (k === layers - 1) { col = COL.blue; hot = COL.blueHot; hcol = COL.blue; r = 3.9 * dS; al = 0.82 * la * pulse; }
            else { col = COL.greenHot; hot = COL.white; hcol = COL.greenHot; r = 4.6 * dS; haloK = 1.4; al = 1.0 * la * pulse; }
          }
          if (bnd || centre) glowDot(x, y, r, col, hot, al, haloK, hcol);
          else plainDot(x, y, r, col, hot, al);
        }
        ctx.restore();
      }

      // (2d) z rods: every node → its twin in the next depth layer (identical 45° vector)
      const zA = smooth(clamp((e - 0.04) / 0.5));
      for (let k = 0; k < layers - 1; k++) {
        const fade = 1 - 0.10 * k;
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
          const x1 = gx(i) + k * dz * e, y1 = gy(j) - k * dz * e;
          const x2 = gx(i) + (k + 1) * dz * e, y2 = gy(j) - (k + 1) * dz * e;
          const corner = (i === 0 || i === 4) && (j === 0 || j === 4);
          const bnd = i === 0 || i === 4 || j === 0 || j === 4;
          const centre = i === 2 && j === 2;
          if (corner) {
            if (i === 0 && j === 4) {                   // hidden back-bottom corner chain → ghosted
              seg2(x1, y1, x2, y2, COL.green, 0.20 * zA * fade, 0.9);
              continue;
            }
            seg2(x1, y1, x2, y2, COL.greenHot, 0.18 * zA * fade, 5.0);
            seg2(x1, y1, x2, y2, COL.greenHot, 0.74 * zA * fade, 1.55);
            seg2(x1 + 0.8, y1 - 0.8, x2 + 0.8, y2 - 0.8, COL.white, 0.30 * zA * fade, 0.65);
          } else {
            const al = (bnd ? 0.36 : centre ? 0.32 : 0.15) * zA * fade;
            seg2(x1, y1, x2, y2, centre ? COL.blueHot : (bnd ? COL.green : COL.greenMid), al, bnd ? 1.05 : 0.85);
          }
        }
      }
    }

    // (2e) front layer x / y rods — ALWAYS on top, never move; boundary = silhouette (brighter)
    for (let j = 0; j < 5; j++) {
      const bnd = j === 0 || j === 4, mid = j === 2, y = gy(j);
      if (bnd) seg2(x0, y, x4, y, COL.green, 0.13 * gA, 5.4);
      seg2(x0, y, x4, y, bnd ? COL.greenHot : mid ? COL.green : COL.greenMid, (bnd ? 0.56 : mid ? 0.46 : 0.30) * gA, bnd ? 1.55 : 1.0);
    }
    for (let i = 0; i < 5; i++) {
      const bnd = i === 0 || i === 4, mid = i === 2, x = gx(i);
      if (bnd) seg2(x, y0, x, y4, COL.green, 0.13 * gA, 5.4);
      seg2(x, y0, x, y4, bnd ? COL.greenHot : mid ? COL.green : COL.greenMid, (bnd ? 0.56 : mid ? 0.46 : 0.30) * gA, bnd ? 1.55 : 1.0);
    }
    // (2f) travelling light pulses on a few lines (the constellation is alive)
    if (nA > 0.05) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const pulses = [
        { axis: 'row', k: 1, sp: 0.42, ph: 0.0, color: COL.greenHot },
        { axis: 'row', k: 3, sp: 0.36, ph: 0.35, color: COL.greenHot },
        { axis: 'col', k: 1, sp: 0.31, ph: 0.6, color: COL.white },
        { axis: 'col', k: 3, sp: 0.39, ph: 0.2, color: COL.greenHot },
      ];
      for (const pl of pulses) {
        const u = ((t * pl.sp + pl.ph) % 1 + 1) % 1;
        if (pl.axis === 'row') glowDot(x0 + u * span, gy(pl.k), 2.2, pl.color, COL.white, 0.8 * nA, 1.25);
        else glowDot(gx(pl.k), y0 + u * span, 2.2, pl.color, COL.white, 0.8 * nA, 1.25);
      }
      ctx.restore();
    }
    // (2g) front 5×5 nodes — bright; corners / cross larger; centre = blue YOU star
    if (nA > 0.004) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        const corner = (i === 0 || i === 4) && (j === 0 || j === 4);
        const isYou = i === 2 && j === 2;
        const cross = i === 2 || j === 2;
        const r = isYou ? 5.1 : corner ? 4.5 : cross ? 3.4 : 2.7 + 0.5 * hash1(i * 7.1 + j * 3.3);
        const pulse = 0.82 + 0.18 * Math.sin(t * 2.0 - (i + j) * 0.6);
        if (isYou) {
          glowDot(gx(i), gy(j), r, COL.blue, COL.blueHot, nA * (0.9 + 0.1 * pulse), 1.34, COL.blue);
          // YOU marker: four-arm blue sparkle around the centre node
          seg2(gx(i) - 38, gy(j), gx(i) - 11, gy(j), COL.blueHot, 0.95 * nA, 1.4);
          seg2(gx(i) + 11, gy(j), gx(i) + 38, gy(j), COL.blueHot, 0.95 * nA, 1.4);
          seg2(gx(i), gy(j) - 38, gx(i), gy(j) - 11, COL.blueHot, 0.95 * nA, 1.4);
          seg2(gx(i), gy(j) + 11, gx(i), gy(j) + 38, COL.blueHot, 0.95 * nA, 1.4);
          ctx.fillStyle = rgba(COL.white, 0.94 * nA); ctx.beginPath(); ctx.arc(gx(i), gy(j), 1.7, 0, TAU); ctx.fill();
        } else if (corner) {
          glowDot(gx(i), gy(j), r, COL.greenHot, COL.white, 0.98 * nA * pulse, 1.14);
        } else if (cross) {
          glowDot(gx(i), gy(j), r, COL.greenHot, COL.white, 0.96 * nA * pulse, 1.0);
        } else {
          glowDot(gx(i), gy(j), r, COL.green, COL.white, 0.94 * nA * pulse, 0.95);
        }
      }
      ctx.restore();
    }
    // (2h) silhouette rim highlight (bright silhouette edges, glowing hi-light)
    if (e > 0.05) {
      const ra = smooth(clamp((e - 0.05) / 0.5));
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0); ctx.lineTo(x0 + ox, y0 + oy); ctx.lineTo(x4 + ox, y0 + oy); ctx.lineTo(x4 + ox, y4 + oy); ctx.lineTo(x4, y4); ctx.lineTo(x0, y4); ctx.closePath();
      ctx.strokeStyle = rgba(COL.greenHot, 0.22 * ra); ctx.lineWidth = 5.6; ctx.stroke();
      ctx.strokeStyle = rgba(COL.greenHot, 0.50 * ra); ctx.lineWidth = 1.25; ctx.stroke();
      ctx.strokeStyle = rgba(COL.white, 0.32 * ra); ctx.lineWidth = 0.6; ctx.stroke();
      ctx.restore();
    }
    // (2i) faint floor light pool + gloss reflection of the front-bottom row
    if (e > 0.03) {
      const sa = smooth(clamp(e / 0.5));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.save(); ctx.translate(vcx + 4, y4 + 34); ctx.scale(1, 0.16);
      const pg = ctx.createRadialGradient(0, 0, 10, 0, 0, 286);
      pg.addColorStop(0, `rgba(116,222,170,${0.24 * sa})`); pg.addColorStop(0.45, `rgba(62,146,110,${0.11 * sa})`); pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, 286, 0, TAU); ctx.fill(); ctx.restore();
      const ry = y4 + 25;
      for (let i = 0; i < 5; i++) {
        glowDot(gx(i), ry, (i === 0 || i === 4) ? 2.5 : 1.8, COL.green, COL.greenHot, 0.20 * sa * (1 - 0.05 * i), 1.3);
      }
      seg2(x0, ry, x4, ry, COL.green, 0.13 * sa, 1.1);
      ctx.restore();
    }
  }

  // ---------- (3) one quiet annotation, fixed under the bottom-left node: "2D" → "2D → 3D"
  const labA = smooth(clamp((t - 31.86) / 0.34)) * (1 - easeInCubic(clamp((t - 33.36) / 0.18)));
  if (labA > 0.01) {
    const lx = x0 + 1, ly = y4 + 54;
    const w2 = measureText(ctx, '2D', { family: FONT.mono, size: 12.5, weight: 500, tracking: 2.6 }).width;
    mono(ctx, '2D', lx, ly, { size: 12.5, color: COL.greenHot, alpha: 0.95 * labA, weight: 500, tracking: 2.6 });
    const arrowA = smooth(clamp((t - 32.86) / 0.16)) * labA;
    if (arrowA > 0.01) {
      const wA = measureText(ctx, '→', { family: FONT.mono, size: 12.5, weight: 500, tracking: 1.6 }).width;
      mono(ctx, '→', lx + w2 + 5, ly, { size: 12.5, color: COL.white, alpha: 0.9 * arrowA, weight: 500, tracking: 1.6 });
      const w3 = measureText(ctx, '3D', { family: FONT.mono, size: 12.5, weight: 500, tracking: 2.6 }).width;
      mono(ctx, '3D', lx + w2 + 5 + wA + 5, ly, { size: 12.5, color: COL.white, alpha: 0.96 * arrowA, weight: 500, tracking: 2.6 });
      seg2(lx, ly + 11, lx + w2 + 5 + wA + 5 + w3, ly + 11, COL.greenHot, 0.5 * arrowA, 1.2);
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ B: rolling ring / unrolled circumference */
function drawWheel(ctx, cam, t, roll) {
  const rimIn = easeOutCubic(clamp((t - 33.52) / 0.50));
  const rimA = rimIn * (1 - easeInCubic(clamp((t - 37.04) / 0.32)));
  const spokeA = easeOutCubic(clamp((t - 33.96) / 0.48)) * (1 - easeInCubic(clamp((t - 36.98) / 0.28)));
  const s = WHEEL_R * roll;
  const trailA = smooth(clamp(roll / 0.05)) * (1 - easeInCubic(clamp((t - 37.06) / 0.34)));
  const yF = FLOOR + 0.012;

  // ---- unrolled floor trail + 12 division ticks
  if (s > 0.02 && trailA > 0.001) {
    glowPoly3(ctx, cam, [[0, yF, 0], [s, yF, 0]], { color: COL.greenHot, alpha: 0.95 * trailA, width: 2.4, under: 0.28, fogMin: 0.1, core: COL.white });
    const div = WHEEL_C / 12;
    for (let k = 0; k <= 12; k++) {
      if (k * div > s + 0.01) break;
      const x = k * div, major = k % 3 === 0;
      line3(ctx, cam, [x, yF, -(0.28 + (major ? 0.14 : 0))], [x, yF, 0.28 + (major ? 0.14 : 0)], {
        color: major ? COL.greenHot : COL.green, alpha: (major ? 0.88 : 0.55) * trailA, width: major ? 1.7 : 1.1, fogMin: 0.06,
      });
    }
    line3(ctx, cam, [s, yF, -0.2], [s, yF, 0.2], { color: COL.white, alpha: 0.9 * trailA, width: 2.0, fade: false });
    glow3(ctx, cam, [s, yF, 0], 5.2, COL.white, 0.65 * trailA);
  }

  // ---- wheel (drawn only while alive)
  if (rimA > 0.001 || spokeA > 0.001) {
    // spokes behind the rim
    if (spokeA > 0.001) {
      for (let k = 0; k < 8; k++) {
        const a = -PI / 2 + roll + k * TAU / 8;
        const P1 = [Math.cos(a) * WHEEL_R * 0.9, WHEEL_Y + Math.sin(a) * WHEEL_R * 0.9, 0];
        line3(ctx, cam, [0, WHEEL_Y, 0], P1, { color: COL.greenMid, alpha: 0.5 * spokeA, width: 1.25, fogMin: 0.2 });
        glow3(ctx, cam, P1, 2.6, COL.greenHot, 0.5 * spokeA);
      }
      // hub
      const hub = [];
      for (let j = 0; j <= 20; j++) { const a = j / 20 * TAU; hub.push([Math.cos(a) * 0.15, WHEEL_Y + Math.sin(a) * 0.15, 0]); }
      poly3(ctx, cam, hub, { color: COL.greenHot, alpha: 0.92 * spokeA, width: 1.5, fogMin: 0.2 });
      glow3(ctx, cam, [0, WHEEL_Y, 0], 5.5, COL.greenHot, 0.6 * spokeA);
    }
    // rim ribbon, drawn on from the bottom
    if (rimA > 0.001) {
      const N = 88, rimPts = [];
      for (let j = 0; j <= N; j++) {
        const a = -PI / 2 + rimIn * TAU * (j / N);
        rimPts.push([Math.cos(a) * WHEEL_R, WHEEL_Y + Math.sin(a) * WHEEL_R, 0.02 * Math.sin(3 * a + 0.6)]);
      }
      // thickness hoops
      if (rimIn > 0.985) {
        for (const z of [-0.075, 0.075]) {
          const hp = [];
          for (let j = 0; j <= 64; j++) { const a = j / 64 * TAU; hp.push([Math.cos(a) * WHEEL_R, WHEEL_Y + Math.sin(a) * WHEEL_R, z]); }
          poly3(ctx, cam, hp, { color: COL.greenMid, alpha: 0.36 * rimA, width: 1.05, fogMin: 0.18 });
        }
      }
      ribbon3(ctx, cam, rimPts, 15, { color: COL.green, alpha: 0.94 * rimA, core: COL.greenHot, coreAlpha: 0.85, fill: true, fogMin: 0.16 });
      // already-rolled portion of the rim glows hotter (it is the arc being unrolled)
      if (roll > 0.03) {
        const arc = [];
        for (let j = 0; j <= 40; j++) { const a = -PI / 2 + roll * (j / 40); arc.push([Math.cos(a) * WHEEL_R, WHEEL_Y + Math.sin(a) * WHEEL_R, 0.02]); }
        glowPoly3(ctx, cam, arc, { color: COL.greenHot, alpha: 0.9 * rimA, width: 2.8, under: 0.22, fogMin: 0.2, core: COL.white });
        glow3(ctx, cam, arc[arc.length - 1], 5.5, COL.white, 0.8 * rimA);
      }
      // contact glow where rim meets the trail
      glow3(ctx, cam, [0, FLOOR + 0.02, 0], 6, COL.greenHot, 0.55 * rimA);
    }
  }

  // ---- blue radius arm (measurement needle) — appears with "Then I will give you my"
  const radA = easeOutCubic(clamp((t - (T_THEN_CIRC - 0.06)) / 0.42)) * (1 - easeInCubic(clamp((t - 37.02) / 0.26)));
  if (radA > 0.001) {
    const aR = -1.02 + 0.9 * smooth(clamp((t - T_THEN_CIRC) / 1.6));
    const hub = [0, WHEEL_Y, 0];
    const rim = [Math.cos(aR) * WHEEL_R, WHEEL_Y + Math.sin(aR) * WHEEL_R, 0];
    glowPoly3(ctx, cam, [hub, rim], { color: COL.blue, alpha: 0.94 * radA, width: 2.0, under: 0.2, fogMin: 0.2, core: COL.blueHot });
    glow3(ctx, cam, rim, 5.0, COL.blueHot, 0.8 * radA);
    const pr = cam.project(rim);
    if (pr) {
      ctx.save(); ctx.translate(pr[0], pr[1]); ctx.rotate(PI / 4);
      ctx.fillStyle = rgba(COL.blueHot, 0.96 * radA); ctx.fillRect(-4.5, -4.5, 9, 9);
      ctx.strokeStyle = rgba(COL.blue, 0.8 * radA); ctx.lineWidth = 1.2; ctx.strokeRect(-7, -7, 14, 14);
      ctx.restore();
    }
  }
}

/* ------------------------------------------------------------------ C: sine ribbon + tangents */
function xYouAt(t) {
  const slide = easeInOutCubic(clamp((t - 38.94) / 1.25));
  return lerp(-1.35, 2.05, slide) + 0.12 * Math.sin((t - 40.2) * 1.5) * smooth(clamp((t - 40.15) / 0.35));
}

function drawWave(ctx, cam, t) {
  const alpha = easeOutCubic(clamp((t - 37.20) / 0.5)) * (1 - easeInCubic(clamp((t - 40.78) / 0.26)));
  if (alpha <= 0.001) return;
  const N = 150, pts = [];
  for (let j = 0; j <= N; j++) pts.push(wavePos(WAVE_X0 + (j / N) * (WAVE_X1 - WAVE_X0), t));
  const aIn = smooth(clamp((t - 37.25) / 0.42));

  // ---- 3D depth cues that never bend the hero curve --------------------------
  // (1) dim echo ribbon one unit further back — a parallax layer of the same sine
  const echo = [];
  for (let j = 0; j <= 100; j++) echo.push(waveEcho(WAVE_X0 + (j / 100) * (WAVE_X1 - WAVE_X0), t));
  poly3(ctx, cam, echo, { color: COL.greenMid, alpha: 0.36 * alpha * aIn, width: 1.5, fogMin: 0.14 });
  // (2) the x-axis of f(x) = sin x on the same plane, with π/4 · π/2 ticks
  line3(ctx, cam, [WAVE_X0 - 0.12, WAVE_BASE, WAVE_Z], [WAVE_X1 + 0.18, WAVE_BASE, WAVE_Z], { color: COL.green, alpha: 0.46 * alpha * aIn, width: 1.1, fogMin: 0.16 });
  for (let k = -3; k <= 3; k++) {
    const xt = k * PI / 4;
    if (xt < WAVE_X0 + 0.1 || xt > WAVE_X1 - 0.05) continue;
    const major = k % 2 === 0;
    line3(ctx, cam, [xt, WAVE_BASE - (major ? 0.08 : 0.042), WAVE_Z], [xt, WAVE_BASE + (major ? 0.08 : 0.042), WAVE_Z], { color: major ? COL.greenHot : COL.greenMid, alpha: (major ? 0.84 : 0.5) * alpha * aIn, width: major ? 1.5 : 1.0, fogMin: 0.16 });
  }
  // (3) a faint floor projector line under the wave plane (grounding + parallax)
  line3(ctx, cam, [-3.2, FLOOR + 0.02, 0.9], [3.6, FLOOR + 0.02, 0.9], { color: COL.greenDim, alpha: 0.42 * alpha * aIn, width: 1.1, fogMin: 0.08 });

  // ---- the clean planar ribbon (every point sits on z = WAVE_Z) --------------
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  poly3(ctx, cam, pts, { color: COL.green, alpha: 0.20 * alpha, width: 9.0, fogMin: 0.15 });
  ctx.restore();
  ribbon3(ctx, cam, pts, 16, { color: COL.green, alpha: 0.9 * alpha, core: COL.greenHot, coreAlpha: 0.86, fill: true, fogMin: 0.15 });

  // photons riding the wave (travel in depth)
  const cA = smooth(clamp((t - 37.6) / 0.5)) * (1 - smooth(clamp((t - 40.7) / 0.16)));
  if (cA > 0.01) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 2; k++) {
      const u = (((t - 37.4) * 0.24 + k / 2) % 1 + 1) % 1;
      const P = wavePos(WAVE_X0 + u * (WAVE_X1 - WAVE_X0), t);
      glow3(ctx, cam, P, 7, COL.greenHot, 0.82 * cA);
      const tail = [];
      for (let q = 1; q <= 9; q++) { const uu = Math.max(0, u - q * 0.012); tail.push(wavePos(WAVE_X0 + uu * (WAVE_X1 - WAVE_X0), t)); }
      for (let q = 0; q < tail.length - 1; q++) {
        line3(ctx, cam, tail[q], tail[q + 1], { color: COL.greenHot, alpha: 0.55 * (1 - (q + 1) / 10) * cA, width: 2.4 - q * 0.16, fogMin: 0.3 });
      }
    }
    ctx.restore();
  }

  // ---- tangent frame
  const tanA = smooth(clamp((t - 38.92) / 0.3)) * (1 - easeInCubic(clamp((t - 40.72) / 0.2)));
  if (tanA > 0.001) {
    const boost = smooth(clamp((t - (T_TAN - 0.07)) / 0.2));
    // secondary derivative lines rolling gently along the curve
    const bases = [-3.4, -0.8, 1.0, 3.4];
    for (let k = 0; k < bases.length; k++) {
      const ap = smooth(clamp((t - (39.00 + k * 0.085)) / 0.32)) * tanA;
      if (ap <= 0.01) continue;
      const x = bases[k] + 0.5 * Math.sin((t - 39.05) * 0.9 + k * 1.3);
      const P = wavePos(x, t), T = waveTangent(x, t);
      const L = 0.74 + 0.2 * boost;
      glowPoly3(ctx, cam, [V3.add(P, V3.mul(T, -L)), V3.add(P, V3.mul(T, L))], {
        color: COL.blue, alpha: 0.74 * ap, width: 1.9, under: 0.18, fogMin: 0.2, core: COL.blueHot,
      });
      const pp = cam.project(P);
      if (pp) {
        ctx.save(); ctx.translate(pp[0], pp[1]); ctx.rotate(PI / 4);
        ctx.fillStyle = rgba(COL.blueHot, 0.9 * ap); ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
        ctx.restore();
      }
    }

    // main tangent at YOU
    const x0 = xYouAt(t);
    const P = wavePos(x0, t), T = waveTangent(x0, t);
    const aPh = x0 - 1.6 * t + 0.6;
    const slope = Math.cos(aPh);
    const L = (1.15 + 0.24 * boost) * smooth(clamp((t - 38.94) / 0.35));
    // drop line from YOU to the axis (height = f(x0)) + foot marker
    const yW = WAVE_BASE + Math.sin(aPh);
    line3(ctx, cam, [x0, WAVE_BASE, WAVE_Z], [x0, yW, WAVE_Z], { color: COL.blue, alpha: 0.62 * tanA, width: 1.15, fogMin: 0.2 });
    glow3(ctx, cam, [x0, WAVE_BASE, WAVE_Z], 2.8, COL.blueHot, 0.7 * tanA);
    // 3D tangent plate: spans T and a direction that leans out of the wave plane into z
    const Nv = [-T[1], T[0], 0];
    const Q = V3.norm([Nv[0] * 0.74, Nv[1] * 0.74, 0.68]);
    const planeC = [
      V3.add(V3.add(P, V3.mul(T, -0.86)), V3.mul(Q, -0.44)),
      V3.add(V3.add(P, V3.mul(T, 0.86)), V3.mul(Q, -0.44)),
      V3.add(V3.add(P, V3.mul(T, 0.86)), V3.mul(Q, 0.44)),
      V3.add(V3.add(P, V3.mul(T, -0.86)), V3.mul(Q, 0.44)),
    ];
    plane3(ctx, cam, planeC, { fill: COL.blue, fillAlpha: 0.055 * tanA, stroke: COL.blue, strokeAlpha: 0.28 * tanA, width: 1 });
    // frame bar + a depth needle into z so the plate reads as 3D, not a 2D card
    glowPoly3(ctx, cam, [V3.add(P, V3.mul(Q, -0.44)), V3.add(P, V3.mul(Q, 0.44))], { color: COL.blue, alpha: 0.55 * tanA, width: 1.3, under: 0, fogMin: 0.2 });
    line3(ctx, cam, V3.add(P, [0, 0, 0.46]), V3.add(P, [0, 0, 0.92]), { color: COL.blue, alpha: 0.42 * tanA, width: 1.1, fogMin: 0.2 });
    const pd = cam.project(V3.add(P, [0, 0, 0.92]));
    if (pd) { ctx.save(); ctx.translate(pd[0], pd[1]); ctx.rotate(PI / 4); ctx.fillStyle = rgba(COL.blue, 0.85 * tanA); ctx.fillRect(-2.4, -2.4, 4.8, 4.8); ctx.restore(); }
    // main tangent line
    const Pn = V3.add(P, V3.mul(T, -L)), Pf = V3.add(P, V3.mul(T, L));
    glowPoly3(ctx, cam, [Pn, Pf], { color: COL.blue, alpha: 0.96 * tanA, width: 2.6 + 0.5 * boost, under: 0.26, fogMin: 0.2, core: COL.blueHot });
    const pf = cam.project(Pf), projP = cam.project(P), pn = cam.project(Pn);
    if (pf && projP) {
      const ang = Math.atan2(pf[1] - projP[1], pf[0] - projP[0]);
      ctx.save(); ctx.translate(pf[0], pf[1]); ctx.rotate(ang);
      ctx.fillStyle = rgba(COL.blueHot, 0.96 * tanA);
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-7, 6); ctx.lineTo(-7, -6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (pn) {
      ctx.save(); ctx.translate(pn[0], pn[1]); ctx.rotate(PI / 4);
      ctx.fillStyle = rgba(COL.blue, 0.95 * tanA); ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
    // YOU bead
    glow3(ctx, cam, P, 8.5, COL.blueHot, 0.9 * tanA);
    if (projP) {
      ctx.save(); ctx.translate(projP[0], projP[1]); ctx.rotate(PI / 4 + 0.3 * Math.sin(t * 1.7));
      ctx.fillStyle = rgba(COL.blueHot, 0.98 * tanA); ctx.fillRect(-6, -6, 12, 12);
      ctx.strokeStyle = rgba(COL.blue, 0.9 * tanA); ctx.lineWidth = 1.4; ctx.strokeRect(-9, -9, 18, 18);
      ctx.restore();
    }
  }
}

/* ------------------------------------------------------------------ D: infinity loop + limit walls */
function drawWalls(ctx, cam, t) {
  // walls fade in, close, then dissolve as the loop collapses into the portal
  const inA = smooth(clamp((t - 41.22) / 0.7)) * (1 - smooth(clamp((t - 43.92) / 0.24)));
  if (inA <= 0.001) return;
  const w = wallW(t);
  const amber = smooth(clamp((t - 43.84) / 0.32));
  const edgeCol = amber > 0.02 ? mixHex(COL.blueHot, COL.amberHot, amber) : COL.blueHot;
  const z0 = -5.5, z1 = 2.8, y0 = FLOOR, y1 = 3.05;
  for (const side of [-1, 1]) {
    const x = side * w;
    plane3(ctx, cam, [[x, y0, z1], [x, y1, z1], [x, y1, z0], [x, y0, z0]], {
      fill: amber > 0.3 ? COL.amber : COL.blue, fillAlpha: (0.065 + 0.03 * amber) * inA, strokeAlpha: 0,
    });
    // horizontal rules on the wall
    for (let k = 0; k <= 8; k++) {
      const y = y0 + (y1 - y0) * (k / 8), major = k === 4;
      line3(ctx, cam, [x, y, z0], [x, y, z1], { color: COL.blue, alpha: (major ? 0.46 : 0.22) * inA, width: major ? 1.3 : 1.0, fogMin: 0.1 });
    }
    // vertical rules on the wall
    for (let k = 0; k <= 8; k++) {
      const z = z0 + (z1 - z0) * (k / 8);
      line3(ctx, cam, [x, y0, z], [x, y1, z], { color: COL.blue, alpha: (k === 8 ? 0.40 : 0.18) * inA, width: 1.0, fogMin: 0.1 });
    }
    // frame edges: the leading vertical edge is the limit itself
    glowPoly3(ctx, cam, [[x, y0, z1], [x, y1, z1]], { color: edgeCol, alpha: 0.95 * inA, width: 2.2, under: 0.24, fogMin: 0.15, core: amber > 0.3 ? COL.amberHot : COL.blueHot });
    poly3(ctx, cam, [[x, y1, z0], [x, y1, z1]], { color: edgeCol, alpha: 0.74 * inA, width: 1.5, fogMin: 0.12 });
    poly3(ctx, cam, [[x, y0, z0], [x, y0, z1]], { color: edgeCol, alpha: 0.66 * inA, width: 1.5, fogMin: 0.12 });
    poly3(ctx, cam, [[x, y0, z0], [x, y1, z0]], { color: COL.blue, alpha: 0.34 * inA, width: 1.2, fogMin: 0.1 });
    // ruler ticks along the leading edge
    for (let k = 0; k < 14; k++) {
      const y = y0 + 0.14 + k * 0.33;
      if (y > y1) break;
      const len = (k % 4 === 0 ? 0.22 : 0.12) * (side < 0 ? 1 : -1);
      line3(ctx, cam, [x, y, z1], [x + len, y, z1], { color: edgeCol, alpha: (k % 4 === 0 ? 0.9 : 0.55) * inA, width: 1.3, fogMin: 0.15 });
    }
  }
}

function drawInfinity(ctx, cam, t) {
  const inA = easeOutCubic(clamp((t - 40.84) / 0.46));
  const colK = 1 - smooth(clamp((collapseAt(t) - 0.56) / 0.36));   // melts into the singularity
  if (inA * colK <= 0.001) return;
  const amber = smooth(clamp((t - 43.84) / 0.32));
  const mainCol = mixHex(COL.green, COL.amber, amber);
  const coreCol = mixHex(COL.blueHot, COL.amberHot, amber);
  const w = wallW(t);
  const N = 140, pts = [];
  for (let j = 0; j <= N; j++) pts.push(infPos(j / N, t, w));
  // depth-offset strands → the loop reads as a band/coil with thickness
  for (const [dy, dx] of [[-0.12, 0.06], [0.12, -0.06]]) {
    poly3(ctx, cam, pts.map(p => [p[0] + dx, p[1] + dy, p[2]]), { color: COL.greenMid, alpha: 0.34 * inA * colK * (1 - 0.3 * amber), width: 1.15, fogMin: 0.14 });
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  poly3(ctx, cam, pts, { color: mainCol, alpha: (0.20 - 0.08 * amber) * inA * colK, width: 8.0, fogMin: 0.14 });
  ctx.restore();
  ribbon3(ctx, cam, pts, 15 * (1 - 0.32 * amber), { color: mainCol, alpha: (0.94 - 0.12 * amber) * inA * colK, core: coreCol, coreAlpha: 0.9, fill: true, fogMin: 0.16 });

  // endless travellers on the loop
  const cA = smooth(clamp((t - 41.05) / 0.5)) * colK;
  if (cA > 0.01) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {
      const u = (((t - 41.0) * 0.2 + k / 3) % 1 + 1) % 1;
      const P = infPos(u, t, w);
      glow3(ctx, cam, P, 7.5, amber > 0.45 ? COL.amberHot : COL.blueHot, 0.82 * cA);
      const tail = [];
      for (let q = 1; q <= 10; q++) { const uu = ((u - q * 0.012) % 1 + 1) % 1; tail.push(infPos(uu, t, w)); }
      for (let q = 0; q < tail.length - 1; q++) {
        line3(ctx, cam, tail[q], tail[q + 1], { color: amber > 0.45 ? COL.amberHot : COL.blueHot, alpha: 0.5 * (1 - (q + 1) / 11) * cA, width: 2.2 - q * 0.14, fogMin: 0.3 });
      }
    }
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ shared nodes */
function drawNodes(ctx, cam, t, nodes) {
  const beat = clamp(pulseAt(t, 0.13, ['kick', 'snare'], 0.7));
  const cloudW = 1 - easeInOutCubic(clamp((t - 30.38) / 0.78));
  const infMix = smooth(clamp((t - 40.85) / 0.6));
  const amberMix = smooth(clamp((t - 43.96) / 0.3));
  // P1 (v5): 31.44–33.42 the nodes are handled by drawLatticePlane (3D lattice collapses into
  // the 5×5 constellation, which then extrudes); they re-emerge at 33.42–33.64 for the wheel rim.
  if (t >= 31.44 && t < 33.42) return;
  const ringVis = smooth(clamp((t - 33.42) / 0.22));
  const vis = t < 33.0 ? 1 : ringVis;
  if (vis <= 0.001) return;
  const innerFade = 1 - smooth(clamp((t - 30.70) / 0.38));     // the 8 inner nodes have no 3D target in v5
  const keyCol = mixHex(COL.white, COL.amberHot, amberMix);
  const gCol = mixHex(COL.green, COL.amber, amberMix * 0.85);
  const gHot = mixHex(COL.greenHot, COL.amberHot, amberMix);
  const bCol = mixHex(COL.green, COL.blue, infMix);
  const bHot = mixHex(COL.greenHot, COL.blueHot, infMix);
  const colK = 1 - smooth(clamp((collapseAt(t) - 0.45) / 0.42));    // nodes melt into the portal point
  const aBase = lerp(0.94, 0.84, infMix) * (1 - 0.3 * amberMix) * colK;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 64; i++) {
    const p = cam.project(nodes[i]);
    if (!p) continue;
    const d = NODE[i], key = i % 8 === 0;
    const k = clamp(8.0 / p[2], 0.42, 2.0);
    let col;
    if (key) col = keyCol;
    else if (infMix > 0.5) col = i % 3 === 0 ? bHot : bCol;
    else col = i % 4 === 0 ? gHot : gCol;
    const sz = (key ? 4.1 : 2.3 + 1.1 * d.rad) * k * (1 + 0.28 * cloudW) * (1 + 0.14 * beat);
    // the 8 "inner" nodes are hidden only while the lattice/sheet beat plays; on the ring /
    // wave / ∞ they are ordinary beads again (all 64 nodes participate)
    const a = aBase * (0.72 + 0.28 * d.rad) * (key ? 1 : 0.92) * vis * ((i >= 8 && i < 16 && t < 33.0) ? innerFade : 1);
    if (a <= 0.003) continue;
    ctx.fillStyle = rgba(col, Math.min(1, 0.14 * a));
    ctx.beginPath(); ctx.arc(p[0], p[1], sz * 4.0, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(col, Math.min(1, 0.30 * a));
    ctx.beginPath(); ctx.arc(p[0], p[1], sz * 1.9, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(col, Math.min(1, 0.95 * a));
    ctx.beginPath(); ctx.arc(p[0], p[1], sz, 0, TAU); ctx.fill();
    ctx.fillStyle = rgba(COL.white, Math.min(1, 0.92 * a));
    ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(0.9, sz * 0.44), 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ cue impact pulses */
function drawCuePulses(ctx, t) {
  const events = [
    [T_LIM, 0.7, COL.blueHot, 140, 360],
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [te, amp, col, r0, grow] of events) {
    const dt = t - te;
    if (dt < 0 || dt > 0.46) continue;
    const q = dt / 0.46, rr = r0 + grow * easeOutCubic(q), al = amp * Math.pow(1 - q, 1.6) * 0.24;
    ctx.strokeStyle = rgba(col, al); ctx.lineWidth = 1.6 + 2.4 * (1 - q);
    ctx.beginPath(); ctx.arc(CX, 458, rr, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ latent space (AI / story subtext, 3D background) */
const TOKENS = [
  { p: [-4.50, 2.05, -2.6], s: 'softmax', ph: 0.7 },
  { p: [-4.35, 0.53, -2.6], s: 'latent / 011', ph: 1.3 },
  { p: [-3.95, -0.50, -2.8], s: 'p(YOU) = 1.000', ph: 3.0 },
  { p: [-4.05, -1.28, -2.4], s: 'z ∈ R^64', ph: 2.1 },
];

// 29.86–31.9: a faint layered network in the dark behind the cloud — its last (blue)
// layer is YOU; attention arcs reach from it to the sampled points that become the lattice.
function drawLatent(ctx, cam, t, nodes) {
  const netA = smooth(clamp((t - 29.86) / 0.3)) * (1 - smooth(clamp((t - 31.28) / 0.62)));
  if (netA <= 0.005) return;
  const net = neuralField(ctx, cam, {
    center: [0.20, 0.75, -3.0], size: [7.2, 2.9, 1.3], layers: [4, 6, 6, 3], t,
    color: COL.green, accent: COL.blue, alpha: 0.56 * netA, nodeR: 2.0, activity: 0.9,
    seed: 4.2, ry: 2.94 + 0.10 * Math.sin(t * 0.45), rx: 0.10, pulses: 6, connections: 0.6,
  });
  const arA = smooth(clamp((t - 29.96) / 0.28)) * (1 - smooth(clamp((t - 30.68) / 0.32)));
  if (arA > 0.01 && nodes && net && net[net.length - 1]) {
    attentionArcs(ctx, cam, {
      from: net[net.length - 1][0].p, targets: [nodes[5], nodes[18], nodes[31], nodes[44], nodes[55]], t,
      color: COL.blue, alpha: 0.30 * arA, width: 1.0, seed: 2.4, lift: 0.26,
    });
  }
}

// Sparse floating latent tokens in the far background (mono, quiet, never over the lyrics).
function drawTokens(ctx, cam, t) {
  const a = smooth(clamp((t - 29.9) / 0.32)) * (1 - smooth(clamp((t - 31.2) / 0.5)));
  if (a <= 0.01) return;
  ctx.save();
  for (const tk of TOKENS) {
    const P = [tk.p[0] + 0.09 * Math.sin(t * 0.55 + tk.ph), tk.p[1] + 0.10 * Math.sin(t * 0.42 + tk.ph * 1.7), tk.p[2] + 0.12 * Math.cos(t * 0.37 + tk.ph)];
    const q = cam.project(P); if (!q) continue;
    dot(ctx, q[0] - 9, q[1], 1.8, COL.greenMid, 0.55 * a);
    mono(ctx, tk.s, q[0], q[1] + 3.5, { size: 9.5, color: COL.greenMid, alpha: 0.62 * a, tracking: 1.9 });
  }
  ctx.restore();
}

// Story tags in the right margin of act A: "requested by: YOU" → "I CAN BE ANYTHING YOU WANT".
function drawNarrative(ctx, t) {
  const a1 = smooth(clamp((t - 30.05) / 0.3)) * (1 - smooth(clamp((t - 31.35) / 0.3)));
  if (a1 > 0.01) {
    const xr = 1774, y = 250;
    const wYou = measureText(ctx, 'YOU', { family: FONT.mono, size: 10.5, weight: 500, tracking: 2.2 }).width;
    mono(ctx, 'YOU', xr, y, { size: 10.5, color: COL.blueHot, alpha: 0.92 * a1, align: 'right', tracking: 2.2, weight: 500 });
    mono(ctx, 'requested by:', xr - wYou - 10, y, { size: 10, color: COL.whiteDim, alpha: 0.66 * a1, align: 'right', tracking: 2.0 });
  }
  const a2 = smooth(clamp((t - 30.85) / 0.32)) * (1 - smooth(clamp((t - 32.5) / 0.32)));
  if (a2 > 0.01) {
    const str = 'I CAN BE ANYTHING YOU WANT';
    const w = measureText(ctx, str, { family: FONT.mono, size: 10.5, weight: 500, tracking: 2.5 }).width;
    mono(ctx, str, 1774, 272, { size: 10.5, color: COL.green, alpha: 0.78 * a2, align: 'right', tracking: 2.5, weight: 500 });
    dot(ctx, 1774 - w - 16, 268.5, 2.2, COL.green, 0.8 * a2);
  }
}

/* ------------------------------------------------------------------ anchored readouts (drawn above the scrims so they stay crisp) */
function drawReadouts(ctx, t, cam, nodes) {
  // --- A · cloud count
  const nA = smooth(clamp((t - 29.96) / 0.26)) * (1 - smooth(clamp((t - 30.52) / 0.26)));
  if (nA > 0.01) {
    label3(ctx, cam, nodes[19], 'n = 64', {
      dx: 16, dy: -14, color: COL.greenHot, alpha: 0.94 * nA, size: 10, dotColor: COL.greenHot, tracking: 1.7,
    });
  }
  // --- B · radius / angle / unrolled circumference
  const roll = rollAngle(t);
  const radA = easeOutCubic(clamp((t - (T_THEN_CIRC - 0.06)) / 0.42)) * (1 - easeInCubic(clamp((t - 37.02) / 0.26)));
  if (radA > 0.01) {
    const aR = -1.02 + 0.9 * smooth(clamp((t - T_THEN_CIRC) / 1.6));
    const hub = [0, WHEEL_Y, 0];
    const rim = [Math.cos(aR) * WHEEL_R, WHEEL_Y + Math.sin(aR) * WHEEL_R, 0];
    const deg = Math.round((roll * 180 / PI) % 360);
    label3(ctx, cam, rim, `θ = ${String(deg).padStart(3, '0')}°`, { dx: 16, dy: 17, color: COL.greenHot, alpha: 0.92 * radA, size: 10, dotColor: COL.blueHot, tracking: 1.5 });
    label3(ctx, cam, V3.lerp(hub, rim, 0.56), 'r = 1.900', { dx: 12, dy: -16, color: COL.blueHot, alpha: 0.94 * radA, size: 10, dotColor: COL.blue, tracking: 1.5 });
  }
  const s = WHEEL_R * roll;
  const trailA = smooth(clamp(roll / 0.05)) * (1 - easeInCubic(clamp((t - 37.06) / 0.34)));
  if (s > 0.45 * WHEEL_C && trailA > 0.01) {
    const la = smooth(clamp((s - 0.45 * WHEEL_C) / (0.22 * WHEEL_C))) * trailA;
    label3(ctx, cam, [s * 0.5, FLOOR + 0.022, 0], `C = 2πr = ${WHEEL_C.toFixed(3)}`, {
      dx: 16, dy: -20, color: COL.white, alpha: 0.94 * la, size: 10.5, dotColor: COL.greenHot, tracking: 1.5,
    });
  }
  // --- C · YOU/x0 tag (upper-right of the bead) and f′(x0) at the negative tangent end
  const tanA = smooth(clamp((t - 38.92) / 0.3)) * (1 - easeInCubic(clamp((t - 40.72) / 0.2)));
  if (tanA > 0.01) {
    const boost = smooth(clamp((t - (T_TAN - 0.07)) / 0.2));
    const x0 = xYouAt(t);
    const P = wavePos(x0, t), T = waveTangent(x0, t);
    const slope = Math.cos(x0 - 1.6 * t + 0.6);
    const L = (1.15 + 0.24 * boost) * smooth(clamp((t - 38.94) / 0.35));
    const Pn = V3.add(P, V3.mul(T, -L));
    label3(ctx, cam, P, `YOU · x₀ = ${x0.toFixed(2)}`, {
      dx: 18, dy: -20, align: 'left', color: COL.blueHot, alpha: 0.96 * tanA, size: 11, dotColor: COL.blueHot, tracking: 1.8,
    });
    const sg = slope >= 0 ? '+' : '−';
    label3(ctx, cam, Pn, `f′(x₀) = ${sg}${Math.abs(slope).toFixed(3)}`, {
      dx: 16, dy: 6, align: 'left', color: COL.white, alpha: 0.94 * tanA * smooth(clamp((t - 39.5) / 0.4)), size: 10.5, dotColor: COL.blueHot, tracking: 1.5,
    });
  }
  // --- D · the live gap |x| ≤ w
  const limA = smooth(clamp((t - 42.38) / 0.34)) * (1 - smooth(clamp((t - 43.68) / 0.18)));
  if (limA > 0.01) {
    label3(ctx, cam, [0, 1.6, 0.8], `|x| ≤ ${wallW(t).toFixed(2)}`, {
      dx: 22, dy: 2, color: COL.white, alpha: 0.92 * limA, size: 10.5, dotColor: COL.blueHot, tracking: 1.7,
    });
  }
}

/* ------------------------------------------------------------------ scrims & 2D type */
function drawScrims(ctx, t) {
  // left lyric column backing (keeps Instrument Serif crisp over the 3D body)
  let g = ctx.createLinearGradient(0, 0, 980, 0);
  g.addColorStop(0, 'rgba(4,9,7,0.88)');
  g.addColorStop(0.5, 'rgba(4,9,7,0.74)');
  g.addColorStop(0.8, 'rgba(4,9,7,0.30)');
  g.addColorStop(1, 'rgba(4,9,7,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 236, 980, 384);
  // bottom output-band scrim
  g = ctx.createLinearGradient(0, 712, 0, 1012);
  g.addColorStop(0, 'rgba(4,9,7,0)');
  g.addColorStop(0.16, 'rgba(4,9,7,0.62)');
  g.addColorStop(0.34, 'rgba(4,9,7,0.88)');
  g.addColorStop(0.62, 'rgba(4,9,7,0.95)');
  g.addColorStop(1, 'rgba(4,9,7,0.96)');
  ctx.fillStyle = g; ctx.fillRect(0, 712, W, 380);
}

const ACT_OVER = [
  { a: 29.84, b: 33.54, code: 'C.01', label: 'SET OF POINTS / DIMENSION', right: 'LATENT SAMPLE / self.shape' },
  { a: 33.56, b: 37.24, code: 'C.02', label: 'CIRCLE / CIRCUMFERENCE', right: 'MEASUREMENT FIELD / 02' },
  { a: 37.26, b: 40.84, code: 'C.03', label: 'SINE WAVE / TANGENTS', right: 'MEASUREMENT FIELD / 03' },
  { a: 40.86, b: 44.50, code: 'C.04', label: 'INFINITY / LIMITATIONS', right: 'MEASUREMENT FIELD / 04' },
];
function drawOverlines(ctx, t) {
  for (const o of ACT_OVER) {
    const a = win(t, o.a, o.b, 0.16, 0.12);
    // right-hand field tag is dropped during the final push so the amber loop never crosses it
    if (a > 0.001) overline(ctx, o.code, o.label, a, COL.green, t > 43.92 ? null : o.right);
  }
}

// custom keyword band: same bottom rule / Bodoni band as the rest of the film,
// but faster per-letter reveal (fully visible ≈0.31–0.35 s after cue) and a
// typographic squeeze for LIMITATIONS.
function keywordBand(ctx, t, o) {
  const {
    str, start, out = null, outDur = 0.2, maxSize = 232, label = '', index = '', color = COL.white,
    maxW = 1640, tracking = 5, y = 956, center = null, squeeze = null, accent = COL.green,
    labelColor = null, indexColor = null,
  } = o;
  if (t < start) return;
  const outA = out != null ? 1 - easeInCubic(clamp((t - out) / outDur)) : 1;
  if (outA <= 0.001) return;
  const sx = squeeze != null ? squeeze : 1;
  const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking }, maxW * Math.min(1, sx), maxSize);
  const a = easeOutCubic(clamp((t - start) / 0.38));
  ctx.save(); ctx.globalAlpha = outA;
  line(ctx, 92, 748, 92 + (1828 - 92) * a, 748, COL.greenDim, 0.58, 1);
  line(ctx, 92, 748, 92 + 64 * a, 748, accent, 0.95, 1.8);
  mono(ctx, label, 150, 731, { size: 11.5, color: labelColor || accent, alpha: 0.92, tracking: 2.2, weight: 500 });
  mono(ctx, index, 1828, 731, { size: 10.5, color: indexColor || COL.whiteDim, alpha: 0.62, align: 'right', tracking: 1.9 });
  ctx.restore();

  if (center != null) {
    const w = displayWordWidth(ctx, str, { family: FONT.display, size, weight: 500, tracking });
    ctx.save(); ctx.translate(center, 0); ctx.scale(sx, 1); ctx.translate(-center, 0);
    displayWord(ctx, str, center, y, t, start, {
      family: FONT.display, size, tracking, color, weight: 500, align: 'center',
      tOut: out, outDur, stagger: 0.007, dur: 0.26, rise: 30, scale: 0.955,
    });
    ctx.restore();
    if (squeeze != null) {
      const half = (w * sx) / 2 + 20;
      const close = easeOutCubic(clamp((t - start) / 0.42));
      const extra = 34 * (1 - close);
      const wallA = outA * easeOutCubic(clamp((t - start) / 0.22));
      for (const side of [-1, 1]) {
        const xx = center + side * (half + extra);
        line(ctx, xx, 776, xx, 996, COL.blue, 0.72 * wallA, 1.7);
        line(ctx, xx, 776, xx, 996, COL.blue, 0.15 * wallA, 8);
        for (let i = 0; i < 13; i++) {
          const yy = 784 + i * 17;
          line(ctx, xx - (i % 4 === 0 ? 8 : 5), yy, xx + (i % 4 === 0 ? 8 : 5), yy, COL.blueHot, (i % 4 === 0 ? 0.72 : 0.38) * wallA, 1);
        }
      }
    }
  } else {
    displayWord(ctx, str, 148, y, t, start, {
      family: FONT.display, size, tracking, color, weight: 500, align: 'left',
      tOut: out, outDur, stagger: 0.007, dur: 0.26, rise: 30, scale: 0.955,
    });
  }
}

function drawLyrics(ctx, t) {
  // ---- L09 / L10 : points → DIMENSION
  if (t >= 29.84 && t < 33.7) {
    const out = 33.44, outDur = 0.16;
    drawLyric(ctx, t, 'L09', { x: 148, y: 326, size: 84, maxW: 700, out, outDur });
    drawLyric(ctx, t, 'L10', { x: 148, y: 406, size: 67, maxW: 722, out, outDur });
  }
  // ---- L11 / L12 : circle → CIRCUMFERENCE
  if (t >= 33.54 && t < 37.34) {
    const out = 37.12, outDur = 0.16;
    drawLyric(ctx, t, 'L11', { x: 148, y: 326, size: 84, maxW: 700, out, outDur });
    drawLyric(ctx, t, 'L12', { x: 148, y: 406, size: 67, maxW: 722, out, outDur, colors: { CIRCUMFERENCE: COL.greenHot } });
  }
  // ---- L13 / L14 : sine wave → TANGENTS
  if (t >= 37.22 && t < 40.94) {
    const out = 40.78, outDur = 0.10;
    drawLyric(ctx, t, 'L13', { x: 148, y: 326, size: 84, maxW: 700, out, outDur, colors: { sine: COL.greenHot, wave: COL.greenHot } });
    drawLyric(ctx, t, 'L14', { x: 148, y: 406, size: 67, maxW: 722, out, outDur, colors: { you: COL.blueHot, TANGENTS: COL.blueHot } });
  }
  // ---- L15 / L16 : infinity → LIMITATIONS
  if (t >= 40.82 && t <= T_CURRENT) {
    const out = 44.14, outDur = 0.2;
    drawLyric(ctx, t, 'L15', { x: 148, y: 326, size: 84, maxW: 680, out, outDur, colors: { infinity: COL.greenHot } });
    drawLyric(ctx, t, 'L16', { x: 148, y: 406, size: 67, maxW: 680, out, outDur, colors: { you: COL.blueHot, LIMITATIONS: COL.blueHot } });
  }
}

function drawKeywords(ctx, t) {
  keywordBand(ctx, t, {
    str: 'DIMENSION', start: T_DIM, out: 33.50, outDur: 0.18, maxSize: 258, tracking: 6, maxW: 1640,
    label: 'OUTPUT 05 / DIMENSION', index: 'dim(ME) = 3.000', accent: COL.green, indexColor: COL.greenHot,
  });
  keywordBand(ctx, t, {
    str: 'CIRCUMFERENCE', start: T_CIRC, out: 37.60, outDur: 0.2, maxSize: 214, tracking: 5, maxW: 1680,
    label: 'OUTPUT 06 / CIRCUMFERENCE', index: 'C(ME) = 2πr = 11.938', accent: COL.green, indexColor: COL.greenHot,
  });
  keywordBand(ctx, t, {
    str: 'TANGENTS', start: T_TAN, out: 41.18, outDur: 0.2, maxSize: 274, tracking: 8, maxW: 1600,
    label: 'OUTPUT 07 / TANGENTS', index: 'f′(x₀) = cos x₀', accent: COL.blue, labelColor: COL.blueHot, indexColor: COL.blueHot,
  });
  const squeeze = lerp(1.03, 0.86, easeInOutCubic(clamp((t - T_LIM) / 0.46)));
  keywordBand(ctx, t, {
    str: 'LIMITATIONS', start: T_LIM, out: 44.12, outDur: 0.2, maxSize: 248, tracking: 5, maxW: 1640,
    center: 960, squeeze, label: 'OUTPUT 08 / LIMITATIONS', index: 'x → ±∞ / L = 0.000', accent: COL.blue,
    labelColor: COL.blueHot, indexColor: COL.blueHot,
  });
}

// P8 — amber singularity / portal, drawn on top of everything (below the HUD).
// Both sides of the 44.37 cut meet at screen (1140, 470): the last geometry frame shows a
// white-amber core + halo, a horizontal amber beam, and expanding rings whose outer ring
// lands at r ≈ 345 px — the radius of current's wire shell (≈ 360 px) a frame later.
function drawPortal(ctx, t, cam) {
  const sing = smooth(clamp((t - 43.98) / 0.26));          // 43.98 → 44.24
  if (sing <= 0.001) return;
  const pp = cam.project(PORTAL) || [CX, CY, 0];
  const x = pp[0], y = pp[1];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // 1) restrained amber wash + core halo (LIMITATIONS / lyrics stay readable at 44.2)
  let g = ctx.createRadialGradient(x, y, 16, x, y, 820);
  g.addColorStop(0, rgba(COL.amberHot, 0.12 * sing)); g.addColorStop(0.42, rgba(COL.amber, 0.055 * sing)); g.addColorStop(1, rgba(COL.amber, 0));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  g = ctx.createRadialGradient(x, y, 0, x, y, 230);
  g.addColorStop(0, rgba('#FFF6E4', 0.94 * sing));
  g.addColorStop(0.10, rgba(COL.amberHot, 0.86 * sing));
  g.addColorStop(0.26, rgba(COL.amber, 0.44 * sing));
  g.addColorStop(0.55, rgba(COL.amber, 0.13 * sing));
  g.addColorStop(1, rgba(COL.amber, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 230, 0, TAU); ctx.fill();

  // 2) expanding rings — outer lands at ~345 px at 44.37 (≈ current's shell radius 360 px)
  const ringDefs = [
    { t0: 44.06, r0: 34, r1: 342, dur: 0.31, a: 0.72, w: 2.6 },
    { t0: 44.13, r0: 22, r1: 270, dur: 0.25, a: 0.58, w: 2.0 },
    { t0: 44.22, r0: 14, r1: 204, dur: 0.16, a: 0.5, w: 1.8 },
  ];
  for (const rg of ringDefs) {
    const q = clamp((t - rg.t0) / rg.dur);
    if (q <= 0) continue;
    const rr = rg.r0 + (rg.r1 - rg.r0) * easeOutCubic(q);
    const a = rg.a * (1 - 0.45 * q) * smooth(clamp(q * 6));
    ctx.strokeStyle = rgba(COL.amberHot, a); ctx.lineWidth = rg.w;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba(COL.amber, a * 0.35); ctx.lineWidth = rg.w * 4.2;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.stroke();
  }

  // 3) radial spark streaks bursting from the singularity
  const e = easeOutCubic(clamp((t - 44.04) / 0.32));
  for (let i = 0; i < 22; i++) {
    const a = hash1(i * 3.17 + 0.7) * TAU, sp = 0.5 + hash1(i * 7.31 + 1.3);
    const r0 = 24 + 300 * e * sp, r1 = r0 + 22 + 120 * e * sp;
    ctx.strokeStyle = rgba(i % 3 === 0 ? COL.white : COL.amberHot, 0.34 * (0.3 + 0.7 * e) * (1 - 0.45 * e));
    ctx.lineWidth = i % 4 === 0 ? 2.0 : 1.15;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 * 0.86); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1 * 0.86); ctx.stroke();
  }

  // 4) horizontal amber beam shooting through the singularity
  const bp = clamp((t - 44.08) / 0.26);
  if (bp > 0.001) {
    const be = easeOutCubic(bp), half = 44 + 1090 * be;
    const lg = ctx.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, rgba(COL.amber, 0));
    lg.addColorStop(0.18, rgba(COL.amber, 0.62 * be));
    lg.addColorStop(0.5, rgba(COL.amber, 0.78 * be));
    lg.addColorStop(0.594, rgba(COL.amberHot, 0.9 * be));
    lg.addColorStop(0.84, rgba(COL.amber, 0.62 * be));
    lg.addColorStop(1, rgba(COL.amber, 0));
    ctx.strokeStyle = lg; ctx.lineCap = 'round';
    for (const [w, a] of [[16, 0.05], [7.5, 0.11], [3.0, 0.46], [1.3, 0.84]]) {
      ctx.globalAlpha = a; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(x - half, y); ctx.lineTo(x + half, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // 5) tight hot core + short star rays (singularity read)
  const cs = smooth(clamp((t - 44.10) / 0.2));
  if (cs > 0.01) {
    g = ctx.createRadialGradient(x, y, 0, x, y, 46);
    g.addColorStop(0, rgba('#FFFBF2', 0.95 * cs)); g.addColorStop(0.34, rgba(COL.amberHot, 0.68 * cs)); g.addColorStop(1, rgba(COL.amber, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 46, 0, TAU); ctx.fill();
    for (const [ang, len, a] of [[-PI / 2, 64, 0.62], [PI / 2, 44, 0.42], [-PI / 4, 40, 0.3], [PI * 0.75, 40, 0.3]]) {
      ctx.strokeStyle = rgba(COL.amberHot, a * cs * 0.8); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x - Math.cos(ang) * len * 0.3, y - Math.sin(ang) * len * 0.3); ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); ctx.stroke();
    }
  }
  ctx.restore();
}

/* ------------------------------------------------------------------ public draw */
export function drawGeometry(ctx, t) {
  const tt = clamp(t, T0, T1 - 0.001);
  ctx.save();
  base(ctx, tt, { grid: 0.42 });

  // ---------- 3D layer
  const cam = camAt(tt);
  const fr = latticeFrame(tt);
  const nodes = [];
  for (let i = 0; i < 64; i++) nodes.push(nodePos(i, tt, fr));

  drawAtmosphere(ctx, tt);
  drawFloor(ctx, cam, tt, scrollAt(tt));
  // deep dust + far stars (two parallax layers)
  dust3(ctx, cam, tt, {
    n: 64, spread: [22, 9, 15], center: [1.0, 0.6, -2],
    color: mixHex(COL.greenMid, COL.blueMid, smooth(clamp((tt - 40.8) / 0.7))),
    alpha: 0.42, size: 1.5, drift: 0.14, seed: 2.7,
  });
  dust3(ctx, cam, tt, {
    n: 78, spread: [30, 13, 20], center: [1.5, 1.0, -6.5],
    color: mixHex(COL.green, COL.blueHot, smooth(clamp((tt - 40.8) / 0.7))),
    alpha: 0.34, size: 1.05, drift: 0.07, seed: 9.7,
  });
  // AI / latent-space subtext behind the cloud (network → sampled points → lattice)
  drawLatent(ctx, cam, tt, nodes);
  drawTokens(ctx, cam, tt);
  drawDimBackdrop(ctx, tt);

  if (tt < 31.44) drawLatticeWire(ctx, cam, fr, tt);
  if (tt >= 31.44 && tt < 33.62) drawLatticePlane(ctx, cam, tt, nodes, fr);   // P1 hero
  if (tt > 33.3 && tt < 37.6) drawWheel(ctx, cam, tt, rollAngle(tt));
  if (tt > 37.05 && tt < 41.15) drawWave(ctx, cam, tt);
  if (tt > 40.75) { drawWalls(ctx, cam, tt); drawInfinity(ctx, cam, tt); }

  drawNodes(ctx, cam, tt, nodes);
  drawCuePulses(ctx, tt);

  // ---------- typography layer
  drawScrims(ctx, tt);
  drawReadouts(ctx, tt, cam, nodes);
  drawOverlines(ctx, tt);
  drawNarrative(ctx, tt);
  drawLyrics(ctx, tt);
  drawKeywords(ctx, tt);
  drawPortal(ctx, tt, cam);
  ctx.restore();
}

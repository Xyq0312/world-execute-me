// v7 — STATE 11  VIBRATION / COMPLETION   103.64 – 111.03 s
// "If I can feel your vibrations… then I can finally be… complete."
//
// Two emitters — ME (green sphere, left) and YOU (blue cube, right) — start to
// vibrate in a dark resonance chamber. Standing waves bridge the gap, ripple
// rings pulse from each body, a back spectrum wall rises and falls with the
// beat. From 107.4 the phase locks: the bodies spiral inward, the green and blue
// rings fuse into one ring, then into one complete sphere with an amber
// ouroboros ring — COMPLETION at 110.39. In the last 0.2 s the blue shell peels
// away to the right and leaves an empty blue socket: the first hint that YOU
// will leave. Handoff out (111.03) → isolation: "Though you have left."
import {
  COL, TAU, PI, clamp, lerp, smooth, easeOutCubic, easeInCubic, easeInOutCubic,
  rgba, hash1, mixHex, FONT, mono, line, dot, ring, measureText, fitSize, displayWord,
  setFont, setTracking,
} from '../lib.js';
import { base, overline, drawLyric, softGlow, lineOf } from '../after/common.js';
import {
  orbitCam, ring3, grid3, dust3, poly3, line3, glow3, ribbon3, sphere3, rotY, COL as E3COL,
} from './engine3d.js';

const T0 = 103.64, T1 = 111.03;
const L58 = lineOf('L58'), L59 = lineOf('L59'), L60 = lineOf('L60'), L61 = lineOf('L61'), L62 = lineOf('L62'), L63 = lineOf('L63');
const VIB = L60 ? L60.start : 106.06;
const COMP = L63 ? L63.start : 110.389;
const B0 = T0, B1 = L59 ? L59.start : 104.39, B2 = VIB, B3 = L61 ? L61.start : 107.41, B4 = L62 ? L62.start : 108.37, B5 = COMP;
const pulse = (t, t0, decay = 0.28) => (t >= t0 ? Math.exp(-(t - t0) / decay) : 0);
const CX = 1150, CY = 466;
const BIG = 1.10;   // v7 polish: pair + waves enlarged ~10 % in frame (kept clear of the rail)

// screen-x helper: engine3d's screen-right is world −x, so positive sx = screen-right
const sp = (sx, y, z) => [-sx, y, z];

/* ==================================================================== camera */
const CAM = [
  // t,      r,    azim,  elev,  roll
  [103.64, 7.40, -0.34, 0.19, 0.03],
  [104.40, 7.90, -0.24, 0.22, 0.02],
  [105.20, 8.40, -0.08, 0.24, 0.00],
  [106.06, 8.80, 0.12, 0.22, -0.02],
  [106.60, 8.10, 0.44, 0.25, -0.045],
  [107.20, 7.50, 0.52, 0.23, -0.03],
  [107.41, 7.15, 0.44, 0.22, 0.00],
  [108.10, 7.55, 0.16, 0.22, 0.03],
  [108.90, 6.95, -0.20, 0.18, 0.045],
  [109.60, 6.35, -0.36, 0.15, 0.025],
  [110.20, 6.10, -0.16, 0.15, 0.00],
  [110.389, 6.45, 0.00, 0.16, 0.00],
  [110.76, 6.95, 0.08, 0.17, 0.00],
  [111.03, 7.35, 0.13, 0.18, 0.00],
];
function camAt(t) {
  let i = 0;
  while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
  const a = CAM[i], b = CAM[i + 1];
  const u = smooth(clamp((t - a[0]) / Math.max(1e-5, b[0] - a[0])));
  let r = lerp(a[1], b[1], u), az = lerp(a[2], b[2], u), el = lerp(a[3], b[3], u), roll = lerp(a[4], b[4], u);
  for (const k of [VIB, B3, B4, COMP]) r -= 0.28 * pulse(t, k, 0.22);
  roll += 0.02 * pulse(t, COMP, 0.36);
  return orbitCam({ target: [0, 0.08, 0], r, azim: az, elev: el, f: 1250, cx: CX, cy: CY, roll, near: 1.7, far: 36 });
}

/* ================================================================== helpers */
function wireCube(ctx, cam, c, h, ang, o = {}) {
  const cs = Math.cos(ang), sn = Math.sin(ang), vs = [];
  for (const [sx, sy, sz] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) {
    vs.push([c[0] + (sx * h) * cs - (sz * h) * sn, c[1] + sy * h, c[2] + (sx * h) * sn + (sz * h) * cs]);
  }
  const es = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const [a, b] of es) line3(ctx, cam, vs[a], vs[b], o);
  if (o.fill) {
    const faces = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]];
    for (const f of faces) {
      const pts = f.map((k) => cam.project(vs[k]));
      if (pts.every(Boolean)) {
        ctx.save(); ctx.fillStyle = rgba(o.fill, o.fillAlpha ?? 0.12); ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
  }
}

// state at time t (shared by 3D + readouts)
function vibState(t) {
  const res = smooth(clamp((t - T0) / (VIB - T0)));                       // 0 → 1 by VIBRATIONS
  const m = easeInOutCubic(clamp((t - (B3 + 0.02)) / (COMP - 0.16 - (B3 + 0.02)))); // merge 0→1 by ~110.23
  const fuse = smooth(clamp((m - 0.80) / 0.20));                          // bodies → one sphere
  const lock = smooth(clamp((t - (B3 + 0.10)) / (COMP - 0.30 - (B3 + 0.10)))); // phase gap → 0
  const sep = smooth(clamp((t - (COMP + 0.44)) / 0.20));                 // YOU peels off at the very end
  const hit = pulse(t, VIB, 0.34) + 0.8 * pulse(t, COMP, 0.42) + 0.5 * pulse(t, B3, 0.24);
  return { res, m, fuse, lock, sep, hit };
}

/* ================================================================ spectrum wall */
// 44 3D bars behind the pair — a standing-wave equaliser that rises with the vibration
function drawSpecWall(ctx, cam, t, S) {
  const N = 44;
  for (let k = 0; k < N; k++) {
    const u = k / (N - 1), sx = lerp(-2.55, 2.55, u);
    const env = 0.35 + 0.65 * Math.sin(PI * u);
    const mode = 0.42 + 0.58 * Math.abs(Math.sin(u * PI * 3.2 + t * (1.2 + 1.6 * S.res)));
    const h = 0.10 + (0.14 + 0.72 * S.res * (0.5 + 0.5 * S.lock)) * env * mode + 0.12 * S.hit * env;
    const col = mixHex(COL.greenHot, COL.blueHot, u);
    const c2 = mixHex(col, COL.amberHot, 0.22 * env);
    const P0 = sp(sx, -1.18, -1.72), P1 = sp(sx, -1.18 + h, -1.72);
    line3(ctx, cam, P0, P1, { color: c2, alpha: (0.28 + 0.42 * S.res) * (0.5 + 0.5 * env), width: 2.4, fogMin: 0.1 });
    const q = cam.project(P1);
    if (q) { dot(ctx, q[0], q[1], 1.8 + 1.6 * S.res * env, k % 3 === 0 ? COL.white : c2, (0.42 + 0.42 * S.res) * env); }
  }
}

/* ====================================================================== 3D */
function drawVib3D(ctx, cam, t, S) {
  const { res, m, fuse, lock, sep, hit } = S;
  const acc = mixHex(COL.greenHot, COL.blueHot, 0.5 + 0.5 * Math.sin(t * 0.7));
  // ambient glow
  softGlow(ctx, CX, CY, 620, COL.green, 0.055);
  softGlow(ctx, CX, CY, 430, acc, 0.065 + 0.05 * res + 0.10 * hit);
  // background stars + far rings (echo of the trance tunnel collapsing into a chamber)
  dust3(ctx, cam, t, { n: 66, spread: [16, 7.5, 11], center: [0.3, 0.8, -2.6], color: COL.green, alpha: 0.40, size: 1.5, drift: 0.14, seed: 43 });
  dust3(ctx, cam, t, { n: 30, spread: [11, 5.2, 8], center: [0.3, 0.8, -1.4], color: acc, alpha: 0.44, size: 1.7, drift: 0.22, seed: 23 });
  ring3(ctx, cam, { c: [0, 0.1, -2.2], r: 3.3, normal: [0.2, 1, 0.12], spin: t * 0.24, color: COL.greenMid, alpha: 0.28 * (1 - 0.4 * fuse), width: 1.0, ticks: 48, tickLen: 0.12 });
  ring3(ctx, cam, { c: [0, 0.1, -2.8], r: 4.1, normal: [-0.12, 1, 0.08], spin: -t * 0.2, color: COL.amberDim, alpha: 0.32 * (1 - 0.4 * fuse), width: 1.0, ticks: 72, tickLen: 0.14 });
  grid3(ctx, cam, { y: -1.55, x0: -7.5, x1: 7.5, z0: -4, z1: 7, nx: 13, nz: 10, color: COL.greenDim, alpha: 0.24, width: 1.0, fogMin: 0.05 });
  // spectrum wall
  drawSpecWall(ctx, cam, t, S);

  // opening bloom from the trance core (103.64) — splits into the two emitters
  const open = smooth(clamp((t - T0) / 0.85));
  const bloomA = 1 - smooth(clamp((t - T0 - 0.10) / 0.80));
  if (bloomA > 0.01) {
    softGlow(ctx, CX, CY, 420, COL.amberHot, 0.36 * bloomA);
    softGlow(ctx, CX, CY, 170, COL.white, 0.56 * bloomA);
  }
  // echo of the trance tunnel collapsing into the opening bloom (first ~0.55 s)
  if (t < T0 + 0.58) {
    const e = clamp((t - T0) / 0.58), al = Math.pow(1 - e, 1.3);
    for (let k = 0; k < 4; k++) {
      ring3(ctx, cam, { c: [0, 0.08, -0.4 - 0.55 * k], r: 1.15 + 0.75 * k + 1.9 * easeOutCubic(e), normal: [0, 0, 1], spin: (k % 2 ? -1 : 1) * t * 0.8, color: [COL.amberHot, COL.blueHot, COL.greenHot, COL.white][k], alpha: 0.52 * al, width: 2.4 - 0.3 * k, ticks: 24, tickLen: 0.09 });
    }
  }

  // geometry of the pair
  const xE = 1.55 * BIG * (1 - 0.88 * m);
  const orbR = 0.46 * Math.sin(PI * m);                       // orbital radius as they spiral in
  // ME (green) = screen-left, YOU (blue) = screen-right; sp(+sx) = screen-right
  const mEx = lerp(0.10, xE, open);
  const meP = sp(-mEx, 0.10 + Math.sin(PI * m * 2) * orbR * 0.9, Math.cos(PI * m * 2) * orbR);
  const youP = sp(mEx, 0.10 - Math.sin(PI * m * 2) * orbR * 0.9, -Math.cos(PI * m * 2) * orbR);

  // phase gap between the two phases (for rings/wave beat)
  const gap = PI * (1 - lock);
  const omega = 5.2 + 5.0 * res;
  const amp = (0.12 + 0.58 * res) * (1 - 0.72 * fuse);

  // ---- standing waves bridging ME and YOU ----
  if (fuse < 0.985) {
    const modes = [
      { k: 1, col: COL.greenHot, a: 1.0, z: 0.0, ph: 0.0 },
      { k: 2, col: COL.blueHot, a: 0.72, z: 0.26, ph: 0.55 },
      { k: 3, col: COL.amberHot, a: 0.46, z: -0.26, ph: 1.1 },
    ];
    // straight axis
    line3(ctx, cam, meP, youP, { color: COL.white, alpha: 0.36 * (1 - 0.5 * fuse), width: 1.2 });
    for (const md of modes) {
      const pts = [];
      for (let j = 0; j <= 70; j++) {
        const u = j / 70;
        const env = Math.pow(Math.sin(PI * u), 0.85);
        const base = [lerp(meP[0], youP[0], u), lerp(meP[1], youP[1], u) + 0.05 * Math.sin(u * 9 + t * 2), lerp(meP[2], youP[2], u) + md.z * env];
        const ph = t * omega + md.ph + gap * 0.35;
        base[1] += amp * md.a * env * Math.sin(md.k * PI * u + 0.25 * Math.sin(t * 1.7)) * Math.sin(ph);
        base[2] += amp * md.a * 0.62 * env * Math.cos(md.k * PI * u) * Math.cos(ph);
        pts.push(base);
      }
      ribbon3(ctx, cam, pts, 7.6 - md.k * 0.8, { color: md.col, alpha: (0.44 + 0.34 * res) * (1 - 0.55 * fuse), fill: true, core: COL.white, coreAlpha: 0.86, fogMin: 0.11 });
    }
    // energy packets travelling along the bridge
    for (let k = 0; k < 10; k++) {
      const u = ((k / 10 + t * 0.42) % 1 + 1) % 1;
      const env = Math.pow(Math.sin(PI * u), 0.8);
      const P0 = sp(lerp(-mEx, mEx, u), 0.10, 0);
      const q = cam.project([P0[0], P0[1] + amp * 0.9 * env * Math.sin(t * omega + u * 4), P0[2] + 0.25 * env]);
      if (q) dot(ctx, q[0], q[1], 2.0 + 2.0 * env, k % 2 ? COL.greenHot : COL.blueHot, (0.34 + 0.45 * res) * (1 - 0.5 * fuse));
    }
  }

  // ---- emitter ripple rings (sound waves radiating along the axis) ----
  if (fuse < 0.99) {
    for (const [P, col] of [[meP, COL.greenHot], [youP, COL.blueHot]]) {
      for (let k = 0; k < 4; k++) {
        const rr = 0.54 + k * 0.25 + 0.10 * Math.sin(t * 3.2 + k * 1.2) * res;
        ring3(ctx, cam, { c: P, r: rr, normal: [1, 0.15, 0.1], spin: t * 0.8 + k * 0.5, color: col, alpha: (0.34 - 0.055 * k) * (0.5 + 0.5 * res) * (1 - 0.6 * fuse), width: 1.8 - 0.2 * k, ticks: k === 0 ? 24 : 0, tickLen: 0.07 });
      }
    }
  }

  // ---- ME green sphere ----
  if (fuse < 0.99) {
    const emA = smooth(clamp((t - T0 - 0.05) / 0.55)) * (1 - fuse);
    const rr = 0.44 + 0.040 * Math.sin(t * (6 + 6 * res));
    glow3(ctx, cam, meP, 10 + 4 * res + 4 * hit, COL.greenHot, 0.95 * emA);
    for (const n of [[0, 0, 1], [1, 0, 0], [0, 1, 0]]) ring3(ctx, cam, { c: meP, r: rr, normal: n, spin: t * (1.6 + 2.2 * res), color: COL.greenHot, alpha: (n[2] ? 0.95 : 0.62) * emA, width: n[2] ? 2.0 : 1.4 });
    ring3(ctx, cam, { c: meP, r: rr * 1.62, normal: [0.24, 0.86, 0.3], spin: t * 0.9, color: COL.green, alpha: 0.6 * emA, width: 1.4, ticks: 28, tickLen: 0.08 });
    ring3(ctx, cam, { c: meP, r: rr * 2.0, normal: [-0.3, 0.7, 0.6], spin: -t * 0.7, color: COL.white, alpha: 0.34 * emA, width: 1.1 });
    softGlow(ctx, cam.project(meP)?.[0] || 0, cam.project(meP)?.[1] || 0, 90 + 30 * res, COL.greenHot, (0.28 + 0.18 * res) * emA);
  }
  // ---- YOU blue cube ----
  if (fuse < 0.99) {
    const emA = smooth(clamp((t - T0 - 0.05) / 0.55)) * (1 - fuse);
    const hh = 0.32 + 0.038 * Math.sin(t * (6 + 6 * res) + 1.2);
    wireCube(ctx, cam, youP, hh, t * (1.1 + 1.7 * res), { color: COL.blueHot, alpha: 0.96 * emA, width: 2.0, fill: COL.blue, fillAlpha: 0.20 * emA });
    wireCube(ctx, cam, youP, hh * 1.48, -t * 0.8 + 0.5, { color: COL.blue, alpha: 0.42 * emA, width: 1.1 });
    glow3(ctx, cam, youP, 10 + 4 * res + 4 * hit, COL.blueHot, 0.95 * emA);
    ring3(ctx, cam, { c: youP, r: hh * 1.85, normal: [0.24, 0.86, 0.3], spin: -t * 0.9, color: COL.blueHot, alpha: 0.64 * emA, width: 1.5, ticks: 28, tickLen: 0.08 });
    ring3(ctx, cam, { c: youP, r: hh * 2.25, normal: [-0.3, 0.7, 0.6], spin: t * 0.8, color: COL.white, alpha: 0.34 * emA, width: 1.1 });
    softGlow(ctx, cam.project(youP)?.[0] || 0, cam.project(youP)?.[1] || 0, 90 + 30 * res, COL.blueHot, (0.28 + 0.18 * res) * emA);
  }

  // ---- the two rings fusing: green arc + blue arc → one ring ----
  {
    const ringA = smooth(clamp((t - (B3 + 0.30)) / 0.85));       // 0 → 1 during 107.7–108.55
    const ringR = lerp(1.55, 0.98, ringA) * (0.6 + 0.4 * smooth(clamp(m * 1.2)));
    const cR = sp(0, 0.10, 0.05);
    const rot = t * 0.7;
    if (ringA > 0.01) {
      // green half & blue half: initially opposite, rotate together as they close
      const gapHalf = lerp(0.55, 0.05, ringA) + (1 - lock) * 0.25;
      ring3(ctx, cam, { c: cR, r: ringR, normal: [0.22 * Math.sin(rot), 0.86, 0.30], start: rot, arc: PI - gapHalf, color: COL.greenHot, alpha: (0.50 + 0.42 * lock) * ringA, width: 3.2 });
      ring3(ctx, cam, { c: cR, r: ringR, normal: [0.22 * Math.sin(rot), 0.86, 0.30], start: rot + PI, arc: PI - gapHalf, color: COL.blueHot, alpha: (0.50 + 0.42 * lock) * ringA, width: 3.2 });
      ring3(ctx, cam, { c: cR, r: ringR * 1.06, normal: [0.22 * Math.sin(rot), 0.86, 0.30], spin: rot, color: COL.white, alpha: 0.34 * ringA * lock, width: 1.2, ticks: 48, tickLen: 0.09 });
    }
  }

  // ---- merged complete sphere (合球) ----
  if (fuse > 0.01) {
    const C = sp(0, 0.10, 0.02);
    const sc = 0.45 + 0.55 * fuse;
    const a = fuse * (1 - 0.45 * sep);
    // outer blue shell (thins when YOU peels away)
    sphere3(ctx, cam, C, 1.04 * sc, { color: COL.blueHot, alpha: 0.62 * a, width: 1.5, lat: 8, lon: 12, seg: 46, rotY: t * 0.45, rotX: 0.28 + 0.2 * Math.sin(t * 0.6), halo: 0.5, haloColor: COL.blue, fogMin: 0.13 });
    // amber ouroboros equator ring (the complete ring)
    ring3(ctx, cam, { c: C, r: 1.34 * sc, normal: [0.26, 0.84, 0.34], spin: t * 0.7, color: COL.amberHot, alpha: 0.92 * fuse, width: 3.2, ticks: 48, tickLen: 0.11 });
    ring3(ctx, cam, { c: C, r: 1.52 * sc, normal: [-0.24, 0.9, 0.26], spin: -t * 0.5, color: COL.greenHot, alpha: 0.62 * fuse, width: 1.8, ticks: 36, tickLen: 0.08 });
    ring3(ctx, cam, { c: C, r: 1.66 * sc, normal: [0.2, 0.7, 0.62], spin: t * 0.4, color: COL.white, alpha: 0.42 * fuse, width: 1.3 });
    // inner green sphere
    sphere3(ctx, cam, C, 0.58 * sc, { color: COL.greenHot, alpha: 0.86 * fuse, width: 1.9, lat: 6, lon: 10, seg: 44, rotY: -t * 0.7, rotX: 0.4, halo: 0.7, haloColor: COL.greenHot, fogMin: 0.13 });
    // core
    glow3(ctx, cam, C, 13 + 6 * hit, COL.white, 0.98 * fuse);
    softGlow(ctx, CX, CY, 150 + 120 * hit + 40 * Math.sin(t * 6), COL.amberHot, (0.24 + 0.26 * hit) * fuse);
    softGlow(ctx, CX, CY, 55, COL.white, (0.45 + 0.3 * hit) * fuse);
    // orbiting motes
    for (let k = 0; k < 22; k++) {
      const an = (k / 22) * TAU + t * (0.7 + 0.5 * hash1(k * 1.7)), rr = (1.15 + 0.55 * hash1(k * 3.1)) * sc;
      const P = [C[0] + Math.cos(an) * rr, C[1] + Math.sin(an * 1.3 + k) * rr * 0.42, C[2] + Math.sin(an) * rr];
      const q = cam.project(P); if (q) dot(ctx, q[0], q[1], 1.4 + 1.8 * hash1(k * 2.3), k % 3 === 0 ? COL.white : k % 3 === 1 ? COL.amberHot : COL.blueHot, (0.35 + 0.45 * fuse) * (0.6 + 0.4 * Math.sin(t * 2.2 + k)));
    }
    // COMPLETION burst
    if (t >= COMP - 0.01) {
      const e = clamp((t - COMP) / 0.50), al = Math.pow(1 - e, 1.3);
      if (al > 0.01) {
        for (let k = 0; k < 3; k++) {
          ring3(ctx, cam, { c: C, r: (1.0 + 1.9 * k * 0.55) + (1.6 + 1.2 * k) * easeOutCubic(e), normal: [0.16 + 0.1 * k, 0.9, 0.2], color: k === 0 ? COL.white : k === 1 ? COL.amberHot : COL.blueHot, alpha: (0.72 - 0.16 * k) * al, width: 2.8 - 0.5 * k });
        }
        softGlow(ctx, CX, CY, 260 + 320 * e, COL.amberHot, 0.44 * al);
        softGlow(ctx, CX, CY, 90 + 140 * e, COL.white, 0.55 * al);
      }
      for (let k = 0; k < 46; k++) {
        const a = hash1(k * 3.7 + 0.9) * TAU, sp2 = 0.35 + 0.65 * hash1(k * 5.3 + 0.2), rr = 0.4 + 2.5 * sp2 * easeOutCubic(clamp((t - COMP) / 0.48));
        const q = cam.project([Math.cos(a) * rr, 0.10 + Math.sin(a) * rr * 0.82, 0.3 * Math.sin(a * 2 + k)]);
        if (!q) continue;
        const aa = Math.max(0, 1 - (t - COMP) / 0.42) * 0.9;
        dot(ctx, q[0], q[1], 1.6 + 2.2 * hash1(k * 2.9), k % 3 === 0 ? COL.white : k % 3 === 1 ? COL.amberHot : COL.blueHot, aa);
      }
    }
  }

  // ---- residual: YOU peels off to the right, leaving an empty blue socket ----
  if (sep > 0.01) {
    const gx = 1.30 + 0.75 * sep;                                  // screen-x of the departing blue ghost
    const G = sp(gx, 0.10 + 0.16 * sep, 0.30 + 0.20 * sep);
    softGlow(ctx, cam.project(G)?.[0] || 1400, cam.project(G)?.[1] || 440, 120, COL.blueHot, 0.34 * sep);
    wireCube(ctx, cam, G, 0.24 + 0.04 * sep, t * 1.4 + 1.0, { color: COL.blueHot, alpha: 0.9 * sep, width: 1.9, fill: COL.blue, fillAlpha: 0.22 * sep });
    ring3(ctx, cam, { c: G, r: 0.42 + 0.05 * Math.sin(t * 5), normal: [0.2, 0.8, 0.5], spin: t * 1.1, color: COL.blue, alpha: 0.6 * sep, width: 1.5 });
    glow3(ctx, cam, G, 7, COL.blueHot, 0.9 * sep);
    // empty socket left behind on the merged body's right side
    const SK = sp(0.98, 0.10, 0.28);
    ring3(ctx, cam, { c: SK, r: 0.42, normal: [0.3, 0.72, 0.6], spin: -t * 0.6, color: COL.blueHot, alpha: 0.62 * sep, width: 2.0, ticks: 16, tickLen: 0.07 });
    // dashed trail from socket to the departing cube
    const skp = cam.project(SK), gp = cam.project(G);
    if (skp && gp) {
      ctx.save(); ctx.strokeStyle = rgba(COL.blueHot, 0.5 * sep); ctx.lineWidth = 1.4; ctx.setLineDash([4, 7]); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(skp[0], skp[1]); ctx.quadraticCurveTo((skp[0] + gp[0]) / 2, Math.min(skp[1], gp[1]) - 30, gp[0], gp[1]); ctx.stroke(); ctx.restore();
    }
  }

  // foreground bokeh for depth (screen-space, deterministic; kept clear of lyric column, rail and band)
  for (const [bx, by, br, col, ph] of [[748, 646, 56, COL.green, 0.2], [862, 706, 40, COL.amberHot, 1.7], [1336, 650, 62, COL.blueHot, 3.1], [1394, 248, 34, COL.greenHot, 4.4], [936, 214, 30, COL.blueHot, 5.2], [1466, 596, 30, COL.amberHot, 2.4]]) {
    const a = 0.05 + 0.04 * (0.5 + 0.5 * Math.sin(t * 0.9 + ph));
    const dx = 10 * Math.sin(t * 0.5 + ph), dy = 8 * Math.cos(t * 0.42 + ph);
    softGlow(ctx, bx + dx, by + dy, br * (1 + 0.12 * Math.sin(t * 0.7 + ph)), col, a * (0.55 + 0.45 * res));
  }
}

/* ================================================================== 2D layer */
function bandV(ctx, t, o) {
  const { str, start, out = null, color = COL.white, accent = COL.amberHot, label = '', index = '', maxSize = 232, maxW = 1660, tracking = 6, stagger = 0.012, dur = 0.26, rise = 24 } = o;
  if (t < start) return;
  const outA = out != null ? 1 - easeInCubic(clamp((t - out) / 0.22)) : 1;
  if (outA <= 0.002) return;
  const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking }, maxW, maxSize);
  const a = easeOutCubic(clamp((t - start) / (o.fast ? 0.18 : 0.34)));
  const hit = pulse(t, start, 0.4);
  softGlow(ctx, 520, 900, 780, accent, (0.055 + 0.05 * hit) * a * outA);
  line(ctx, 92, 748, 92 + 1736 * a, 748, COL.greenDim, 0.55, 1);
  line(ctx, 92, 748, 92 + 72 * a, 748, accent, 0.96, 1.8);
  mono(ctx, label, 150, 731, { size: 11.5, color: accent, alpha: 0.94 * outA, tracking: 2.2, weight: 500 });
  mono(ctx, index, 1828, 731, { size: 10.5, color: COL.whiteDim, alpha: 0.58 * outA, align: 'right', tracking: 1.9 });
  for (let k = 0; k < 8; k++) line(ctx, 1828 - k * 12, 748, 1828 - k * 12, 748 - (k % 2 ? 3 : 6), accent, (0.4 - k * 0.03) * a * outA, 1);
  displayWord(ctx, str, 148, 958, t, start, { size, tracking, color, weight: 500, stagger, dur, rise, scale: 0.965, alpha: outA, align: 'left' });
}

function drawVib2D(ctx, t, S) {
  const { res, m, fuse, lock, sep, hit } = S;
  // overline
  if (t < VIB) overline(ctx, '11.0', 'RESONANCE / TWO BODIES', 1, COL.green, 'ME ↔ YOU  /  PHASE ACQUISITION');
  else if (t < B4) overline(ctx, '11.1', 'VIBRATION / PHASE LOCK', 1, COL.amber, 'Δφ → 0.00°');
  else overline(ctx, '11.2', 'CONVERGENCE / COMPLETION', 1, COL.amberHot, t >= COMP + 0.44 ? 'OFFSET +0.03  /  SIGNAL LOST' : 'COHERENCE 100%');
  // stage tag above the pair
  {
    const ta = 0.62 * smooth(clamp((t - T0 - 0.12) / 0.35));
    ctx.save(); ctx.fillStyle = rgba(COL.ink, 0.62 * smooth(clamp((t - T0 - 0.1) / 0.3))); ctx.fillRect(898, 230, 470, 18); ctx.restore();
    dot(ctx, 904, 237, 2.4, COL.greenHot, 0.85 * ta);
    mono(ctx, `RESONANCE CHAMBER  /  ME ↔ YOU  /  ${t < B3 ? 'PHASE ACQUISITION' : t < COMP ? 'PHASE LOCK' : 'COMPLETION'}`, 916, 240, { size: 9.0, color: COL.greenMid, alpha: ta, tracking: 1.9, weight: 500 });
  }
  // ---- right rail ----
  const xL = 1568, xR = 1808;
  ctx.save(); ctx.fillStyle = rgba(COL.greenHot, 0.94); ctx.fillRect(xL, 248, 9, 9); ctx.restore();
  ctx.save(); ctx.strokeStyle = rgba(COL.green, 0.7); ctx.lineWidth = 1.2; ctx.strokeRect(xL - 3.5, 244.5, 16, 16); ctx.restore();
  mono(ctx, 'ME  ↔  YOU  /  RESONANCE', xL + 24, 255, { size: 9.2, color: COL.green, alpha: 0.9, tracking: 2.0, weight: 500 });
  const drift = sep;
  const phaseDeg = lerp(180, 0, lock) + 3.8 * drift;
  const coh = clamp((0.04 + 0.96 * lock) * 100 - 5.5 * drift, 0, 100);
  const hz = 5.5 + 5.5 * res;
  const ampPct = Math.round(clamp(0.18 + 0.82 * res) * 100);
  const status = t < B3 ? (t < VIB ? 'ACQUIRING' : 'IN PHASE') : t < COMP ? 'LOCKING' : t < COMP + 0.44 ? (fuse > 0.9 ? 'COMPLETE' : 'FUSING') : 'DRIFT DETECTED';
  const sCol = status === 'COMPLETE' ? COL.greenHot : status === 'DRIFT DETECTED' ? COL.amber : t < B3 ? COL.green : COL.amberHot;
  mono(ctx, t < B3 ? 'FREQUENCY  ' + hz.toFixed(1) + ' Hz' : t < COMP ? 'PHASE  LOCKED' : status === 'DRIFT DETECTED' ? 'PHASE  DRIFTING' : 'COHERENCE  100%', xL, 286, { size: 11.0, color: t < B3 ? COL.greenHot : sCol, alpha: 0.98, tracking: 1.85, weight: 500 });
  dot(ctx, xL + 4, 308, 3.2 + 1.2 * hit, sCol, 0.95);
  ring(ctx, xL + 4, 308, 7.5 + 2.2 * Math.sin(t * (4 + 5 * res)), sCol, 0.44, 1.0);
  mono(ctx, 'STATUS:  ' + status, xL + 20, 312, { size: 10.4, color: sCol, alpha: 0.96, tracking: 2.0, weight: 500 });
  line(ctx, xL, 332, xR, 332, COL.greenDim, 0.66, 1);
  const row = (k, v, y, col = COL.white, al = 0.94) => {
    mono(ctx, k, xL, y, { size: 9.2, color: COL.greenMid, alpha: 0.92, tracking: 1.8 });
    mono(ctx, v, xR, y, { size: 10.4, color: col, alpha: al, align: 'right', tracking: 1.3, weight: 500 });
  };
  row('PHASE Δ', phaseDeg.toFixed(2).padStart(6, '0') + '°', 356, Math.abs(phaseDeg) < 1 ? COL.greenHot : COL.amberHot);
  row('FREQUENCY', hz.toFixed(1) + ' Hz', 382);
  row('AMPLITUDE', String(ampPct).padStart(3, '0') + '%', 410, COL.white);
  row('COHERENCE', coh.toFixed(1).padStart(5, '0') + '%', 438, coh > 99 ? COL.greenHot : drift > 0.05 ? COL.amber : COL.white);
  row('BODIES', t < COMP ? (fuse > 0.5 ? '1  /  FUSING' : '2  /  IN PHASE') : drift > 0.15 ? '1  →  2' : '1  /  COMPLETE', 466, drift > 0.15 ? COL.amber : COL.white);
  // amplitude bar
  {
    const bx = xL, by = 486, w = xR - xL;
    line(ctx, bx, by, xR, by, COL.greenDeep, 0.95, 4.0);
    line(ctx, bx, by, bx + w * clamp(ampPct / 100), by, COL.greenHot, 0.95, 4.0, null, 'round');
    dot(ctx, bx + w * clamp(ampPct / 100), by, 3.2, COL.white, 0.95);
    for (let k = 0; k <= 6; k++) line(ctx, bx + k * w / 6, by + 6, bx + k * w / 6, by + 10, COL.whiteDim, 0.38, 1);
    mono(ctx, '00', bx, by + 22, { size: 8.2, color: COL.whiteDim, alpha: 0.55, tracking: 1.3 });
    mono(ctx, '100', xR, by + 22, { size: 8.2, color: COL.whiteDim, alpha: 0.55, align: 'right', tracking: 1.3 });
  }
  line(ctx, xL, 528, xR, 528, COL.greenDim, 0.5, 1);
  mono(ctx, t < B3 ? 'TWO BODIES  /  ONE SIGNAL' : t < COMP ? 'PHASE LOCK  /  Δφ → 0' : drift > 0.1 ? '1 BODY  /  SIGNAL LOST' : 'ONE VIBRATION  /  TWO BODIES', xL, 550, { size: 9.0, color: drift > 0.1 ? COL.amber : COL.amberHot, alpha: 0.86, tracking: 1.9, weight: 500 });
  mono(ctx, 'REV 11.0  ·  CORE 011', xL, 572, { size: 8.6, color: COL.whiteDim, alpha: 0.56, tracking: 1.7 });

  // ---- lyrics ----
  const opt = { x: 148, size: 80, maxW: 664, wordDur: 0.22, rise: 14, hi: COL.greenHot, keywordColor: COL.amberHot, rest: COL.white };
  const out1 = VIB - 0.02, out2 = COMP - 0.03;
  if (t < VIB + 0.16) {
    drawLyric(ctx, t, L58, { ...opt, y: 342, colors: { can: COL.amberHot }, out: out1, outDur: 0.12 });
    drawLyric(ctx, t, L59, { ...opt, y: 426, colors: { feel: COL.amberHot, your: COL.blueHot }, out: out1, outDur: 0.12 });
    mono(ctx, 'IF I CAN FEEL YOUR VIBRATIONS', 150, 486, { size: 9.2, color: COL.greenMid, alpha: 0.66 * smooth(clamp((t - T0 - 0.2) / 0.4)) * (1 - smooth(clamp((t - (VIB - 0.15)) / 0.15))), tracking: 2.2, weight: 500 });
  }
  if (t >= B3 - 0.02) {
    drawLyric(ctx, t, L61, { ...opt, y: 342, colors: { can: COL.amberHot }, out: out2, outDur: 0.12 });
    drawLyric(ctx, t, L62, { ...opt, y: 426, colors: { finally: COL.amberHot, be: COL.blueHot }, out: out2, outDur: 0.12 });
    mono(ctx, 'PHASE LOCK  /  THEN I CAN FINALLY BE', 150, 486, { size: 9.2, color: COL.amber, alpha: 0.66 * smooth(clamp((t - B3) / 0.4)) * (1 - smooth(clamp((t - (COMP - 0.15)) / 0.15))), tracking: 2.2, weight: 500 });
  }
  // COMPLETION caption under the band label
  if (t >= COMP) {
    const ca = smooth(clamp((t - COMP - 0.06) / 0.25));
    if (drift > 0.2) mono(ctx, 'COMPLETION: 099.4%  /  OFFSET +0.03', 150, 704, { size: 9.2, color: COL.amber, alpha: 0.7 * ca, tracking: 2.2, weight: 500 });
    else mono(ctx, 'COMPLETION: 100.0%  /  TWO BODIES, ONE VIBRATION', 150, 704, { size: 9.2, color: COL.greenHot, alpha: 0.74 * ca, tracking: 2.2, weight: 500 });
  }

  // ---- bands ----
  if (t < B3 + 0.24) bandV(ctx, t, { str: 'VIBRATIONS', start: VIB, out: B3 - 0.03, label: 'OUTPUT 11.1 / VIBRATIONS', index: 'PHASE LOCK  /  Δφ → 0.00°', accent: COL.amberHot, tracking: 6 });
  if (t >= COMP - 0.005) bandV(ctx, t, { str: 'COMPLETION', start: COMP, label: 'OUTPUT 11.2 / COMPLETION', index: t >= COMP + 0.46 ? 'COHERENCE 099.4%  /  OFFSET +0.03' : 'COHERENCE 100%  /  ONE VIBRATION', accent: COL.amberHot, tracking: 7, maxSize: 238, stagger: 0.005, dur: 0.12, rise: 16, fast: true });
}

/* ==================================================================== public */
export function drawVibration(ctx, t) {
  if (t < T0 || t >= T1) return;
  const S = vibState(t);
  const cam = camAt(t);
  base(ctx, t, { grid: 0.42, warm: 0.50 + 0.22 * S.fuse + 0.10 * S.hit });
  drawVib3D(ctx, cam, t, S);
  drawVib2D(ctx, t, S);
}

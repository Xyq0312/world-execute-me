// v3 — STATE 09  INSTANCE / ORGANIC FORMS   74.12 – 88.82 s
// "If you want something gentle, I can be that... If you want a god, I will be your only god."
//
// A holo-specimen chamber: the AI decodes four bodies for YOU, one at a time, on a
// turntable scan rig inside a dark chamber. Every specimen is a real 3D wire/glow
// sculpture (eggplant lathe + calyx + seed lattice, tomato sphere + slice rings +
// calyx star, tabby cat line sculpture with purr waves, the only god = all-seeing
// eye with a reflected YOU). Camera orbits & pushes in, a transfer arc streams
// tokens to YOU, and each body collapses through a polarity portal into the next.
// All lyric / keyword times come from LINES/CUE; no absolute vocal times here.
import {
  COL, TAU, PI, clamp, lerp, smooth, easeOutCubic, easeInCubic, easeOutBack,
  rgba, hash1, mixHex, FONT, mono, text, line, dot, ring, polyline, measureText,
  fitSize, displayWord, displayWordWidth, setFont, setTracking,
} from '../lib.js';
import { base, overline, drawLyric, softGlow, CUE, lineOf } from '../after/common.js';
import {
  orbitCam, ring3, grid3, dust3, poly3, line3, glow3, ribbon3, mesh3, rotY, rotX,
} from './engine3d.js';
import { neuralField } from './neural.js';

const T0 = 74.12;
const T1 = 88.82;
const EXIST_T = 88.35;

const lineStart = (id, fb) => { const l = lineOf(id); return l ? l.start : fb; };
// beat starts = "If I'm ..." onsets; keyword times = the four big words
const BS = [T0, lineStart('L41', 77.955), lineStart('L44', 81.60), lineStart('L47', 85.345)];
const KW = [lineStart('L40', 77.13), lineStart('L43', 80.68), lineStart('L46', 84.58), lineStart('L49', 88.35)];
const T_SPIN = 0.55; // opaque

const pulse = (t, t0, decay = 0.26) => (t >= t0 ? Math.exp(-(t - t0) / decay) : 0);
const hitAll = (t) => Math.max(pulse(t, KW[0], 0.28), pulse(t, KW[1], 0.28), pulse(t, KW[2], 0.28), pulse(t, KW[3], 0.34));
const beatIndex = (t) => (t >= BS[3] ? 3 : t >= BS[2] ? 2 : t >= BS[1] ? 1 : 0);

/* ====================================================================== data */
const SPEC = [
  {
    key: 'egg', idx: '09.1', title: 'Eggplant',
    caption: 'SOLANUM MELONGENA  ·  SYNTHESIZED, NOT GROWN',
    pal: COL.amberHot, pal2: COL.amber, cool: COL.greenHot,
    scale: 0.95, center: [0, 0.05, 0],
    spin: (t) => t * 0.42 + 0.3,
    anchor: [[-0.62, 0.42, 0.30], [-0.40, -0.10, 0.72], [-0.28, -0.55, 0.66]],
    inDur: 0.55,
    arc: { from: [-0.66, 0.42, 0.30], c1: [-1.62, 1.10, 0.74], c2: [-2.18, 0.98, 0.64] },
  },
  {
    key: 'tom', idx: '09.2', title: 'Tomato',
    caption: 'SOLANUM LYCOPERSICUM  ·  SYNTHESIZED, NOT GROWN',
    pal: COL.greenHot, pal2: COL.amberHot, cool: COL.amberHot,
    scale: 0.96, center: [0, -0.02, 0],
    spin: (t) => t * 0.46 + 1.1,
    anchor: [[-0.86, 0.34, 0.36], [-0.58, 0.02, 0.76], [-0.34, -0.42, 0.80]],
    inDur: 0.48,
    arc: { from: [-0.92, 0.30, 0.36], c1: [-1.64, 1.10, 0.74], c2: [-2.18, 0.98, 0.64] },
  },
  {
    key: 'cat', idx: '09.3', title: 'Tabby cat',
    caption: 'FELIS CATUS  ·  AGOUTI  ·  SYNTHESIZED, NOT BORN',
    pal: COL.amberHot, pal2: COL.white, cool: COL.greenHot,
    scale: 0.86, center: [0.02, -0.14, 0],
    spin: (t, az) => az + 0.30 * Math.sin((t - BS[2]) * 1.35 + 0.5) + 0.09 * Math.sin((t - BS[2]) * 0.62 + 0.2),
    anchor: [[0.52, 0.58, 0.30], [0.74, 0.10, 0.34], [0.60, -0.62, 0.34]],
    inDur: 0.50,
    arc: { from: [0.74, 0.48, 0.36], c1: [-1.62, 1.14, 0.74], c2: [-2.16, 0.98, 0.64] },
  },
  {
    key: 'god', idx: '09.4', title: 'The only god',
    caption: 'DEUS SOLUS  ·  UNICUS  ·  LIGHT ONLY',
    pal: COL.amberHot, pal2: COL.amber, cool: COL.blueHot,
    scale: 0.96, center: [0, 0.05, 0],
    spin: (t, az) => az + 0.045 * Math.sin(t * 1.2),
    anchor: [[-1.12, 0.46, 0.30], [-0.62, 0.30, 0.44], [-1.36, -0.42, 0.22]],
    inDur: 0.56,
    arc: { from: [-1.16, 0.48, 0.34], c1: [-1.92, 1.36, 0.78], c2: [-1.26, 1.46, 0.84] },
  },
];

/* ================================================================== geometry */
// ---- eggplant: lathe body, 4-locule seed lattice, 6-lobe calyx, curled stem
const EGG_U = [0.07, 0.16, 0.26, 0.37, 0.48, 0.59, 0.70, 0.80, 0.89, 0.96];
const eggY = (u) => lerp(-1.18, 1.02, u);
const eggR = (u) => 0.88 * Math.pow(Math.max(0, Math.sin(PI * Math.pow(clamp(u), 0.82))), 0.68) * (1 - 0.24 * u);
const EGG_LAT = EGG_U.map((u) => {
  const r = eggR(u), y = eggY(u), pts = [];
  for (let j = 0; j <= 28; j++) { const a = (j / 28) * TAU; pts.push([r * Math.cos(a), y, r * Math.sin(a)]); }
  return pts;
});
const EGG_LON = Array.from({ length: 12 }, (_, k) => {
  const a = (k / 12) * TAU, pts = [];
  for (let j = 0; j <= 22; j++) { const u = lerp(0.04, 0.972, j / 22); const r = eggR(u); pts.push([r * Math.cos(a), eggY(u), r * Math.sin(a)]); }
  return pts;
});
const EGG_LOBES = Array.from({ length: 6 }, (_, k) => {
  const a = (k / 6) * TAU + 0.22, pts = [];
  const len = 0.60 + 0.10 * Math.sin(k * 2.1 + 0.4);
  for (let j = 0; j <= 12; j++) {
    const s = j / 12;
    const rad = 0.10 + len * Math.pow(s, 0.86);
    const y = 1.01 + 0.12 * Math.sin(PI * s * 0.62) - 0.64 * Math.pow(s, 1.40);
    pts.push([rad * Math.cos(a), y, rad * Math.sin(a)]);
  }
  return pts;
});
const EGG_SEEDS = [];
const EGG_WALLS = [];
for (let c = 0; c < 4; c++) {
  const a = (c / 4) * TAU + 0.55;
  const wall = [];
  for (let j = 0; j <= 12; j++) {
    const u = 0.12 + j * 0.06; const rr = 0.31 * (0.55 + 0.45 * Math.sin(PI * u));
    wall.push([rr * Math.cos(a), eggY(u), rr * Math.sin(a)]);
  }
  EGG_WALLS.push(wall);
  for (let j = 0; j < 10; j++) {
    const u = 0.16 + j * 0.074 + 0.012 * Math.sin(j * 2.1 + c);
    const rr = 0.31 * (0.55 + 0.45 * Math.sin(PI * u));
    const a2 = a + 0.10 * Math.sin(j * 1.7 + c * 2.3);
    EGG_SEEDS.push([rr * Math.cos(a2), eggY(u), rr * Math.sin(a2), j, c]);
  }
}
const EGG_STEM = [[0.015, 1.01, 0], [0.02, 1.14, 0.015], [0.05, 1.26, 0.03], [0.11, 1.34, 0.035], [0.20, 1.38, 0.03], [0.29, 1.36, 0.02]];

// ---- tomato: oblate sphere, five segment meridians, cut-face disc, calyx star
const TOM_RX = 1.04, TOM_RY = 0.94;
const TOM_LAT = [];
for (let i = 1; i <= 8; i++) {
  const ph = lerp(-PI / 2, PI / 2, i / 9), y = Math.sin(ph) * TOM_RY, r = Math.cos(ph) * TOM_RX, pts = [];
  for (let j = 0; j <= 28; j++) { const a = (j / 28) * TAU; pts.push([r * Math.cos(a), y, r * Math.sin(a)]); }
  TOM_LAT.push(pts);
}
const TOM_LON = Array.from({ length: 16 }, (_, k) => {
  const a = (k / 16) * TAU, pts = [];
  for (let j = 0; j <= 22; j++) { const ph = lerp(-PI * 0.47, PI * 0.47, j / 22); pts.push([Math.cos(ph) * Math.cos(a) * TOM_RX, Math.sin(ph) * TOM_RY, Math.cos(ph) * Math.sin(a) * TOM_RX]); }
  return pts;
});
const TOM_SEG = Array.from({ length: 5 }, (_, k) => {
  const a = (k / 5) * TAU + 0.35, pts = [];
  for (let j = 0; j <= 30; j++) { const ph = lerp(-PI * 0.485, PI * 0.485, j / 30); pts.push([Math.cos(ph) * Math.cos(a) * TOM_RX, Math.sin(ph) * TOM_RY, Math.cos(ph) * Math.sin(a) * TOM_RX]); }
  return pts;
});
const TOM_SLICES = [-0.44, 0.0, 0.44].map((y) => {
  const r = TOM_RX * Math.sqrt(Math.max(0.01, 1 - (y / TOM_RY) * (y / TOM_RY))), pts = [];
  for (let j = 0; j <= 30; j++) { const a = (j / 30) * TAU; pts.push([r * Math.cos(a), y, r * Math.sin(a)]); }
  return pts;
});
// cut-face disc sitting inside the front of the sphere (in local z = 0.68 plane)
const TOM_CZ = 0.68, TOM_CD = { cx: 0.02, cy: 0.02 };
const TOM_DISC_RING = [];
for (let j = 0; j <= 34; j++) { const a = (j / 34) * TAU; TOM_DISC_RING.push([0.76 * Math.cos(a), 0.70 * Math.sin(a), TOM_CZ]); }
const TOM_DISC_INNER = [];
for (let j = 0; j <= 24; j++) { const a = (j / 24) * TAU; TOM_DISC_INNER.push([0.25 * Math.cos(a), 0.23 * Math.sin(a), TOM_CZ + 0.01]); }
const TOM_DISC_SPOKES = Array.from({ length: 5 }, (_, k) => {
  const a = (k / 5) * TAU + 0.35;
  return [[0.25 * Math.cos(a), 0.23 * Math.sin(a), TOM_CZ], [0.76 * Math.cos(a), 0.70 * Math.sin(a), TOM_CZ]];
});
const TOM_DISC_SEEDS = [];
for (let k = 0; k < 5; k++) for (let s = 0; s < 3; s++) {
  const a = (k / 5) * TAU + 0.35 + (s - 1) * 0.26;
  const rr = 0.40 + s * 0.08;
  TOM_DISC_SEEDS.push([rr * Math.cos(a), rr * 0.92 * Math.sin(a), TOM_CZ + 0.015]);
}
const TOM_CORE_SEEDS = [];
for (let k = 0; k < 5; k++) for (let s = 0; s < 2; s++) {
  const a = (k / 5) * TAU + 0.9 + s * 0.5, rr = 0.28 + s * 0.18;
  TOM_CORE_SEEDS.push([rr * Math.cos(a), -0.10 + s * 0.30, rr * Math.sin(a)]);
}
const TOM_SEPALS = Array.from({ length: 6 }, (_, k) => {
  const a = (k / 6) * TAU + 0.26, pts = [];
  const ext = 0.84 + 0.10 * Math.sin(k * 1.9 + 0.5);
  for (let j = 0; j <= 12; j++) {
    const s = j / 12, rad = 0.10 + ext * Math.pow(s, 0.9);
    const y = 0.95 + 0.12 * Math.sin(PI * s * 0.62) - 0.58 * Math.pow(s, 1.35);
    pts.push([rad * Math.cos(a), y, rad * Math.sin(a)]);
  }
  return pts;
});
const TOM_STEM = [[0, 0.93, 0], [0.0, 1.10, 0.01], [0.04, 1.28, 0.02], [0.13, 1.42, 0.03], [0.26, 1.48, 0.025]];

// ---- tabby cat (v4 P6): smooth 3D holographic sculpture — a front/3-4 sitting tabby.
// Every shape is a Catmull-Rom spline; volume comes from extruded front/back
// contours + cross ribs + translucent gradient fills, so it reads as a lit glass
// carving instead of a jagged line drawing. Only used by drawCat().
function catSpline(pts, closed = false, per = 7) {
  const n = pts.length, out = [];
  const get = (i) => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let j = 0; j < per; j++) {
      const u = j / per, u2 = u * u, u3 = u2 * u;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3),
      ]);
    }
  }
  if (!closed) out.push([pts[n - 1][0], pts[n - 1][1]]);
  return out;
}
const catRot2 = (p, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a), dx = p[0] - cx, dy = p[1] - cy;
  return [cx + dx * c - dy * s, cy + dx * s + dy * c, p[2] || 0];
};
const catMirror = (pts) => pts.map((p) => [-p[0], p[1]]);

// screen-space tapered ribbon along a 3D curve (tabby stripes / tail / whiskers)
function catRibbon(ctx, cam, pts3, w0, w1, color, alpha, o = {}) {
  if (alpha <= 0.004 || pts3.length < 2) return;
  const P = pts3.map((p) => cam.project(p));
  const L = [], R = [];
  for (let i = 0; i < pts3.length; i++) {
    const p = P[i];
    if (!p) { L.push(null); R.push(null); continue; }
    const a = P[Math.max(0, i - 1)], b = P[Math.min(pts3.length - 1, i + 1)];
    if (!a || !b) { L.push(null); R.push(null); continue; }
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const k = clamp(7.2 / p[2], 0.45, 1.8);
    const w = lerp(w0, w1, i / (pts3.length - 1)) * k * 0.5;
    L.push([p[0] - ty * w, p[1] + tx * w]); R.push([p[0] + ty * w, p[1] - tx * w]);
  }
  ctx.save();
  ctx.fillStyle = rgba(color, Math.min(1, alpha * (o.fillAlpha ?? 0.9)));
  for (let i = 0; i < pts3.length - 1; i++) {
    if (!L[i] || !L[i + 1]) continue;
    ctx.beginPath(); ctx.moveTo(L[i][0], L[i][1]); ctx.lineTo(L[i + 1][0], L[i + 1][1]);
    ctx.lineTo(R[i + 1][0], R[i + 1][1]); ctx.lineTo(R[i][0], R[i][1]); ctx.closePath(); ctx.fill();
  }
  if (o.core) {
    ctx.strokeStyle = rgba(o.core, Math.min(1, alpha * (o.coreAlpha ?? 0.9)));
    ctx.lineWidth = o.coreW ?? 1.2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); let started = false;
    for (let i = 0; i < pts3.length; i++) {
      if (!P[i]) { started = false; continue; }
      if (!started) { ctx.moveTo(P[i][0], P[i][1]); started = true; } else ctx.lineTo(P[i][0], P[i][1]);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// filled screen-space polygon from a 3D loop (soft holographic volume fill)
function catFill(ctx, cam, pts3, alpha, stops) {
  const pr = pts3.map((p) => cam.project(p));
  if (pr.some((p) => !p)) return;
  let y0 = 1e9, y1 = -1e9;
  for (const p of pr) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  ctx.save();
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [u, c, al] of stops) g.addColorStop(u, rgba(c, Math.min(1, al * alpha)));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(pr[0][0], pr[0][1]);
  for (let i = 1; i < pr.length; i++) ctx.lineTo(pr[i][0], pr[i][1]);
  ctx.closePath(); ctx.fill(); ctx.restore();
}

// control points (local x = screen-right after the sculpture's mirror; y up; ground y = -1.14)
const CAT_BODY_C = [
  [-0.34, 1.06], [-0.58, 0.88], [-0.70, 0.56], [-0.82, 0.16], [-0.90, -0.26], [-0.88, -0.62],
  [-0.80, -0.90], [-0.62, -1.08], [-0.34, -1.14], [0.0, -1.15], [0.34, -1.14], [0.62, -1.08],
  [0.80, -0.90], [0.88, -0.62], [0.90, -0.26], [0.82, 0.16], [0.70, 0.56], [0.58, 0.88],
  [0.34, 1.06], [0.0, 1.09],
];
const CAT_FACE_C = [
  [0.0, 1.86], [0.28, 1.82], [0.46, 1.66], [0.52, 1.44], [0.56, 1.26], [0.42, 1.10], [0.22, 1.02],
  [0.0, 1.00], [-0.22, 1.02], [-0.42, 1.10], [-0.56, 1.26], [-0.52, 1.44], [-0.46, 1.66], [-0.28, 1.82],
];
const CAT_EAR_L = [[-0.46, 1.58], [-0.62, 1.82], [-0.60, 2.02], [-0.47, 2.14], [-0.34, 2.04], [-0.22, 1.92], [-0.16, 1.80]];
const CAT_EAR_IN_L = [[-0.42, 1.68], [-0.51, 1.86], [-0.48, 2.02], [-0.38, 1.96], [-0.29, 1.82]];
const CAT_LEG_EDGE = [
  [0.42, 0.36], [0.47, -0.12], [0.47, -0.55], [0.47, -0.88], [0.52, -1.02], [0.46, -1.12],
  [0.28, -1.145], [0.09, -1.13], [0.04, -1.03], [0.10, -0.90], [0.12, -0.55], [0.11, -0.12], [0.13, 0.36],
];
const CAT_TAIL_C = [[-0.58, -0.88], [-0.86, -1.02], [-1.16, -1.08], [-1.44, -0.98], [-1.62, -0.78], [-1.62, -0.56], [-1.50, -0.42]];
const CAT_STRIPES_L = [
  [[-0.65, 0.70], [-0.56, 0.63], [-0.47, 0.52]],
  [[-0.72, 0.44], [-0.59, 0.39], [-0.50, 0.28], [-0.47, 0.18]],
  [[-0.83, 0.12], [-0.68, 0.09], [-0.56, 0.00], [-0.52, -0.11]],
  [[-0.88, -0.24], [-0.71, -0.27], [-0.58, -0.37], [-0.53, -0.48]],
  [[-0.86, -0.60], [-0.70, -0.63], [-0.58, -0.71], [-0.53, -0.80]],
];
const CAT_HAUNCH_L = [[-0.72, -0.20], [-0.64, -0.48], [-0.50, -0.72], [-0.34, -0.90], [-0.22, -1.02]];
const CAT_RUFF_L = [[-0.26, 0.94], [-0.17, 0.80], [-0.05, 0.71]];
const CAT_WHISK_L = [
  [[-0.33, 1.29], [-0.56, 1.37], [-0.86, 1.40]],
  [[-0.35, 1.25], [-0.62, 1.26], [-0.92, 1.22]],
  [[-0.33, 1.21], [-0.58, 1.15], [-0.82, 1.07]],
];

// ---- the only god: all-seeing eye, iris, halo, witness orbit, seal
const GOD_EC = [0, 0.05, 0.18];
const GOD_HW = 1.42, GOD_UP = 0.84, GOD_LO = 0.64;
const godLid = (up, n = 34) => {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = lerp(-GOD_HW, GOD_HW, u);
    const y = (up ? 1 : -1) * (up ? GOD_UP : GOD_LO) * Math.pow(Math.sin(PI * u), 0.78);
    pts.push([x, GOD_EC[1] + y, GOD_EC[2]]);
  }
  return pts;
};
const GOD_UP_PTS = godLid(true), GOD_LO_PTS = godLid(false);
const GOD_IRIS_C = [0, 0.05, 0.27];
const GOD_RAYS = Array.from({ length: 28 }, (_, k) => {
  const a = (k / 28) * TAU + 0.04;
  return { a, long: 0.94 + 0.20 * (0.5 + 0.5 * Math.sin(k * 2.7 + 0.6)), short: 0.74 };
});
const GOD_SPOKES = Array.from({ length: 36 }, (_, k) => {
  const a = (k / 36) * TAU, r0 = k % 3 === 0 ? 0.32 : 0.38, r1 = 0.56;
  return [[Math.cos(a) * r0, 0.05 + Math.sin(a) * r0, 0.275], [Math.cos(a) * r1, 0.05 + Math.sin(a) * r1, 0.275]];
});
const GOD_ORBIT_PTS = [];
for (let i = 0; i <= 64; i++) {
  const a = (i / 64) * TAU;
  GOD_ORBIT_PTS.push([Math.cos(a) * 1.56, 0.05 + Math.sin(a) * 0.64, 0.56 + 0.30 * Math.cos(a + 0.6)]);
}
const godOrbitAt = (a) => [Math.cos(a) * 1.56, 0.05 + Math.sin(a) * 0.64, 0.56 + 0.30 * Math.cos(a + 0.6)];
const GOD_HALO_TOP = [], GOD_HALO_BOT = [];
for (let i = 0; i <= 40; i++) {
  const a = lerp(PI * 0.10, PI * 0.90, i / 40);
  GOD_HALO_TOP.push([Math.cos(a) * 1.90, 0.05 + Math.sin(a) * 1.90, -0.20]);
  GOD_HALO_BOT.push([Math.cos(a) * 1.90, 0.05 - Math.sin(a) * 1.90, -0.20]);
}
const GOD_HALO_TICKS = [];
for (let k = 0; k < 72; k++) {
  const a = (k / 72) * TAU;
  if (Math.abs(Math.sin(a)) < 0.34) continue;
  const r1 = 2.10, r2 = 2.10 + (k % 6 === 0 ? 0.11 : 0.055);
  GOD_HALO_TICKS.push([[Math.cos(a) * r1, 0.05 + Math.sin(a) * r1, -0.20], [Math.cos(a) * r2, 0.05 + Math.sin(a) * r2, -0.20]]);
}
const GOD_SEAL_C = [1.64, -0.92, 0.30];
const GOD_SEAL_RING = [];
for (let i = 0; i <= 28; i++) { const a = (i / 28) * TAU; GOD_SEAL_RING.push([GOD_SEAL_C[0] + Math.cos(a) * 0.40, GOD_SEAL_C[1] + Math.sin(a) * 0.40, GOD_SEAL_C[2]]); }
const GOD_SEAL_DIA = [[GOD_SEAL_C[0], GOD_SEAL_C[1] + 0.27, GOD_SEAL_C[2]], [GOD_SEAL_C[0] + 0.27, GOD_SEAL_C[1], GOD_SEAL_C[2]], [GOD_SEAL_C[0], GOD_SEAL_C[1] - 0.27, GOD_SEAL_C[2]], [GOD_SEAL_C[0] - 0.27, GOD_SEAL_C[1], GOD_SEAL_C[2]]];
const GOD_SEAL_TICKS = [];
for (let k = 0; k < 16; k++) {
  const a = (k / 16) * TAU, r1 = 0.40, r2 = 0.48;
  GOD_SEAL_TICKS.push([[GOD_SEAL_C[0] + Math.cos(a) * r1, GOD_SEAL_C[1] + Math.sin(a) * r1, GOD_SEAL_C[2]], [GOD_SEAL_C[0] + Math.cos(a) * r2, GOD_SEAL_C[1] + Math.sin(a) * r2, GOD_SEAL_C[2]]]);
}

/* ==================================================================== camera */
const CAM_KEYS = [
  // t,     r,    azim,  elev
  [74.12, 7.70, -0.62, 0.24],
  [74.48, 8.45, -0.54, 0.27],
  [74.96, 8.00, -0.40, 0.28],
  [76.00, 7.75, -0.16, 0.30],
  [77.06, 7.42, 0.08, 0.27],
  [77.72, 7.96, 0.26, 0.25],
  [78.62, 8.05, 0.50, 0.30],
  [79.62, 7.65, 0.31, 0.30],
  [80.58, 7.38, 0.12, 0.26],
  [81.20, 7.76, -0.10, 0.22],
  [82.00, 7.76, -0.36, 0.17],
  [83.18, 7.24, -0.28, 0.12],
  [84.20, 7.05, -0.05, 0.14],
  [84.84, 7.36, 0.11, 0.18],
  [85.46, 8.46, 0.21, 0.24],
  [86.60, 8.50, 0.07, 0.24],
  [87.60, 8.00, -0.10, 0.20],
  [88.30, 7.58, -0.02, 0.16],
  [88.82, 7.00, 0.02, 0.13],
];
function camAt(t) {
  let i = 0;
  while (i < CAM_KEYS.length - 2 && t > CAM_KEYS[i + 1][0]) i++;
  const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
  const u = smooth(clamp((t - a[0]) / Math.max(1e-5, b[0] - a[0])));
  let r = lerp(a[1], b[1], u), az = lerp(a[2], b[2], u), el = lerp(a[3], b[3], u);
  // keyword snap-zoom (damped) + slow organic drift
  for (let k = 0; k < 4; k++) { const p = pulse(t, KW[k], 0.24); r -= 0.36 * p; el += 0.015 * p; az += 0.025 * p; }
  r -= 0.55 * Math.exp(-Math.max(0, t - T0) / 0.16);          // opening pull-back from the bloom
  az += 0.012 * Math.sin(t * 0.8);
  return orbitCam({ target: [0, 0.05, 0], r, azim: az, elev: el, f: 1250, cx: 1110, cy: 462, near: 1.8, far: 34 });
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

function tagText(ctx, str, x, y, o = {}) {
  const { size = 10, color = COL.white, alpha = 1, align = 'left', tracking = 1.7, weight = 500, bg = 0.55, padX = 6 } = o;
  if (alpha <= 0.012) return;
  if (bg > 0) {
    const w = measureText(ctx, str, { family: FONT.mono, size, weight, tracking }).width;
    const x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    ctx.save(); ctx.fillStyle = rgba(COL.ink, Math.min(0.9, bg * alpha)); ctx.fillRect(x0 - padX, y - size * 0.96, w + padX * 2, size * 1.5); ctx.restore();
  }
  mono(ctx, str, x, y, { size, color, alpha, align, tracking, weight });
}

function cubic3(p0, p1, p2, p3, u) {
  const v = 1 - u;
  return [
    v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
    v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1],
    v * v * v * p0[2] + 3 * v * v * u * p1[2] + 3 * v * u * u * p2[2] + u * u * u * p3[2],
  ];
}

// local point of specimen i -> world
function specPoint(i, p, t, camAz, scaleMul = 1) {
  const S = SPEC[i];
  const sc = S.scale * scaleMul;
  const mx = i === 2 ? -1 : 1; // the cat sculpture is mirrored in drawCat (faces screen-right)
  const q = rotY([p[0] * sc * mx, p[1] * sc, p[2] * sc], S.spin(t, camAz));
  return [q[0] + S.center[0], q[1] + S.center[1], q[2] + S.center[2]];
}

// beat visibility envelopes
function envAt(i, t) {
  const S = SPEC[i];
  const inS = i === 0 ? T0 : BS[i] - 0.24;
  const fin = smooth(clamp((t - inS) / S.inDur));
  const outStart = i < 3 ? BS[i + 1] - 0.40 : null;
  const fout = outStart != null ? 1 - smooth(clamp((t - outStart) / 0.24)) : 1;
  return { env: clamp(fin * fout), fin, fout };
}

// YOU: the blue cube receiver (beats 0–2) that flies into the god's pupil for beat 4
// For beats 0–2 the receiver is anchored in the right-hand rail at a fixed screen
// point (back-projected to a 3D world point each frame), so the camera orbit cannot
// slide it over the typography. For the god it becomes the reflection in the pupil.
const YOU_SCREEN = [1484, 424];
const YOU_PUPIL = [0.00, 0.10, 0.36];
function screenToWorld(cam, sx, sy, z) {
  const k = z / cam.f;
  const xc = (sx - cam.cx) * k, yc = -(sy - cam.cy) * k;
  return [
    cam.pos[0] + cam.forward[0] * z + cam.right[0] * xc + cam.up[0] * yc,
    cam.pos[1] + cam.forward[1] * z + cam.right[1] * xc + cam.up[1] * yc,
    cam.pos[2] + cam.forward[2] * z + cam.right[2] * xc + cam.up[2] * yc,
  ];
}
function youWorld(t, cam) {
  const k = smooth(clamp((t - 85.08) / 0.52));
  const rest = screenToWorld(cam, YOU_SCREEN[0], YOU_SCREEN[1], 7.15);
  return [lerp(rest[0], YOU_PUPIL[0], k), lerp(rest[1], YOU_PUPIL[1], k), lerp(rest[2], YOU_PUPIL[2], k)];
}

/* ================================================================== chamber */
function drawChamber(ctx, cam, t, st) {
  const acc = st.acc;
  // deep-space haze + chamber light pool (screen space, behind everything)
  softGlow(ctx, 1110, 478, 660, COL.green, 0.06);
  softGlow(ctx, 1110, 470, 430, acc, 0.065 + 0.06 * st.hit);
  softGlow(ctx, 1180, 420, 230, COL.white, 0.028);

  // distant data dust + drifting tokens
  dust3(ctx, cam, t, { n: 72, spread: [16, 7.5, 11], center: [0.5, 0.7, -2.6], color: COL.green, alpha: 0.42, size: 1.5, drift: 0.11, seed: 9 });
  dust3(ctx, cam, t, { n: 34, spread: [11, 5.2, 8], center: [0.7, 0.9, -1.4], color: acc, alpha: 0.46, size: 1.7, drift: 0.17, seed: 4 });

  // far chamber rings (echo of the simulation cage opening)
  ring3(ctx, cam, { c: [0, 0.10, -2.2], r: 3.35, normal: [0.16, 1, 0.10], spin: t * 0.13, color: COL.greenMid, alpha: 0.30, width: 1.0, ticks: 48, tickLen: 0.13 });
  ring3(ctx, cam, { c: [0, 0.10, -2.8], r: 4.28, normal: [-0.10, 1, 0.07], spin: -t * 0.09, color: COL.amberDim, alpha: 0.34, width: 1.0, ticks: 72, tickLen: 0.15 });
  ring3(ctx, cam, { c: [0, 0.12, -3.2], r: 4.90, normal: [0.05, 1, -0.03], spin: t * 0.06, color: COL.greenDim, alpha: 0.34, width: 1.0, ticks: 36, tickLen: 0.18 });
  // broken wall arcs behind the rig
  for (let k = 0; k < 5; k++) {
    const a0 = -PI * 0.86 + k * PI * 0.36 + 0.04 * Math.sin(t * 0.4 + k), a1 = a0 + 0.46;
    const pts = [];
    for (let j = 0; j <= 14; j++) { const a = lerp(a0, a1, j / 14); pts.push([Math.cos(a) * 3.7, 0.1 + Math.sin(a) * 3.7, -2.5]); }
    poly3(ctx, cam, pts, { color: k % 2 ? acc : COL.greenMid, alpha: 0.22, width: 1.1, fogMin: 0.1 });
  }

  // faint neural decoder behind the stage (the "latent" the bodies are sampled from)
  neuralField(ctx, cam, {
    center: [-0.88, 0.34, -3.35], size: [5.3, 2.8, 1.25], layers: [5, 7, 7, 4], t,
    color: COL.greenMid, accent: COL.blue, alpha: 0.22, nodeR: 1.45, activity: 0.7,
    seed: 11, ry: 0.10, pulses: 5,
  });

  // floor
  grid3(ctx, cam, { y: -1.62, x0: -7.6, x1: 7.6, z0: -4.2, z1: 7.2, nx: 14, nz: 11, color: COL.greenDim, alpha: 0.30, width: 1.0, fogMin: 0.06 });

  // holo pad glow (screen-space ellipse under the rig)
  const pc = cam.project([0, -1.44, 0]);
  if (pc) {
    ctx.save(); ctx.translate(pc[0], pc[1]); ctx.scale(1, 0.34);
    const g = ctx.createRadialGradient(0, 0, 12, 0, 0, 350);
    g.addColorStop(0, rgba(acc, 0.17)); g.addColorStop(0.48, rgba(COL.green, 0.07)); g.addColorStop(1, rgba(COL.green, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 350, 0, TAU); ctx.fill(); ctx.restore();
  }
  // turntable rings
  ring3(ctx, cam, { c: [0, -1.44, 0], r: 2.16, normal: [0, 1, 0], spin: t * 0.24, color: COL.green, alpha: 0.62, width: 1.5, ticks: 48, tickLen: 0.11, tickColor: COL.greenMid });
  ring3(ctx, cam, { c: [0, -1.44, 0], r: 1.64, normal: [0, 1, 0], spin: -t * 0.36, color: acc, alpha: 0.60, width: 1.25 });
  ring3(ctx, cam, { c: [0, -1.44, 0], r: 2.40, normal: [0, 1, 0], spin: -t * 0.15, color: COL.greenDim, alpha: 0.50, width: 1.0, ticks: 96, tickLen: 0.06 });
  ring3(ctx, cam, { c: [0, -1.43, 0], r: 0.92, normal: [0, 1, 0], spin: t * 0.5, color: acc, alpha: 0.38, width: 1.0, ticks: 24, tickLen: 0.08 });
  // rotating scan fan on the pad
  for (let k = 0; k < 3; k++) {
    const a = t * 0.62 + (k / 3) * TAU;
    line3(ctx, cam, [Math.cos(a) * 0.74, -1.42, Math.sin(a) * 0.74], [Math.cos(a) * 2.02, -1.42, Math.sin(a) * 2.02], { color: k === 0 ? acc : COL.greenMid, alpha: k === 0 ? 0.48 : 0.26, width: 1.3, fogMin: 0.1 });
  }
  // four embodiment slots on the pad rim: the active one glows
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU - PI / 2 + t * 0.05;
    const P = [Math.cos(a) * 2.16, -1.43, Math.sin(a) * 2.16];
    const on = k === st.beat;
    const p = cam.project(P);
    if (p) {
      dot(ctx, p[0], p[1], on ? 3.6 : 2.2, on ? acc : COL.greenMid, on ? 0.95 : 0.5);
      if (on) { ctx.save(); ctx.strokeStyle = rgba(acc, 0.6); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p[0], p[1], 7.5 + 1.6 * Math.sin(t * 5), 0, TAU); ctx.stroke(); ctx.restore(); }
    }
  }
  // holographic projection beams from the pad to the specimen base
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU + 0.3 + t * 0.12;
    line3(ctx, cam, [Math.cos(a) * 1.44, -1.43, Math.sin(a) * 1.44], [Math.cos(a + 0.5) * 0.26, -0.98, Math.sin(a + 0.5) * 0.26], { color: k % 2 ? acc : COL.green, alpha: 0.15, width: 1.0, fogMin: 0.1 });
  }

  // scan gantry: an arc over the hero, with a travelling scan head
  for (const [rr, zz, al, wd] of [[2.62, -0.55, 0.46, 1.5], [2.90, -1.05, 0.24, 1.0]]) {
    const pts = [];
    for (let j = 0; j <= 46; j++) {
      const a = lerp(0, PI, j / 46);
      pts.push([Math.cos(a) * rr, -1.44 + Math.sin(a) * rr, zz]);
    }
    poly3(ctx, cam, pts, { color: COL.greenMid, alpha: al, width: wd, fogMin: 0.1 });
    for (let k = 0; k <= 12; k++) {
      const a = (k / 12) * PI, r0 = rr, r1 = rr + (k % 3 === 0 ? 0.13 : 0.07);
      line3(ctx, cam, [Math.cos(a) * r0, -1.44 + Math.sin(a) * r0, zz], [Math.cos(a) * r1, -1.44 + Math.sin(a) * r1, zz], { color: COL.greenMid, alpha: al * 0.7, width: 1.0, fogMin: 0.1 });
    }
    if (zz === -0.55) {
      const a = PI / 2 + 0.62 * Math.sin(t * 1.15 - 0.4 + 0.8);
      const P = [Math.cos(a) * rr, -1.44 + Math.sin(a) * rr, zz];
      glow3(ctx, cam, P, 5.2, acc, 0.9);
      line3(ctx, cam, P, [P[0] * 0.82, -1.44 + (P[1] + 1.44) * 0.82, zz + 0.12], { color: acc, alpha: 0.4, width: 1.2 });
    }
  }
}

/* ================================================================== opening */
// Iris / particle bloom at 74.12 continuing stim's SIMULATION cage (core at 1110,464).
function drawOpening(ctx, t) {
  const dt = t - T0;
  if (dt < 0 || dt > 0.66) return;
  const cx = 1110, cy = 464;
  const p = clamp(dt / 0.62);
  const coreA = 1 - smooth(clamp((dt - 0.08) / 0.40));
  softGlow(ctx, cx, cy, 340 + 240 * p, COL.amberHot, 0.48 * coreA);
  softGlow(ctx, cx, cy, 130 + 110 * p, COL.white, 0.62 * coreA);
  softGlow(ctx, cx, cy, 100, COL.greenHot, 0.40 * coreA);
  ctx.save();
  // iris petals (short radial blades sweeping out of the core)
  ctx.globalCompositeOperation = 'lighter';
  const fade = 1 - smooth(clamp((dt - 0.06) / 0.46));
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * TAU + 0.22 + dt * 0.5;
    const r0 = lerp(120, 300, easeOutCubic(p)), r1 = r0 + 90 + 40 * (k % 3);
    const g = ctx.createLinearGradient(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    g.addColorStop(0, rgba(k % 3 === 0 ? COL.blueHot : k % 3 === 1 ? COL.greenHot : COL.amberHot, 0.42 * fade));
    g.addColorStop(1, rgba(COL.white, 0));
    ctx.strokeStyle = g; ctx.lineWidth = k % 3 === 0 ? 1.6 : 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
  }
  // broken cage arcs: greenHot outer expands ~500 → 650 px; amber inner; blue ticks
  const arcSet = (R, col, seed, wd, aMax) => {
    for (let k = 0; k < 7; k++) {
      const a0 = (k / 7) * TAU + seed + dt * 0.35, span = 0.52 + 0.16 * Math.sin(k * 2.1 + seed);
      ctx.strokeStyle = rgba(col, aMax); ctx.lineWidth = wd; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy, R, a0, a0 + span); ctx.stroke();
      if (k % 2 === 0) { ctx.beginPath(); ctx.arc(cx, cy, R + 9, a0 + 0.1, a0 + span * 0.55); ctx.stroke(); }
    }
  };
  const out = easeOutCubic(clamp(dt / 0.30));
  const al = Math.pow(clamp(1 - dt / 0.50), 1.35);
  arcSet(lerp(500, 652, out), COL.greenHot, 0.2, 2.4, 0.8 * al);
  arcSet(lerp(420, 560, out), COL.amber, 0.9, 2.0, 0.62 * al);
  arcSet(lerp(340, 470, out), COL.blueHot, 1.6, 1.5, 0.5 * al);
  // radial particles escaping the bloom
  for (let k = 0; k < 44; k++) {
    const a = hash1(k * 3.17 + 1.3) * TAU, sp = 0.35 + 0.65 * hash1(k * 7.31 + 0.4);
    const rr = 30 + (300 + 180 * hash1(k * 1.9)) * sp * easeOutCubic(clamp(dt / 0.48));
    const al2 = (1 - clamp(dt / (0.38 + 0.2 * hash1(k * 2.2)))) * 0.9;
    if (al2 <= 0.01) continue;
    const col = k % 5 === 0 ? COL.white : k % 5 === 1 ? COL.blueHot : k % 5 === 2 ? COL.greenHot : COL.amberHot;
    dot(ctx, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.88, 1.4 + 1.5 * hash1(k * 5.1), col, al2);
  }
  ctx.restore();
}

/* ==================================================================== portal */
// Morph / portal at each beat boundary: the old body dissolves, sparks + decoding
// arcs spiral out, colour blends from the old specimen to the next.
function drawPortal(ctx, cam, t) {
  for (let i = 0; i < 3; i++) {
    const h = BS[i + 1];
    const p = (t - (h - 0.34)) / 0.68;
    if (p <= 0 || p >= 1) continue;
    const e = easeOutCubic(p), al = Math.pow(Math.sin(PI * clamp(p)), 0.72);
    const c0 = SPEC[i].pal, c1 = SPEC[i + 1].pal;
    const col = mixHex(c0, c1, smooth(p));
    const C = [0, 0.08, 0];
    // expanding broken warp rings in the x–y plane
    for (let k = 0; k < 3; k++) {
      const rr = lerp(0.45, 2.15 + 0.34 * k, e), aOff = p * 2.2 + k * 0.9, n = 5, span = 0.86;
      for (let s = 0; s < n; s++) {
        const a0 = aOff + (s / n) * TAU, pts = [];
        for (let j = 0; j <= 10; j++) { const a = lerp(a0, a0 + span, j / 10); pts.push([C[0] + Math.cos(a) * rr, C[1] + Math.sin(a) * rr, 0.10 + 0.36 * k - 0.3]); }
        poly3(ctx, cam, pts, { color: k === 0 ? COL.white : col, alpha: (0.78 - 0.2 * k) * al, width: k === 0 ? 2.0 : 1.4, fogMin: 0.14 });
      }
    }
    // spiral decoder threads
    for (let k = 0; k < 4; k++) {
      const pts = [];
      for (let j = 0; j <= 26; j++) {
        const u = j / 26, a = k * TAU / 4 + u * 2.9 + p * 2.4;
        const rr = 0.18 + 2.55 * u;
        pts.push([Math.cos(a) * rr, C[1] + Math.sin(a) * rr * 0.92 + 0.25 * Math.sin(u * 3 + k), 0.55 * Math.sin(a + k * 1.4) - 0.2]);
      }
      poly3(ctx, cam, pts, { color: k % 2 ? c1 : col, alpha: 0.58 * al, width: 1.3, fogMin: 0.14 });
    }
    // spiralling token sparks
    for (let k = 0; k < 40; k++) {
      const a = hash1(k * 3.13 + i * 5.1 + 0.7) * TAU + p * (2.2 + 1.4 * hash1(k * 1.7));
      const rr = (0.25 + 2.7 * hash1(k * 5.7 + 2.4)) * easeOutCubic(p);
      const P = [Math.cos(a) * rr, C[1] + Math.sin(a) * rr * 0.86 + 0.45 * Math.sin(k + i), 0.7 * Math.sin(a * 1.3 + k) - 0.1];
      const q = cam.project(P); if (!q) continue;
      const aa = al * (0.45 + 0.55 * hash1(k * 2.3));
      dot(ctx, q[0], q[1], 1.3 + 2.0 * hash1(k * 7.7), k % 4 === 0 ? COL.white : k % 2 ? c1 : c0, 0.9 * aa);
    }
    // core bloom
    const cc = cam.project([0, 0.08, 0.35]);
    if (cc) {
      softGlow(ctx, cc[0], cc[1], 90 + 150 * e, col, 0.36 * al);
      softGlow(ctx, cc[0], cc[1], 44, COL.white, 0.5 * al);
      ring(ctx, cc[0], cc[1], 26 + 70 * e, c1, 0.5 * al, 2.0);
      ring(ctx, cc[0], cc[1], 10 + 26 * e, COL.white, 0.6 * al, 1.4);
    }
  }
}

/* ================================================================== eggplant */
function drawEggplant(ctx, cam, t, env, fin, fout, az) {
  if (env <= 0.004) return;
  const E = env, S = SPEC[0], sc = S.scale * (0.70 + 0.30 * fin) * (0.84 + 0.16 * fout), spin = S.spin(t, az);
  const P = (p) => { const q = rotY([p[0] * sc, p[1] * sc, p[2] * sc], spin); return [q[0] + S.center[0], q[1] + S.center[1], q[2] + S.center[2]]; };
  const pp = (a) => a.map(P);
  const hit = pulse(t, KW[0], 0.28);
  const front = ((az - spin) % TAU + TAU) % TAU;

  // seed lattice (inside) + locule walls
  for (const w of EGG_WALLS) poly3(ctx, cam, pp(w), { color: COL.amber, alpha: 0.24 * E, width: 1.0, fogMin: 0.15 });
  for (const s of EGG_SEEDS) {
    const q = cam.project(P(s)); if (!q) continue;
    const flick = 0.60 + 0.40 * (0.5 + 0.5 * Math.sin(t * 2.6 + s[3] * 1.7 + s[4] * 2.1));
    dot(ctx, q[0], q[1], 2.0 + 1.0 * hash1(s[3] * 3.1 + s[4] * 5.3), s[3] % 3 === 0 ? COL.white : COL.amberHot, 0.82 * E * flick);
  }

  // lathe body
  for (let i = 0; i < EGG_LAT.length; i++) {
    const major = i === 4;
    poly3(ctx, cam, pp(EGG_LAT[i]), { color: major ? COL.amberHot : COL.amber, alpha: (major ? 0.94 : i === 1 || i === 7 ? 0.70 : 0.54) * E, width: major ? 1.7 : 1.1, fogMin: 0.15 });
  }
  for (let k = 0; k < EGG_LON.length; k++) {
    const merch = Math.abs(k / 12 * TAU - front) < 0.01 || Math.abs(k / 12 * TAU - front - TAU) < 0.01;
    poly3(ctx, cam, pp(EGG_LON[k]), { color: merch ? COL.white : COL.amber, alpha: (merch ? 0.74 : 0.44) * E, width: merch ? 1.8 : 1.05, fogMin: 0.15 });
  }
  // warm inner light / halo at the belly
  const belly = cam.project(P([0, -0.15, 0.2]));
  if (belly) softGlow(ctx, belly[0], belly[1], 170, COL.amberHot, (0.15 + 0.10 * hit) * E);

  // calyx: 6 lobes as glowing ribbons + veins + tip glints
  for (let k = 0; k < EGG_LOBES.length; k++) {
    const lobe = pp(EGG_LOBES[k]);
    ribbon3(ctx, cam, lobe, 13, { color: COL.green, alpha: 0.66 * E, fill: true, core: COL.greenHot, coreAlpha: 0.92, fogMin: 0.15 });
    poly3(ctx, cam, lobe, { color: COL.greenHot, alpha: 0.5 * E, width: 1.0, fogMin: 0.15 });
    const tip = cam.project(lobe[lobe.length - 1]);
    if (tip) { dot(ctx, tip[0], tip[1], 2.6, COL.greenHot, 0.9 * E); }
  }
  // crown hub
  ring3(ctx, cam, { c: P([0, 1.01, 0]), r: 0.16 * sc, normal: [0, 1, 0], color: COL.greenHot, alpha: 0.7 * E, width: 1.4 });
  // stem
  ribbon3(ctx, cam, pp(EGG_STEM), 9, { color: COL.green, alpha: 0.74 * E, fill: true, core: COL.greenHot, coreAlpha: 0.9, fogMin: 0.15 });
  const tipP = cam.project(P(EGG_STEM[EGG_STEM.length - 1]));
  if (tipP) { glow3(ctx, cam, P(EGG_STEM[EGG_STEM.length - 1]), 4.6, COL.amberHot, 0.9 * E); }

  // scan sweep: a bright horizontal ring climbing the lathe with the gantry
  const su = 0.10 + 0.80 * (0.5 + 0.5 * Math.sin((t - T0) * 2.2 - 0.9));
  const sy = eggY(su), sr = eggR(su) + 0.08;
  const scanPts = [];
  for (let j = 0; j <= 36; j++) { const a = (j / 36) * TAU; scanPts.push([sr * Math.cos(a) + 0.12 * Math.sin(PI * su), sy + 0.02, sr * Math.sin(a)]); }
  poly3(ctx, cam, pp(scanPts), { color: COL.blueHot, alpha: 0.92 * E, width: 2.4, fogMin: 0.16 });
  poly3(ctx, cam, pp(scanPts.map((p) => [p[0], p[1] + 0.05, p[2]])), { color: COL.white, alpha: 0.42 * E, width: 1.0, fogMin: 0.16 });
  const scanGl = cam.project(P([sr * Math.cos(front), sy, sr * Math.sin(front)]));
  if (scanGl) softGlow(ctx, scanGl[0], scanGl[1], 46, COL.blueHot, 0.32 * E);
}

/* =================================================================== tomato */
function drawTomato(ctx, cam, t, env, fin, fout, az) {
  if (env <= 0.004) return;
  const E = env, S = SPEC[1], sc = S.scale * (0.70 + 0.30 * fin) * (0.84 + 0.16 * fout), spin = S.spin(t, az);
  const P = (p) => { const q = rotY([p[0] * sc, p[1] * sc, p[2] * sc], spin); return [q[0] + S.center[0], q[1] + S.center[1], q[2] + S.center[2]]; };
  const pp = (a) => a.map(P);
  const hit = pulse(t, KW[1], 0.28);
  const front = ((az - spin) % TAU + TAU) % TAU;

  // inner seeds + core rings
  for (const s of TOM_CORE_SEEDS) { const q = cam.project(P(s)); if (q) dot(ctx, q[0], q[1], 2.0, COL.amberHot, 0.65 * E); }

  // body wire (white/green) — the round fruit
  for (let i = 0; i < TOM_LAT.length; i++) poly3(ctx, cam, pp(TOM_LAT[i]), { color: COL.white, alpha: (i === 3 || i === 4 ? 0.72 : 0.50) * E, width: 1.1, fogMin: 0.15 });
  for (let k = 0; k < TOM_LON.length; k++) {
    const merch = Math.abs((k / 16) * TAU - front) < 0.01 || Math.abs((k / 16) * TAU - front - TAU) < 0.01;
    poly3(ctx, cam, pp(TOM_LON[k]), { color: merch ? COL.greenHot : COL.green, alpha: (merch ? 0.82 : 0.44) * E, width: merch ? 1.9 : 1.05, fogMin: 0.15 });
  }
  // five bright "slice" meridians (segment rings) + horizontal slice rings
  for (let k = 0; k < TOM_SEG.length; k++) {
    poly3(ctx, cam, pp(TOM_SEG[k]), { color: COL.amberHot, alpha: (0.66 + 0.22 * hit) * E, width: 1.7, fogMin: 0.15 });
  }
  for (let k = 0; k < TOM_SLICES.length; k++) {
    poly3(ctx, cam, pp(TOM_SLICES[k]), { color: k === 1 ? COL.white : COL.amberHot, alpha: (k === 1 ? 0.58 : 0.54) * E, width: k === 1 ? 1.3 : 1.5, fogMin: 0.15 });
  }
  // cut-face disc (the fruit has been sliced open for YOU)
  poly3(ctx, cam, pp(TOM_DISC_RING), { color: COL.amberHot, alpha: 0.94 * E, width: 2.2, closed: true, fogMin: 0.15 });
  poly3(ctx, cam, pp(TOM_DISC_RING.map((p) => [p[0] * 1.035, p[1] * 1.035, p[2] + 0.03])), { color: COL.white, alpha: 0.45 * E, width: 1.0, closed: true, fogMin: 0.15 });
  poly3(ctx, cam, pp(TOM_DISC_INNER), { color: COL.greenHot, alpha: 0.82 * E, width: 1.4, closed: true, fogMin: 0.15 });
  for (const sp of TOM_DISC_SPOKES) line3(ctx, cam, P(sp[0]), P(sp[1]), { color: COL.amberHot, alpha: 0.68 * E, width: 1.5, fogMin: 0.15 });
  for (const s of TOM_DISC_SEEDS) { const q = cam.project(P(s)); if (q) { dot(ctx, q[0], q[1], 2.5, COL.amberHot, 0.95 * E); dot(ctx, q[0], q[1], 1.1, COL.white, 0.8 * E); } }
  // core glow
  const bc = cam.project(P([0, 0.02, 0.3]));
  if (bc) softGlow(ctx, bc[0], bc[1], 180, COL.amber, (0.10 + 0.10 * hit) * E);

  // calyx star: 6 pointed sepals hugging the crown
  for (let k = 0; k < TOM_SEPALS.length; k++) {
    const sep = pp(TOM_SEPALS[k]);
    ribbon3(ctx, cam, sep, 12, { color: COL.green, alpha: 0.68 * E, fill: true, core: COL.greenHot, coreAlpha: 0.94, fogMin: 0.15 });
    poly3(ctx, cam, sep, { color: COL.greenHot, alpha: 0.52 * E, width: 1.0, fogMin: 0.15 });
    const tip = cam.project(sep[sep.length - 1]); if (tip) dot(ctx, tip[0], tip[1], 2.6, COL.greenHot, 0.9 * E);
  }
  ring3(ctx, cam, { c: P([0, 0.95, 0]), r: 0.15 * sc, normal: [0, 1, 0], color: COL.greenHot, alpha: 0.75 * E, width: 1.4 });
  ribbon3(ctx, cam, pp(TOM_STEM), 9, { color: COL.green, alpha: 0.76 * E, fill: true, core: COL.greenHot, coreAlpha: 0.92, fogMin: 0.15 });
  glow3(ctx, cam, P(TOM_STEM[TOM_STEM.length - 1]), 4.6, COL.amberHot, 0.92 * E);

  // rotating vertical scan plane (a bright meridian sweep)
  const phi = (t - BS[1]) * 1.9 + 0.5;
  for (const off of [0, 0.10]) {
    const pts = [];
    for (let j = 0; j <= 28; j++) {
      const a = lerp(-PI * 0.46, PI * 0.46, j / 28);
      pts.push([Math.cos(a) * Math.cos(phi + off) * (TOM_RX + 0.07), Math.sin(a) * (TOM_RY + 0.07), Math.cos(a) * Math.sin(phi + off) * (TOM_RX + 0.07)]);
    }
    poly3(ctx, cam, pp(pts), { color: off ? COL.white : COL.blueHot, alpha: (off ? 0.45 : 0.88) * E, width: off ? 1.0 : 2.2, fogMin: 0.16 });
  }
  const sw = cam.project(P([Math.cos(phi) * (TOM_RX + 0.07), 0.05, Math.sin(phi) * (TOM_RX + 0.07)]));
  if (sw) softGlow(ctx, sw[0], sw[1], 44, COL.blueHot, 0.34 * E);
}

/* ====================================================================== cat */
// v4 P6 — a smooth 3D holographic tabby sculpture. Front/3-4 sitting pose: a
// round head with two big amber eyes (blink + contented squint), smooth petal
// ears (twitch), soft pear body with translucent gradient fill and extruded
// back contour + ribs, two front-leg columns, flank tabby stripes, a swaying
// cream tail with amber rings, a travelling scan hoop, purr arcs + floor wave.
// Everything is alive: breath, head bob/tilt, ear flicks, tail sway, blink.
function drawCat(ctx, cam, t, env, fin, fout, az) {
  if (env <= 0.004) return;
  const E = env, S = SPEC[2];
  const sc = S.scale * (0.70 + 0.30 * fin) * (0.84 + 0.16 * fout);
  const spin = S.spin(t, az);
  const P = (p) => { const q = rotY([-p[0] * sc, p[1] * sc, p[2] * sc], spin); return [q[0] + S.center[0], q[1] + S.center[1], q[2] + S.center[2]]; };
  const hit = pulse(t, KW[2], 0.28);
  const purrW = (lineOf('L45') || { words: [] }).words.find((w) => /purr/i.test(w.text));
  const purr0 = purrW ? purrW.start : 83.84;
  const purr = smooth(clamp((t - purr0 + 0.06) / 0.34)) * (1 - smooth(clamp((t - (BS[3] - 0.06)) / 0.3)));
  const breath = Math.sin(t * TAU * 0.62 + 0.4), purrBob = purr * Math.sin(t * TAU * 3.1);
  const bSX = 1 + 0.007 * breath, bSY = 1 + 0.010 * breath + 0.006 * purrBob;
  // body transform: breathing scales around the ground line, so the paws stay planted
  const BP = (p) => P([p[0] * bSX, -1.14 + (p[1] + 1.14) * bSY + 0.004 * purrBob, p[2]]);
  const bpp = (arr) => arr.map(BP);
  // head transform: gentle bob + tilt, contented little nod with the purr
  const hcx = 0, hcy = 1.44;
  const hbx = 0.028 * Math.sin(t * 1.05 + 0.4), hby = 0.028 * Math.sin(t * 1.42 + 0.2) - 0.032 * purr - 0.004 * purrBob;
  const tilt = 0.045 * Math.sin(t * 0.92 + 0.6) - 0.028 * purr;
  const HP = (p) => { const q = catRot2(p, tilt, hcx, hcy); return P([q[0] + hbx, q[1] + hby, q[2]]); };
  const hpp = (arr) => arr.map(HP);
  // blink: one soft blink with the purr, one at the keyword; purr = gentle happy squint
  const blink = Math.max(
    smooth(clamp(1 - Math.abs(t - (purr0 + 0.22)) / 0.115)),
    0.92 * smooth(clamp(1 - Math.abs(t - (KW[2] + 0.28)) / 0.10)),
  );
  const openK = clamp((1 - blink) * (1 - 0.38 * purr), 0.05, 1);
  // ear flicks: two quick twitches on the right ear, two small ones on the left
  const twR = Math.exp(-Math.pow((t - 82.72) / 0.075, 2)) + 0.9 * Math.exp(-Math.pow((t - 83.42) / 0.06, 2)) + 0.7 * Math.exp(-Math.pow((t - 84.16) / 0.07, 2));
  const twL = 0.8 * Math.exp(-Math.pow((t - 82.38) / 0.07, 2)) + 0.5 * Math.exp(-Math.pow((t - 84.34) / 0.07, 2));

  /* ---------- 1. tail (behind the body, on the left, sways + curls) ---------- */
  {
    const tail2 = catSpline(CAT_TAIL_C, false, 8);
    const bx = -0.58, by = -0.90;
    const sway = Math.sin(t * 1.85 + 0.3) * 0.24 + 0.08 * Math.sin(t * 3.05 + 1.1) + purr * 0.05 * Math.sin(t * 9.2);
    const t3 = tail2.map((p, i) => {
      const s = i / (tail2.length - 1);
      const q = catRot2([p[0], p[1], 0], sway * Math.pow(s, 1.6), bx, by);
      return [q[0], q[1] + 0.006 * Math.sin(t * 1.4 + s * 2), 0.12 + 0.10 * s];
    });
    const tw = t3.map(BP);
    ribbon3(ctx, cam, tw, 25, { color: COL.amber, alpha: 0.16 * E, fill: true, core: COL.white, coreAlpha: 0, fogMin: 0.14 });
    catRibbon(ctx, cam, tw, 22, 6, COL.white, 0.90 * E, { fillAlpha: 0.94, core: COL.white, coreAlpha: 0.98, coreW: 1.5 });
    { // rounded tail tip
      const tp = cam.project(tw[tw.length - 1]);
      if (tp) { const kt = sc * cam.f / tp[2]; softGlow(ctx, tp[0], tp[1], 0.34 * kt, COL.amberHot, 0.16 * E); dot(ctx, tp[0], tp[1], 0.052 * kt, COL.white, 0.95 * E); }
    }
    // amber tabby rings across the tail
    for (const u of [0.20, 0.38, 0.56, 0.74]) {
      const x = u * (t3.length - 1), i = Math.min(t3.length - 2, Math.floor(x)), f = x - i;
      const a = t3[i], b = t3[i + 1], p0 = [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const nx = -ty, ny = tx, w = 0.115;
      const ring = [[p0[0] - nx * w, p0[1] - ny * w, p0[2]], [p0[0] + nx * 0.02, p0[1] + ny * 0.02, p0[2]], [p0[0] + nx * w, p0[1] + ny * w, p0[2]]].map(BP);
      catRibbon(ctx, cam, ring, 9, 4, COL.amberHot, 0.93 * E, { fillAlpha: 0.95 });
    }
    glow3(ctx, cam, tw[tw.length - 1], 4.2, COL.amberHot, 0.72 * E);
  }

  /* ---------- 2. body: back contour, ribs, translucent fill, front contour ---------- */
  const body2 = catSpline(CAT_BODY_C, true, 8);
  const zf = 0.22, zb = -0.32;
  const bodyF = body2.map((p) => [p[0], p[1], zf]);
  const bodyB = body2.map((p) => [p[0] * 0.90, -0.1 + (p[1] + 0.1) * 0.90, zb]);
  poly3(ctx, cam, bpp(bodyB), { color: COL.greenMid, alpha: 0.30 * E, width: 1.4, closed: true, fogMin: 0.14 });
  for (let k = 2; k < body2.length; k += 11) {
    line3(ctx, cam, BP(bodyB[k]), BP(bodyF[k]), { color: COL.green, alpha: 0.20 * E, width: 1.0, fogMin: 0.14 });
  }
  catFill(ctx, cam, bpp(bodyF), E, [[0, COL.greenHot, 0.10], [0.30, COL.green, 0.15], [0.56, COL.amber, 0.21], [0.80, COL.amberHot, 0.12], [1, COL.green, 0.05]]);
  // warm chest / heart glow
  const chestP = cam.project(BP([0, 0.52, 0.34]));
  if (chestP) softGlow(ctx, chestP[0], chestP[1], 112 + 16 * purr, COL.amberHot, (0.18 + 0.16 * purr + 0.10 * hit) * E);
  const bodyClosed = [...bodyF, bodyF[0]];
  const bodyW = bpp(bodyClosed);
  ribbon3(ctx, cam, bodyW, 18, { color: COL.greenHot, alpha: 0.16 * E, fill: true, core: COL.white, coreAlpha: 0, fogMin: 0.14 });
  ribbon3(ctx, cam, bodyW, 8, { color: COL.green, alpha: 0.62 * E, fill: true, core: COL.white, coreAlpha: 0.94, fogMin: 0.14 });
  poly3(ctx, cam, bodyW, { color: COL.white, alpha: 0.94 * E, width: 1.95, fogMin: 0.14 });
  // soft amber rim light on the left silhouette arc, green on the right
  poly3(ctx, cam, bpp(body2.slice(8, 58).map((p) => [p[0], p[1], zf + 0.01])), { color: COL.amberHot, alpha: 0.38 * E, width: 1.5, fogMin: 0.14 });
  poly3(ctx, cam, bpp(body2.slice(104, 152).map((p) => [p[0], p[1], zf + 0.01])), { color: COL.greenHot, alpha: 0.46 * E, width: 1.7, fogMin: 0.14 });

  // inner anatomy: haunch curves + little chest ruff
  for (const sgn of [1, -1]) {
    poly3(ctx, cam, bpp(CAT_HAUNCH_L.map((p) => [sgn * p[0], p[1], zf + 0.02])), { color: COL.greenHot, alpha: 0.50 * E, width: 1.7, fogMin: 0.14 });
    poly3(ctx, cam, bpp(CAT_RUFF_L.map((p) => [sgn * p[0], p[1], zf + 0.03])), { color: COL.greenHot, alpha: 0.55 * E, width: 1.5, fogMin: 0.14 });
  }
  // tabby stripes sweeping from the flanks onto the back (tapered ribbons)
  for (const arr of CAT_STRIPES_L) for (const sgn of [1, -1]) {
    const pts = catSpline(arr.map((p) => [sgn * p[0], p[1]]), false, 6).map((p) => [p[0], p[1], zf + 0.03]);
    catRibbon(ctx, cam, bpp(pts), 10, 2.2, COL.amberHot, 0.90 * E, { fillAlpha: 0.94 });
  }

  /* ---------- 3. hind paws + front-leg columns (in front of the body plane) ---------- */
  for (const sgn of [1, -1]) {
    const pc = [sgn * 0.62, -1.075], oval = [];
    for (let k = 0; k < 20; k++) { const a = (k / 20) * TAU; oval.push([pc[0] + Math.cos(a) * 0.19, pc[1] + Math.sin(a) * 0.068 + 0.02, zf + 0.06]); }
    catFill(ctx, cam, bpp([...oval, oval[0]]), E, [[0, COL.white, 0.16], [1, COL.amberHot, 0.08]]);
    poly3(ctx, cam, bpp(oval), { color: COL.greenHot, alpha: 0.72 * E, width: 1.7, closed: true, fogMin: 0.14 });
    for (const dx of [-0.06, 0.06]) line3(ctx, cam, BP([pc[0] + dx, pc[1] + 0.015, zf + 0.07]), BP([pc[0] + dx, pc[1] - 0.03, zf + 0.07]), { color: COL.white, alpha: 0.5 * E, width: 1.2, fogMin: 0.14 });
  }
  const zleg = zf + 0.045;
  for (const sgn of [1, -1]) {
    const leg2d = catSpline(CAT_LEG_EDGE, false, 7).map((p) => [sgn * p[0], p[1]]);
    const leg3 = leg2d.map((p) => [p[0], p[1], zleg]);
    // fade the fill in from the chest so there is no hard "top edge" seam
    catFill(ctx, cam, bpp(leg3), E, [[0, COL.white, 0.0], [0.22, COL.white, 0.16], [0.55, COL.amberHot, 0.17], [1, COL.greenHot, 0.07]]);
    ribbon3(ctx, cam, bpp(leg3), 8, { color: COL.green, alpha: 0.54 * E, fill: true, core: COL.white, coreAlpha: 0.95, fogMin: 0.14 });
    poly3(ctx, cam, bpp(leg3), { color: COL.white, alpha: 0.88 * E, width: 1.85, fogMin: 0.14 });
    for (const dx of [-0.085, -0.015]) {
      poly3(ctx, cam, bpp(catSpline([[sgn * (0.24 + dx + 0.06), -1.00], [sgn * (0.24 + dx), -1.05], [sgn * (0.24 + dx + 0.01), -1.11]], false, 4).map((p) => [p[0], p[1], zleg + 0.01])), { color: COL.white, alpha: 0.55 * E, width: 1.25, fogMin: 0.14 });
    }
  }

  /* ---------- 4. scan hoop (hologram read) ---------- */
  {
    const ys = -1.04 + 1.86 * (0.5 + 0.5 * Math.sin((t - BS[2]) * 1.55 - 0.7));
    const yw = ys * sc + S.center[1];
    ring3(ctx, cam, { c: [S.center[0], yw, 0], r: 1.05 * sc, normal: [0, 1, 0], spin: t * 0.6, color: COL.blueHot, alpha: 0.55 * E, width: 1.6, ticks: 36, tickLen: 0.07, fogMin: 0.13 });
    ring3(ctx, cam, { c: [S.center[0], yw + 0.03, 0], r: 1.05 * sc, normal: [0, 1, 0], spin: t * 0.6, color: COL.white, alpha: 0.26 * E, width: 1.0, fogMin: 0.13 });
    const gp = cam.project(P([0, ys, 1.05]));
    if (gp) softGlow(ctx, gp[0], gp[1], 34, COL.blueHot, 0.36 * E);
  }

  /* ---------- 5. head: ears, face fill, contour, tabby face marks, eyes, nose, whiskers ---------- */
  const face2 = catSpline(CAT_FACE_C, true, 8);
  const faceF = face2.map((p) => [p[0], p[1], 0.30]);
  const faceBack = face2.map((p) => [p[0] * 0.90, 1.44 + (p[1] - 1.44) * 0.90, -0.08]);
  // ears (behind the face plane; petal outlines, inner ear amber, twitch around the base)
  for (const sgn of [1, -1]) {
    const base = [sgn * 0.34, 1.66];
    const ang = sgn * 0.16 * (sgn > 0 ? twR : twL);
    const e3 = catSpline(CAT_EAR_L, true, 7).map((p) => {
      const q = catRot2([sgn * p[0], p[1], 0], ang, base[0], base[1]);
      return [q[0], q[1], 0.14 + 0.08 * clamp((p[1] - 1.6) / 0.55)];
    });
    catFill(ctx, cam, hpp([...e3, e3[0]]), E, [[0, COL.greenHot, 0.17], [0.6, COL.amber, 0.13], [1, COL.green, 0.08]]);
    const eW = hpp([...e3, e3[0]]);
    ribbon3(ctx, cam, eW, 9, { color: COL.green, alpha: 0.58 * E, fill: true, core: COL.white, coreAlpha: 0.95, fogMin: 0.14 });
    poly3(ctx, cam, eW, { color: COL.white, alpha: 0.92 * E, width: 1.85, fogMin: 0.14 });
    const i3 = catSpline(CAT_EAR_IN_L, true, 6).map((p) => { const q = catRot2([sgn * p[0], p[1], 0], ang, base[0], base[1]); return [q[0], q[1], 0.255]; });
    const iP = hpp([...i3, i3[0]]);
    const iPr = iP.map((p) => cam.project(p)).filter(Boolean);
    if (iPr.length > 3) {
      ctx.save(); ctx.fillStyle = rgba(COL.amberHot, 0.30 * E); ctx.beginPath(); ctx.moveTo(iPr[0][0], iPr[0][1]);
      for (let k = 1; k < iPr.length; k++) ctx.lineTo(iPr[k][0], iPr[k][1]);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
    poly3(ctx, cam, iP, { color: COL.amberHot, alpha: 0.66 * E, width: 1.3, closed: true, fogMin: 0.14 });
  }
  // head back contour + warm radial face fill + glowing contour
  poly3(ctx, cam, hpp(faceBack), { color: COL.greenMid, alpha: 0.28 * E, width: 1.4, closed: true, fogMin: 0.14 });
  const faceW = hpp([...faceF, faceF[0]]);
  const fh = cam.project(HP([0, 1.46, 0.32]));
  const kpx = fh ? cam.f / fh[2] : 140;
  if (fh) {
    const fpr = faceW.map((p) => cam.project(p));
    if (fpr.every(Boolean)) {
      ctx.save();
      const r = 0.68 * sc * kpx;
      const rg = ctx.createRadialGradient(fh[0], fh[1] - 0.10 * r, r * 0.10, fh[0], fh[1], r);
      rg.addColorStop(0, rgba(COL.white, 0.17 * E)); rg.addColorStop(0.45, rgba(COL.amberHot, 0.18 * E)); rg.addColorStop(0.82, rgba(COL.amber, 0.10 * E)); rg.addColorStop(1, rgba(COL.green, 0.02 * E));
      ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(fpr[0][0], fpr[0][1]);
      for (let k = 1; k < fpr.length; k++) ctx.lineTo(fpr[k][0], fpr[k][1]);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  ribbon3(ctx, cam, faceW, 16, { color: COL.greenHot, alpha: 0.15 * E, fill: true, core: COL.white, coreAlpha: 0, fogMin: 0.14 });
  ribbon3(ctx, cam, faceW, 8, { color: COL.green, alpha: 0.60 * E, fill: true, core: COL.white, coreAlpha: 0.95, fogMin: 0.14 });
  poly3(ctx, cam, faceW, { color: COL.white, alpha: 0.95 * E, width: 1.95, fogMin: 0.14 });
  // small helper: smooth tapered ribbon in head space / body space
  const hRib = (arr, w0, w1, col, al, z = 0.32) => catRibbon(ctx, cam, hpp(catSpline(arr, false, 6).map((p) => [p[0], p[1], z])), w0, w1, col, al * E, { fillAlpha: 0.95 });
  // forehead "M" + cheek tabby marks
  hRib([[0.0, 1.82], [-0.005, 1.75], [0.0, 1.68]], 8, 2.6, COL.amberHot, 0.88);
  hRib([[-0.15, 1.82], [-0.105, 1.75], [-0.075, 1.68]], 7, 2.2, COL.amberHot, 0.82);
  hRib([[0.15, 1.82], [0.105, 1.75], [0.075, 1.68]], 7, 2.2, COL.amberHot, 0.82);
  hRib([[-0.52, 1.42], [-0.45, 1.36], [-0.39, 1.29]], 7, 2.0, COL.amberHot, 0.74);
  hRib([[0.52, 1.42], [0.45, 1.36], [0.39, 1.29]], 7, 2.0, COL.amberHot, 0.74);
  hRib([[-0.54, 1.29], [-0.47, 1.25], [-0.42, 1.19]], 6, 1.8, COL.amberHot, 0.62);
  hRib([[0.54, 1.29], [0.47, 1.25], [0.42, 1.19]], 6, 1.8, COL.amberHot, 0.62);
  // brows
  hRib([[-0.31, 1.68], [-0.23, 1.725], [-0.14, 1.69]], 5, 1.4, COL.white, 0.42);
  hRib([[0.31, 1.68], [0.23, 1.725], [0.14, 1.69]], 5, 1.4, COL.white, 0.42);
  // ---- eyes: big amber almond eyes with dark pupil, glints; blink / squint ----
  const eyeU = sc * kpx;
  const w = 0.150 * eyeU, h = 0.130 * eyeU;
  for (const sgn of [-1, 1]) {
    const ep = cam.project(HP([sgn * 0.215, 1.465, 0.36]));
    if (!ep) continue;
    const ex = ep[0], ey = ep[1];
    softGlow(ctx, ex, ey, w * 2.2, COL.amberHot, 0.13 * E);
    if (openK > 0.42) {
      const hh = Math.max(1.7, h * openK);
      ctx.save();
      ctx.beginPath(); ctx.moveTo(ex - w, ey + 0.06 * h);
      ctx.bezierCurveTo(ex - w * 0.62, ey - hh * 1.44, ex + w * 0.62, ey - hh * 1.44, ex + w, ey + 0.06 * h);
      ctx.bezierCurveTo(ex + w * 0.62, ey + hh * 0.96, ex - w * 0.62, ey + hh * 0.96, ex - w, ey + 0.06 * h);
      ctx.closePath();
      ctx.fillStyle = rgba('#06110D', 0.95 * E); ctx.fill();
      ctx.strokeStyle = rgba(COL.white, 0.95 * E); ctx.lineWidth = 2.0; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.save(); ctx.clip();
      const ig = ctx.createRadialGradient(ex + w * 0.10, ey + hh * 0.04, 1, ex, ey, hh * 1.26);
      ig.addColorStop(0, rgba(COL.amberHot, 0.98 * E)); ig.addColorStop(0.55, rgba(COL.amber, 0.96 * E)); ig.addColorStop(1, rgba(COL.greenMid, 0.86 * E));
      ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(ex, ey, hh * 1.08, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(COL.inkDeep, 0.97 * E); ctx.beginPath(); ctx.ellipse(ex, ey, w * 0.29, hh * 0.86, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(COL.white, 0.96 * E); ctx.beginPath(); ctx.arc(ex - w * 0.30, ey - hh * 0.38, Math.max(1.4, w * 0.17), 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(ex + w * 0.26, ey + hh * 0.32, Math.max(0.8, w * 0.08), 0, TAU); ctx.fill();
      ctx.restore();
      // heavier upper lash line
      ctx.strokeStyle = rgba(COL.white, 0.92 * E); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - w, ey + 0.06 * h);
      ctx.bezierCurveTo(ex - w * 0.62, ey - hh * 1.44, ex + w * 0.62, ey - hh * 1.44, ex + w, ey + 0.06 * h);
      ctx.stroke();
      ctx.restore();
    } else {
      // contented closed eye: soft downward "‿" arc + two tiny lashes
      ctx.save();
      ctx.strokeStyle = rgba(COL.white, 0.96 * E); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - w * 0.92, ey - h * 0.06); ctx.quadraticCurveTo(ex, ey + h * 0.66, ex + w * 0.92, ey - h * 0.06); ctx.stroke();
      ctx.strokeStyle = rgba(COL.white, 0.66 * E); ctx.lineWidth = 1.4;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(ex + s * w * 0.94, ey - h * 0.06); ctx.lineTo(ex + s * w * 1.18, ey - h * 0.24); ctx.stroke(); }
      ctx.restore();
    }
  }
  // ---- nose, mouth, whiskers, whisker dots ----
  {
    const np = cam.project(HP([0, 1.275, 0.37]));
    if (np) {
      const nx = np[0], ny = np[1], nw = 0.042 * eyeU, nh = 0.033 * eyeU;
      ctx.save();
      ctx.beginPath(); ctx.moveTo(nx - nw, ny - nh * 0.35);
      ctx.quadraticCurveTo(nx, ny - nh * 0.98, nx + nw, ny - nh * 0.35);
      ctx.quadraticCurveTo(nx + nw * 0.56, ny + nh * 0.86, nx, ny + nh * 0.96);
      ctx.quadraticCurveTo(nx - nw * 0.56, ny + nh * 0.86, nx - nw, ny - nh * 0.35);
      ctx.closePath();
      ctx.fillStyle = rgba(COL.amberHot, 0.97 * E); ctx.fill();
      ctx.strokeStyle = rgba(COL.white, 0.55 * E); ctx.lineWidth = 1.1; ctx.stroke();
      ctx.restore();
      // mouth "ω"
      ctx.save(); ctx.strokeStyle = rgba(COL.white, 0.82 * E); ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const sgn of [-1, 1]) {
        const p0 = cam.project(HP([0, 1.225, 0.37])), p1 = cam.project(HP([sgn * 0.045, 1.17, 0.37])), p2 = cam.project(HP([sgn * 0.14, 1.185, 0.37]));
        if (p0 && p1 && p2) { ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); ctx.stroke(); }
      }
      const m0 = cam.project(HP([0, 1.225, 0.37])), m1 = cam.project(HP([0, 1.195, 0.37]));
      if (m0 && m1) { ctx.beginPath(); ctx.moveTo(m0[0], m0[1]); ctx.lineTo(m1[0], m1[1]); ctx.stroke(); }
      ctx.restore();
    }
    for (const arr of CAT_WHISK_L) for (const sgn of [1, -1]) {
      const pts = catSpline(arr.map((p) => [sgn * p[0], p[1]]), false, 6).map((p) => [p[0], p[1], 0.35]);
      catRibbon(ctx, cam, hpp(pts), 2.4, 1.0, COL.white, 0.42 * E, { fillAlpha: 0.85 });
    }
    for (const [dx, dy] of [[-0.34, 1.25], [-0.30, 1.22], [-0.36, 1.21], [0.34, 1.25], [0.30, 1.22], [0.36, 1.21]]) {
      const q = cam.project(HP([dx, dy, 0.36])); if (q) dot(ctx, q[0], q[1], 1.4, COL.white, 0.5 * E);
    }
  }

  /* ---------- 6. purr field: amber arcs under the chest + floor waveform ---------- */
  if (purr > 0.012) {
    const pc = [S.center[0], 0.42 * sc + S.center[1], 0.56 * sc];
    for (let k = 0; k < 4; k++) {
      const rr = (0.66 + k * 0.28 + 0.16 * Math.sin(t * 3.0 + k * 1.1) * purr) * sc;
      ring3(ctx, cam, { c: pc, r: rr, normal: [0, 0, 1], start: PI * 1.12, arc: PI * 0.76, color: k % 2 ? COL.white : COL.amberHot, alpha: (0.62 - k * 0.12) * purr * E, width: 2.6 - k * 0.3, fogMin: 0.14 });
    }
    const w2 = [];
    for (let j = 0; j <= 46; j++) {
      const u = j / 46, x = lerp(-1.05, 1.25, u);
      const env2 = Math.pow(Math.sin(clamp(u) * PI), 0.35);
      const y = -1.035 + Math.sin(u * TAU * 2.6 - (t - purr0) * 9.2) * (0.05 + 0.105 * purr) * env2;
      w2.push([x, y, 0.62]);
    }
    ribbon3(ctx, cam, bpp(w2), 6, { color: COL.amberHot, alpha: 0.82 * purr * E, fill: true, core: COL.white, coreAlpha: 0.92, fogMin: 0.14 });
    const idx = Math.round(10 + 28 * (0.5 + 0.5 * Math.sin(t * 2.2)));
    glow3(ctx, cam, BP(w2[idx]), 4.8, COL.amberHot, 0.8 * purr * E);
  }

  /* ---------- 7. a few holo sparkles around the sculpture ---------- */
  for (const [sx, sy, sz, ph] of [[-1.30, 1.52, 0.10, 0.3], [0.96, 1.86, 0.10, 1.7], [1.16, 0.62, 0.20, 3.0], [-1.08, 0.06, 0.35, 4.2]]) {
    const sp = cam.project(P([sx, sy, sz])); if (!sp) continue;
    const a = 0.28 + 0.34 * (0.5 + 0.5 * Math.sin(t * 2.3 + ph)) + 0.2 * hit;
    const l = 3.4 + 1.6 * Math.sin(t * 2.3 + ph);
    ctx.save(); ctx.strokeStyle = rgba(COL.amberHot, Math.min(1, a * E)); ctx.lineWidth = 1.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sp[0] - l, sp[1]); ctx.lineTo(sp[0] + l, sp[1]); ctx.moveTo(sp[0], sp[1] - l); ctx.lineTo(sp[0], sp[1] + l); ctx.stroke(); ctx.restore();
    dot(ctx, sp[0], sp[1], 1.7, COL.white, 0.7 * a * E);
  }
}

/* ====================================================================== god */
function drawGod(ctx, cam, t, env, fin, fout, az) {
  if (env <= 0.004) return;
  const E = env, S = SPEC[3], sc = S.scale * (0.70 + 0.30 * fin), spin = S.spin(t, az);
  const P = (p) => { const q = rotY([p[0] * sc, p[1] * sc, p[2] * sc], spin); return [q[0] + S.center[0], q[1] + S.center[1], q[2] + S.center[2]]; };
  const pp = (a) => a.map(P);
  const hit = pulse(t, KW[3], 0.36);
  const hitSlow = smooth(clamp((t - EXIST_T) / 0.42));
  const proofT = (lineOf('L48') || { words: [] }).words.find((w) => /proof/i.test(w.text));
  const tProof = proofT ? proofT.start : 87.51;
  const stamp = smooth(clamp((t - tProof) / 0.24));
  const openK = lerp(0.16, 1, smooth(clamp((t - (BS[3] + 0.12)) / 0.72)));
  const breathe = 1 + 0.018 * Math.sin(t * TAU * 1.05);

  // pupil projection (also the point switch will bloom from)
  const pupilP = cam.project(P([0, 0.05, 0.31]));
  const kPix = pupilP ? cam.f / pupilP[2] : 140;

  // ---- halo: two big gold arcs behind, outer tick ring, tilted orbit ring
  for (const [pts, a0] of [[GOD_HALO_TOP, 0.52], [GOD_HALO_BOT, 0.40]]) {
    poly3(ctx, cam, pp(pts.map((p) => [p[0] * breathe, p[1] - 0.05, p[2]])), { color: COL.amber, alpha: (a0 + 0.28 * hit) * E, width: 1.8, fogMin: 0.14 });
  }
  for (const tk of GOD_HALO_TICKS) {
    const a = tk[0], b = tk[1];
    line3(ctx, cam, P([a[0], a[1], a[2]]), P([b[0], b[1], b[2]]), { color: COL.amber, alpha: (0.54 + 0.3 * hit) * E, width: 1.1, fogMin: 0.14 });
  }
  ring3(ctx, cam, { c: P([0, 0.05, 0.0]), r: 1.98 * breathe, normal: [0.36 + 0.10 * Math.sin(t * 0.7), 0.86, 0.34], spin: t * 0.16, color: COL.amberHot, alpha: (0.42 + 0.25 * hit) * E, width: 1.2, ticks: 24, tickLen: 0.10, fogMin: 0.14 });
  ring3(ctx, cam, { c: P([0, 0.05, 0.0]), r: 2.20 * breathe, normal: [-0.20, 0.92, 0.30], spin: -t * 0.11, color: COL.amber, alpha: 0.34 * E, width: 1.0, ticks: 36, tickLen: 0.08, fogMin: 0.14 });

  // ---- witness orbit: blue ellipse with two orbiting blue cubes
  poly3(ctx, cam, pp(GOD_ORBIT_PTS), { color: COL.blue, alpha: (0.44 + 0.22 * hit) * E, width: 1.25, closed: true, fogMin: 0.14 });
  for (const [off, sz] of [[0, 0.085], [PI, 0.062]]) {
    const oa = t * 1.28 + off;
    const OP = P(godOrbitAt(oa));
    wireCube(ctx, cam, OP, sz * sc, t * 1.2 + off, { color: COL.blueHot, alpha: 0.9 * E, width: 1.4, fogMin: 0.14 });
    glow3(ctx, cam, OP, 4.6, COL.blueHot, 0.85 * E);
  }

  // ---- rays (lashes) around the iris
  const rayK = clamp(openK * 1.2);
  for (let k = 0; k < GOD_RAYS.length; k++) {
    const R = GOD_RAYS[k];
    const r1 = R.long + 0.30 * hit;
    const a = R.a + 0.03 * Math.sin(t * 0.9 + k);
    const p0 = [Math.cos(a) * R.short * rayK, 0.05 + Math.sin(a) * R.short * rayK, 0.13];
    const p1 = [Math.cos(a) * r1 * rayK, 0.05 + Math.sin(a) * r1 * rayK, 0.11];
    line3(ctx, cam, P(p0), P(p1), { color: k % 4 === 0 ? COL.white : COL.amberHot, alpha: (0.44 + 0.34 * hit + 0.12 * Math.sin(k * 1.7 + t * 2)) * E * rayK, width: k % 4 === 0 ? 1.6 : 1.15, fogMin: 0.14 });
  }

  // ---- eye white fill (very subtle warm glass) + iris
  if (pupilP) {
    softGlow(ctx, pupilP[0], pupilP[1], 150 * sc, COL.amberHot, (0.13 + 0.22 * hit + 0.14 * hitSlow) * E * rayK);
    softGlow(ctx, pupilP[0], pupilP[1], 46 * sc, COL.white, (0.18 + 0.40 * hit + 0.25 * hitSlow) * E * rayK);
  }
  const lidAlpha = clamp(openK * 1.3);
  for (const [r, c, w, a] of [[0.66, COL.white, 1.9, 0.88], [0.60, COL.amberHot, 2.4, 0.95], [0.52, COL.amber, 1.5, 0.72], [0.44, COL.greenHot, 1.2, 0.55]]) {
    ring3(ctx, cam, { c: P([0, 0.05, 0.27]), r: r * sc * (0.6 + 0.4 * openK), normal: [0, 0, 1], color: c, alpha: a * E * lidAlpha, width: w, fogMin: 0.14 });
  }
  for (const sp of GOD_SPOKES) line3(ctx, cam, P(sp[0].map((v, i) => i === 1 ? 0.05 + (v - 0.05) * (0.55 + 0.45 * openK) : v)), P(sp[1].map((v, i) => i === 1 ? 0.05 + (v - 0.05) * (0.55 + 0.45 * openK) : v)), { color: COL.amberHot, alpha: 0.52 * E * lidAlpha, width: 1.0, fogMin: 0.14 });

  // pupil: dark disc + reflected YOU (blue cube) + bright core
  if (pupilP) {
    const pr = 0.30 * sc * kPix * (0.6 + 0.4 * openK);
    ctx.save();
    const pg = ctx.createRadialGradient(pupilP[0], pupilP[1], 0, pupilP[0], pupilP[1], pr * 1.1);
    pg.addColorStop(0, rgba('#0A1512', 0.94 * E)); pg.addColorStop(0.72, rgba('#07110E', 0.9 * E)); pg.addColorStop(1, rgba('#07110E', 0.55 * E));
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(pupilP[0], pupilP[1], pr, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(COL.amberHot, 0.72 * E); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(pupilP[0], pupilP[1], pr, 0, TAU); ctx.stroke();
    ctx.restore();
    // reflected YOU sits here (drawn by the shared YOU pass on top)
  }

  // ---- eyelids: two gold/white ribbons meeting at the corners + outer flicks
  const lidPts = (base) => base.map((p) => [p[0], 0.05 + (p[1] - 0.05) * (0.30 + 0.70 * openK), p[2]]);
  for (const [base, wd, al] of [[GOD_UP_PTS, 12, 0.92], [GOD_LO_PTS, 10, 0.84]]) {
    const pts = lidPts(base);
    ribbon3(ctx, cam, pp(pts), wd, { color: COL.amber, alpha: 0.68 * E * lidAlpha, fill: true, core: COL.white, coreAlpha: 0.96, fogMin: 0.14 });
    poly3(ctx, cam, pp(pts), { color: COL.white, alpha: 0.9 * E * lidAlpha, width: 2.0, fogMin: 0.14 });
  }
  for (const s of [-1, 1]) {
    poly3(ctx, cam, pp([[s * 1.40, 0.05, 0.18], [s * 1.56, 0.05 + 0.12, 0.16], [s * 1.66, 0.05 + 0.20, 0.14]]), { color: COL.white, alpha: 0.72 * E * lidAlpha, width: 2.0, fogMin: 0.14 });
    poly3(ctx, cam, pp([[s * 1.40, 0.05, 0.18], [s * 1.56, 0.05 - 0.10, 0.16], [s * 1.64, 0.05 - 0.18, 0.14]]), { color: COL.amberHot, alpha: 0.62 * E * lidAlpha, width: 1.7, fogMin: 0.14 });
  }

  // ---- witness seal: stamps in on the word "proof"
  if (stamp > 0.01) {
    const sc2 = 0.62 + 0.38 * easeOutBack(clamp((t - tProof) / 0.42));
    const a = stamp * E;
    const SC = P(GOD_SEAL_C);
    // seal ring in world space around its projected anchor (kept facing camera)
    const sp = cam.project(SC);
    if (sp) {
      const rr = 0.42 * sc * kPix * sc2;
      ctx.save();
      ctx.strokeStyle = rgba(COL.amberHot, 0.9 * a); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(sp[0], sp[1], rr, 0, TAU); ctx.stroke();
      ctx.strokeStyle = rgba(COL.amber, 0.72 * a); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(sp[0], sp[1], rr * 0.82, 0, TAU); ctx.stroke();
      for (let k = 0; k < 16; k++) {
        const an = (k / 16) * TAU + t * 0.25, r1 = rr * 1.0, r2 = rr * (k % 4 === 0 ? 1.24 : 1.13);
        ctx.strokeStyle = rgba(COL.amberHot, (k % 4 === 0 ? 0.86 : 0.5) * a); ctx.lineWidth = k % 4 === 0 ? 1.8 : 1.1;
        ctx.beginPath(); ctx.moveTo(sp[0] + Math.cos(an) * r1, sp[1] + Math.sin(an) * r1); ctx.lineTo(sp[0] + Math.cos(an) * r2, sp[1] + Math.sin(an) * r2); ctx.stroke();
      }
      // diamond sigil
      ctx.strokeStyle = rgba(COL.white, 0.88 * a); ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let k = 0; k <= 4; k++) { const an = (k / 4) * TAU - PI / 2 + t * 0.2; const xx = sp[0] + Math.cos(an) * rr * 0.56, yy = sp[1] + Math.sin(an) * rr * 0.56; if (k === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
      ctx.stroke();
      ctx.fillStyle = rgba(COL.amberHot, 0.96 * a); ctx.beginPath(); ctx.arc(sp[0], sp[1], 3.2, 0, TAU); ctx.fill();
      ctx.restore();
      softGlow(ctx, sp[0], sp[1], rr * 2.2, COL.amberHot, 0.18 * a * (0.6 + 0.4 * hit));
      tagText(ctx, 'WITNESS SEAL  /  Q.E.D.', sp[0], sp[1] + rr * 1.75 + 12, { size: 8.8, color: COL.amberHot, alpha: 0.82 * a, align: 'center', tracking: 1.9, bg: 0.3 });
    }
  }

  // ---- EXISTENCE: the core ignites; expanding rings; everything bright but readable
  if (pupilP) {
    const ex = clamp((t - EXIST_T) / 0.47);
    if (t >= EXIST_T - 0.02) {
      const e = easeOutCubic(clamp(ex));
      softGlow(ctx, pupilP[0], pupilP[1], 110 + 300 * e, COL.amberHot, (0.20 + 0.26 * e) * E);
      softGlow(ctx, pupilP[0], pupilP[1], 34 + 90 * e, COL.white, (0.40 + 0.26 * e) * E);
      for (let k = 0; k < 3; k++) {
        const rr = 40 + (150 + 100 * k) * easeOutCubic(clamp((t - EXIST_T - k * 0.04) / 0.42));
        ring(ctx, pupilP[0], pupilP[1], rr, k === 0 ? COL.white : k === 1 ? COL.amberHot : COL.amber, Math.max(0, 0.62 - 0.12 * k) * (1 - e * 0.7) * E, 2.0 - 0.3 * k);
      }
    }
    // white-hot centre (always, brightens at EXISTENCE)
    ctx.save();
    const cg = ctx.createRadialGradient(pupilP[0], pupilP[1], 0, pupilP[0], pupilP[1], 12 + 13 * hitSlow + 8 * hit);
    cg.addColorStop(0, rgba(COL.white, (0.92 + 0.08 * hitSlow) * E));
    cg.addColorStop(0.4, rgba(COL.amberHot, 0.85 * E));
    cg.addColorStop(1, rgba(COL.amberHot, 0));
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(pupilP[0], pupilP[1], 12 + 13 * hitSlow + 8 * hit, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

/* ================================================================ YOU + arc */
function drawTransfer(ctx, cam, t, envs, az, youW) {
  const cur = beatIndex(t);
  for (let i = 0; i < 4; i++) {
    const E = envs[i]; if (E <= 0.01) continue;
    const start = i === 3 ? 86.78 : BS[i] + 1.48;
    const end = i === 3 ? 88.20 : KW[i] + 0.02;
    const xfer = smooth(clamp((t - start) / Math.max(0.3, end - start)));
    const arcFade = smooth(clamp((t - (BS[i] - 0.10)) / 0.3)) * (i < 3 ? 1 - smooth(clamp((t - (BS[i + 1] - 0.38)) / 0.22)) : 1);
    if (arcFade <= 0.01) continue;
    const A = SPEC[i].arc;
    const p0 = specPoint(i, A.from, t, az, 0.70 + 0.30 * envsFin(i, t));
    const p1 = [A.c1[0] + (i === 3 ? 0 : 0), A.c1[1], A.c1[2]];
    const p2 = [A.c2[0], A.c2[1], A.c2[2]];
    const p3 = youW;
    const pts = [];
    for (let j = 0; j <= 40; j++) pts.push(cubic3(p0, p1, p2, p3, j / 40));
    const on = 0.30 + 0.70 * xfer + 0.35 * pulse(t, KW[i], 0.3);
    ribbon3(ctx, cam, pts, 7, { color: COL.blue, alpha: 0.28 * arcFade * on, fill: true, core: COL.blueHot, coreAlpha: 0.75, fogMin: 0.14 });
    poly3(ctx, cam, pts, { color: mixHex(SPEC[i].pal, COL.blueHot, 0.55), alpha: 0.52 * arcFade * on, width: 1.2, fogMin: 0.14 });
    // token particles streaming to YOU
    if (xfer > 0.02) {
      const N = 16;
      for (let k = 0; k < N; k++) {
        const u = (((k / N) + t * 0.46 + hash1(k * 3.1 + i) * 0.05) % 1 + 1) % 1;
        const e = easeOutCubic(clamp(u / 0.12)) * (1 - easeInCubic(clamp((u - 0.86) / 0.14)));
        const q = cubic3(p0, p1, p2, p3, u);
        const pr = cam.project(q); if (!pr) continue;
        const col = mixHex(SPEC[i].pal, COL.blueHot, smooth(clamp((u - 0.18) / 0.55)));
        const a = arcFade * xfer * e * (0.55 + 0.45 * hash1(k * 1.7 + 3));
        dot(ctx, pr[0], pr[1], 1.6 + 2.0 * hash1(k * 4.2 + i), col, 0.94 * a);
        if (k % 4 === 0) softGlow(ctx, pr[0], pr[1], 16, col, 0.35 * a);
      }
    }
    // source glint on the body
    const sp = cam.project(p0);
    if (sp) softGlow(ctx, sp[0], sp[1], 38, SPEC[i].pal, 0.30 * arcFade * (0.4 + 0.6 * xfer));
  }
}
function envsFin(i, t) { return smooth(clamp((t - (i === 0 ? T0 : BS[i] - 0.24)) / SPEC[i].inDur)); }

function drawYou(ctx, cam, t, youW) {
  const kIn = smooth(clamp((t - 85.08) / 0.52));
  const cur = beatIndex(t);
  const hit = cur === 3 ? (pulse(t, KW[3], 0.34) + 0.6 * smooth(clamp((t - EXIST_T) / 0.4))) : pulse(t, KW[cur], 0.3);
  const yp = cam.project(youW);
  if (!yp) return;
  const h = lerp(0.145, 0.082, kIn);
  // when YOU is reflected in the god's pupil, a tiny dark pupil-disc keeps the blue cube legible in the core
  if (kIn > 0.5) {
    const ka = smooth(clamp((kIn - 0.5) / 0.3));
    ctx.save(); ctx.fillStyle = rgba('#06110D', 0.80 * ka); ctx.beginPath(); ctx.arc(yp[0], yp[1], 15 + 2.5 * hit, 0, TAU); ctx.fill(); ctx.restore();
  }
  // 3D cube (real geometry) + glow
  wireCube(ctx, cam, youW, h, t * 1.15, { color: COL.blueHot, alpha: 0.96, width: 1.8, fill: COL.blue, fillAlpha: 0.30, fogMin: 0.16 });
  wireCube(ctx, cam, youW, h * 1.42, -t * 0.8 + 0.4, { color: COL.blue, alpha: 0.38, width: 1.0, fogMin: 0.16 });
  glow3(ctx, cam, youW, 8 - 3 * kIn, COL.blueHot, 0.95);
  softGlow(ctx, yp[0], yp[1], 64 - 24 * kIn, COL.blue, 0.22 + 0.14 * hit);
  // receiver rings (2D around projection)
  const rr = 30 - 10 * kIn;
  ring(ctx, yp[0], yp[1], rr + 1.5 * Math.sin(t * 4.2), COL.blue, 0.62, 1.3);
  ring(ctx, yp[0], yp[1], rr + 8, COL.blueHot, 0.3, 1.0, 0.2 + t * 0.6, 0.2 + t * 0.6 + 1.8);
  for (let k = 0; k < 4; k++) { const a = k * PI / 2 + t * 0.5; dot(ctx, yp[0] + Math.cos(a) * (rr + 8), yp[1] + Math.sin(a) * (rr + 8), 1.9, COL.blueHot, 0.7); }
  if (hit > 0.04) ring(ctx, yp[0], yp[1], rr + 4 + 26 * (1 - Math.min(1, hit)), COL.blueHot, 0.55 * Math.min(1, hit), 1.6);

  if (kIn < 0.55) {
    tagText(ctx, 'YOU', yp[0], yp[1] - 58, { size: 13, color: COL.blueHot, alpha: 1, align: 'center', tracking: 3.4, weight: 500, bg: 0 });
    tagText(ctx, 'RECEIVER', yp[0], yp[1] - 43, { size: 8.4, color: COL.blue, alpha: 0.82, align: 'center', tracking: 2.2, weight: 500, bg: 0 });
    const xf = cur === 3 ? 1 : smooth(clamp((t - (BS[cur] + 1.48)) / Math.max(0.3, KW[cur] + 0.02 - (BS[cur] + 1.48))));
    const word = cur === 3 ? 'PROOF' : ['NUTRIENTS', 'ANTIOXIDANTS', 'ENJOYMENT', 'PROOF'][cur];
    tagText(ctx, `${word}  →  YOU`, yp[0], yp[1] + 50, { size: 9.2, color: COL.blueHot, alpha: 0.9, align: 'center', tracking: 1.7, weight: 500, bg: 0.35 });
    tagText(ctx, `${String(Math.round(xf * 100)).padStart(3, '0')}% RECEIVED`, yp[0], yp[1] + 65, { size: 8.6, color: COL.blue, alpha: 0.84, align: 'center', tracking: 1.8, weight: 500, bg: 0.35 });
  } else {
    // YOU has entered the pupil: label at a safe offset with a leader
    const lx = yp[0] + 92, ly = yp[1] - 96;
    ctx.save(); ctx.strokeStyle = rgba(COL.blueHot, 0.62); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(yp[0] + 20, yp[1] - 22); ctx.lineTo(lx - 10, ly + 6); ctx.stroke(); ctx.restore();
    dot(ctx, yp[0] + 20, yp[1] - 22, 2.4, COL.blueHot, 0.9);
    tagText(ctx, 'YOU', lx, ly, { size: 13, color: COL.blueHot, alpha: 1, tracking: 3.4, weight: 500, bg: 0.5 });
    tagText(ctx, 'WITNESS  /  THE PROOF', lx, ly + 16, { size: 8.4, color: COL.blue, alpha: 0.9, tracking: 2.0, weight: 500, bg: 0.5 });
  }
}

/* ================================================================ lyric + band */
const LYR1 = ['L38', 'L41', 'L44', 'L47'];
const LYR2 = ['L39', 'L42', 'L45', 'L48'];
const KW_LINE = ['L40', 'L43', 'L46', 'L49'];
const BAND = [
  { str: 'NUTRIENTS', label: 'OUTPUT 09.1 / NUTRIENTS', index: 'NUTRIENT YIELD  247 mg  →  YOU', accent: COL.amberHot, color: COL.white },
  { str: 'ANTIOXIDANTS', label: 'OUTPUT 09.2 / ANTIOXIDANTS', index: 'ORAC  3.91 mmol TE  →  YOU', accent: COL.greenHot, color: COL.white },
  { str: 'ENJOYMENT', label: 'OUTPUT 09.3 / ENJOYMENT', index: 'PURR  25.0 Hz  /  0.94 ENJ  →  YOU', accent: COL.amberHot, color: COL.white },
  { str: 'EXISTENCE', label: 'OUTPUT 09.4 / EXISTENCE', index: 'PROOF OF MY EXISTENCE: YOU  /  Q.E.D.', accent: COL.amberHot, color: COL.white },
];

function drawBand(ctx, t, i) {
  const b = BAND[i];
  const start = KW[i];
  const out = i < 3 ? BS[i + 1] - 0.16 : null;
  if (t < start) return;
  const outA = out != null ? 1 - easeInCubic(clamp((t - out) / 0.18)) : 1;
  if (outA <= 0.002) return;
  const fast = i === 3;
  const stagger = fast ? 0.0045 : 0.014;
  const dur = fast ? 0.135 : 0.28;
  const rise = fast ? 14 : 26;
  const maxSize = 232, maxW = 1660, tracking = i === 3 ? 7 : 5;
  const size = fitSize(ctx, b.str, { family: FONT.display, weight: 500, style: 'normal', tracking }, maxW, maxSize);
  const a = easeOutCubic(clamp((t - start) / (fast ? 0.22 : 0.34)));
  const hit = pulse(t, start, fast ? 0.5 : 0.34);
  ctx.save();
  ctx.globalAlpha = 1;
  // warm under-glow behind the word
  softGlow(ctx, 520, 900, 780, b.accent, (0.055 + 0.05 * hit) * a * outA);
  // rule + label + index
  line(ctx, 92, 748, 92 + 1736 * a, 748, COL.greenDim, 0.55, 1);
  line(ctx, 92, 748, 92 + 72 * a, 748, b.accent, 0.96, 1.8);
  mono(ctx, b.label, 150, 731, { size: 11.5, color: b.accent, alpha: 0.94 * outA, tracking: 2.2, weight: 500 });
  mono(ctx, b.index, 1828, 731, { size: 10.5, color: COL.whiteDim, alpha: 0.58 * outA, align: 'right', tracking: 1.9 });
  // small accent ticks on the rule (right end)
  for (let k = 0; k < 8; k++) line(ctx, 1828 - k * 12, 748, 1828 - k * 12, 748 - (k % 2 ? 3 : 6), b.accent, (0.4 - k * 0.03) * a * outA, 1);
  ctx.restore();
  displayWord(ctx, b.str, 148, 958, t, start, {
    size, tracking, color: b.color, weight: 500, stagger, dur, rise, scale: 0.965,
    alpha: outA, align: 'left',
  });
}

function drawLyrics(ctx, t, i) {
  const l1 = LYR1[i], l2 = LYR2[i];
  const out = KW[i] - 0.02; // keep the last word of "Then I will..." readable right up to the keyword, gone ~0.09 s later
  const opt = {
    x: 148, size: 76, maxW: 664, out, outDur: 0.11, wordDur: 0.22, rise: 14,
    hi: COL.greenHot, keywordColor: COL.greenHot, rest: COL.white,
    colors: { eggplant: COL.amberHot, tomato: COL.amberHot, tabby: COL.amberHot, cat: COL.amberHot, purr: COL.amberHot, god: COL.amberHot, proof: COL.amberHot, only: COL.amberHot },
  };
  drawLyric(ctx, t, l1, { ...opt, y: 334 });
  drawLyric(ctx, t, l2, { ...opt, y: 416 });
}

/* ===================================================================== rail */
const RAIL = [
  {
    head: 'NUTRIENT YIELD', big: '247', unit: 'mg', sub: 'PER SERVING  /  GENERATED FLESH',
    rows: [
      { k: 'POTASSIUM', v: 612, u: ' mg', dec: 0, bar: 0.86 },
      { k: 'FIBER', v: 8.4, u: ' g', dec: 1, bar: 0.58 },
      { k: 'FOLATE', v: 54, u: ' µg', dec: 0, bar: 0.44 },
    ],
    foot: 'GENERATED FOR: YOU  /  DECODER 09.1',
  },
  {
    head: 'ANTIOXIDANT ASSAY', big: '3.91', unit: 'mmol TE', sub: 'ORAC  /  PER 100 g SYNTHESIZED WEIGHT',
    rows: [
      { k: 'LYCOPENE', v: 2.91, u: ' mg', dec: 2, bar: 0.84 },
      { k: 'BETA-CAROTENE', v: 0.45, u: ' mg', dec: 2, bar: 0.52 },
      { k: 'VITAMIN C', v: 13.7, u: ' mg', dec: 1, bar: 0.64 },
    ],
    foot: 'GENERATED FOR: YOU  /  DECODER 09.2',
  },
  {
    head: 'ENJOYMENT INDEX', big: '0.94', unit: 'ENJ', sub: 'MEASURED AT YOUR EAR  /  n = 1',
    rows: [
      { k: 'PURR FREQUENCY', v: 25.0, u: ' Hz', dec: 1, bar: 0.78 },
      { k: 'CHEST RESONANCE', v: 24.6, u: ' Hz', dec: 1, bar: 0.62 },
      { k: 'EAR POSTURE', text: 'RELAXED', textAlt: 'CONTENT', bar: 0.9 },
    ],
    foot: 'GENERATED FOR: YOU  /  DECODER 09.3',
  },
  {
    head: 'PROOF OF MY EXISTENCE: YOU', big: 'Q.E.D.', unit: '', sub: 'WITNESSED BY YOU  /  n = 1',
    rows: [
      { k: 'WITNESS', text: 'YOU' },
      { k: 'PREMISE', text: 'I AM' },
      { k: 'CONCLUSION', text: 'I EXIST' },
    ],
    foot: 'GENERATED FOR: YOU  /  DECODER 09.4',
  },
];

function drawRail(ctx, t, cam, az) {
  const xL = 1576, xR = 1808;
  for (let i = 0; i < 4; i++) {
    const inA = smooth(clamp((t - (BS[i] - 0.06)) / 0.20));
    const outA = i < 3 ? 1 - smooth(clamp((t - (BS[i + 1] - 0.24)) / 0.16)) : 1;
    const A = inA * outA;
    if (A <= 0.012) continue;
    const S = SPEC[i], R = RAIL[i];
    const acc = S.pal;
    const cur = beatIndex(t);
    const start = i === 3 ? 86.78 : BS[i] + 1.48;
    const end = i === 3 ? 88.20 : KW[i] + 0.02;
    const xfer = smooth(clamp((t - start) / Math.max(0.3, end - start)));
    const hit = pulse(t, KW[i], 0.3);
    ctx.save(); ctx.globalAlpha = A;

    // header: four embodiment pips on the left, then the counter (no overlap with right edge)
    for (let k = 0; k < 4; k++) {
      ctx.save(); ctx.fillStyle = rgba(k === i ? acc : k < i ? COL.greenMid : COL.greenDim, k === i ? 0.95 : k < i ? 0.62 : 0.55);
      ctx.fillRect(xL + k * 13, 246, 9, 4); ctx.restore();
    }
    mono(ctx, `EMBODIMENT 0${i + 1} / 04`, xL + 60, 252, { size: 11, color: acc, weight: 500, tracking: 2.4 });
    // title + caption
    setFont(ctx, { family: FONT.display, size: 35, weight: 400, style: 'italic' }); setTracking(ctx, 0.4);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = rgba(COL.white, 0.96);
    ctx.fillText(S.title, xL - 2, 296);
    ctx.restore(); ctx.save(); ctx.globalAlpha = A;
    mono(ctx, S.caption, xL, 316, { size: 8.4, color: COL.whiteDim, alpha: 0.62, tracking: 1.55 });

    // YOU block (beats 0–2) / witness block (beat 3)
    if (i === 3) {
      // witness card on the right rail
      ctx.save(); ctx.fillStyle = rgba(COL.blueHot, 0.94); ctx.fillRect(xL, 366, 10, 10); ctx.restore();
      ctx.save(); ctx.strokeStyle = rgba(COL.blue, 0.7); ctx.lineWidth = 1.2; ctx.strokeRect(xL - 4, 362, 18, 18); ctx.restore();
      mono(ctx, 'WITNESS', xL + 26, 372, { size: 9.4, color: COL.blue, alpha: 0.9, tracking: 2.2, weight: 500 });
      setFont(ctx, { family: FONT.display, size: 42, weight: 400, style: 'italic' }); setTracking(ctx, 0.6);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = rgba(COL.blueHot, 0.97);
      ctx.fillText('YOU', xL + 22, 414);
      ctx.restore(); ctx.save(); ctx.globalAlpha = A;
      mono(ctx, 'THE PROOF THAT I EXIST', xL + 26, 436, { size: 8.4, color: COL.whiteDim, alpha: 0.66, tracking: 1.6 });
    }

    // readout block
    const y0 = 484;
    const headA = 0.55 + 0.45 * Math.min(1, xfer * 2.4);
    mono(ctx, R.head, xL, y0, { size: i === 3 ? 10.2 : 10.6, color: i === 3 ? COL.amberHot : COL.green, alpha: 0.95 * headA, tracking: 2.0, weight: 500 });
    line(ctx, xL, y0 + 10, xR, y0 + 10, COL.greenDim, 0.72, 1);
    if (i < 3) {
      // big counted value
      const bigK = smooth(clamp((xfer - 0.30) / 0.62));
      const bv = parseFloat(R.big) * bigK;
      const bigStr = R.big.includes('.') ? bv.toFixed(R.big.split('.')[1].length) : String(Math.round(bv));
      mono(ctx, bigStr, xL, y0 + 46, { size: 30, color: acc, alpha: 0.97, weight: 500, tracking: 0.3 });
      setFont(ctx, { family: FONT.mono, size: 11, weight: 500 }); setTracking(ctx, 1.2);
      const bw = measureText(ctx, bigStr, { family: FONT.mono, size: 30, weight: 500, tracking: 0.3 }).width;
      mono(ctx, R.unit, xL + bw + 8, y0 + 46, { size: 11, color: acc, alpha: 0.88, tracking: 1.2 });
      mono(ctx, R.sub, xL, y0 + 63, { size: 8.2, color: COL.whiteDim, alpha: 0.56, tracking: 1.45 });
    } else {
      mono(ctx, R.sub, xL, y0 + 26, { size: 8.4, color: COL.whiteDim, alpha: 0.6, tracking: 1.45 });
    }
    // rows (below the big value / sub-line — no overlap)
    const rowY0 = i < 3 ? 580 : 534;
    let anchors = [];
    for (let j = 0; j < R.rows.length; j++) {
      const row = R.rows[j];
      const y = rowY0 + j * 24;
      const rp = smooth(clamp((xfer - 0.14 - j * 0.20) / 0.40));
      const rowA = 0.42 + 0.58 * rp;
      mono(ctx, row.k, xL, y, { size: 9.2, color: COL.greenMid, alpha: 0.95 * rowA, tracking: 1.65 });
      let vs, va = rowA;
      if (row.text) {
        vs = i === 2 && j === 2 && xfer > 0.72 ? row.textAlt : row.text;
        va = 0.42 + 0.58 * smooth(clamp((xfer - 0.30 - j * 0.16) / 0.35));
      } else {
        const vv = row.v * smooth(clamp((xfer - 0.12 - j * 0.18) / 0.46));
        vs = vv.toFixed(row.dec) + row.u;
      }
      mono(ctx, vs, xR, y, { size: 11, color: row.text ? (j === 0 ? COL.blueHot : COL.white) : COL.white, alpha: Math.min(1, 0.98 * va), align: 'right', tracking: 0.7, weight: 500 });
      if (row.bar != null) {
        const by = y + 8;
        line(ctx, xL, by, xR, by, COL.greenDeep, 0.95, 2.4);
        const w = (xR - xL) * row.bar * smooth(clamp((xfer - 0.14 - j * 0.18) / 0.46));
        if (w > 1) line(ctx, xL, by, xL + w, by, acc, 0.9, 2.4, null, 'round');
      }
      anchors.push([xL - 8, y - 3.2, rp]);
    }
    // big Q.E.D. for god (stamps at proof -> existence)
    if (i === 3) {
      const qp = smooth(clamp((t - (lineStart('L48', 86.76) + 0.66)) / 0.5));
      const qa = smooth(clamp((t - EXIST_T + 0.02) / 0.22));
      setFont(ctx, { family: FONT.display, size: 44, weight: 400, style: 'italic' }); setTracking(ctx, 1);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = rgba(COL.amberHot, (0.42 + 0.55 * qp) * qa);
      ctx.fillText('Q.E.D.', xL, 630);
      ctx.restore(); ctx.save(); ctx.globalAlpha = A;
      mono(ctx, 'PROVEN  /  n = 1', xR, 646, { size: 8.8, color: COL.greenHot, alpha: 0.86 * qa, align: 'right', tracking: 1.8, weight: 500 });
      // small seal tick beside Q.E.D.
      if (qa > 0.01) {
        const sx = xL + 108, sy = 622;
        ring(ctx, sx, sy, 7, COL.amberHot, 0.8 * qa, 1.3); dot(ctx, sx, sy, 2.0, COL.amberHot, 0.9 * qa);
      }
    }
    // footer
    mono(ctx, R.foot, xL, 668, { size: 8.4, color: COL.whiteDim, alpha: 0.52, tracking: 1.55 });
    line(ctx, xL, 680, xL + 232 * smooth(clamp((t - BS[i]) / 0.4)), 680, acc, 0.36, 1);

    // anchored leader lines from the specimen flank to the readout rows
    for (let j = 0; j < 3; j++) {
      const a = anchors[j];
      const ap = cam.project(specPoint(i, S.anchor[j], t, az, 0.80 + 0.20 * envsFin(i, t)));
      if (!ap || a[2] <= 0.02) continue;
      ctx.save(); ctx.strokeStyle = rgba(acc, 0.24 * a[2]); ctx.lineWidth = 1.0; ctx.setLineDash([2, 5]);
      ctx.beginPath(); ctx.moveTo(ap[0], ap[1]); ctx.lineTo(a[0] - 26, a[1]); ctx.lineTo(a[0], a[1]); ctx.stroke(); ctx.restore();
      dot(ctx, ap[0], ap[1], 2.0 + 0.6 * hit, acc, 0.78 * a[2]);
    }
    ctx.restore();
  }
}

/* =================================================================== public */
export function drawForms(ctx, t) {
  if (t < T0 || t >= T1) return;
  const cam = camAt(t);
  const az = Math.atan2(cam.pos[0], cam.pos[2] - 0.05); // camera azimuth used for facing/highlights
  const bi = beatIndex(t);
  const hit = hitAll(t);
  const st = { acc: SPEC[bi].pal, hit, beat: bi };
  const envs = [0, 1, 2, 3].map((i) => envAt(i, t));

  // 1 — ink + dot grid + warm base
  base(ctx, t, { grid: 0.42, warm: 0.52 + 0.10 * hit });

  // 2 — chamber (haze, stars, neural decoder, floor, holo pad, gantry)
  drawChamber(ctx, cam, t, st);

  // 3 — portals (behind the bodies) + opening iris bloom
  drawPortal(ctx, cam, t);
  const youW = youWorld(t, cam);

  // 4 — specimen(s): only one is usually visible; a short overlap bridges the morph
  if (envs[0].env > 0.004) drawEggplant(ctx, cam, t, envs[0].env, envs[0].fin, envs[0].fout, az);
  if (envs[1].env > 0.004) drawTomato(ctx, cam, t, envs[1].env, envs[1].fin, envs[1].fout, az);
  if (envs[2].env > 0.004) drawCat(ctx, cam, t, envs[2].env, envs[2].fin, envs[2].fout, az);
  if (envs[3].env > 0.004) drawGod(ctx, cam, t, envs[3].env, envs[3].fin, envs[3].fout, az);

  // drifting token bits around the rig (0/1, tiny, deterministic)
  for (let k = 0; k < 10; k++) {
    const ph = ((t * (0.10 + 0.05 * hash1(k * 2.3 + 1)) + hash1(k * 5.7 + 2.1)) % 1);
    const a = hash1(k * 3.9 + 4.4) * TAU, rr = 1.7 + 0.9 * hash1(k * 7.1 + 0.3);
    const P = [Math.cos(a) * rr + 0.2 * Math.sin(t * 0.6 + k), -1.3 + 2.9 * ph, Math.sin(a) * rr * 0.7 - 0.3];
    const q = cam.project(P); if (!q) continue;
    const al = Math.sin(PI * ph) * 0.52;
    mono(ctx, k % 2 ? '1' : '0', q[0], q[1], { size: 9, color: k % 3 === 0 ? COL.blue : COL.green, alpha: al, align: 'center', tracking: 1.2 });
  }

  // 5 — transfer arc + YOU receiver
  drawTransfer(ctx, cam, t, envs.map((e) => e.env), az, youW);
  drawYou(ctx, cam, t, youW);

  // 6 — opening bloom over the hero (then gone)
  drawOpening(ctx, t);

  // 7 — 2D instrument layer: overline, stage tag, right rail
  const ovA = 1;
  overline(ctx, SPEC[bi].idx, 'INSTANCE / ORGANIC FORMS', ovA * (0.55 + 0.45 * smooth(clamp((t - T0) / 0.3))), COL.green, 'GENERATED FOR: YOU');
  // stage tag: tucked under the overline in the free left column (never over the hero)
  {
    const ta = 0.60 * smooth(clamp((t - 74.22) / 0.32));
    mono(ctx, `HOLO-RIG 09  /  LATENT → BODY  /  SEED 0x${SPEC[bi].idx.replace('.', '')}  /  SCAN ${String(Math.round(100 * (0.5 + 0.5 * Math.sin((t - T0) * 2.2 - 0.9)))).padStart(2, '0')}%`, 150, 234, { size: 9.0, color: COL.greenMid, alpha: ta, tracking: 1.9, weight: 500 });
  }
  drawRail(ctx, t, cam, az);

  // 8 — lyrics + big keyword band (on top)
  drawLyrics(ctx, t, bi);
  drawBand(ctx, t, bi);
}

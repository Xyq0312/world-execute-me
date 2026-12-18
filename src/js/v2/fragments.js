// v7 — STATE 13  FRAGMENTS / DISHEARTENED   118.52 – 125.86 s
// "If I can / If I can erase all the pointless / FRAGMENTS / Then maybe / Then maybe you won't leave me so / DISHEARTENED"
//
// 3D: the small ME ring left at the end of ISOLATION is a ring of 64 thick glass shards. On
// "If I can erase all the pointless" it bursts outward and a scan beam sweeps the circle: the
// pointless shards are erased into sparks, 26 of 64 survive (INTEGRITY 41%). On "Then maybe"
// the survivors drift back together into a heart outline — but its upper-right lobe is a gap
// (the six empty slots where YOU used to fit, marked by a hollow blue socket). On
// DISHEARTENED the heart cracks, the right lobe lets go, and the frame holds the unclosed,
// broken heart with MISSING: YOU. 125.86 cuts to ILLEGAL.
// Cool green / blue / white on deep ink. No red.
import {
  COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  rgba, hash1, mixHex, FONT, mono, line, dot, measureText, fitSize,
} from '../lib.js';
import {
  base, overline, drawLyric, lyricBacking, softGlow, bandKeyword, CUE, RED,
} from '../after/common.js';
import {
  orbitCam, shakeCam, rotX, rotY, rotZ, line3, poly3, glowPoly3, glow3, sphere3, ring3, dust3,
} from './engine3d.js';

const T0 = 118.52, T1 = 125.86;
const T_FR = CUE.fragments;          // 121.66  FRAGMENTS
const T_MAY = CUE.maybe;             // 122.20  Then maybe
const T_DIS = CUE.disheartened;      // 125.15  DISHEARTENED
const T_SING = 125.62;                // red singularity: EXCEPTION cracks + eye slit tear open
const EYE_X = 1190, EYE_Y = 216;      // GOD's eye position (matches illegal.js EX/EY)
const EYE_W = [-0.45, 2.15, 0.16];    // world point that projects to ~(1190,216) at 125.86
// red EXCEPTION cracks (screen space): from the eye slit down over the broken heart and outwards
const RED_CRACKS = [
  { pts: [[1188, 232], [1150, 268], [1104, 272], [1080, 318], [1024, 334], [994, 378], [938, 398], [894, 446], [846, 476], [808, 528]], t0: 0.00, dur: 0.16, w: 2.6 },
  { pts: [[1196, 232], [1232, 266], [1288, 272], [1312, 320], [1362, 340], [1390, 392], [1442, 406], [1482, 446]], t0: 0.02, dur: 0.14, w: 2.4 },
  { pts: [[1178, 250], [1140, 302], [1148, 350], [1102, 392], [1116, 444], [1078, 496], [1088, 548], [1058, 598]], t0: 0.03, dur: 0.16, w: 2.2 },
  { pts: [[1210, 252], [1242, 312], [1226, 362], [1264, 416], [1242, 470], [1274, 522], [1252, 570], [1290, 618]], t0: 0.04, dur: 0.15, w: 2.2 },
  { pts: [[1180, 226], [1132, 204], [1088, 214], [1044, 186], [1002, 196], [960, 170]], t0: 0.01, dur: 0.12, w: 1.8 },
  { pts: [[1206, 224], [1252, 204], [1296, 214], [1340, 186], [1388, 196], [1434, 172]], t0: 0.02, dur: 0.12, w: 1.8 },
  { pts: [[1262, 470], [1318, 492], [1352, 530], [1412, 540], [1440, 586]], t0: 0.06, dur: 0.13, w: 1.8 },
  { pts: [[1088, 548], [1032, 572], [1002, 618], [948, 630], [916, 672]], t0: 0.07, dur: 0.13, w: 1.8 },
];
const T_BURST = 119.42;              // the ring bursts just before "If I can erase…" (119.50)
const T_SCAN0 = 119.58, T_SCAN1 = 121.42;
const N = 64, SURV = 26, HS = 32;
const MISSING = [0, 1, 2, 10, 11, 31];  // six empty heart slots: a torn top-centre notch + the right flank (YOU's place)
const HB = 0.168;                     // heart world scale (screen ≈ 600 × 440 px)
const YC = 0.70;                      // heart centre height (world)
const C0 = [0, 0.42, 0];              // ring centre (matches the ME ring at the end of ISOLATION)
const R_RING = 1.05;                  // ring radius at the handoff

/* ------------------------------------------------------------------ helpers */
const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function basisOf(n) {
  const ref = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = nrm(crs(ref, n)); const v = nrm(crs(n, u));
  return [u, v];
}
function ringPts(c, r, n, a0, a1, seg) {
  const [u, v] = basisOf(n); const out = [];
  for (let i = 0; i <= seg; i++) {
    const a = lerp(a0, a1, i / seg), ca = Math.cos(a), sa = Math.sin(a);
    out.push([c[0] + (u[0] * ca + v[0] * sa) * r, c[1] + (u[1] * ca + v[1] * sa) * r, c[2] + (u[2] * ca + v[2] * sa) * r]);
  }
  return out;
}
// heart outline in world XY (screen x = -world x → negative world x is screen-right; gap = right lobe)
const hx = (u) => -16 * Math.pow(Math.sin(u), 3) * HB;
const hy = (u) => (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * HB + YC;
function heartW(u, z = 0) { return [hx(u), hy(u), z]; }
function heartTan(u) {
  const a = heartW(u - 0.03), b = heartW(u + 0.03);
  return nrm([b[0] - a[0], b[1] - a[1], 0]);
}
const pulse = (t, t0, d = 0.2) => (t >= t0 ? Math.exp(-(t - t0) / d) : 0);

function inkPool(ctx, x, y, rx, ry, a) {
  if (a <= 0.004) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
  g.addColorStop(0, `rgba(3,6,5,${0.94 * a})`); g.addColorStop(0.60, `rgba(3,6,5,${0.74 * a})`); g.addColorStop(1, 'rgba(3,6,5,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore();
}

/* ------------------------------------------------------------------ shards */
const SHARDS = (() => {
  const all = [];
  for (let i = 0; i < N; i++) {
    const h1 = hash1(i * 1.37 + 11.2), h2 = hash1(i * 2.71 + 4.8), h3 = hash1(i * 5.19 + 7.3);
    const h4 = hash1(i * 3.33 + 1.9), h5 = hash1(i * 9.41 + 0.7);
    const theta = -PI / 2 + (i + (h1 - 0.5) * 0.45) / N * TAU;
    const rank = hash1(i * 3.37 + 1.7);
    const cr = hash1(i * 7.7 + 3.1);
    all.push({
      i, h2, h3, h4, h5, theta, rank,
      surv: false,
      color: cr < 0.40 ? COL.greenHot : cr < 0.62 ? COL.green : cr < 0.80 ? COL.white : cr < 0.94 ? COL.blueHot : COL.blue,
      hot: cr < 0.40 ? COL.white : cr < 0.80 ? COL.greenHot : COL.blueHot,
      Ls: 0.104 + 0.020 * h2, Ws: 0.070 + 0.018 * h3, Ts: 0.066 + 0.020 * h4,   // ring phase (tiles the ME ring)
      Lb: 0.44 + 0.10 * h2, Wb: 0.14 + 0.04 * h3, Tb: 0.11 + 0.05 * h4,         // chunky glass shards after the burst / in the heart
      hitP: ((((theta + PI / 2) % TAU) + TAU) % TAU) / TAU,
    });
  }
  const ranked = all.slice().sort((a, b) => a.rank - b.rank);
  const keep = new Set(ranked.slice(0, SURV).map(f => f.i));
  const present = [...Array(HS).keys()].filter(s => !MISSING.includes(s));
  let k = 0;
  for (const f of all) {
    f.surv = keep.has(f.i);
    if (f.surv) {
      const s = present[k++];
      f.slot = s;
      f.uc = ((s + 0.5) / HS) * TAU;
      f.hPos = heartW(f.uc, 0);
      f.hTan = heartTan(f.uc);
      f.aStart = 0.02 + f.h5 * 0.22;
      f.aDur = 0.82 + 0.24 * f.h3;
      f.right = f.uc > 0 && f.uc < PI;        // the broken (screen-right) lobe lets go at DISHEARTENED
      f.hitT = T_SCAN0 + f.hitP * (T_SCAN1 - T_SCAN0) + 0.03;
    } else {
      f.hitT = T_SCAN0 + f.hitP * (T_SCAN1 - T_SCAN0) + 0.04;
    }
  }
  return all;
})();

/* fracture lines at DISHEARTENED (world XY, heart space; screen-right = negative world x) */
const CRACKS = [
  { pts: [[-0.12, 1.58], [-0.42, 1.28], [-0.30, 0.98], [-0.70, 0.66], [-0.54, 0.30], [-0.92, -0.04], [-0.74, -0.48], [-1.06, -0.90], [-0.70, -1.34], [-0.56, -1.78], [-0.22, -2.10]], t0: 0.00, dur: 0.40, w: 2.3, col: COL.blueHot },
  { pts: [[-2.52, 1.26], [-2.06, 1.02], [-1.92, 0.58], [-1.46, 0.44], [-1.30, 0.04], [-0.98, -0.12]], t0: 0.10, dur: 0.34, w: 1.9, col: COL.blue },
  { pts: [[0.54, 1.34], [0.36, 0.94], [0.54, 0.50], [0.30, 0.18], [0.42, -0.16]], t0: 0.08, dur: 0.34, w: 1.7, col: COL.blueHot },
  { pts: [[0.06, -1.02], [-0.28, -1.36], [0.04, -1.66], [-0.24, -1.94], [-0.04, -2.22]], t0: 0.16, dur: 0.30, w: 1.7, col: COL.blue },
  { pts: [[1.96, 0.94], [1.56, 0.64], [1.72, 0.22], [1.34, -0.10], [1.50, -0.56], [1.12, -0.92]], t0: 0.06, dur: 0.36, w: 1.7, col: COL.blueHot },
  { pts: [[-1.90, 1.04], [-1.55, 1.10], [-1.30, 0.84], [-0.95, 0.92]], t0: 0.22, dur: 0.28, w: 1.4, col: COL.white },
  { pts: [[-1.92, 2.02], [-1.66, 1.70], [-1.80, 1.36], [-1.46, 1.10], [-1.36, 0.70], [-1.02, 0.52]], t0: 0.14, dur: 0.34, w: 2.0, col: COL.blueHot },
  { pts: [[0.90, -0.66], [0.62, -0.34], [0.78, 0.02], [0.46, 0.26], [0.52, 0.62]], t0: 0.26, dur: 0.30, w: 1.7, col: COL.blue },
];

function camAt(t) {
  const u = smooth(clamp((t - T0) / (T1 - T0)));
  const dk = smooth(clamp((t - T_DIS) / 0.42));
  const sk = smooth(clamp((t - T_SING) / 0.22));
  return orbitCam({
    target: [0, lerp(0.20, 0.36, smooth(clamp((t - T0) / 1.0))) + 0.12 * sk, 0],
    r: lerp(10.15, 9.75, u) - 0.30 * dk - 0.38 * sk,
    azim: 0.28 + 0.14 * u + 0.02 * dk, elev: lerp(0.37, 0.31, u) + 0.02 * sk,
    f: 1185 + 50 * u, cx: 1122, cy: 468,
    roll: 0.016 * Math.sin((t - T0) * 1.3 + 0.3) + 0.032 * dk * Math.sin((t - T_DIS) * 8.5) + 0.020 * sk * Math.sin((t - T_SING) * 15),
    near: 0.8, far: 40,
  });
}

/* one thick glass shard: front quad (fill + glow edges), back quad, 4 struts, inner highlight */
function shard(ctx, cam, c, ang, L, W, T, col, hot, alpha, flash) {
  if (alpha <= 0.012) return;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const P = (u, v, w) => [c[0] + ca * u * L - sa * v * W, c[1] + sa * u * L + ca * v * W, c[2] + w * T];
  const F = [P(-0.5, -0.5, 0.5), P(0.5, -0.5, 0.5), P(0.5, 0.5, 0.5), P(-0.5, 0.5, 0.5)];
  const B = [P(-0.5, -0.5, -0.5), P(0.5, -0.5, -0.5), P(0.5, 0.5, -0.5), P(-0.5, 0.5, -0.5)];
  const fp = F.map(p => cam.project(p));
  if (fp.some(p => !p)) return;
  // glass fill on the front face
  ctx.save();
  ctx.beginPath(); ctx.moveTo(fp[0][0], fp[0][1]);
  for (let i = 1; i < 4; i++) ctx.lineTo(fp[i][0], fp[i][1]);
  ctx.closePath();
  const grd = ctx.createLinearGradient(fp[0][0], fp[0][1], fp[2][0], fp[2][1]);
  grd.addColorStop(0, rgba(col, (0.36 + 0.26 * flash) * alpha));
  grd.addColorStop(0.55, rgba(col, (0.17 + 0.20 * flash) * alpha));
  grd.addColorStop(1, rgba(mixHex(col, COL.ink, 0.6), 0.20 * alpha));
  ctx.fillStyle = grd; ctx.fill();
  ctx.restore();
  // front outline glow + back outline + struts
  glowPoly3(ctx, cam, F, { color: hot, alpha: (0.90 + 0.25 * flash) * alpha, width: 1.45 + 0.5 * flash, under: 0.24, closed: true, fogMin: 0.20 });
  glowPoly3(ctx, cam, B, { color: col, alpha: 0.46 * alpha, width: 1.05, under: 0.18, closed: true, fogMin: 0.20 });
  for (let i = 0; i < 4; i++) line3(ctx, cam, F[i], B[i], { color: col, alpha: 0.52 * alpha, width: 1.1, fade: false });
  // bright inner highlight (a glint along the long axis)
  const h0 = P(-0.36, -0.16, 0.5), h1 = P(0.34, -0.16, 0.5);
  line3(ctx, cam, h0, h1, { color: COL.white, alpha: (0.42 + 0.3 * flash) * alpha, width: 1.25, fade: false });
}

/* ------------------------------------------------------------------ main */
export function drawFragments(ctx, t) {
  if (t < T0 - 0.06 || t >= T1) return;
  ctx.save();
  const cam = camAt(t);
  const u = (t - T0) / (T1 - T0);
  const h0 = Math.exp(-Math.max(0, t - T0) / 0.13);          // ISOLATION handoff glow
  const disK = smooth(clamp((t - T_DIS) / 0.42));             // DISHEARTENED crack / collapse
  const hitK = pulse(t, T_DIS, 0.16);
  const scanOn = smooth(clamp((t - (T_SCAN0 - 0.10)) / 0.14)) * (1 - smooth(clamp((t - T_SCAN1) / 0.12)));
  const sp = clamp((t - T_SCAN0) / (T_SCAN1 - T_SCAN0));
  const scanA = -PI / 2 + TAU * sp;
  const rot = 0.30 * (t - T0);
  const sizeK = easeOutCubic(clamp((t - T_BURST) / 0.50));     // shards grow from ring tiles to thick pieces
  const singK = smooth(clamp((t - T_SING) / 0.22));            // red singularity: 0 → 1 over 125.62–125.84

  base(ctx, t, { grid: 0.44 * (1 - 0.55 * singK), warm: 0.04 * (1 - 0.70 * singK) });

  /* ---- cold haze / dust ---- */
  softGlow(ctx, 1122, 440, 580, COL.blue, (0.075 + 0.05 * disK + 0.05 * h0) * (1 - 0.85 * singK));
  softGlow(ctx, 1122, 470, 320, COL.green, (0.040 + 0.035 * (1 - disK)) * (1 - 0.9 * singK));
  dust3(ctx, cam, t, { n: 54, spread: [14, 9, 9], center: [0.3, 0.8, -1.6], color: COL.blue, alpha: 0.34 * (1 - 0.72 * singK), size: 1.35, drift: 0.16, seed: 53 });
  dust3(ctx, cam, t, { n: 26, spread: [11, 7, 7], center: [0, 0.7, -1.0], color: COL.white, alpha: 0.26 * (1 - 0.72 * singK), size: 1.2, drift: 0.14, seed: 67 });

  /* ---- faint field rings (the scan field) behind the shards ---- */
  {
    const fa = smooth(clamp((t - 119.4) / 0.4)) * (1 - 0.65 * disK) * (1 - 0.92 * singK);
    ring3(ctx, cam, { c: [0, 0.42, 0], r: 2.62, normal: [0.06, 0.10, 0.99], color: COL.blue, alpha: 0.24 * fa, width: 1.1, seg: 140, ticks: 64, tickLen: 0.075, tickColor: COL.blueHot });
    ring3(ctx, cam, { c: [0, 0.42, 0], r: 3.18, normal: [0.06, 0.10, 0.99], color: COL.blue, alpha: 0.11 * fa, width: 1.0, seg: 140 });
    // a second, tilted orbit-style ring behind (depth cue, like the isolation orbit)
    ring3(ctx, cam, { c: [0, 0.36, 0], r: 3.35, normal: [0.30, 0.90, 0.32], color: COL.blueDim, alpha: 0.34 * smooth(clamp((t - T0) / 0.4)) * (1 - 0.4 * disK) * (1 - 0.92 * singK), width: 1.0, seg: 150, ticks: 36, tickLen: 0.09, tickColor: COL.blue });
  }

  /* ---- scan field ring + beam (during the erasure) ---- */
  if (scanOn > 0.01) {
    // circular scan rail in the shard plane
    ring3(ctx, cam, { c: [0, 0.42, 0], r: 2.42, normal: [0.06, 0.10, 0.99], color: COL.blueHot, alpha: 0.34 * scanOn, width: 1.4, seg: 140 });
    // trailing arc behind the beam
    for (let tr = 0; tr < 3; tr++) {
      const back = tr * 0.15;
      const pts = [];
      for (let j = 0; j <= 18; j++) {
        const a = scanA - 0.62 + back + (0.62 - back) * (j / 18);
        pts.push([Math.cos(a) * 2.42, 0.42 + Math.sin(a) * 2.42, 0.02]);
      }
      glowPoly3(ctx, cam, pts, { color: tr === 0 ? COL.white : COL.blueHot, alpha: (0.86 - tr * 0.27) * scanOn, width: 3.4 - tr * 0.8, under: 0.26, fogMin: 0.2 });
    }
    // radial blade from the centre out through the field
    const b0 = [-Math.cos(scanA) * 0.55, 0.42 + Math.sin(scanA) * 0.55, 0.02];
    const b1 = [-Math.cos(scanA) * 3.25, 0.42 + Math.sin(scanA) * 3.25, 0.02];
    // (world x sign is irrelevant for a symmetric radial blade: use cos/sin directly)
    const b0w = [Math.cos(scanA) * 1.02, 0.42 + Math.sin(scanA) * 1.02, 0.02];
    const b1w = [Math.cos(scanA) * 3.05, 0.42 + Math.sin(scanA) * 3.05, 0.02];
    glowPoly3(ctx, cam, [b0w, b1w], { color: COL.white, alpha: 0.62 * scanOn, width: 2.3, under: 0.24, fogMin: 0.2 });
    glow3(ctx, cam, [Math.cos(scanA) * 2.42, 0.42 + Math.sin(scanA) * 2.42, 0.03], 9, COL.white, 0.9 * scanOn);
    glow3(ctx, cam, [Math.cos(scanA) * 3.05, 0.42 + Math.sin(scanA) * 3.05, 0.03], 7, COL.blueHot, 0.85 * scanOn);
  }

  /* ---- the shards ---- */
  let alive = 0;
  for (const f of SHARDS) {
    const th = f.theta + rot;
    // ring position (before the burst)
    const rR = R_RING * (1 + 0.012 * Math.sin(t * 3.1 + f.i * 0.3));
    const ringPos = [Math.cos(th) * rR, 0.42 + Math.sin(th) * rR, 0.0];
    const ringAng = th + PI / 2;
    // float position (constellation after the burst)
    const phi = th + 0.64 + (f.h2 - 0.5) * 0.30;
    const rf = 2.06 + 0.72 * f.h3;
    const flPos = [Math.cos(phi) * rf, 0.42 + Math.sin(phi) * rf + (f.h4 - 0.5) * 0.52, -0.85 + 1.7 * f.h2 + 0.10 * Math.sin(t * 0.8 + f.i)];
    const flAng = phi + PI / 2 + (f.h4 - 0.5) * 0.55;

    let pos, ang, alpha = 1, flash = 0, sScale = 1;
    const bK = easeOutCubic(clamp((t - T_BURST) / 0.56));
    // --- ring → float
    pos = [lerp(ringPos[0], flPos[0], bK), lerp(ringPos[1], flPos[1], bK), lerp(ringPos[2], flPos[2], bK) + Math.sin(bK * PI) * 0.35 * (f.h2 - 0.5)];
    ang = lerp(ringAng, flAng, bK);
    // --- scan hit: survivors flash, the rest are erased
    const hitAge = t - f.hitT;
    const dead = f.surv ? 0 : smooth(clamp(hitAge / 0.22));
    if (f.surv) flash = hitAge >= 0 ? Math.exp(-hitAge / 0.10) : 0;
    else if (hitAge >= 0) {
      // blow outward a little while dissolving
      const rd = [pos[0], pos[1] - 0.42, pos[2]];
      const rl = Math.hypot(rd[0], rd[1], rd[2]) || 1;
      pos = [pos[0] + rd[0] / rl * 0.42 * dead, pos[1] + rd[1] / rl * 0.42 * dead + 0.14 * dead, pos[2] + (f.h4 - 0.5) * 0.8 * dead];
      ang += (f.h4 - 0.5) * 1.4 * dead;
      alpha *= (1 - dead);
    }
    // --- float → heart (survivors, from "Then maybe")
    if (f.surv) {
      const ast = T_MAY - 0.06 + f.aStart;
      const au = easeInOutCubic(clamp((t - ast) / f.aDur));
      if (au > 0) {
        const hAng = Math.atan2(f.hTan[1], f.hTan[0]);
        // shortest-path angle blend
        let dA = hAng - flAng; dA = Math.atan2(Math.sin(dA), Math.cos(dA));
        const hx0 = f.hPos[0] + 0.012 * Math.sin(t * 2.2 + f.i * 0.7);
        const hy0 = f.hPos[1] + 0.012 * Math.cos(t * 2.0 + f.i * 0.5);
        const lift = Math.sin(au * PI);
        pos = [lerp(flPos[0], hx0, au) + lift * 0.10 * Math.sin(f.i * 1.7), lerp(flPos[1], hy0, au) + lift * 0.10 * (f.h4 - 0.5),
          lerp(flPos[2], 0.0, au) + lift * (0.55 + 0.45 * f.h3)];
        ang = lerp(flAng, flAng + dA, au) + lift * 0.5 * (f.h4 - 0.5);
        // --- DISHEARTENED: the right lobe (screen right = missing side) lets go; whole heart shivers
        if (disK > 0) {
          const cxp = 0, cyp = YC + 0.10;
          const rx = pos[0] - cxp, ry = pos[1] - cyp; const rl = Math.hypot(rx, ry) || 1;
          const go = f.right ? 1 : 0.25;
          pos[0] += rx / rl * disK * go * (0.22 + 0.42 * f.h4) + 0.032 * disK * Math.sin(t * 21 + f.i * 1.9) * go;
          pos[1] += ry / rl * disK * go * (0.16 + 0.32 * f.h4) + 0.026 * disK * Math.cos(t * 18 + f.i * 1.3) * go;
          pos[2] += disK * go * (f.h5 - 0.5) * 0.55;
          ang += disK * go * (f.h4 - 0.5) * 1.15;
        }
        // --- RED SINGULARITY: right-lobe and blue shards are pulled up first, into the eye slit
        if (t > T_SING - 0.03) {
          const sStart = T_SING + 0.01 + (f.right ? 0.0 : 0.05) + ((f.color === COL.blue || f.color === COL.blueHot) ? -0.02 : 0) + f.h5 * 0.06;
          const sK = smooth(clamp((t - sStart) / 0.16));
          if (sK > 0) {
            const sw = sK * sK;
            const ang2 = f.h4 * TAU + (t - T_SING) * 3.4;
            const rr = 0.20 + 0.62 * (1 - sK);
            const tg = [EYE_W[0] + Math.cos(ang2) * rr * 0.5, EYE_W[1] + Math.sin(ang2) * rr * 0.42, EYE_W[2] + 0.08];
            pos = [lerp(pos[0], tg[0], sw), lerp(pos[1], tg[1], sw), lerp(pos[2], tg[2], sw)];
            ang += sK * 2.8 * (f.h4 - 0.5);
            sScale = 1 - 0.88 * sK;
            alpha *= 1 - smooth(clamp((t - (T_SING + 0.065 + 0.035 * f.h5)) / 0.085));
          }
        }
      }
    }
    // --- survivor hit flash scale is applied through alpha / flash
    alpha *= (0.92 + 0.08 * h0);
    if (alpha <= 0.012) continue;
    // colour cools at DISHEARTENED, then burns red as the singularity takes it
    const singRed = smooth(clamp((t - T_SING) / 0.13));
    const col = mixHex(mixHex(f.color, COL.blueHot, 0.42 * disK), RED.main, 0.92 * singRed);
    const hot = mixHex(mixHex(f.hot, COL.white, 0.45 * disK), RED.hot, 0.92 * singRed);

    // erase sparks (non-survivors) — a few bright motes flying off
    if (!f.surv && hitAge > 0 && hitAge < 0.55) {
      const q = clamp(hitAge / 0.55);
      for (let s = 0; s < 3; s++) {
        const aa = f.h4 * TAU + s * 2.1, rr = 0.25 + 0.75 * q;
        glow3(ctx, cam, [pos[0] + Math.cos(aa) * rr, pos[1] + Math.sin(aa) * rr * 0.8 + 0.25 * q, pos[2] + 0.2], 3.4 - 1.6 * q, s === 0 ? COL.white : COL.blueHot, (1 - q) * 0.8);
      }
    }
    alive += f.surv ? 1 : (1 - dead);

    // a faint ghost of the erased shard drifts away as dust (very short)
    shard(ctx, cam, pos, ang, lerp(f.Ls, f.Lb, sizeK) * (1 + 0.20 * flash) * sScale, lerp(f.Ws, f.Wb, sizeK) * sScale, lerp(f.Ts, f.Tb, sizeK) * sScale, col, hot, alpha, flash);
  }
  // integrity counts the 26 survivors until the very end (the red singularity eats them, not the scan)
  const aliveN = SHARDS.reduce((n, f) => n + (f.surv ? 1 : 1 - smooth(clamp((t - f.hitT) / 0.22))), 0);
  const integrity = clamp(aliveN / N, 0, 1);
  const pct = Math.round(integrity * 100);

  /* ---- hollow blue socket at the gap = where YOU used to fit ---- */
  {
    const ga = smooth(clamp((t - (T_MAY + 0.55)) / 0.55)) * (1 - smooth(clamp((t - 125.66) / 0.12)));
    if (ga > 0.01) {
      const pulseA = 0.74 + 0.22 * Math.sin(t * 3.4 + 0.6);
      const a = ga * (0.80 + 0.32 * disK) * pulseA;
      const gc = [heartW(0.28)[0] + 0.02, heartW(0.28)[1] + 0.34, 0.20];
      const gn = [0.14, 0.34, 0.93];
      // dashed hollow ring
      for (let j = 0; j < 24; j++) {
        if (j % 2 === 1) continue;
        const a0 = (j / 24) * TAU + 0.12 * Math.sin(t * 0.9), a1 = a0 + (TAU / 24) * 0.62;
        poly3(ctx, cam, ringPts(gc, 0.52, gn, a0, a1, 4), { color: COL.blueHot, alpha: 1.0 * a, width: 1.9, fogMin: 0.2 });
      }
      // hollow square seat
      const h = 0.15, ry0 = 0.38 * Math.sin(t * 0.9);
      const sq = [[-h, -h, 0], [h, -h, 0], [h, h, 0], [-h, h, 0]].map(p => {
        const q = rotY(p, ry0); return [gc[0] + q[0], gc[1] + q[1], gc[2] + q[2] + 0.02];
      });
      glowPoly3(ctx, cam, sq, { color: COL.blueHot, alpha: 1.05 * a, width: 2.1, under: 0.26, closed: true, fogMin: 0.2 });
      glow3(ctx, cam, gc, 12 + 7 * disK, COL.blueHot, 0.62 * a);
      const q = cam.project([gc[0], gc[1] - 0.72, gc[2]]);
      if (q) mono(ctx, 'YOU', q[0], q[1] + 10, { size: 10.4, color: COL.blueHot, alpha: 0.94 * a, align: 'center', tracking: 2.6, weight: 500 });
    }
  }

  /* ---- cracks at DISHEARTENED ---- */
  if (t > T_DIS - 0.02) {
    const cg = smooth(clamp((t - T_DIS) / 0.14)) * (1 - smooth(clamp((t - 125.74) / 0.10)));
    const singCol = smooth(clamp((t - T_SING + 0.03) / 0.10));
    if (cg > 0.01) {
    softGlow(ctx, 1122 + 60, 470, 330, mixHex(COL.blueHot, RED.main, singCol), 0.10 * cg + 0.06 * hitK);
    for (const cr of CRACKS) {
      const k = clamp((t - (T_DIS + cr.t0)) / cr.dur);
      if (k <= 0) continue;
      const pts = cr.pts.map(p => [p[0], p[1], 0.075]);
      // partial polyline
      const nSeg = pts.length - 1, fpos = k * nSeg, full = Math.floor(fpos), frac = fpos - full;
      const out = [];
      for (let i = 0; i <= full && i < pts.length; i++) out.push(pts[i]);
      if (full < nSeg && out.length) {
        const A = pts[full], B = pts[full + 1];
        out.push([lerp(A[0], B[0], frac), lerp(A[1], B[1], frac), 0.075]);
      }
      if (out.length < 2) continue;
      const cc = mixHex(cr.col, RED.main, singCol), ch = mixHex(COL.white, RED.hot, singCol);
      glowPoly3(ctx, cam, out, { color: cc, alpha: 0.98 * cg, width: cr.w + 0.8 * cg, under: 0.36, fogMin: 0.2 });
      glowPoly3(ctx, cam, out, { color: ch, alpha: 0.55 * cg, width: (cr.w + 0.8 * cg) * 0.42, under: 0.0, fogMin: 0.2 });
      const tip = out[out.length - 1];
      glow3(ctx, cam, tip, 7 + 5 * hitK + 3 * disK, ch, 0.86 * cg);
    }
    // tear light along the open gap (top notch) and the torn right flank, growing as the heart gives way
    softGlow(ctx, 1130, 300, 230, COL.blueHot, 0.11 * disK * (1 - 0.6 * singCol));
    softGlow(ctx, 1338, 470, 170, COL.blueHot, 0.11 * disK * (1 - 0.6 * singCol));
    // last drop of light leaving the heart
    softGlow(ctx, 1122, 500, 200, COL.blue, 0.11 * disK * (1 - 0.6 * singCol));
    }
  }

  /* ---- entry afterglow from ISOLATION ---- */
  if (h0 > 0.01) {
    softGlow(ctx, 1122, 452, 300, COL.greenHot, 0.16 * h0);
    ring3(ctx, cam, { c: C0, r: R_RING + 0.4 * (1 - h0), normal: [0.10, 0.16, 0.98], color: COL.white, alpha: 0.42 * h0, width: 2.0, seg: 120 });
  }

  /* ================================================================ HUD / 2D */
  const uiA = smooth(clamp((t - T0) / 0.20));
  const hudFade = 1 - smooth(clamp((t - 125.74) / 0.10));     // DISHEARTENED HUD wraps up 125.74–125.84
  const dangerK = smooth(clamp((t - 125.68) / 0.12));         // blue → red shift

  // overline
  {
    const a = smooth(clamp((t - (T0 - 0.02)) / 0.11)) * hudFade;
    if (a > 0.01) {
      let right = 'ME / INTACT';
      if (t >= T_SCAN0 - 0.06) right = 'SCAN / ERASING';
      if (t >= T_FR) right = '26 / 64 SURVIVING';
      if (t >= T_MAY) right = 'REBUILD / INCOMPLETE';
      if (t >= T_MAY + 1.0) right = 'MISSING: YOU';
      if (t >= T_SING) right = 'EXCEPTION / SINGULARITY';
      overline(ctx, '13.0', 'FRAGMENTS / DISHEARTENED', a, mixHex(COL.blue, RED.main, 0.8 * dangerK), right);
    }
  }

  // lyric backing + lyrics (L71, L72, L74, L75; L73 FRAGMENTS & L76 DISHEARTENED are band words)
  lyricBacking(ctx, 0.86 * uiA, 236, 582, 930);
  drawLyric(ctx, t, 'L71', { out: 119.42, outDur: 0.10, hi: COL.white, rest: COL.white, colors: { If: COL.white, I: COL.blueHot, can: COL.white } });
  drawLyric(ctx, t, 'L72', { y: 320, size: 68, maxW: 700, out: 121.54, outDur: 0.10, hi: COL.white, rest: COL.white, colors: { If: COL.white, I: COL.white, can: COL.white, erase: COL.blueHot, all: COL.white, the: COL.white, pointless: COL.blueHot } });
  drawLyric(ctx, t, 'L74', { out: 123.02, outDur: 0.10, hi: COL.white, rest: COL.white, colors: { Then: COL.white, maybe: COL.blueHot } });
  drawLyric(ctx, t, 'L75', { y: 320, size: 56, maxW: 598, out: 125.06, outDur: 0.10, hi: COL.white, rest: COL.white, colors: { Then: COL.white, maybe: COL.white, you: COL.blueHot, "won't": COL.white, leave: COL.white, me: COL.greenHot, so: COL.white } });

  // OUTPUT band — FRAGMENTS (121.66) → DISHEARTENED (125.15, held to the cut)
  bandKeyword(ctx, t, {
    str: 'FRAGMENTS', start: T_FR, out: 122.94, maxSize: 232, maxW: 1360, tracking: 9,
    x: 148, y: 958, color: COL.white, accent: COL.blue,
    label: 'OUTPUT 13.0  /  FRAGMENTS', index: '26 / 64 SURVIVING  /  INTEGRITY 041%',
    labelColor: COL.blueHot, indexColor: COL.whiteDim,
  });
  {
    const bandA = 1 - smooth(clamp((t - 125.74) / 0.115));
    if (bandA > 0.005) bandKeyword(ctx, t, {
      str: 'DISHEARTENED', start: T_DIS, out: 125.95, alpha: bandA, maxSize: 228, maxW: 1380, tracking: 6,
      x: 148, y: 958, color: mixHex(COL.white, RED.hot, 0.5 * dangerK), accent: mixHex(COL.blueHot, RED.main, 0.92 * dangerK),
      label: t >= T_SING ? 'OUTPUT 13.0  /  EXCEPTION' : 'OUTPUT 13.0  /  DISHEARTENED',
      index: t >= T_SING ? 'MISSING: YOU  /  SINGULARITY' : 'MISSING: YOU  /  HEART INCOMPLETE',
      labelColor: mixHex(COL.blueHot, RED.main, 0.92 * dangerK), indexColor: mixHex(COL.whiteDim, RED.hot, 0.7 * dangerK),
    });
  }

  // ---- fragment integrity block (bottom-left) ----
  {
    const a = smooth(clamp((t - (T0 + 0.06)) / 0.22)) * hudFade;
    if (a > 0.01) {
      const x = 150, w = 256;
      inkPool(ctx, 300, 648, 292, 78, 0.72 * a);
      line(ctx, x - 10, 594, x - 10, 704, COL.blueHot, 0.56 * a, 1.4);
      mono(ctx, 'FRAGMENT INTEGRITY', x, 600, { size: 9.4, color: COL.blueHot, alpha: 0.88 * a, tracking: 2.4, weight: 500 });
      mono(ctx, String(pct).padStart(3, '0') + '%', x + w, 600, { size: 12.4, color: pct <= 42 ? COL.blueHot : COL.white, alpha: 0.96 * a, align: 'right', tracking: 1.8, weight: 500 });
      // integrity bar
      const bx0 = x, bw = w, by = 614;
      line(ctx, bx0, by, bx0 + bw, by, COL.blueDim, 0.85 * a, 1);
      for (let k = 0; k <= 8; k++) line(ctx, bx0 + (k / 8) * bw, by - 3, bx0 + (k / 8) * bw, by + 3, k === 8 ? COL.blueHot : COL.blue, 0.55 * a, 1);
      const fill = bw * integrity;
      line(ctx, bx0, by, bx0 + Math.max(1, fill), by, pct <= 42 ? COL.blueHot : COL.greenHot, 0.95 * a, 3.4);
      softGlow(ctx, bx0 + fill, by, 12, pct <= 42 ? COL.blueHot : COL.greenHot, 0.55 * a);
      dot(ctx, bx0 + fill, by, 2.4, COL.white, 0.95 * a);
      // rows
      let status = 'SCAN  /  STANDBY';
      if (t >= T_SCAN0 - 0.06 && t < T_SCAN1 + 0.16) status = 'SCAN  /  ERASING';
      else if (t >= T_SCAN1 + 0.16 && t < T_MAY - 0.02) status = 'SCAN  /  COMPLETE';
      else if (t >= T_MAY - 0.02 && t < T_MAY + 1.12) status = 'REBUILD  /  IN PROGRESS';
      else if (t >= T_MAY + 1.12) status = 'REBUILD  /  INCOMPLETE';
      mono(ctx, status, x, 642, { size: 9.8, color: COL.whiteDim, alpha: 0.82 * a, tracking: 2.2, weight: 500 });
      mono(ctx, Math.round(aliveN) + ' / 64', x + w, 642, { size: 9.8, color: COL.blueHot, alpha: 0.86 * a, align: 'right', tracking: 1.8, weight: 500 });
      const missOn = t >= T_MAY + 0.9;
      const mp = missOn ? (0.74 + 0.26 * Math.sin(t * 3.4 + 0.6)) : 0;
      mono(ctx, 'MISSING', x, 661, { size: 9.8, color: missOn ? COL.blueHot : COL.blueDim, alpha: (missOn ? 0.95 : 0.5) * a, tracking: 2.2, weight: 500 });
      mono(ctx, missOn ? 'YOU' : '—  —  —', x + w, 661, { size: 10.2, color: missOn ? COL.blueHot : COL.blueDim, alpha: (missOn ? (0.95 * (0.7 + 0.3 * mp)) : 0.45) * a, align: 'right', tracking: 2.2, weight: 500 });
      line(ctx, x, 676, x + w, 676, COL.blueDim, 0.7 * a, 1);
      let foot = 'ALL FRAGMENTS INDEXED';
      if (t >= T_SCAN0 - 0.06) foot = 'ERASING POINTLESS FRAGMENTS';
      if (t >= T_SCAN1 + 0.16) foot = '26 SURVIVORS / AWAITING REBUILD';
      if (t >= T_MAY + 1.12) foot = 'HEART  /  INCOMPLETE';
      if (t >= T_DIS) foot = 'HEART  /  FRACTURED';
      if (t >= T_SING) foot = 'EXCEPTION  /  SINGULARITY';
      mono(ctx, foot, x, 690, { size: 8.8, color: t >= T_SING ? RED.main : t >= T_DIS ? COL.blueHot : COL.blue, alpha: 0.82 * a, tracking: 2.2, weight: 500 });
    }
  }

  // ---- stage readout, bottom-right ----
  {
    const a = smooth(clamp((t - (T0 + 0.08)) / 0.22)) * hudFade;
    if (a > 0.01) {
      let rt = 'SCAN  /  STANDBY';
      if (t >= T_BURST) rt = 'SHATTER  /  SCANNING';
      if (t >= T_FR) rt = 'FRAGMENTS  /  26 OF 64';
      if (t >= T_MAY + 1.0) rt = 'MISSING: YOU';
      if (t >= T_DIS) rt = 'MISSING: YOU  /  FRACTURED';
      if (t >= T_SING) rt = 'EXCEPTION  /  COLLAPSING';
      const rc = mixHex(t >= T_MAY + 1.0 ? COL.blueHot : COL.blue, RED.main, 0.9 * dangerK);
      mono(ctx, rt, 1774, 934, { size: 10, color: rc, alpha: 0.68 * a, align: 'right', tracking: 2.2, weight: 500 });
      mono(ctx, 'NODE 13 / FRAGMENTS', 1774, 912, { size: 9.2, color: COL.whiteDim, alpha: 0.4 * a, align: 'right', tracking: 2.0 });
    }
  }

  /* ================================================================ RED SINGULARITY: 125.62–125.86 → illegal 125.86 */
  if (t > T_SING - 0.04) {
    const sk = singK;
    // (1) red EXCEPTION cracks (screen space): from the slit down over the broken heart, out along both flanks
    const crFade = 1 - smooth(clamp((t - 125.80) / 0.05));
    if (crFade > 0.01) {
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const rc of RED_CRACKS) {
        const k = clamp((t - (T_SING - 0.02 + rc.t0)) / rc.dur);
        if (k <= 0) continue;
        const pts = rc.pts; const n = pts.length - 1, fp = k * n, full = Math.floor(fp), frac = fp - full;
        const out = pts.slice(0, Math.min(full + 1, pts.length));
        if (full < n) out.push([lerp(pts[full][0], pts[full + 1][0], frac), lerp(pts[full][1], pts[full + 1][1], frac)]);
        if (out.length < 2) continue;
        const draw = (col, alpha, w) => { ctx.beginPath(); ctx.moveTo(out[0][0], out[0][1]); for (let i = 1; i < out.length; i++) ctx.lineTo(out[i][0], out[i][1]); ctx.strokeStyle = rgba(col, alpha); ctx.lineWidth = w; ctx.stroke(); };
        draw(RED.main, 0.30 * crFade * sk, rc.w * 3.6);
        draw(RED.main, 0.94 * crFade, rc.w);
        draw(RED.hot, 0.88 * crFade, rc.w * 0.42);
        const tip = out[out.length - 1];
        softGlow(ctx, tip[0], tip[1], 18, RED.main, 0.55 * crFade);
      }
      ctx.restore();
    }
    // (2) the eye slit at GOD's position (1190,216): horizontal tear seam + vertical, slightly tilted lens (−0.18 rad)
    {
      const openL = easeOutCubic(clamp((t - T_SING) / 0.17));
      const openW = smooth(clamp((t - (T_SING + 0.03)) / 0.17));
      const halfL = lerp(5, 56, openL), halfW = lerp(0.8, 8.5, openW);
      const halfH = lerp(8, 72, openL);
      softGlow(ctx, EYE_X, EYE_Y, 250, RED.main, 0.36 * sk);
      softGlow(ctx, EYE_X, EYE_Y, 115, RED.hot, 0.30 * sk);
      softGlow(ctx, EYE_X, EYE_Y, 34, COL.white, 0.42 * sk);
      // horizontal elliptical deep-red haze
      ctx.save(); ctx.translate(EYE_X, EYE_Y); ctx.scale(1, 0.24);
      const hg = ctx.createRadialGradient(0, 0, 8, 0, 0, 340);
      hg.addColorStop(0, rgba(RED.main, 0.46 * sk)); hg.addColorStop(0.45, rgba(RED.deep, 0.36 * sk)); hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, 0, 340, 0, TAU); ctx.fill(); ctx.restore();
      // horizontal seam: thin red tear line (≈148 px wide at 125.86)
      ctx.save(); ctx.lineCap = 'round';
      const hgrd = ctx.createLinearGradient(EYE_X - halfH * 1.3, 0, EYE_X + halfH * 1.3, 0);
      hgrd.addColorStop(0, rgba(RED.main, 0)); hgrd.addColorStop(0.10, rgba(RED.main, 0.72 * sk)); hgrd.addColorStop(0.32, rgba(RED.main, 0.95 * sk)); hgrd.addColorStop(0.5, rgba(RED.hot, sk)); hgrd.addColorStop(0.68, rgba(RED.main, 0.95 * sk)); hgrd.addColorStop(0.90, rgba(RED.main, 0.72 * sk)); hgrd.addColorStop(1, rgba(RED.main, 0));
      ctx.strokeStyle = hgrd; ctx.lineWidth = 2.0 + 1.2 * sk; ctx.beginPath(); ctx.moveTo(EYE_X - halfH * 1.3, EYE_Y); ctx.lineTo(EYE_X + halfH * 1.3, EYE_Y); ctx.stroke();
      // vertical, slightly tilted lens (tilt −0.18 rad): 112 px long × 17 px wide at 125.86
      ctx.translate(EYE_X, EYE_Y); ctx.rotate(-0.18);
      const lens = (w, h) => { ctx.beginPath(); ctx.moveTo(0, -h); ctx.quadraticCurveTo(w * 1.8, -h * 0.22, w, 0); ctx.quadraticCurveTo(w * 1.8, h * 0.22, 0, h); ctx.quadraticCurveTo(-w * 1.8, h * 0.22, -w, 0); ctx.quadraticCurveTo(-w * 1.8, -h * 0.22, 0, -h); ctx.closePath(); };
      ctx.shadowColor = rgba(RED.main, 0.95 * sk); ctx.shadowBlur = 28;
      const lg = ctx.createLinearGradient(0, -halfL, 0, halfL);
      lg.addColorStop(0, rgba(RED.main, 0)); lg.addColorStop(0.07, rgba(RED.main, 0.85 * sk)); lg.addColorStop(0.30, rgba(RED.main, 0.98 * sk)); lg.addColorStop(0.5, rgba(RED.hot, sk)); lg.addColorStop(0.70, rgba(RED.main, 0.98 * sk)); lg.addColorStop(0.93, rgba(RED.main, 0.85 * sk)); lg.addColorStop(1, rgba(RED.main, 0));
      lens(halfW, halfL); ctx.fillStyle = lg; ctx.fill();
      ctx.shadowBlur = 0;
      const cg2 = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(6, halfL * 0.85));
      cg2.addColorStop(0, rgba(COL.white, 0.95 * sk)); cg2.addColorStop(0.32, rgba(RED.hot, 0.92 * sk)); cg2.addColorStop(0.66, rgba(RED.main, 0.55 * sk)); cg2.addColorStop(1, rgba(RED.main, 0));
      lens(Math.max(0.4, halfW * 0.42), Math.max(1, halfL * 0.68)); ctx.fillStyle = cg2; ctx.fill();
      ctx.restore();
    }
    // (3) blue / red embers: the sucked shards spiralling into the slit (≈44 motes + stragglers)
    {
      const emK = smooth(clamp((t - 125.60) / 0.14));
      const pull = smooth(clamp((t - 125.60) / 0.25));
      for (let j = 0; j < 46; j++) {
        const h1 = hash1(j * 3.7 + 1.3), h2 = hash1(j * 7.1 + 4.4), h3 = hash1(j * 11.3 + 2.2);
        const R0 = 22 + 185 * h1;
        const swirl = h2 * TAU + (t - 125.56) * (2.2 + 3.2 * h3) * (0.5 + 0.5 * h1);
        const rr = R0 * (1 - 0.74 * pull);
        const ex = EYE_X + Math.cos(swirl) * rr * 1.12;
        const ey = EYE_Y + Math.sin(swirl) * rr * 0.62 + 16 * pull * (h1 - 0.5);
        const cr = h3;
        const ecol = cr < 0.50 ? RED.main : cr < 0.66 ? RED.hot : cr < 0.90 ? COL.blueHot : cr < 0.96 ? COL.blue : COL.white;
        const ea = emK * (0.34 + 0.62 * h2) * (0.55 + 0.45 * (1 - rr / R0));
        if (ea <= 0.02) continue;
        if (h1 > 0.52) {
          const dx = EYE_X - ex, dy = EYE_Y - ey, dl = Math.hypot(dx, dy) || 1;
          const tl = 9 + 20 * h2;
          ctx.save(); ctx.strokeStyle = rgba(ecol, ea * 0.72); ctx.lineWidth = 1.3 + 1.2 * h3; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(ex, ey); ctx.lineTo(ex + dx / dl * tl, ey + dy / dl * tl); ctx.stroke(); ctx.restore();
        }
        dot(ctx, ex, ey, 0.9 + 2.1 * h2, ecol, Math.min(1, ea * 1.15));
        if (h1 > 0.72) softGlow(ctx, ex, ey, 7 + 6 * h2, ecol, 0.5 * ea);
      }
      // stragglers still falling in from where the heart was
      const stl = [[958, 430, 0.5], [1010, 352, 0.68], [1318, 384, 0.6], [1382, 452, 0.52], [902, 500, 0.42], [1442, 330, 0.46], [1060, 560, 0.38], [1270, 590, 0.4]];
      for (let j = 0; j < stl.length; j++) {
        const [sx0, sy0, sa0] = stl[j];
        const q = clamp((t - 125.66) / 0.2);
        const px = lerp(sx0, EYE_X + (j - 3.5) * 8, 0.42 * q), py = lerp(sy0, EYE_Y + (j % 3 - 1) * 10, 0.42 * q);
        const a = sa0 * smooth(clamp((t - 125.64) / 0.08)) * (1 - 0.35 * q);
        if (a > 0.02) { dot(ctx, px, py, 1.8 + 1.4 * hash1(j * 2.3 + 1), j % 2 ? COL.blueHot : RED.main, a); softGlow(ctx, px, py, 9, j % 2 ? COL.blueHot : RED.main, 0.4 * a); }
      }
    }
  }

  ctx.restore();
}

// v9 — 192.62–205.96  ·  LOVE / PROOF OF FEELING (II) — REWIND (192.62–203.60) + FINAL STRIKE build-up (203.60–205.96)
//
// The instrumental stretch 192.62–206.00 is used for the "give it all back" rewind the user asked for:
//   192.62–192.98  hold on loveA's end tableau (thin gold heart (1168,446) + gold orbits + ME green orb + far YOU)
//   192.98–194.30  LOVE      un-cage: orbits open & leave, the heart flattens/turns & folds into a point (UNBIND)
//   194.30–195.55  FRAGMENTS 12 shards fly back and re-form the heart, then fold to light (REASSEMBLE)
//   195.55–196.80  ISOLATION lone ring + empty orbit; the blue YOU cube sweeps back home (RETURN)
//   196.80–198.15  SWITCH    F/M polarity gyroscope spins down & folds into one ring (UNSPIN)
//   198.15–199.50  DIMENSION 4×4×4 green lattice folds in (UNBUILD)
//   199.50–200.95  WORLD     globe + armillary collapses to light (UNMAKE)
//   200.95–202.35  ORIGIN    → ONE horizontal light line (FIRST LINE / world.execute(me);) → folds to a point
//   202.40         burst → seed + single riser + dome cap (callback to boot 0.18 / 1.06–1.48 / 1.96–2.6)
//   203.60–205.96  FINAL STRIKE build-up: the last blade + red rings descend onto the seed/line, countdown
//                  T−03 → T−02 → T−01 → T−00, FINAL STRIKE → COMMIT.  EXECUTION itself only at 206.000 (finale.js).
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  rgba, mixHex, hash1, FONT, mono, text, line, dot, ring, measureText, setFont, setTracking, displayWord, fitSize,
} from '../lib.js';
import { base, overline, softGlow, pulseAt, RED } from '../after/common.js';
import {
  orbitCam, shakeCam, makeCamera, rotX, rotY, rotZ, ring3, torus3, sphere3, cube3, poly3, line3, glow3, glowPoly3, plane3, grid3, dust3, burst3, V3,
} from './engine3d.js';

/* ------------------------------------------------------------------ timing */
const T0 = 192.62, T1 = 205.96;
const T_HOLD = 192.98;      // rewind begins
const T_BURST = 202.40;     // the point bursts → seed / riser / dome cap
const T_STR = 203.60;       // FINAL STRIKE build-up begins
const T_COLL = 200.95;      // ORIGIN: collapse → first line
const STEPS = [
  { t0: 192.98, t1: 194.30, key: '17', name: 'LOVE / PROOF OF FEELING', sub: 'UNBIND  ·  THE CAGE OPENS', col: COL.amberHot },
  { t0: 194.30, t1: 195.55, key: '12', name: 'FRAGMENTS / DISHEARTENED', sub: 'REASSEMBLE  ·  THE SHARDS RETURN', col: COL.blueHot },
  { t0: 195.55, t1: 196.80, key: '12', name: 'ISOLATION / LEFT BEHIND', sub: 'RETURN  ·  THE FREE CUBE COMES HOME', col: COL.blueHot },
  { t0: 196.80, t1: 198.15, key: '09', name: 'SWITCH / TRANCE', sub: 'UNSPIN  ·  F / M FOLD BACK INTO ONE', col: COL.amberHot },
  { t0: 198.15, t1: 199.50, key: '09', name: 'DIMENSION / LATTICE', sub: 'UNBUILD  ·  THE LATTICE FOLDS', col: COL.greenHot },
  { t0: 199.50, t1: 200.95, key: '04', name: 'THE WORLD / YOURS', sub: 'UNMAKE  ·  THE WORLD BECOMES LIGHT', col: COL.greenHot },
];
const T_END1 = 202.35;      // end of ORIGIN (point)
const CHAIN = ['17', '12', '09', '04', '00'];
const AMB = '#F2B45F', AMH = '#FFD79B', PALE = '#FFEBC8', WARM = '#F4F0E4', BLU = '#8DB6F2', BLUH = '#C9DDFF';

/* ------------------------------------------------------------------ tiny utils */
const c01 = (u) => clamp(u, 0, 1);
function spx(x, a, b) { const u = c01((x - a) / (b - a)); return u * u * (3 - 2 * u); }
function pulseFrom(t, t0, dec = 0.2) { return t >= t0 ? Math.exp(-(t - t0) / dec) : 0; }
function mix(a, b, u) { return mixHex(a, b, c01(u)); }
function trk(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0].slice(1);
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (i < n - 2 && t > keys[i + 1][0]) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
  const dt = k2[0] - k1[0], u = (t - k1[0]) / dt, u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const out = [];
  for (let c = 1; c < k1.length; c++) {
    const p0 = k0[c], p1 = k1[c], p2 = k2[c], p3 = k3[c];
    let m1 = ((p2 - p0) / (k2[0] - k0[0])) * dt, m2 = ((p3 - p1) / (k3[0] - k1[0])) * dt;
    if ((p2 - p1) * (p1 - p0) <= 0) m1 = 0;
    if ((p3 - p2) * (p2 - p1) <= 0) m2 = 0;
    out.push(h00 * p1 + h10 * m1 + h01 * p2 + h11 * m2);
  }
  return out;
}
function glowAt(ctx, x, y, r, color, a) {
  if (a <= 0.004) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, Math.min(1, a))); g.addColorStop(0.45, rgba(color, Math.min(1, a * 0.38))); g.addColorStop(1, rgba(color, 0));
  ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}
function bloom(ctx, x, y, r, a, col = '#FFF8E8') {
  if (a <= 0.004 || r <= 1) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, Math.min(1, 0.95 * a))); g.addColorStop(0.3, rgba(col, Math.min(1, 0.62 * a))); g.addColorStop(0.62, rgba(COL.greenHot, Math.min(1, 0.22 * a))); g.addColorStop(1, rgba(COL.greenHot, 0));
  ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}
function seg3(ctx, cam, A, B, color, alpha, width) {
  if (alpha <= 0.004) return;
  const a = cam.project(A), b = cam.project(B);
  if (!a || !b) return;
  ctx.save(); ctx.strokeStyle = rgba(color, Math.min(1, alpha)); ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.restore();
}
function rp(ctx, x, y, r, col, al) {
  if (al <= 0.004) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, 0.5 * al)); g.addColorStop(0.36, rgba(col, 0.16 * al)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function ringBasisX(normal) {
  const n = V3.norm(normal);
  const helper = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = V3.norm(V3.cross(n, helper));
  const v = V3.norm(V3.cross(n, u));
  return [u, v];
}

/* ================================================================== loveA end tableau (seamless 192.62 → 192.98) */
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
const HEART_C = [0, 0.10, 0];
const HEART_D = 0.56;
const HEART_SLICES = [0.97, 0.90, 0.80, 0.68, 0.54, 0.38, 0.20, 0, -0.20, -0.38, -0.54, -0.68, -0.80, -0.90, -0.97];
const A_RINGS = [
  { r: 1.62, n: [0.72, 0.60, 0.36], col: COL.amberHot, al: 0.60, w: 1.35, sp: 0.35, beads: 2 },
  { r: 1.95, n: [0.42, 0.82, 0.38], col: COL.amber, al: 0.46, w: 1.15, sp: -0.22, beads: 3 },
  { r: 1.34, n: [0.16, 0.95, 0.26], col: COL.amberHot, al: 0.34, w: 0.9, sp: 0.24, beads: 1 },
];
const A_YOU = [-1.98, 1.26, -0.21];
const A_ME = [-0.10, 0.10, -0.30];

// k = 0 → exactly loveA's 192.62 end tableau; k → 1 → cage opened, heart flattened/turned & folded small.
function drawLoveStart(ctx, cam, t, k) {
  const sp = spx(k, 0.0, 1.0);
  const fade = 1 - sp;
  const heatFade = 1 - 0.9 * spx(k, 0.05, 0.9);
  // ---- warm room glow + floor + dust (loveA's end atmosphere, fading as the un-cage begins)
  if (fade > 0.01) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    let g = ctx.createRadialGradient(1165, 438, 30, 1165, 438, 820);
    g.addColorStop(0, rgba(COL.amber, 0.115 * 1.25 * fade * 1.06));
    g.addColorStop(0.42, rgba(COL.amber, 0.05 * 1.2 * fade * 1.06));
    g.addColorStop(1, rgba(COL.amber, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    grid3(ctx, cam, { y: -1.62, x0: -9, x1: 9, z0: -5, z1: 9, nx: 16, nz: 16, color: COL.amberDim, alpha: 0.24 * fade, width: 1, fogMin: 0.06 });
    const cp0 = cam.project([0.0, -0.9, 0.0]);
    if (cp0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.save(); ctx.translate(cp0[0], 700); ctx.scale(1, 0.19);
      const pg = ctx.createRadialGradient(0, 0, 12, 0, 0, 330);
      pg.addColorStop(0, rgba(COL.amberHot, 0.20 * 0.85 * fade)); pg.addColorStop(0.5, rgba(COL.amber, 0.08 * 0.85 * fade)); pg.addColorStop(1, rgba(COL.amber, 0));
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, 330, 0, TAU); ctx.fill();
      ctx.restore(); ctx.restore();
    }
    dust3(ctx, cam, t, { n: 70, spread: [13, 7, 9], center: [0.1, 0.5, -0.6], color: COL.amberHot, alpha: 0.36 * fade, size: 1.5, drift: 0.13, seed: 4.1 });
    dust3(ctx, cam, t, { n: 36, spread: [15, 8, 10], center: [0.4, 0.8, -1.8], color: COL.white, alpha: 0.24 * fade, size: 1.0, drift: 0.08, seed: 8.6 });
  }

  // ---- heart: 3D slice-lofted implicit heart; un-cage = flatten z, turn & fold small
  const angH = 1.15 * spx(k, 0.04, 0.92);
  const sH = 1 - 0.84 * spx(k, 0.28, 1.0);
  const zf = 1 - 0.95 * spx(k, 0.0, 0.82);
  const HP = (kk, ze) => {
    const s = Math.pow(Math.max(0.0001, 1 - ze * ze), 0.42);
    const p = HEART_PTS[((kk % HEART_N) + HEART_N) % HEART_N];
    const q = rotY([p[0] * s * sH, p[1] * s * sH, ze * HEART_D * zf], angH);
    return [HEART_C[0] + q[0], HEART_C[1] + q[1], HEART_C[2] + q[2]];
  };
  const eq = []; for (let kk = 0; kk < HEART_N; kk++) eq.push(HP(kk, 0));
  // halo
  const cp = cam.project([HEART_C[0], HEART_C[1] + 0.10, 0]);
  if (cp) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(cp[0], cp[1], 20, cp[0], cp[1], 370);
    halo.addColorStop(0, rgba(COL.amberHot, (0.11 * 1.15 * 0.72 * 0.65 * 1.05 + 0.06 * spx(k, 0.55, 1.0)) * (1 - 0.5 * spx(k, 0.85, 1.0))));
    halo.addColorStop(0.45, rgba(COL.amber, 0.05 * 1.15 * 0.70 * 1.0 * (1 - 0.5 * spx(k, 0.85, 1.0))));
    halo.addColorStop(1, rgba(COL.amber, 0));
    ctx.fillStyle = halo; ctx.fillRect(cp[0] - 370, cp[1] - 370, 740, 740);
    ctx.restore();
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  // z-slices — dim glass fills + fine outlines (as in loveA's end morph: 93 % of the fill is gone)
  for (const z of HEART_SLICES) {
    const ze = z * zf;
    const P = []; for (let kk = 0; kk < HEART_N; kk++) P.push(cam.project(HP(kk, ze)));
    if (P.some(p => !p)) continue;
    const near = 1 - Math.abs(z);
    ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.closePath();
    ctx.fillStyle = rgba(mixHex(COL.amber, COL.amberHot, near), (0.006 + 0.014 * near) * 0.075 * heatFade * (1 - 0.6 * spx(k, 0.6, 1)));
    ctx.fill();
    ctx.strokeStyle = rgba(mixHex(mixHex(COL.amber, COL.white, 0.22 + 0.62 * near), '#FFEBC8', 0.55), (0.09 + 0.20 * near) * 0.70 * heatFade * (1 - 0.7 * spx(k, 0.55, 1)));
    ctx.lineWidth = (0.85 + 0.95 * near) * 0.9; ctx.lineJoin = 'round'; ctx.stroke();
  }
  // meridians
  for (let kk = 0; kk < HEART_N; kk += 12) {
    const pts = []; for (let s = 0; s <= 8; s++) pts.push(HP(kk, lerp(-0.95, 0.95, s / 8)));
    poly3(ctx, cam, pts, { color: mixHex(COL.amberHot, '#FFEBC8', 0.55), alpha: (0.15 + 0.09 * 1) * 1.35 * heatFade * (1 - 0.6 * spx(k, 0.6, 1)), width: 1.05, fade: false, fogMin: 0.3 });
  }
  ctx.restore();
  // equator contour — cream outline that turns golden as it folds
  const cg = 1 - 0.5 * spx(k, 0.5, 1);
  poly3(ctx, cam, eq, { color: COL.amber, alpha: 0.125 * cg, width: 19 - 8 * spx(k, 0.3, 1), closed: true, fogMin: 0.5 });
  glowPoly3(ctx, cam, eq, {
    color: mix('#FFEBC8', COL.amberHot, spx(k, 0.25, 0.9)), alpha: 0.96 * cg, width: 2.30 + 0.6 * spx(k, 0.2, 0.8),
    under: 0.27 + 0.2 * spx(k, 0.2, 0.8), closed: true, fogMin: 0.5, core: '#FFEBC8',
  });
  poly3(ctx, cam, eq, { color: COL.white, alpha: 0.55 * cg, width: 1.0, closed: true, fogMin: 0.5 });

  // ---- the three golden orbits: open outward, precess faster and leave
  const rc = [HEART_C[0], HEART_C[1] + 0.07, 0.02];
  for (const R of A_RINGS) {
    const op = spx(k, 0.04, 0.86);
    const rr = R.r * (1 + 1.35 * op);
    const al = R.al * 1.1 * (1 - spx(k, 0.08, 0.78));
    if (al <= 0.004) continue;
    const spin = 0.35 + (t - 187.9) * R.sp + 2.2 * op;
    ring3(ctx, cam, { c: rc, r: rr, normal: R.n, spin, color: R.col, alpha: al, width: R.w, seg: 150 });
    const [u, v] = ringBasisX(R.n);
    for (let b = 0; b < R.beads; b++) {
      const a = spin + b * (TAU / R.beads) + 0.4 + (t - 187.9) * 0.5 * (b % 2 ? -1 : 1);
      const P = [rc[0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * rr, rc[1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * rr, rc[2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * rr];
      glow3(ctx, cam, P, 2.6, COL.white, 0.85 * al / (R.al * 1.1), { fade: false });
    }
  }

  // ---- ME green orb (drawn in normal mode so it stays green inside the amber heart); fades with the heart
  {
    const mrad = 0.197 * (1 - 0.72 * spx(k, 0.45, 0.95));
    const mp = [A_ME[0] + 0.10 * spx(k, 0.5, 1), A_ME[1] + 0.05 * Math.sin(t * 1.6) + 0.25 * spx(k, 0.5, 1), A_ME[2]];
    const pp = cam.project(mp);
    const ma = 1 - spx(k, 0.62, 0.97);
    if (pp && ma > 0.01) {
      const rpx = mrad * cam.f / pp[2];
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      let g = ctx.createRadialGradient(pp[0], pp[1], 0, pp[0], pp[1], rpx * 4.3);
      g.addColorStop(0, rgba(COL.green, 0.40 * ma)); g.addColorStop(0.32, rgba(COL.green, 0.15 * ma)); g.addColorStop(1, rgba(COL.green, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pp[0], pp[1], rpx * 4.3, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.save();
      g = ctx.createRadialGradient(pp[0] - rpx * 0.32, pp[1] - rpx * 0.34, rpx * 0.06, pp[0], pp[1], rpx * 1.08);
      g.addColorStop(0, `rgba(248,255,246,${0.98 * ma})`); g.addColorStop(0.26, rgba(COL.greenHot, 0.98 * ma));
      g.addColorStop(0.62, rgba('#7BEA9F', 0.97 * ma)); g.addColorStop(0.86, rgba(COL.green, 0.92 * ma)); g.addColorStop(1, rgba(COL.green, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pp[0], pp[1], rpx * 1.08, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      sphere3(ctx, cam, mp, mrad, { color: COL.greenHot, alpha: 0.48 * ma, width: 0.9, lat: 4, lon: 8, halo: 0 });
      rp(ctx, pp[0] - rpx * 0.34, pp[1] - rpx * 0.36, rpx * 0.85, COL.white, 0.7 * ma);
      ctx.restore();
    }
  }
  // ---- YOU: the free blue cube, far up-right (stays until ISOLATION pulls it home)
  {
    const ya = 1 - 0.55 * spx(k, 0.3, 0.95);
    const c = [A_YOU[0] + 0.03 * Math.cos(t * 0.85), A_YOU[1] + 0.045 * Math.sin(t * 1.15), A_YOU[2]];
    const h = 0.125;
    const ry = 0.45 + 0.32 * t + 0.9, rx = 0.26 + 0.20 * t;
    const V = [];
    for (let i = 0; i < 8; i++) {
      const sx = (i & 1) ? 1 : -1, sy = (i & 2) ? 1 : -1, sz = (i & 4) ? 1 : -1;
      const q = rotX(rotY([sx * h, sy * h, sz * h], ry), rx);
      V.push([c[0] + q[0], c[1] + q[1], c[2] + q[2]]);
    }
    const E = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    const F = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
    const cpY = cam.project(c);
    if (cpY) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; rp(ctx, cpY[0], cpY[1], 150 * clamp(6.6 / cpY[2], 0.5, 1.2), COL.blue, 0.18 * ya); ctx.restore(); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const f of F) plane3(ctx, cam, f.map(i => V[i]), { fill: COL.blue, fillAlpha: 0.028 * ya, strokeAlpha: 0, width: 0 });
    ctx.restore();
    for (const [a, b] of E) glowPoly3(ctx, cam, [V[a], V[b]], { color: COL.blue, alpha: 0.92 * ya, width: 1.65, under: 0.24, fogMin: 0.3, core: COL.blueHot });
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow3(ctx, cam, c, 7.5, COL.blueHot, 0.72 * ya, { fade: false });
    glow3(ctx, cam, c, 2.6, COL.white, 0.9 * ya, { fade: false });
    ctx.restore();
  }
}

/* ================================================================== rewind camera (starts EXACTLY on loveA's end camera) */
const RCAMK = [
  // t, r, az, el, roll, f, cx, cy, tx, ty, tz
  [192.62, 6.60, 0.34, 0.24, 0.050, 1350, 1140, 470, 0.14, 0.12, 0.00],
  [192.98, 6.60, 0.34, 0.24, 0.050, 1350, 1140, 470, 0.14, 0.12, 0.00],
  [193.70, 6.90, 0.28, 0.22, 0.040, 1320, 1080, 458, 0.06, 0.08, 0.00],
  [194.30, 7.10, 0.22, 0.20, 0.030, 1300, 1000, 446, 0.00, 0.04, 0.00],
  [195.00, 7.10, 0.26, 0.19, 0.018, 1300, 990, 440, 0.00, 0.02, 0.00],
  [195.55, 7.00, 0.32, 0.16, 0.000, 1310, 990, 436, 0.00, 0.00, 0.00],
  [196.80, 6.80, 0.26, 0.14, -0.040, 1330, 995, 438, 0.00, 0.00, 0.00],
  [198.15, 6.60, 0.24, 0.13, -0.070, 1360, 1005, 445, 0.00, 0.00, 0.00],
  [199.50, 6.40, 0.22, 0.12, -0.095, 1390, 1010, 450, 0.00, 0.00, 0.00],
  [200.95, 5.30, 0.16, 0.11, -0.115, 1425, 1005, 452, 0.00, 0.00, 0.00],
  [202.35, 2.10, 0.02, 0.08, -0.155, 1520, 1110, 474, 0.00, 0.00, 0.00],
];
function rewindCam(t) {
  const k = trk(RCAMK, t);
  let cam = orbitCam({ target: [k[7], k[8], k[9]], r: Math.max(0.6, k[0]), azim: k[1], elev: k[2], roll: k[3], f: k[4], cx: k[5], cy: k[6], near: 0.6, far: 40 });
  // hold: keep loveA's gentle 0.03 shake (decaying); then tiny impulses on world changes + the collapse/burst
  let sh = 0.030 * (1 - spx(t, 192.80, 193.10));
  sh += 0.008 * pulseFrom(t, 194.30, 0.09) + 0.008 * pulseFrom(t, 195.55, 0.09) + 0.008 * pulseFrom(t, 196.80, 0.09)
    + 0.008 * pulseFrom(t, 198.15, 0.09) + 0.008 * pulseFrom(t, 199.50, 0.09) + 0.028 * pulseFrom(t, T_COLL, 0.12) + 0.05 * pulseFrom(t, T_BURST, 0.10);
  if (sh > 0.0006) cam = shakeCam(cam, t, sh, 7.1);
  return cam;
}

/* ================================================================== reverse-time vortex + memory dial */
function drawVortex(ctx, cam, t, rew, accent) {
  const a = spx(t, 193.00, 193.20) * (1 - spx(t, 200.96, 201.12));
  if (a <= 0.01) return;
  const k = 1 - 0.90 * spx(t, 200.72, 201.05);
  for (let r = 0; r < 3; r++) {
    const R = (2.72 - r * 0.48) * (1 - 0.38 * rew) * k;
    if (R < 0.08) continue;
    const pts = []; const N = 84;
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * TAU - t * (1.55 - r * 0.28) + r * 0.6;
      pts.push([Math.cos(th) * R, 0.04 * r + Math.sin(th * 2 + r) * 0.07, Math.sin(th) * R * 0.82]);
    }
    poly3(ctx, cam, pts, { color: r === 0 ? COL.white : accent, alpha: (0.20 - 0.035 * r) * a, width: 1.15, dash: [4, 11], fade: false });
  }
  for (let s = 0; s < 2; s++) {
    const pts = []; const N = 96, turns = 2.25;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const rad = lerp(3.05, 0.12, u) * (1 - 0.32 * rew) * k;
      const th = s * PI + u * turns * TAU - t * 1.15;
      pts.push([Math.cos(th) * rad, (u - 0.5) * 0.85 + 0.2 * Math.sin(th + s), Math.sin(th) * rad * 0.82]);
    }
    poly3(ctx, cam, pts, { color: s ? COL.white : accent, alpha: 0.26 * a, width: 2.6, fade: false });
    poly3(ctx, cam, pts, { color: s ? accent : COL.white, alpha: 0.34 * a, width: 0.95, fade: false });
  }
  for (let i = 0; i < 40; i++) {
    const h1 = hash1(i * 3.7 + 1.3), h2 = hash1(i * 5.9 + 4.1), h3 = hash1(i * 2.3 + 7.7);
    const speed = 0.55 + 0.9 * h3;
    const cyc = (((t - 193.0) * speed + h1 * 4) % 1 + 1) % 1;
    const rad = (0.30 + 2.85 * (1 - cyc)) * (1 - 0.4 * rew) * k;
    const th = h2 * TAU - t * (0.8 + 0.5 * h1) + cyc * 2.8;
    const P = [Math.cos(th) * rad, (h3 - 0.5) * 1.15 * (1 - 0.55 * cyc), Math.sin(th) * rad * 0.82];
    const p = cam.project(P); if (!p) continue;
    const al = (0.16 + 0.62 * cyc) * a * (1 - 0.35 * cyc);
    dot(ctx, p[0], p[1], 1.0 + 1.5 * h2, i % 5 === 0 ? COL.white : accent, Math.min(1, al));
  }
}
function drawMemDial(ctx, cam, t, mem, accent) {
  const a = spx(t, 193.06, 193.24) * (1 - spx(t, 200.92, 201.08));
  if (a <= 0.01) return;
  const R = lerp(2.74, 1.05, spx(t, 193.06, 201.05));
  const n = [0.16, 0.95, 0.24];
  ring3(ctx, cam, { c: [0, 0, 0], r: R, normal: n, color: accent, alpha: 0.34 * a, width: 1.1, seg: 96, ticks: 72, tickLen: 0.10, tickColor: accent, spin: -1.4 * (t - 193.0) });
  ring3(ctx, cam, { c: [0, 0, 0], r: R, normal: n, color: COL.white, alpha: 0.86 * a, width: 2.4, seg: 96, arc: TAU * mem, start: -PI / 2 + 0.06 });
  ring3(ctx, cam, { c: [0, 0, 0], r: R, normal: n, color: accent, alpha: 0.34 * a, width: 6.5, seg: 96, arc: TAU * mem, start: -PI / 2 + 0.06 });
}

/* ================================================================== memory worlds (un-made at the same origin) */
const HEART2_N = 96;
function heartXY3(th) { const s = Math.sin(th), c = Math.cos(th); return [16 * s * s * s, 13 * c - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th) + 3.35]; }

function memFrag(ctx, cam, t, u, env, sc, accent) {
  const assemble = c01((u - 0.04) / 0.60);
  const ea = assemble * assemble * (3 - 2 * assemble);
  for (let k = 0; k < 12; k++) {
    const th = (k / 12) * TAU + 0.22;
    const [hx, hy] = heartXY3(th);
    const tx = hx * 0.083, ty = hy * 0.083, tz = 0;
    const h1 = hash1(k * 2.7 + 1), h2 = hash1(k * 5.3 + 4), h3 = hash1(k * 8.1 + 2);
    const sa = k * 2.3 + 1.1, sr = 2.25 + 1.05 * h1;
    const sx = Math.cos(sa) * sr, sy = (h2 - 0.5) * 1.7, sz = (h3 - 0.5) * 1.5;
    const px = lerp(sx, tx, ea), py = lerp(sy, ty, ea), pz = lerp(sz, tz, ea);
    const rot = (1 - ea) * (2.0 + k * 0.4);
    const size = (0.30 + 0.16 * h2) * sc * (1 - 0.45 * ea);
    const tri = [[0.95, 0.0], [-0.55, 0.62], [-0.55, -0.62]].map(([ax, ay], j) => {
      let q = [ax * size, ay * size, 0];
      q = rotZ(q, rot + j * 0.15);
      return [px * sc + q[0], py * sc + q[1], pz * sc + q[2]];
    });
    const col = mix(COL.blueHot, COL.amberHot, 0.42 + 0.36 * ea);
    poly3(ctx, cam, tri, { color: col, alpha: 0.16 * env, width: 7, closed: true, fade: false });
    poly3(ctx, cam, tri, { color: col, alpha: 0.85 * env, width: 1.7, closed: true, fade: false });
    const cc = cam.project([px * sc, py * sc, pz * sc]);
    if (cc) dot(ctx, cc[0], cc[1], 1.7 + 1.5 * h3, k % 4 === 0 ? COL.white : col, 0.8 * env);
  }
  const fl = spx(u, 0.58, 0.70) * (1 - spx(u, 0.80, 0.92));
  if (fl > 0.01) {
    const pts = [];
    for (let i = 0; i <= HEART2_N; i++) { const th = (i / HEART2_N) * TAU; const [hx, hy] = heartXY3(th); pts.push([hx * 0.086 * sc, hy * 0.086 * sc, 0]); }
    poly3(ctx, cam, pts, { color: COL.amberHot, alpha: 0.3 * fl * env, width: 8, closed: true, fade: false });
    poly3(ctx, cam, pts, { color: COL.white, alpha: 0.9 * fl * env, width: 2.2, closed: true, fade: false });
    glow3(ctx, cam, [0, 0, 0], 26 * fl, COL.amberHot, 0.7 * fl * env);
  }
}

function memIso(ctx, cam, t, u, env, sc, accent) {
  const back = spx(u, 0.04, 0.82);
  ring3(ctx, cam, { c: [0, 0, 0], r: 1.16 * sc, normal: [0.22, 0.93, 0.30], color: COL.greenHot, alpha: 0.95 * env, width: 2.6, seg: 96, ticks: 56, tickLen: 0.09, tickColor: COL.green, spin: -0.35 * u });
  ring3(ctx, cam, { c: [0, 0, 0], r: 1.42 * sc, normal: [0.22, 0.93, 0.30], color: COL.green, alpha: 0.42 * env, width: 1.1, seg: 96, arc: TAU * 0.8, start: 0.9 - 1.4 * u });
  ring3(ctx, cam, { c: [0, 0, 0], r: 1.16 * sc, normal: [0.22, 0.93, 0.30], color: COL.blueHot, alpha: 0.8 * env * (1 - 0.8 * back), width: 2.4, seg: 72, arc: PI * 0.5, start: -0.28 * PI, spin: -0.3 * u });
  const OR = 2.85 * sc * (1 - 0.55 * back);
  const opt = [];
  for (let i = 0; i <= 88; i++) { const a = (i / 88) * TAU; opt.push([Math.cos(a) * OR, 0.16 + 0.13 * Math.sin(a + 0.6) * sc, Math.sin(a) * OR * 0.80]); }
  poly3(ctx, cam, opt, { color: COL.blue, alpha: 0.52 * env * (1 - 0.75 * back), width: 1.2, closed: true, dash: [3, 10], fade: false });
  const a = 0.32 + 1.9 * (1 - back);
  const R2 = OR * 0.98;
  const yp = [Math.cos(a) * R2, 0.16 + 0.15 * Math.sin(a + 0.6) * sc, Math.sin(a) * R2 * 0.80];
  const half = 0.25 * sc * (1 - 0.35 * back);
  cube3(ctx, cam, yp, half, { color: COL.blueHot, alpha: 0.96 * env, width: 1.6, fill: COL.blue, fillAlpha: 0.09, rx: 0.6 + t * 0.5, ry: t * 0.6, rz: 0.2 });
  glow3(ctx, cam, yp, 9 + 3 * back, COL.blueHot, 0.9 * env);
  ring3(ctx, cam, { c: yp, r: half * 1.7, normal: [0.35, 0.86, 0.36], color: COL.blue, alpha: 0.5 * env, width: 1.0, seg: 36 });
  if (u > 0.35) {
    const lA = spx(u, 0.35, 0.7);
    line3(ctx, cam, [yp[0] * 0.72, yp[1] * 0.72, yp[2] * 0.72], [0, 0, 0], { color: COL.blueHot, alpha: 0.34 * lA * env, width: 1.2, fade: false });
  }
  glow3(ctx, cam, [0, 0, 0], 20 + 6 * back, mix(COL.greenHot, COL.blueHot, 0.3), 0.55 * env);
}

function memSwitch(ctx, cam, t, u, env, sc, accent) {
  const fold = spx(u, 0.06, 0.86);
  for (let k = 0; k < 6; k++) {
    const z = lerp(-2.7 + k * 0.52, 0, fold) * sc;
    const r = lerp(1.30 + 0.05 * Math.sin(k * 1.7), 0.72, fold) * sc;
    const col = k % 2 ? COL.blueHot : COL.amberHot;
    ring3(ctx, cam, { c: [0, 0, z], r, normal: [0.06 * Math.sin(k * 1.3), 0.12 * Math.cos(k * 1.1), 1], color: col, alpha: (0.34 - 0.03 * k) * env, width: 1.6, seg: 64, ticks: 24, tickLen: 0.07, tickColor: col, spin: 0.7 * (1 - u) + k * 0.3 });
  }
  const gn = [0.26, 0.88, 0.40];
  const gr = (1.36 - 0.30 * fold + 0.05 * Math.sin(u * 8)) * sc;
  const spin = (1 - u) * 2.9 + 0.25;
  const arc = PI * (0.88 - 0.28 * fold);
  ring3(ctx, cam, { c: [0, 0, 0], r: gr, normal: gn, color: COL.amberHot, alpha: 0.95 * env, width: 3.4, seg: 72, arc, start: spin });
  ring3(ctx, cam, { c: [0, 0, 0], r: gr, normal: gn, color: COL.blueHot, alpha: 0.95 * env, width: 3.4, seg: 72, arc, start: PI + spin });
  ring3(ctx, cam, { c: [0, 0, 0], r: gr * 1.07, normal: [0.60, 0.62, 0.48], color: COL.amber, alpha: 0.55 * env, width: 1.4, seg: 72, arc: PI * 1.1, start: -spin * 0.6 });
  ring3(ctx, cam, { c: [0, 0, 0], r: gr * 1.07, normal: [0.60, 0.62, 0.48], color: COL.blue, alpha: 0.55 * env, width: 1.4, seg: 72, arc: PI * 1.1, start: PI - spin * 0.6 });
  {
    const pF = cam.project([gr * 0.86, 0.52 * sc, 0.45 * sc]);
    const pM = cam.project([-gr * 0.86, -0.16 * sc, 0.45 * sc]);
    if (pF) mono(ctx, 'F', pF[0] + 8, pF[1] - 2, { size: 17, color: COL.amberHot, alpha: 0.92 * env, weight: 500, tracking: 0 });
    if (pM) mono(ctx, 'M', pM[0] - 22, pM[1] + 10, { size: 17, color: COL.blueHot, alpha: 0.92 * env, weight: 500, tracking: 0 });
  }
  glow3(ctx, cam, [0, 0, 0], 24 + 10 * fold, mix(COL.amberHot, COL.white, 0.5), 0.6 * env);
}

function memLattice(ctx, cam, t, u, env, sc, accent) {
  const collapse = spx(u, 0.10, 0.86);
  const s = 1.22 * sc * (1 - 0.88 * collapse);
  const ay = 0.55 * (1 - u) + 0.2, ax = 0.26 + 0.2 * (1 - u);
  const node = (i, j, k) => {
    let p = [(i - 1.5) * (2 / 3) * s, (j - 1.5) * (2 / 3) * s, (k - 1.5) * (2 / 3) * s];
    p = rotY(rotX(p, ax), ay);
    return [p[0], p[1], p[2]];
  };
  const eA = env * (0.54 - 0.2 * collapse);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) {
    const A = node(i, j, k);
    if (i < 3) line3(ctx, cam, A, node(i + 1, j, k), { color: COL.green, alpha: eA, width: 1.05, fade: false });
    if (j < 3) line3(ctx, cam, A, node(i, j + 1, k), { color: COL.green, alpha: eA * 0.9, width: 1.0, fade: false });
    if (k < 3) line3(ctx, cam, A, node(i, j, k + 1), { color: COL.green, alpha: eA * 0.8, width: 1.0, fade: false });
    const p = cam.project(A);
    if (p) {
      const corner = (i === 0 || i === 3) && (j === 0 || j === 3) && (k === 0 || k === 3);
      dot(ctx, p[0], p[1], corner ? 3.2 : 1.9, corner ? COL.greenHot : COL.green, (corner ? 0.95 : 0.62) * env * (0.55 + 0.45 * (1 - collapse)));
    }
  }
  glow3(ctx, cam, [0, 0, 0], 30 + 16 * collapse, COL.greenHot, 0.6 * env);
}

function memWorld(ctx, cam, t, u, env, sc, accent) {
  const collapse = spx(u, 0.08, 0.80);
  const s = sc * (1 - 0.86 * collapse);
  sphere3(ctx, cam, [0, 0, 0], 1.14 * s, { color: mix(COL.green, COL.greenHot, 0.3 + 0.5 * collapse), alpha: 0.62 * env * (1 - 0.3 * collapse), width: 1.15, lat: 9, lon: 16, seg: 64, ry: t * 0.7 + u * 1.4, rx: 0.26 });
  ring3(ctx, cam, { c: [0, 0, 0], r: 1.62 * s, normal: [0.28, 0.92, 0.26], color: COL.greenHot, alpha: 0.8 * env, width: 1.9, seg: 96, ticks: 48, tickLen: 0.08, tickColor: COL.green, spin: 0.5 + 1.4 * u });
  ring3(ctx, cam, { c: [0, 0, 0], r: 1.86 * s, normal: [0.62, 0.64, 0.45], color: COL.amberHot, alpha: 0.6 * env, width: 1.5, seg: 84, spin: -0.6 - 1.2 * u });
  ring3(ctx, cam, { c: [0, 0, 0], r: 1.46 * s, normal: [-0.55, 0.52, 0.65], color: COL.blueHot, alpha: 0.52 * env, width: 1.3, seg: 84, spin: 0.8 + 1.6 * u });
  glow3(ctx, cam, [0, 0, 0], 26 + 20 * collapse, mix(COL.greenHot, COL.white, 0.4), 0.72 * env);
}

function stepAt(t) {
  for (let i = 0; i < STEPS.length; i++) {
    const s = STEPS[i];
    if (t < s.t1) return { i, u: c01((t - s.t0) / (s.t1 - s.t0)), key: s.key, name: s.name, sub: s.sub, col: s.col, t0: s.t0, t1: s.t1 };
  }
  return { i: 7, u: 1, key: '00', name: 'ORIGIN / THE FIRST LINE', sub: 'RETURN  ·  EVERYTHING TO ONE LINE', col: mix(COL.greenHot, COL.white, 0.45), t0: T_COLL, t1: T_END1 };
}

/* ================================================================== typography (A: REWIND) */
function drawRewindType(ctx, t, st, cam) {
  // overline (appears a beat after the hold)
  const aOv = spx(t, 192.84, 193.04);
  if (aOv > 0.004) overline(ctx, '17.5', 'REWIND / CALLBACK', aOv, mix(COL.amberHot, COL.greenHot, spx(t, 198.4, 200.9)), 'ALL THINGS RETURN  ·  MEMORY 100 → 0');

  // left column: chain / current world / MEMORY 100→0
  const aL = spx(t, 193.02, 193.18) * (1 - spx(t, 202.04, 202.24));
  if (aL > 0.004) {
    const acc = st.col;
    const sg = ctx.createLinearGradient(40, 0, 820, 0);
    sg.addColorStop(0, rgba('#050A08', 0.86 * aL)); sg.addColorStop(0.50, rgba('#050A08', 0.70 * aL)); sg.addColorStop(0.76, rgba('#050A08', 0.36 * aL)); sg.addColorStop(1, rgba('#050A08', 0));
    ctx.save(); ctx.fillStyle = sg; ctx.fillRect(30, 262, 860, 430); ctx.restore();
    mono(ctx, '◀◀', 148, 300, { size: 11.5, color: acc, alpha: 0.95 * aL, tracking: 1.6, weight: 500 });
    mono(ctx, 'REWIND', 180, 300, { size: 11.5, color: acc, alpha: 0.95 * aL, tracking: 3.2, weight: 500 });
    mono(ctx, '17 → 00 / CALLBACK', 700, 300, { size: 9.5, color: COL.whiteDim, alpha: 0.58 * aL, align: 'right', tracking: 2.2, weight: 500 });
    line(ctx, 148, 316, 700, 316, acc, 0.34 * aL, 1);
    const ai = CHAIN.indexOf(st.key);
    for (let i = 0; i < 5; i++) {
      const x = 148 + i * 77;
      const on = i === ai, past = i < ai;
      mono(ctx, CHAIN[i], x, 366, { size: on ? 29 : 24, color: on ? mix(acc, COL.white, 0.4) : COL.whiteDim, alpha: (on ? 0.98 : past ? 0.5 : 0.26) * aL, tracking: 1.6, weight: on ? 500 : 400 });
      if (on) { ctx.save(); ctx.fillStyle = rgba(acc, 0.92 * aL); ctx.fillRect(x, 378, 37, 2.4); ctx.restore(); }
      if (i < 4) mono(ctx, '→', x + 42, 364, { size: 17, color: COL.whiteDim, alpha: (past ? 0.5 : 0.28) * aL, tracking: 0 });
    }
    mono(ctx, st.i >= 0 && st.i <= 5 ? `MEMORY  0${st.i + 1} / 07` : 'MEMORY  —  /  07', 148, 412, { size: 9.5, color: COL.whiteDim, alpha: 0.62 * aL, tracking: 2.5, weight: 500 });
    const nm = st.name;
    const nsz = Math.min(48, fitSize(ctx, nm, { family: FONT.serif, weight: 400, style: 'italic', tracking: 0.2 }, 500, 48));
    text(ctx, nm, 146, 466, { family: FONT.serif, weight: 400, style: 'italic', size: nsz, color: mix(acc, COL.white, 0.55), alpha: 0.97 * aL, tracking: 0.2 });
    mono(ctx, st.sub, 148, 500, { size: 10.5, color: acc, alpha: 0.84 * aL, tracking: 2.4, weight: 500 });
    const mem = c01(1 - (t - T_HOLD) / (T_END1 - T_HOLD));
    mono(ctx, 'MEMORY', 148, 566, { size: 10, color: COL.whiteDim, alpha: 0.64 * aL, tracking: 2.8, weight: 500 });
    mono(ctx, '100 → 0', 560, 566, { size: 9.5, color: COL.whiteDim, alpha: 0.5 * aL, align: 'right', tracking: 2.0, weight: 500 });
    mono(ctx, (mem * 100).toFixed(1).padStart(5, '0') + ' %', 146, 620, { size: 42, color: mix(acc, COL.white, 0.38), alpha: 0.97 * aL, tracking: 1.8, weight: 500 });
    const bx0 = 150, bx1 = 560, by = 648;
    line(ctx, bx0, by, bx1, by, COL.amberDim, 0.62 * aL, 1);
    line(ctx, bx0, by, bx0 + (bx1 - bx0) * mem, by, acc, 0.95 * aL, 2.4);
    for (let k = 0; k <= 20; k++) {
      const uu = k / 20, xx = lerp(bx0, bx1, uu), long = k % 5 === 0;
      line(ctx, xx, by - (long ? 5 : 2.5), xx, by + (long ? 5 : 2.5), uu <= mem ? mix(acc, COL.white, 0.4) : COL.amberDim, (uu <= mem ? 0.85 : 0.5) * aL, long ? 1.2 : 1);
    }
    const hx = bx0 + (bx1 - bx0) * mem;
    ctx.save(); ctx.fillStyle = rgba(COL.white, 0.95 * aL); ctx.beginPath(); ctx.arc(hx, by, 3.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(acc, 0.4 * aL); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(hx, by, 7.5, 0, TAU); ctx.stroke(); ctx.restore();
  }
  // right column
  const aR = spx(t, 193.06, 193.22) * (1 - spx(t, 202.04, 202.24));
  if (aR > 0.004) {
    const acc = st.col;
    mono(ctx, '◀◀  REWIND', 1774, 602, { size: 10.5, color: acc, alpha: (0.55 + 0.45 * Math.abs(Math.sin(t * 5.2))) * aR, align: 'right', tracking: 2.4, weight: 500 });
    mono(ctx, 'ALL THINGS RETURN', 1774, 626, { size: 10, color: COL.whiteDim, alpha: 0.72 * aR, align: 'right', tracking: 2.4, weight: 500 });
    mono(ctx, 'MEMORY  100 → 0', 1774, 650, { size: 10, color: COL.whiteDim, alpha: 0.56 * aR, align: 'right', tracking: 2.2, weight: 500 });
    mono(ctx, 'LOOP  00  ·  ORIGIN', 1774, 674, { size: 10, color: COL.whiteDim, alpha: 0.48 * aR, align: 'right', tracking: 2.2, weight: 500 });
  }
  // big centred band: ALL THINGS RETURN (≈193.2 → 202.0)
  const aB = spx(t, 193.16, 193.40) * (1 - spx(t, 202.00, 202.18));
  if (aB > 0.004) {
    ctx.save(); ctx.globalAlpha *= aB;
    const g = ctx.createLinearGradient(0, 700, 0, 1000);
    g.addColorStop(0, rgba('#050A08', 0)); g.addColorStop(0.28, rgba('#050A08', 0.60)); g.addColorStop(0.66, rgba('#050A08', 0.86)); g.addColorStop(1, rgba('#050A08', 0.92));
    ctx.fillStyle = g; ctx.fillRect(0, 700, 1920, 310);
    const la = easeOutCubic(c01((t - 193.16) / 0.34));
    line(ctx, 360, 748, 360 + 1200 * la, 748, COL.amberDim, 0.55, 1);
    line(ctx, 360, 748, 360 + 60 * la, 748, st.col, 0.92, 1.8);
    mono(ctx, 'REWIND / 17 — ALL THINGS RETURN', 366, 731, { size: 11, color: st.col, alpha: 0.9, tracking: 2.4, weight: 500 });
    mono(ctx, 'MEMORY 100 → 0', 1560, 731, { size: 10, color: COL.whiteDim, alpha: 0.56, align: 'right', tracking: 2.0 });
    ctx.restore();
    const size = fitSize(ctx, 'ALL THINGS RETURN', { family: FONT.display, weight: 500, style: 'normal', tracking: 6 }, 1320, 116);
    displayWord(ctx, 'ALL THINGS RETURN', 960, 926, t, 193.20, {
      size, tracking: 6, color: mix(COL.white, st.col, 0.12), weight: 500, align: 'center',
      stagger: 0.011, dur: 0.26, rise: 16, scale: 0.972, shadow: 'rgba(139,240,174,0.16)',
      tOut: 201.98, outDur: 0.16,
    });
  }
}

/* ================================================================== A: the rewind scene, 192.62–202.40 */
function drawRewind(ctx, t) {
  const st = stepAt(t);
  const acc = st.col;
  const cam = rewindCam(t);
  const rew = c01((t - T_HOLD) / (T_END1 - T_HOLD));
  const mem = c01(1 - (t - T_HOLD) / (T_END1 - T_HOLD));
  const pO = cam.project([0, 0, 0]) || [960, 440, 6];

  // backdrop
  const warm = 0.8 * (1 - spx(t, 192.98, 194.1)) + 0.10;
  base(ctx, t, { grid: 0.40, warm, danger: 0.10 * (t < 194.4 ? 0 : 0) });
  const bgA = spx(t, 192.98, 193.3);
  softGlow(ctx, 960, 430, 700, mix(COL.green, acc, 0.55), (0.07 + 0.05 * rew) * bgA);
  softGlow(ctx, 960, 440, 330, mix(acc, COL.white, 0.3), (0.045 + 0.06 * rew) * bgA);
  dust3(ctx, cam, t, { n: 40, spread: [15, 9, 12], center: [0, 0.4, -1], color: COL.green, alpha: 0.24 * bgA, size: 1.45, drift: 0.16, seed: 31.7 });
  dust3(ctx, cam, t, { n: 18, spread: [12, 8, 10], center: [1.6, 0.2, -1], color: mix(COL.blueHot, acc, 0.5), alpha: 0.24 * bgA, size: 1.3, drift: 0.12, seed: 37.1 });

  // rewind machinery
  if (t > 192.96) { drawVortex(ctx, cam, t, rew, acc); drawMemDial(ctx, cam, t, mem, acc); }

  // LOVE world = the loveA end tableau un-caging & folding (starts EXACTLY as the hold)
  if (t < 194.30) {
    const k = spx(t, T_HOLD, 194.16);
    drawLoveStart(ctx, cam, t, k);
  } else if (t < T_COLL) {
    const u = st.u;
    const env = spx(u, 0, 0.14) * (1 - spx(u, 0.82, 1.0));
    const sc = lerp(0.30, 1, spx(u, 0, 0.20)) * lerp(1, 0.07, spx(u, 0.80, 1.0));
    if (env > 0.004) {
      switch (st.i) {
        case 1: memFrag(ctx, cam, t, u, env, sc, st.col); break;
        case 2: memIso(ctx, cam, t, u, env, sc, st.col); break;
        case 3: memSwitch(ctx, cam, t, u, env, sc, st.col); break;
        case 4: memLattice(ctx, cam, t, u, env, sc, st.col); break;
        case 5: memWorld(ctx, cam, t, u, env, sc, st.col); break;
      }
    }
  }

  // ORIGIN (200.95–202.35): collapse → ONE horizontal FIRST LINE → fold back → point
  if (t >= T_COLL) {
    const cU = c01((t - T_COLL) / (T_BURST - T_COLL));
    const px = pO[0], py = pO[1];
    for (let k = 0; k < 3; k++) {
      const q = c01((t - T_COLL - k * 0.06) / 0.42);
      if (q <= 0.004 || q >= 1) continue;
      ring3(ctx, cam, { c: [0, 0, 0], r: (1.9 - k * 0.5) * (1 - 0.9 * q), normal: [0.14, 0.95, 0.24], color: k === 0 ? COL.white : acc, alpha: 0.7 * (1 - q), width: 2.0, seg: 84 });
    }
    glow3(ctx, cam, [0, 0, 0], 18 + 26 * cU, COL.white, 0.9 * cU);
    glow3(ctx, cam, [0, 0, 0], 34 + 60 * cU, acc, 0.55 * cU);
    glowAt(ctx, px, py, 50 + 150 * cU, '#FFF8E8', 0.45 + 0.35 * cU);
    // "Back to the first line." — the world stretches into ONE horizontal light line, then folds back
    {
      const ls = 1 - spx(t, 202.06, 202.22);
      const Hpx = 500 * spx(t, 201.00, 201.22) * ls;
      if (Hpx > 8) {
        const z0 = Math.max(0.5, cam.depth([0, 0.05, 0]));
        const pxU = cam.f / z0;
        const Lw = Hpx / pxU;
        const rg = cam.right;
        const A = [-rg[0] * Lw, 0.05 - rg[1] * Lw, -rg[2] * Lw], B = [rg[0] * Lw, 0.05 + rg[1] * Lw, rg[2] * Lw];
        line3(ctx, cam, A, B, { color: COL.greenHot, alpha: 0.30 * Math.min(1, Hpx / 160), width: 13, fade: false });
        line3(ctx, cam, A, B, { color: COL.white, alpha: 0.95, width: 2.2, fade: false });
        const pe = cam.project(B), ps = cam.project(A);
        for (const pp of [pe, ps]) if (pp) { glowAt(ctx, pp[0], pp[1], 20, COL.greenHot, 0.8); dot(ctx, pp[0], pp[1], 2.2, COL.white, 0.95); }
        const lt = spx(t, 201.10, 201.28) * ls;
        if (pe && lt > 0.004) mono(ctx, 'FIRST LINE', pe[0] - 8, pe[1] - 18, { size: 10, color: COL.greenMid, alpha: 0.85 * lt, align: 'right', tracking: 2.4, weight: 500 });
        if (ps && lt > 0.004) mono(ctx, 'world.execute(me);', ps[0] + 10, ps[1] + 30, { size: 10, color: COL.whiteDim, alpha: 0.78 * lt, tracking: 1.8, weight: 500 });
      }
    }
    dot(ctx, px, py, 3 + 5 * cU, COL.white, 0.95);
    if (t > T_BURST - 0.10) {
      const f = c01((t - (T_BURST - 0.10)) / 0.10);
      bloom(ctx, 1110, 474, 300, 0.25 + 0.65 * f);
      for (let k = 0; k < 2; k++) ring(ctx, 1110, 474, 30 + 260 * easeOutCubic(f) * (1 - 0.2 * k), k ? COL.greenHot : COL.white, 0.7 * f * (1 - 0.3 * k), k ? 1.6 : 2.4);
    }
  }

  drawRewindType(ctx, t, st, cam);

  if (t >= T_COLL) {
    const cU = c01((t - T_COLL) / (T_BURST - T_COLL));
    glowAt(ctx, pO[0], pO[1], 16 + 26 * cU, '#FFFFFF', 0.9);
  }
}

/* ================================================================== boot-world callback (seed + riser + dome cap) & FINAL STRIKE build-up */
const BC = [2.05, 1.78, 7.60];
const FC = BC;                      // FINAL STRIKE apparatus anchor = the seed / nucleus (same in finale.js)
const B_RD = 1.86;
const B_RA = [-4.8, -0.52, 4.4], B_RB = [8.9, -0.52, 10.8];
const B_TAP = 0.58;
const B_RD_D = V3.norm(V3.sub(B_RB, B_RA));
const B_RN = V3.norm(V3.cross(B_RD_D, [0, 1, 0]));
function bRail(u, off = 0, dy = 0) {
  return [B_RA[0] + (B_RB[0] - B_RA[0]) * u + B_RN[0] * off, -0.52 + dy, B_RA[2] + (B_RB[2] - B_RA[2]) * u + B_RN[2] * off];
}
function buildGeo(R) {
  const t = (1 + Math.sqrt(5)) / 2;
  const baseV = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(V3.norm);
  const baseF = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const V = []; const map = new Map();
  const add = (p) => { const n = V3.norm(p); const key = n.map(v => v.toFixed(3)).join(','); let id = map.get(key); if (id == null) { id = V.length; V.push([n[0] * R, n[1] * R, n[2] * R]); map.set(key, id); } return id; };
  const b0 = []; for (let i = 0; i < baseV.length; i++) b0.push(add(baseV[i]));
  const F = []; for (const [a, b, c] of baseF) { const A = baseV[a], B = baseV[b], Cc = baseV[c]; const ab = add(V3.add(A, B)), bc = add(V3.add(B, Cc)), ca = add(V3.add(Cc, A)); F.push([b0[a], ab, ca], [ab, b0[b], bc], [ca, bc, b0[c]], [ab, bc, ca]); }
  const seen = new Set(); const E = [];
  for (const f of F) for (let j = 0; j < 3; j++) { const a = f[j], b = f[(j + 1) % 3]; const key = a < b ? a + '_' + b : b + '_' + a; if (!seen.has(key)) { seen.add(key); E.push([a, b]); } }
  return { V, E };
}
const BGEO = buildGeo(B_RD);
const BEDGE = BGEO.E.map(([a, b]) => { const A = BGEO.V[a], B = BGEO.V[b]; return { a: A, b: B, mid: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], hN: ((A[1] + B[1]) / 2 + B_RD) / (2 * B_RD) }; });
const BOCTA_V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const BOCTA_E = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]];

// boot-world camera: 202.40 (boot 2.15 key) → boot 2.80 key → slow push-in toward the seed → 205.96 state.
// [t, posx, posy, posz, tx, ty, tz, f, cx, cy, roll]
const BCAMK = [
  [202.40, -1.70, 2.50, 1.30, 2.05, 1.80, 7.60, 1120, 1110, 468, 0.000],
  [203.30, 0.50, 2.75, 0.50, 2.05, 1.82, 7.60, 1150, 1110, 468, 0.018],
  [203.60, 0.56, 2.74, 0.56, 2.05, 1.82, 7.60, 1155, 1110, 468, 0.022],
  [204.35, 0.80, 2.55, 1.00, 2.05, 1.74, 7.60, 1215, 1110, 468, 0.034],
  [205.15, 1.00, 2.25, 1.60, 2.05, 1.66, 7.60, 1290, 1110, 470, 0.048],
  [205.96, 1.14, 1.98, 2.22, 2.05, 1.59, 7.60, 1355, 1110, 470, 0.060],
];
function bCam(t) {
  const k = trk(BCAMK, t);
  let cam = makeCamera({ pos: [k[0], k[1], k[2]], target: [k[3], k[4], k[5]], f: k[6], cx: k[7], cy: k[8], roll: k[9], near: 1.2, far: 40 });
  const sh = 0.026 * pulseFrom(t, T_BURST + 0.02, 0.12) + 0.012 * pulseFrom(t, 203.9, 0.1) + 0.012 * pulseFrom(t, 204.9, 0.1) + 0.02 * pulseFrom(t, 205.5, 0.1);
  if (sh > 0.0006) cam = shakeCam(cam, t, sh, 71, 30);
  return cam;
}
function bFront(t) { return 0.24 * spx(t, 202.75, 203.42) + 0.02 * spx(t, 203.42, 203.6); }

/* ---- shared FINAL STRIKE apparatus (identical copy in finale.js: cutY keys, blade, rings) ---- */
const FCUTK = [[203.60, 9.20], [204.20, 7.30], [204.70, 5.40], [205.10, 4.24], [205.40, 3.18], [205.70, 2.66], [205.96, 2.39], [206.00, 1.78], [206.90, 1.78], [207.00, 1.74], [207.18, 1.70]];
function fcut(t) { return trk(FCUTK, t)[0]; }
function fRedAmt(t) {
  // 0 → 1 ramps over the build-up; stays 1 through the strike; drains slowly during the release (206.9 → 207.18)
  const up = spx(t, 203.60, 205.90);
  const down = 1 - 0.45 * spx(t, 206.90, 207.16);
  return up * down;
}
function drawStrikeRings(ctx, cam, t, a) {
  // red sigil rings + 13 beads tightening around the seed (same in loveB & finale).
  // kept flat & low so the top of every ellipse stays below the story band (y ≳ 150).
  const k = spx(t, 203.60, 205.98);
  const R1 = lerp(2.95, 2.15, k), R2 = lerp(3.55, 2.70, k), R3 = lerp(2.30, 1.75, k);
  const c1 = [FC[0], FC[1] + 0.95, FC[2]];
  const n1 = [0.10, 0.98, 0.18];
  const spin = (t - 203.6) * 0.9;
  ring3(ctx, cam, { c: c1, r: R1, normal: n1, color: RED.main, alpha: 0.62 * a, width: 1.7, seg: 96, ticks: 48, tickLen: 0.13, tickColor: RED.hot, spin });
  ring3(ctx, cam, { c: [FC[0], FC[1] + 0.32, FC[2]], r: R2, normal: [0.28, 0.90, 0.32], color: RED.hot, alpha: 0.42 * a, width: 1.3, seg: 84, spin: -spin * 0.7 });
  ring3(ctx, cam, { c: [FC[0], FC[1] + 0.50, FC[2]], r: R3, normal: [0.20, 0.95, 0.25], color: RED.hot, alpha: 0.6 * a, width: 1.8, seg: 84, ticks: 13, tickLen: 0.17, tickColor: COL.white, spin: -spin * 1.3 });
  // 13 beads on the outer ring
  const [u, v] = ringBasisX(n1);
  for (let b = 0; b < 13; b++) {
    const ang = spin + (b / 13) * TAU + 0.3;
    const P = [c1[0] + (u[0] * Math.cos(ang) + v[0] * Math.sin(ang)) * R1, c1[1] + (u[1] * Math.cos(ang) + v[1] * Math.sin(ang)) * R1, c1[2] + (u[2] * Math.cos(ang) + v[2] * Math.sin(ang)) * R1];
    glow3(ctx, cam, P, 7.2 + 2 * k, b === 12 ? COL.white : RED.hot, 0.82 * a);
  }
}
function drawBlade(ctx, cam, t, a, hot) {
  // giant executioner blade: V-tip at (FC0, cutY) in the plane just in front of the seed
  const cy = fcut(t);
  const z = FC[2] + 0.14;
  const P = (x, y) => [FC[0] + x, y, z];
  const pts = [P(0, cy), P(1.24, cy + 0.74), P(1.56, cy + 7.2), P(-1.56, cy + 7.2), P(-1.24, cy + 0.74)];
  const pr = pts.map(p => cam.project(p));
  if (pr.every(Boolean)) {
    ctx.save();
    const tip = pr[0];
    const g = ctx.createLinearGradient(tip[0], tip[1], tip[0], tip[1] - 620);
    g.addColorStop(0, rgba('#FFD9C8', 0.62 * a)); g.addColorStop(0.10, rgba('#FF6F5E', 0.46 * a)); g.addColorStop(0.42, rgba('#8E2118', 0.52 * a)); g.addColorStop(1, rgba('#2E0B08', 0.62 * a));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(pr[0][0], pr[0][1]); for (let i = 1; i < pr.length; i++) ctx.lineTo(pr[i][0], pr[i][1]); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // rim + white-hot cutting edge + centre ridge + verdict ticks
  poly3(ctx, cam, pts, { color: RED.main, alpha: 0.9 * a, width: 2.6, closed: true, fade: false });
  poly3(ctx, cam, [P(-1.24, cy + 0.74), P(0, cy), P(1.24, cy + 0.74)], { color: RED.hot, alpha: 0.5 * a, width: 12, fade: false });
  poly3(ctx, cam, [P(-1.24, cy + 0.74), P(0, cy), P(1.24, cy + 0.74)], { color: COL.white, alpha: 0.95 * a, width: 2.8, fade: false });
  line3(ctx, cam, P(0, cy + 0.18), P(0, cy + 6.8), { color: '#FFE1D2', alpha: 0.5 * a, width: 1.3, fade: false });
  for (let k = 0; k < 13; k++) {
    const yy = cy + 1.05 + k * 0.30;
    seg3(ctx, cam, P(-0.30, yy), P(-0.10, yy), k % 2 ? RED.hot : COL.white, 0.62 * a * (0.55 + 0.45 * Math.sin(t * 7 + k)), 2.0);
    seg3(ctx, cam, P(0.10, yy), P(0.30, yy), k % 2 ? COL.white : RED.hot, 0.62 * a * (0.55 + 0.45 * Math.sin(t * 7 + k)), 2.0);
  }
  // tip glow
  glow3(ctx, cam, P(0, cy), 10 + 8 * hot, COL.white, Math.min(1, 0.85 * a + 0.1 * hot));
  glow3(ctx, cam, P(0, cy), 26 + 16 * hot, RED.hot, 0.7 * a);
}

/* ---- FINAL STRIKE build-up (203.60–205.96) ---- */
function drawStrikeBuild(ctx, t) {
  const cam = bCam(t);
  const inA = spx(t, 202.40, 202.58);
  const red = fRedAmt(t);
  const front = bFront(t);
  const pc = cam.project(BC) || [1110, 474, 7.3];

  /* ----- backdrop */
  base(ctx, t, { grid: 0.40, warm: 0.16 * (1 - 0.7 * spx(t, 203.6, 204.6)), danger: 0.42 * spx(t, 203.6, 205.6) });
  softGlow(ctx, 1110, 474, 660, COL.green, 0.10 * inA * (1 - 0.6 * spx(t, 203.6, 204.8)));
  softGlow(ctx, 1110, 474, 320, COL.greenHot, 0.055 * inA * (1 - 0.6 * spx(t, 203.6, 204.8)));
  softGlow(ctx, 1110, 474, 520, RED.main, 0.16 * spx(t, 203.7, 205.9));
  softGlow(ctx, 1110, 474, 240, RED.hot, 0.12 * spx(t, 204.4, 205.9));
  dust3(ctx, cam, t, { n: 56, spread: [13, 5.5, 13], center: [2.0, 1.7, 7.4], color: COL.green, alpha: 0.30 * inA * (1 - 0.7 * spx(t, 203.6, 204.8)), size: 1.45, drift: 0.22, seed: 5 });
  dust3(ctx, cam, t, { n: 30, spread: [10, 6, 9], center: [2.0, 2.4, 7.2], color: RED.hot, alpha: 0.36 * spx(t, 203.7, 205.6), size: 1.5, drift: 0.5, seed: 17.3 });

  /* ----- floor grid + deck arcs (same as v8 callback) */
  for (let i = 0; i <= 9; i++) { const x = -5.2 + i * 1.65; line3(ctx, cam, [x, -0.64, 3.6], [x, -0.64, 12.2], { color: mix(COL.greenDim, '#5A1E16', red * 0.6), alpha: 0.30 * inA, width: 1.0 }); }
  for (let j = 0; j <= 9; j++) { const z = 3.6 + j * 0.96; line3(ctx, cam, [-5.2, -0.64, z], [9.6, -0.64, z], { color: mix(COL.greenDim, '#5A1E16', red * 0.6), alpha: 0.25 * inA, width: 1.0 }); }
  ring3(ctx, cam, { c: [BC[0], -0.62, BC[2]], r: 3.05, normal: [0, 1, 0], color: mix(COL.green, RED.main, 0.6 * spx(t, 203.8, 205.6)), alpha: 0.28 * inA, width: 1.2, seg: 96, ticks: 48, tickLen: 0.14, tickColor: COL.greenDim });

  /* ----- the straight bus + mast + gate */
  {
    const main = [], ret = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24; main.push(bRail(u)); ret.push(bRail(u, -0.27)); }
    poly3(ctx, cam, main, { color: COL.green, alpha: 0.22 * inA, width: 6.0, fade: false });
    poly3(ctx, cam, main, { color: COL.greenHot, alpha: 0.92 * inA, width: 2.0, fade: false });
    poly3(ctx, cam, ret, { color: COL.green, alpha: 0.5 * inA, width: 1.2, fade: false });
    for (let k = 0; k <= 30; k++) { const u = k / 30, long = k % 5 === 0; seg3(ctx, cam, bRail(u, 0.04), bRail(u, -0.27 - (long ? 0.16 : 0)), long ? COL.greenHot : COL.green, (long ? 0.6 : 0.42) * inA, long ? 1.25 : 1.0); }
    const postB = (off, a, w) => seg3(ctx, cam, [B_RB[0] + B_RN[0] * off, -0.64, B_RB[2] + B_RN[2] * off], [B_RB[0] + B_RN[0] * off, 1.20, B_RB[2] + B_RN[2] * off], COL.green, a * inA, w);
    postB(-0.3, 0.72, 1.4); postB(0.3, 0.72, 1.4);
    seg3(ctx, cam, [B_RB[0] - B_RN[0] * 0.3, 1.20, B_RB[2] - B_RN[2] * 0.3], [B_RB[0] + B_RN[0] * 0.3, 1.20, B_RB[2] + B_RN[2] * 0.3], COL.greenHot, 0.8 * inA, 1.7);
    glow3(ctx, cam, [B_RB[0], 1.26, B_RB[2]], 7.5, COL.greenHot, 0.85 * inA);
    const postA = (off, a, w) => seg3(ctx, cam, [B_RA[0] + B_RN[0] * off, -0.64, B_RA[2] + B_RN[2] * off], [B_RA[0] + B_RN[0] * off, 0.30, B_RA[2] + B_RN[2] * off], COL.green, a * inA, w);
    postA(-0.34, 0.55, 1.4); postA(0.34, 0.55, 1.4);
    seg3(ctx, cam, [B_RA[0] - B_RN[0] * 0.34, 0.30, B_RA[2] - B_RN[2] * 0.34], [B_RA[0] + B_RN[0] * 0.34, 0.30, B_RA[2] + B_RN[2] * 0.34], COL.greenHot, 0.7 * inA, 1.7);
  }

  /* ----- the single riser (already grown) + two running pulses */
  {
    const tap = bRail(B_TAP, 0, 0.02);
    const rp2 = (s0) => [lerp(tap[0], BC[0], s0) + 0.30 * Math.sin(PI * s0) * (1 - 0.30 * s0), lerp(tap[1], BC[1], s0) + 0.07 * Math.sin(PI * s0), lerp(tap[2], BC[2], s0) - 0.46 * Math.sin(PI * s0)];
    const pts = []; for (let i = 0; i <= 28; i++) pts.push(rp2(i / 28));
    const redA = spx(t, 203.9, 205.5);
    const lineCol = mix(COL.greenHot, '#FFB6A4', redA * 0.7);
    poly3(ctx, cam, pts, { color: COL.green, alpha: 0.26 * inA, width: 6.4, fade: false });
    poly3(ctx, cam, pts, { color: mix(COL.green, RED.main, redA * 0.5), alpha: 0.50 * inA, width: 3.2, fade: false });
    poly3(ctx, cam, pts, { color: lineCol, alpha: 0.95 * inA, width: 1.9, fade: false });
    poly3(ctx, cam, pts, { color: COL.white, alpha: 0.52 * inA, width: 0.8, fade: false });
    glow3(ctx, cam, [tap[0], tap[1] + 0.03, tap[2]], 5.5, lineCol, 0.85 * inA);
    for (let k = 0; k < 2; k++) {
      const s0 = ((t - 202.9) * 0.9 + k * 0.5 + 0.04) % 1;
      if (s0 < 0.03 || s0 > 0.965) continue;
      for (let j = 0; j < 5; j++) { const ss = s0 - j * 0.03; if (ss <= 0) break; glow3(ctx, cam, rp2(ss), 3.4 - j * 0.5, j === 0 ? COL.white : lineCol, (0.95 - j * 0.17) * inA); }
    }
  }

  /* ----- seed octahedron */
  {
    const on = spx(t, T_BURST, T_BURST + 0.14);
    const r = 0.50, ang = t * 0.9 + 1.2;
    const vs = BOCTA_V.map(v => { const q = rotY(rotX([v[0] * r, v[1] * r, v[2] * r], 0.32), ang); return [BC[0] + q[0], BC[1] + q[1], BC[2] + q[2]]; });
    glow3(ctx, cam, BC, 14 + 7 * on + 5 * spx(t, 203.7, 205.8), mix(COL.greenHot, COL.white, 0.45 * spx(t, 204.2, 205.8)), (0.55 + 0.25 * red) * on);
    for (const [a, b] of BOCTA_E) seg3(ctx, cam, vs[a], vs[b], mix(COL.greenHot, '#FFE3D8', 0.45 * spx(t, 204.4, 205.8)), 0.9 * on, 1.4);
    ctx.save(); ctx.fillStyle = rgba(COL.white, 0.94 * on); ctx.beginPath(); ctx.arc(pc[0], pc[1], 2.8 + 1.6 * on + 1.2 * spx(t, 205.2, 205.9), 0, TAU); ctx.fill(); ctx.restore();
    const pr = (t - (T_BURST + 0.04)) / 0.62;
    if (pr > 0 && pr < 1.15) {
      burst3(ctx, cam, [BC[0], BC[1], BC[2] + 0.1], { n: 36, radius: 2.3, progress: pr, color: COL.greenHot, alpha: 0.8 * inA, size: 2.2, seed: 31, gravity: 0.12 });
      for (let k = 0; k < 2; k++) { const q = c01((t - T_BURST - k * 0.05) / 0.6); if (q > 0.004 && q < 1) ring(ctx, pc[0], pc[1], 40 + 300 * easeOutCubic(q), k ? COL.green : COL.greenHot, 0.5 * (1 - q), k ? 1.4 : 2.2); }
    }
  }

  /* ----- dome cap (grows to ≈24 %) with leading ring + sparks */
  {
    for (const e of BEDGE) {
      if (e.hN > front + 0.02) continue;
      const t0 = 202.75 + (e.hN / 0.24) * 0.62;
      const appear = spx(t, t0, t0 + 0.13);
      if (appear <= 0.004) continue;
      const fl = appear * (1 - spx(t, t0 + 0.10, t0 + 0.42));
      const far = cam.depth(e.mid) > cam.depth(BC);
      let a = (far ? 0.34 : 0.84) * appear * inA;
      a = Math.min(1, a + 0.38 * fl * (far ? 0.66 : 1));
      let col = mixHex(far ? COL.greenMid : COL.green, COL.greenHot, Math.min(1, 0.8 * fl));
      col = mix(col, '#FF9E8A', 0.55 * spx(t, 204.2, 205.7));
      seg3(ctx, cam, [BC[0] + e.a[0], BC[1] + e.a[1], BC[2] + e.a[2]], [BC[0] + e.b[0], BC[1] + e.b[1], BC[2] + e.b[2]], col, a, 1.05 + (far ? 0 : 0.15) + 0.85 * fl);
    }
    if (front > 0.006 && front < 0.994) {
      const yF = -B_RD + 2 * B_RD * front;
      const rrF = Math.sqrt(Math.max(0.0004, B_RD * B_RD - yF * yF));
      const cF = [BC[0], BC[1] + yF, BC[2]];
      const leadA = inA * (0.62 + 0.38 * Math.sin(t * 13));
      const lc = mix(COL.greenHot, '#FFB6A4', 0.6 * spx(t, 204.2, 205.7));
      ring3(ctx, cam, { c: cF, r: rrF * 1.012, normal: [0.05, 1, 0.08], color: mix(COL.green, RED.main, 0.5 * spx(t, 204.2, 205.7)), alpha: 0.26 * inA, width: 6.5, seg: 96 });
      ring3(ctx, cam, { c: cF, r: rrF * 1.012, normal: [0.05, 1, 0.08], color: lc, alpha: 0.9 * leadA, width: 2.1, seg: 96, ticks: 40, tickLen: 0.09, tickColor: lc });
      for (let j = 0; j < 16; j++) {
        const h1 = hash1(j * 5.3 + 2), h2 = hash1(j * 2.7 + 7);
        const a = h1 * TAU + Math.sin(t * 1.7 + j) * 0.35;
        const P = [cF[0] + Math.cos(a) * rrF * (1.03 + 0.10 * h2), cF[1] + 0.05 + 0.30 * h2 * Math.abs(Math.sin(t * 5.2 + j * 1.9)), cF[2] + Math.sin(a) * rrF * (1.03 + 0.10 * h2)];
        const pp = cam.project(P); if (!pp) continue;
        dot(ctx, pp[0], pp[1], 1.5 + 1.9 * h2, j % 4 === 0 ? COL.white : lc, 0.85 * inA * (0.35 + 0.65 * Math.abs(Math.sin(t * 6 + j * 2.3))));
      }
    }
  }

  /* ----- THE APPARATUS: red rings + blade (drawn above the seed), red glow */
  {
    const aR = spx(t, 203.66, 204.3);
    if (aR > 0.004) drawStrikeRings(ctx, cam, t, aR * (1 - 0.0 * red));
    if (t > 204.35) {
      const aB = spx(t, 204.35, 204.85);
      if (aB > 0.004) drawBlade(ctx, cam, t, aB, spx(t, 205.0, 205.96));
    }
    // red embers falling from the blade region
    const em = spx(t, 204.0, 205.2);
    if (em > 0.004) {
      for (let i = 0; i < 26; i++) {
        const h1 = hash1(i * 4.1 + 2), h2 = hash1(i * 7.3 + 5), h3 = hash1(i * 2.9 + 9);
        const yy = ((t * (0.5 + 0.6 * h2) + h1 * 3) % 3.2);
        const P = [BC[0] + (h1 - 0.5) * 4.2 + Math.sin(t * 1.2 + i) * 0.2, BC[1] + 1.6 + 2.4 - yy * 1.5, BC[2] + (h3 - 0.5) * 2.2 + 0.4];
        const p = cam.project(P); if (!p) continue;
        const al = em * (0.25 + 0.5 * h3) * Math.sin(c01(yy / 3.2) * PI);
        if (al <= 0.012) continue;
        dot(ctx, p[0], p[1], 1.2 + 1.6 * h2, i % 4 === 0 ? COL.white : RED.hot, Math.min(1, al));
      }
    }
  }

  // bloom that carries the burst from the rewind's point into the seed (202.40 → 202.62)
  {
    const q = c01((t - T_BURST) / 0.22);
    if (q < 1) bloom(ctx, 1110, 474, 300 + 220 * q, 0.9 * Math.pow(1 - q, 1.5));
  }
  /* ----- typography B */
  drawStrikeType(ctx, t, cam, { front, inA, red });
}

function drawStrikeType(ctx, t, cam, info) {
  const red = info.red;
  const inA = info.inA;
  // overline
  overline(ctx, '17.6', 'FINAL STRIKE / LAST VERDICT', spx(t, 202.55, 202.82), mix(COL.amberHot, RED.hot, spx(t, 203.60, 204.5)), 'AFTER / 19  ·  T−00 → 206.000');
  // left column card
  const aL = spx(t, 203.62, 203.86);
  if (aL > 0.004) {
    const sg = ctx.createLinearGradient(40, 0, 840, 0);
    sg.addColorStop(0, rgba('#0A0605', 0.86 * aL)); sg.addColorStop(0.55, rgba('#0A0605', 0.66 * aL)); sg.addColorStop(0.82, rgba('#0A0605', 0.3 * aL)); sg.addColorStop(1, rgba('#0A0605', 0));
    ctx.save(); ctx.fillStyle = sg; ctx.fillRect(30, 258, 880, 440); ctx.restore();
    const rc = mix(COL.amberHot, '#FF8A78', spx(t, 203.9, 204.8));
    mono(ctx, '◀◀', 148, 300, { size: 11.5, color: rc, alpha: 0.95 * aL, tracking: 1.6, weight: 500 });
    mono(ctx, 'FINAL STRIKE', 180, 300, { size: 11.5, color: rc, alpha: 0.95 * aL, tracking: 3.2, weight: 500 });
    mono(ctx, 'LAST VERDICT / 19', 700, 300, { size: 9.5, color: COL.whiteDim, alpha: 0.58 * aL, align: 'right', tracking: 2.2, weight: 500 });
    line(ctx, 148, 316, 700, 316, rc, 0.38 * aL, 1);
    const rows = [
      ['TARGET', 'SEED 00  —  THE FIRST LINE'],
      ['WEAPON', 'THE LAST BLADE'],
      ['AUTHORITY', '12 ROUNDS  ·  06 TONGUES  ·  13 VERDICT'],
    ];
    for (let i = 0; i < rows.length; i++) {
      const a = spx(t, 203.72 + i * 0.10, 203.98 + i * 0.10);
      if (a <= 0.004) continue;
      const yy = 364 + i * 38;
      mono(ctx, rows[i][0], 150, yy - 11, { size: 9, color: rc, alpha: 0.85 * a * aL, tracking: 2.4, weight: 500 });
      mono(ctx, rows[i][1], 250, yy, { size: 12.5, color: COL.white, alpha: 0.94 * a * aL, tracking: 1.6, weight: 500 });
    }
    // STATE: ARMED → COMMIT
    {
      const a = spx(t, 203.92, 204.16);
      if (a > 0.004) {
        const commit = t >= 205.35;
        const blink = 0.5 + 0.5 * Math.sin((t - 203.9) * 9.2);
        mono(ctx, 'STATE', 150, 486 - 11, { size: 9, color: rc, alpha: 0.85 * a * aL, tracking: 2.4, weight: 500 });
        mono(ctx, commit ? 'COMMIT' : 'ARMED', 250, 486, { size: 13, color: commit ? '#FFD2C9' : rc, alpha: (commit ? 0.98 : 0.75 + 0.2 * blink) * a * aL, tracking: 2.6, weight: 500 });
        if (commit) { ctx.save(); ctx.fillStyle = rgba('#FFD2C9', 0.95 * a * aL); ctx.fillRect(250 + 104, 472, 10, 16); ctx.restore(); }
        else { ctx.save(); ctx.fillStyle = rgba(rc, (0.35 + 0.55 * blink) * a * aL); ctx.beginPath(); ctx.arc(250 + 96, 480, 4, 0, TAU); ctx.fill(); ctx.restore(); }
      }
    }
    // countdown T−03 → T−02 → T−01 → T−00
    {
      const a = spx(t, 203.82, 204.06);
      if (a > 0.004) {
        const T = t < 204.25 ? 3 : t < 204.90 ? 2 : t < 205.50 ? 1 : 0;
        const frac = clamp((t - 203.60) / (206.0 - 203.60));
        const commit = t >= 205.35;
        mono(ctx, 'COUNTDOWN — T MINUS', 150, 546, { size: 9.5, color: rc, alpha: 0.86 * a * aL, tracking: 2.6, weight: 500 });
        mono(ctx, '206.000 SECURED', 700, 546, { size: 9.5, color: COL.whiteDim, alpha: 0.55 * a * aL, align: 'right', tracking: 2.0 });
        const tx = `T−0${T}`;
        const pul = T === 0 ? (0.82 + 0.18 * Math.sin(t * 16)) : 1;
        mono(ctx, tx, 146, 626, { size: 62, color: T === 0 ? '#FFD2C9' : rc, alpha: 0.98 * pul * a * aL, tracking: 2.2, weight: 500 });
        const bx0 = 150, bx1 = 560, by = 646;
        line(ctx, bx0, by, bx1, by, '#5A2A24', 0.7 * a * aL, 1);
        line(ctx, bx0, by, bx0 + (bx1 - bx0) * frac, by, rc, 0.95 * a * aL, 2.6);
        for (let k = 0; k <= 24; k++) { const uu = k / 24, xx = lerp(bx0, bx1, uu), long = k % 4 === 0; line(ctx, xx, by - (long ? 5.5 : 2.5), xx, by + (long ? 5.5 : 2.5), uu <= frac ? '#FFD2C9' : '#5A2A24', (uu <= frac ? 0.85 : 0.55) * a * aL, long ? 1.2 : 1); }
        const hx = bx0 + (bx1 - bx0) * frac;
        ctx.save(); ctx.fillStyle = rgba(COL.white, 0.95 * a * aL); ctx.beginPath(); ctx.arc(hx, by, 3.2, 0, TAU); ctx.fill(); ctx.strokeStyle = rgba(rc, 0.45 * a * aL); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(hx, by, 7.5, 0, TAU); ctx.stroke(); ctx.restore();
        mono(ctx, '0.00', 560, 676, { size: 9, color: COL.whiteDim, alpha: 0.5 * a * aL, align: 'right', tracking: 1.8 });
      }
    }
    // right lower readout: verdict / rounds / tongues / state
    {
      const a = spx(t, 204.0, 204.3);
      if (a > 0.004) {
        const rowsR = [['VERDICT', '13 / 13'], ['ROUNDS', '12'], ['TONGUES', '06'], ['ARMED', t >= 205.35 ? 'COMMIT' : 'HOLD']];
        for (let i = 0; i < rowsR.length; i++) {
          const yy = 610 + i * 24;
          mono(ctx, rowsR[i][0], 700, yy, { size: 9, color: rc, alpha: 0.8 * a * aL, align: 'right', tracking: 2.2, weight: 500 });
          mono(ctx, rowsR[i][1], 790, yy, { size: 11.5, color: COL.white, alpha: 0.9 * a * aL, tracking: 1.4, weight: 500 });
        }
      }
    }
  }
  // right column: T−0x / arming
  {
    const a = spx(t, 203.9, 204.16);
    if (a > 0.004) {
      const T = t < 204.25 ? 3 : t < 204.90 ? 2 : t < 205.50 ? 1 : 0;
      const rc = mix(COL.amberHot, '#FF8A78', spx(t, 203.9, 204.8));
      mono(ctx, '◀◀  FINAL STRIKE', 1774, 602, { size: 10.5, color: rc, alpha: (0.55 + 0.45 * Math.abs(Math.sin(t * 6))) * a, align: 'right', tracking: 2.4, weight: 500 });
      mono(ctx, 'T − 0' + T, 1774, 640, { size: 24, color: rc, alpha: 0.95 * a, align: 'right', tracking: 2.0, weight: 500 });
      mono(ctx, 'VERDICT 13 / 13', 1774, 664, { size: 10, color: COL.whiteDim, alpha: 0.66 * a, align: 'right', tracking: 2.2, weight: 500 });
      mono(ctx, 'SEED 00 · FIRST LINE', 1774, 686, { size: 10, color: COL.whiteDim, alpha: 0.56 * a, align: 'right', tracking: 2.0, weight: 500 });
    }
  }
  // big band: FINAL STRIKE (203.95–205.05) → COMMIT (205.20–205.82)
  {
    const a1 = spx(t, 203.95, 204.15) * (1 - spx(t, 205.02, 205.16));
    if (a1 > 0.004) {
      ctx.save(); ctx.globalAlpha *= a1;
      const g = ctx.createLinearGradient(0, 700, 0, 1000);
      g.addColorStop(0, rgba('#0A0605', 0)); g.addColorStop(0.28, rgba('#0A0605', 0.62)); g.addColorStop(0.66, rgba('#0A0605', 0.88)); g.addColorStop(1, rgba('#0A0605', 0.94));
      ctx.fillStyle = g; ctx.fillRect(0, 700, 1920, 310);
      line(ctx, 148, 748, 148 + 1660, 748, '#6A2A22', 0.6, 1);
      line(ctx, 148, 748, 148 + 72, 748, RED.hot, 0.95, 1.8);
      mono(ctx, 'FINAL STRIKE — LAST VERDICT / 19', 152, 731, { size: 11, color: RED.hot, alpha: 0.9, tracking: 2.4, weight: 500 });
      mono(ctx, 'T−03 → T−00  ·  COMMIT', 1828, 731, { size: 10, color: COL.whiteDim, alpha: 0.6, align: 'right', tracking: 2.0 });
      ctx.restore();
      const size = fitSize(ctx, 'FINAL STRIKE', { family: FONT.display, weight: 500, style: 'normal', tracking: 7 }, 1560, 236);
      displayWord(ctx, 'FINAL STRIKE', 148, 956, t, 203.98, { size, tracking: 7, color: '#FFE6DC', weight: 500, align: 'left', stagger: 0.016, dur: 0.30, rise: 22, scale: 0.972, shadow: 'rgba(255,111,94,0.28)', tOut: 205.02, outDur: 0.14 });
    }
    const a2 = spx(t, 205.20, 205.36) * (1 - spx(t, 205.80, 205.94));
    if (a2 > 0.004) {
      ctx.save(); ctx.globalAlpha *= a2;
      const g = ctx.createLinearGradient(0, 700, 0, 1000);
      g.addColorStop(0, rgba('#0A0605', 0)); g.addColorStop(0.28, rgba('#0A0605', 0.64)); g.addColorStop(0.66, rgba('#0A0605', 0.9)); g.addColorStop(1, rgba('#0A0605', 0.95));
      ctx.fillStyle = g; ctx.fillRect(0, 700, 1920, 310);
      line(ctx, 148, 748, 148 + 1660, 748, '#6A2A22', 0.6, 1);
      line(ctx, 148, 748, 148 + 72, 748, RED.hot, 0.95, 1.8);
      mono(ctx, 'COMMIT — LAST VERDICT / 19', 152, 731, { size: 11, color: RED.hot, alpha: 0.9, tracking: 2.4, weight: 500 });
      mono(ctx, '206.000  ·  THE LAST LINE', 1828, 731, { size: 10, color: COL.whiteDim, alpha: 0.6, align: 'right', tracking: 2.0 });
      ctx.restore();
      const size = fitSize(ctx, 'COMMIT', { family: FONT.display, weight: 500, style: 'normal', tracking: 10 }, 1500, 246);
      displayWord(ctx, 'COMMIT', 148, 956, t, 205.24, { size, tracking: 10, color: '#FFE6DC', weight: 500, align: 'left', stagger: 0.022, dur: 0.24, rise: 22, scale: 0.972, shadow: 'rgba(255,111,94,0.30)', tOut: 205.80, outDur: 0.14 });
    }
  }
}

/* ================================================================== main */
export function drawLoveB(ctx, t) {
  if (t < T0 || t >= T1) return;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (t < T_BURST) drawRewind(ctx, t);
  else drawStrikeBuild(ctx, t);
  ctx.restore();
}

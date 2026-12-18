// v8 — STATE 12  ISOLATION / LEFT BEHIND   111.03 – 118.52 s
// "Though you have left / You have left ×4 / You have left me in / ISOLATION"
//
// v8 performance: "the system keeps PINGING the YOU that left".  Six "left" beats are six PINGs:
//   #1 111.07 → PONG 38 ms   #2 112.49 → 0.124 s   #3 113.43 → 0.389 s
//   #4 114.36 → 1.24 s       #5 115.26 → 3.9 s  (echo dies in flight → LOSS)
//   #6 116.20 → 9.6 s TIMEOUT / 100% LOSS / NO ROUTE TO HOST
// ME (green ring+orb) sits at the centre of a wide orbit and fires a bright signal pulse along a
// 3D arc to YOU (blue cube+ring), who is pushed further and further off the orbit; the echo comes
// back later, dimmer and with a longer trail each time, until it never arrives.  The track breaks,
// ghost nodes (01–05) mark where YOU used to be, and at ISOLATION only the lone ME ring remains on
// the empty track, the ping arcs collapsing back into it (LINK DOWN / CONTACT LOST 6/6).
// 111.03 keeps the v7 COMPLETION crossfade (vibration's band/caption/overline/core fade out).
// Cool blue/green/white + dim amber for LOSS; no red.
import {
  COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  rgba, hash1, mixHex, FONT, mono, line, dot, measureText, fitSize,
} from '../lib.js';
import {
  base, overline, drawLyric, lyricBacking, softGlow, bandKeyword, CUE,
} from '../after/common.js';
import {
  orbitCam, shakeCam, rotX, rotY, line3, poly3, glowPoly3, glow3, sphere3, ring3, dust3,
} from './engine3d.js';

const T0 = 111.03, T1 = 118.52;
const LEFTS = CUE.lefts.slice(0, 6);       // 111.07 112.49 113.43 114.36 115.26 116.20
const T_ISO = CUE.isolation;               // 117.64
const LAT = [0.038, 0.124, 0.389, 1.24, 3.9, 9.6];
const PONG_T = [LEFTS[0] + LAT[0], LEFTS[1] + LAT[1], LEFTS[2] + LAT[2], LEFTS[3] + LAT[3]]; // 111.108 112.614 113.819 115.60
const T_LOSS5 = 116.76;                    // echo #5 dies in flight
const T_TIMEOUT = 117.16;                  // ping #6 times out (waiting 0.96 s on screen → 9.6 s TIMEOUT)
const ORB_R = 2.90, ORB_Y = 0.42;
const ME_C = [0, ORB_Y, 0];
const ME_N = [0.14, 0.22, 0.96];
// YOU's six targets: pushed further, off the orbit, into depth (screen right → up → into the dark)
const Q = [
  [-2.77, 0.47, -0.86],
  [-3.00, 0.75, -2.30],
  [-2.70, 1.15, -3.70],
  [-2.20, 1.60, -5.00],
  [-1.50, 2.05, -6.40],
];
const Q0 = [0, 0.42, 0.36];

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
const pulse = (t, t0, d = 0.2) => (t >= t0 ? Math.exp(-(t - t0) / d) : 0);
function inkPool(ctx, x, y, rx, ry, a) {
  if (a <= 0.004) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
  g.addColorStop(0, `rgba(3,6,5,${0.94 * a})`); g.addColorStop(0.60, `rgba(3,6,5,${0.74 * a})`); g.addColorStop(1, 'rgba(3,6,5,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore();
}
const fmtLat = (k) => (k === 0 ? '38 ms' : k === 1 ? '0.124 s' : k === 2 ? '0.389 s' : k === 3 ? '1.24 s' : k === 4 ? '3.9 s' : '9.6 s');
const latPos = (s) => clamp(Math.log10(1 + s * 25) / Math.log10(1 + 250), 0, 1);   // 0–10 s log-ish bar

/* ping arc from ME to target (quadratic bezier lifted above the orbit) */
function makeArc(B, lift) {
  const A = ME_C;
  const M = [(A[0] + B[0]) / 2 + 0.10, (A[1] + B[1]) / 2 + lift, (A[2] + B[2]) / 2 + 0.55];
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const q = i / 40, a = (1 - q) * (1 - q), b = 2 * (1 - q) * q, c = q * q;
    pts.push([a * A[0] + b * M[0] + c * B[0], a * A[1] + b * M[1] + c * B[1], a * A[2] + b * M[2] + c * B[2]]);
  }
  return pts;
}
const ARCS = [];
for (let k = 0; k < 6; k++) ARCS.push(makeArc(Q[Math.min(k, 4)], 1.05 + 0.24 * k));

/* camera keyframes: push in on each ping, pull out to watch YOU drift away, settle overhead on the empty orbit */
const CAMK = [
  [111.03, [0.00, 0.20, 0.00], 10.90, 0.17, 0.44],
  [112.55, [-0.05, 0.22, -0.05], 10.60, 0.21, 0.45],
  [114.40, [-0.22, 0.34, -0.35], 10.80, 0.28, 0.465],
  [115.50, [-0.35, 0.45, -0.55], 10.95, 0.34, 0.48],
  [116.90, [-0.55, 0.60, -1.00], 11.60, 0.44, 0.52],
  [117.64, [-0.35, 0.40, -0.60], 11.20, 0.40, 0.58],
  [118.10, [0.00, 0.46, -0.64], 10.10, 0.34, 0.54],
  [118.52, [0.00, 0.44, -0.60], 10.00, 0.32, 0.56],
];
function camAt(t) {
  let i = 0;
  while (i < CAMK.length - 2 && t >= CAMK[i + 1][0]) i++;
  const a = CAMK[i], b = CAMK[i + 1];
  const u = smooth(clamp((t - a[0]) / (b[0] - a[0])));
  const tgt = [lerp(a[1][0], b[1][0], u), lerp(a[1][1], b[1][1], u), lerp(a[1][2], b[1][2], u)];
  let r = lerp(a[2], b[2], u);
  const az = lerp(a[3], b[3], u), el = lerp(a[4], b[4], u);
  // push-in pulse on each ping (camera leans toward ME as it fires)
  let push = 0;
  for (let k = 0; k < 6; k++) push += Math.exp(-Math.pow((t - (LEFTS[k] + 0.10)) / 0.20, 2));
  r -= 0.55 * Math.min(push, 1.2);
  const roll = 0.030 * Math.sin((t - T0) * 1.3 + 0.3) + 0.010 * Math.sin((t - T0) * 3.1);
  return orbitCam({ target: tgt, r, azim: az, elev: el, f: 1185, cx: 1155, cy: 486, roll, near: 0.8, far: 40 });
}

/* ------------------------------------------------------------------ main */
export function drawIsolation(ctx, t) {
  if (t < T0 - 0.06 || t >= T1) return;
  ctx.save();
  const cam = camAt(t);
  const passed = LEFTS.reduce((n, x) => n + (t >= x - 0.001 ? 1 : 0), 0);   // 0..6
  const kNow = passed - 1;                                                  // current ping index (-1 before first)
  const iso = smooth(clamp((t - T_ISO) / 0.30));
  const endK = smooth(clamp((t - 118.02) / 0.44));
  const ho = Math.exp(-Math.max(0, t - T0) / 0.15);
  const linkDown = t >= T_ISO;

  base(ctx, t, { grid: 0.44, warm: 0.05 });

  /* ---- cold air + haze ---- */
  softGlow(ctx, 1150, 470, 600, COL.blue, 0.070 + 0.035 * iso + 0.05 * ho);
  softGlow(ctx, 1150, 470, 320, COL.green, 0.035 + 0.05 * iso * (0.75 + 0.25 * Math.sin(t * 2.1)));
  dust3(ctx, cam, t, { n: 46, spread: [13, 7, 9], center: [0.4, 0.8, -1.6], color: COL.blue, alpha: 0.34, size: 1.35, drift: 0.14, seed: 31 });
  dust3(ctx, cam, t, { n: 20, spread: [9, 5, 7], center: [0, 0.6, -1.2], color: COL.white, alpha: 0.26, size: 1.2, drift: 0.12, seed: 43 });

  /* ---- orbit track: a faint full ring + bright segments that break up as the link degrades ---- */
  {
    const oa = 0.16 * (1 - 0.4 * iso) * (1 - 0.35 * endK);
    ring3(ctx, cam, { c: ME_C, r: ORB_R, normal: [0, 1, 0], color: COL.blue, alpha: oa, width: 1.3, seg: 160, ticks: 72, tickLen: 0.075, tickColor: COL.blueHot });
    const brk = smooth(clamp((t - 113.0) / 3.8));
    const NSEG = 44;
    for (let j = 0; j < NSEG; j++) {
      const death = 0.18 + 0.74 * hash1(j * 5.3 + 1.1);
      const alive = 1 - smooth(clamp((brk - death + 0.10) / 0.14));
      if (alive <= 0.02) continue;
      const a0 = (j / NSEG) * TAU, a1 = ((j + 0.72) / NSEG) * TAU;
      const pts = [];
      for (let s = 0; s <= 4; s++) { const a = lerp(a0, a1, s / 4); pts.push([Math.cos(a) * ORB_R, ORB_Y, Math.sin(a) * ORB_R]); }
      glowPoly3(ctx, cam, pts, { color: j % 5 === 0 ? COL.blueHot : COL.blue, alpha: 0.42 * alive * (1 - 0.35 * iso) * (1 - 0.4 * endK), width: 1.9, under: 0.24, fogMin: 0.2 });
    }
    // station notches at the six ping targets
    for (let k = 0; k < 5; k++) {
      const q = Q[k]; const dx = -q[0], dz = -q[2]; const l = Math.hypot(dx, dz) || 1;
      const px = dx / l * 2.85, pz = dz / l * 2.85;
      line3(ctx, cam, [px, ORB_Y, pz], [px * 1.05, ORB_Y, pz * 1.05], { color: COL.blueHot, alpha: 0.5 * (1 - 0.6 * iso), width: 1.6, fade: false });
    }
  }

  /* ---- radar sweep arc (ambience) + sonar rings on each ping ---- */
  {
    const sa = TAU * (0.16 + 0.235 * (t - T0));
    for (let tr = 0; tr < 3; tr++) {
      const back = tr * 0.16;
      const pts = [];
      for (let j = 0; j <= 18; j++) {
        const a = sa - 0.60 + back + (0.60 - back) * (j / 18);
        pts.push([Math.cos(a) * ORB_R * 1.015, ORB_Y + 0.01, Math.sin(a) * ORB_R * 1.015]);
      }
      glowPoly3(ctx, cam, pts, { color: tr === 0 ? COL.blueHot : COL.blue, alpha: (0.50 - tr * 0.16) * (1 - 0.75 * endK), width: 2.8 - tr * 0.7, under: 0.26, fogMin: 0.2 });
    }
    const tip = [Math.cos(sa) * ORB_R * 1.015, ORB_Y + 0.02, Math.sin(sa) * ORB_R * 1.015];
    glow3(ctx, cam, tip, 8.0, COL.blueHot, 0.9 * (1 - 0.6 * endK));
    // sonar ring expanding from ME on every ping
    for (let k = 0; k < 6; k++) {
      if (k >= 5 && !linkDown) { /* ping 6 sonar still runs */ }
      const age = t - LEFTS[k];
      if (age < 0 || age > 0.95) continue;
      const q = age / 0.95;
      ring3(ctx, cam, { c: ME_C, r: 0.30 + 3.3 * easeOutCubic(q), normal: [0, 1, 0], color: k >= 4 ? COL.amber : COL.blueHot, alpha: (k >= 4 ? 0.5 : 0.62) * Math.pow(1 - q, 1.6), width: 2.2, seg: 120 });
    }
  }

  /* ---- ME: green ring + orb; spin slows and stops at ISOLATION ---- */
  {
    const meR = lerp(1.28, 1.06, smooth(clamp((t - T0) / 0.9))) - 0.12 * smooth(clamp((t - 116.2) / 1.4));
    const spin = 0.85 * (t - smooth(clamp((t - 116.8) / 0.8)) * (t - 116.8));
    const breathe = 1 + 0.022 * Math.sin(t * 2.6);
    const kp = passed > 0 ? pulse(t, LEFTS[passed - 1], 0.22) : 0;
    const mAlpha = (0.92 + 0.08 * iso);
    const tileK0 = smooth(clamp((t - 118.26) / 0.24));
    ring3(ctx, cam, { c: ME_C, r: meR * breathe, normal: ME_N, color: COL.greenHot, alpha: mAlpha, width: 2.6 + 0.6 * iso + 0.7 * kp, seg: 132, spin, ticks: Math.max(0, Math.round(40 * (1 - tileK0))), tickLen: 0.125, tickColor: COL.green });
    ring3(ctx, cam, { c: ME_C, r: meR * 0.86 * breathe, normal: ME_N, color: COL.green, alpha: 0.42 * mAlpha, width: 1.1, seg: 108, spin: -spin * 0.7, ticks: 20, tickLen: 0.07, tickColor: COL.greenMid });
    ring3(ctx, cam, { c: ME_C, r: meR * 1.34, normal: ME_N, color: COL.green, alpha: 0.18 * mAlpha * (1 - 0.5 * endK), width: 1.0, seg: 116, spin: spin * 0.4 });
    glow3(ctx, cam, ME_C, 22 + 8 * kp + 8 * iso, COL.greenHot, 0.95 * mAlpha);
    sphere3(ctx, cam, ME_C, (0.23 + 0.22 * Math.exp(-Math.max(0, t - T0) / 0.28)) * breathe, { color: COL.greenHot, alpha: 0.95 * mAlpha, width: 1.5, lat: 6, lon: 10, seg: 30, ry: spin * 1.25, rx: 0.36 * Math.sin(t * 0.9), halo: 1.0, haloColor: COL.green, highlight: 0.7 });
    const ba = spin * 1.6 + 0.8;
    const bp = ringPts(ME_C, meR * breathe, ME_N, ba - 0.22, ba, 10);
    glowPoly3(ctx, cam, bp, { color: COL.white, alpha: 0.42 * mAlpha, width: 2.2, under: 0.24, fogMin: 0.25 });
    glow3(ctx, cam, bp[bp.length - 1], 5.0 + 2 * kp, COL.greenHot, 0.9 * mAlpha);
    // pre-split the ring into 64 tile seams just before the fragments handoff (118.28–118.52)
    const tileK = smooth(clamp((t - 118.26) / 0.24));
    if (tileK > 0.01) {
      const [tu, tv] = basisOf(ME_N); const gp = TAU / 64; const rr = meR * breathe;
      for (let j = 0; j < 64; j++) {
        const a0 = j * gp + gp * 0.16 * tileK, a1 = (j + 1) * gp - gp * 0.16 * tileK; const pts = [];
        for (let q = 0; q <= 3; q++) { const a = lerp(a0, a1, q / 3), ca = Math.cos(a), sa = Math.sin(a); pts.push([ME_C[0] + (tu[0] * ca + tv[0] * sa) * rr, ME_C[1] + (tu[1] * ca + tv[1] * sa) * rr, ME_C[2] + (tu[2] * ca + tv[2] * sa) * rr]); }
        glowPoly3(ctx, cam, pts, { color: j % 4 === 0 ? COL.blueHot : COL.white, alpha: 0.62 * tileK * mAlpha, width: 1.2 + 1.6 * tileK, under: 0.24, fogMin: 0.2 });
      }
      for (let j = 0; j < 64; j++) {
        const a = j * gp, ca = Math.cos(a), sa = Math.sin(a);
        const p0 = [ME_C[0] + (tu[0] * ca + tv[0] * sa) * rr * 0.90, ME_C[1] + (tu[1] * ca + tv[1] * sa) * rr * 0.90, ME_C[2] + (tu[2] * ca + tv[2] * sa) * rr * 0.90];
        const p1 = [ME_C[0] + (tu[0] * ca + tv[0] * sa) * rr * 1.10, ME_C[1] + (tu[1] * ca + tv[1] * sa) * rr * 1.10, ME_C[2] + (tu[2] * ca + tv[2] * sa) * rr * 1.10];
        line3(ctx, cam, p0, p1, { color: COL.ink, alpha: 0.95 * tileK, width: 2.0 + 1.6 * tileK, fade: false });
      }
    }
  }

  /* ---- ghost nodes at the ping targets (where YOU used to be) + the empty blue socket at Q5 ---- */
  for (let k = 0; k < 5; k++) {
    const gT = LEFTS[k + 1] !== undefined ? LEFTS[k + 1] : 116.2;     // node k appears when YOU leaves Qk
    if (t < gT + 0.02) continue;
    const ga = easeOutCubic(clamp((t - (gT + 0.02)) / 0.24));
    const a = ga * 0.52 * (1 - 0.5 * iso) * (1 - 0.42 * endK);
    if (a <= 0.01) continue;
    const c = Q[k];
    // dashed hollow ring
    for (let j = 0; j < 22; j++) {
      if (j % 2 === 1) continue;
      const a0 = (j / 22) * TAU, a1 = a0 + (TAU / 22) * 0.62;
      poly3(ctx, cam, ringPts(c, 0.46, [0.16, 0.52, 0.84], a0, a1, 4), { color: COL.blueHot, alpha: a, width: 1.4, fogMin: 0.2 });
    }
    // hollow seat square
    const h = 0.125, ryy = 0.35 * Math.sin(t * 0.8 + k);
    const sq = [[-h, -h, 0], [h, -h, 0], [h, h, 0], [-h, h, 0]].map(p => { const q = rotY(p, ryy); return [c[0] + q[0], c[1] + q[1], c[2] + q[2]]; });
    glowPoly3(ctx, cam, sq, { color: COL.blueHot, alpha: a * 1.3, width: 1.6, under: 0.24, closed: true, fogMin: 0.2 });
    const gp = cam.project(c);
    if (gp && k < 4) mono(ctx, String(k + 1).padStart(2, '0'), gp[0], gp[1] + 58, { size: 8.8, color: COL.blueHot, alpha: 0.82 * a * 1.8, align: 'center', tracking: 2.2, weight: 500 });
  }

  /* ---- the empty socket at Q5 + dashed tail (after YOU is gone, 116.2 →) ---- */
  {
    const sk = smooth(clamp((t - 115.72) / 0.36));
    if (sk > 0.01) {
      const c = Q[4];
      const a = sk * (0.86 - 0.34 * endK);
      const pulseA = 0.78 + 0.22 * Math.sin(t * 3.2 + 0.5);
      // big dashed socket ring
      for (let j = 0; j < 26; j++) {
        if (j % 2 === 1) continue;
        const a0 = (j / 26) * TAU + 0.06 * Math.sin(t * 1.1), a1 = a0 + (TAU / 26) * 0.62;
        poly3(ctx, cam, ringPts(c, 0.56, [0.16, 0.52, 0.84], a0, a1, 4), { color: COL.blueHot, alpha: 0.92 * a * pulseA, width: 1.8, fogMin: 0.2 });
      }
      const h = 0.15, ryy = 0.38 * Math.sin(t * 0.9);
      const sq = [[-h, -h, 0], [h, -h, 0], [h, h, 0], [-h, h, 0]].map(p => { const q = rotY(p, ryy); return [c[0] + q[0], c[1] + q[1], c[2] + q[2]]; });
      glowPoly3(ctx, cam, sq, { color: COL.blueHot, alpha: 1.15 * a * pulseA, width: 2.0, under: 0.26, closed: true, fogMin: 0.2 });
      glow3(ctx, cam, c, 11 + 4 * iso, COL.blueHot, 0.62 * a * pulseA);
      // dashed tail trailing back from the socket toward where YOU came from (Q4)
      for (let j = 0; j < 8; j++) {
        const q0 = j / 8, q1 = q0 + 0.075;
        const p0 = [lerp(Q[4][0], Q[3][0], q0), lerp(Q[4][1], Q[3][1], q0), lerp(Q[4][2], Q[3][2], q0)];
        const p1 = [lerp(Q[4][0], Q[3][0], q1), lerp(Q[4][1], Q[3][1], q1), lerp(Q[4][2], Q[3][2], q1)];
        line3(ctx, cam, p0, p1, { color: COL.blueHot, alpha: 0.5 * a * (1 - q0 * 0.6), width: 1.6, fade: false });
      }
      const gp = cam.project(c);
      if (gp) {
        const below = gp[1] < 210;
        const yL = below ? gp[1] + 44 : gp[1] - 54;
        mono(ctx, linkDown ? 'NO ROUTE' : 'YOU', gp[0], yL, { size: linkDown ? 9.0 : 10.2, color: COL.blueHot, alpha: 0.9 * a, align: 'center', tracking: 2.6, weight: 500 });
        if (t >= T_TIMEOUT && !linkDown) mono(ctx, 'NO ROUTE TO HOST', gp[0], yL + 15, { size: 8.6, color: COL.amberHot, alpha: 0.86 * a, align: 'center', tracking: 2.0, weight: 500 });
      }
    }
  }

  /* ---- YOU: blue cube + blue ring, pushed further off the orbit on each ping ---- */
  {
    const youA = (1 - smooth(clamp((t - 115.62) / 0.42)));
    if (youA > 0.012) {
      let pos = Q0.slice();
      const stops = Q;
      for (let k = 0; k < 5; k++) {
        const u = easeInOutCubic(clamp((t - LEFTS[k]) / 0.46));
        if (u > 0) {
          const A = k === 0 ? Q0 : stops[k - 1];
          pos = [lerp(A[0], stops[k][0], u), lerp(A[1], stops[k][1], u), lerp(A[2], stops[k][2], u)];
        }
      }
      // displacement trail while moving (blue arc behind YOU)
      let moving = -1;
      for (let k = 0; k < 5; k++) if (t >= LEFTS[k] && t < LEFTS[k] + 0.46) moving = k;
      if (moving >= 0) {
        const u = easeInOutCubic(clamp((t - LEFTS[moving]) / 0.46));
        const A = moving === 0 ? Q0 : Q[moving - 1], B = Q[moving];
        const tr = [];
        for (let j = 0; j <= 12; j++) {
          const q = Math.max(0, u - (1 - j / 12) * 0.42);
          tr.push([lerp(A[0], B[0], q), lerp(A[1], B[1], q) + 0.35 * Math.sin(q * PI), lerp(A[2], B[2], q)]);
        }
        glowPoly3(ctx, cam, tr, { color: COL.blueHot, alpha: 0.62 * youA, width: 2.6, under: 0.26, fogMin: 0.2 });
      }
      // how far out is YOU? (distance from ME) — distorts the cube/ring a little
      const dist = Math.hypot(pos[0], pos[1] - 0.42, pos[2]);
      const farK = smooth(clamp((dist - 1.0) / 6.0));
      const C = [pos[0], pos[1] + 0.05, pos[2]];
      const yb = 0.64 + 0.24 * Math.sin(t * 2.4) + 0.5 * farK;
      const youDim = 1 - 0.38 * farK;
      const kpY = passed > 0 ? pulse(t, LEFTS[passed - 1], 0.2) : 0;
      ring3(ctx, cam, { c: C, r: 0.76, normal: [0.14, 0.68, 0.72], color: COL.blueHot, alpha: 0.90 * youA * youDim, width: 2.2, seg: 104, spin: yb * 1.4, ticks: 28, tickLen: 0.10, tickColor: COL.blue });
      ring3(ctx, cam, { c: C, r: 0.60, normal: [0.14, 0.68, 0.72], color: COL.blue, alpha: 0.42 * youA * youDim, width: 1.0, seg: 88, spin: -yb });
      glow3(ctx, cam, C, 16 + 6 * kpY, COL.blueHot, 0.86 * youA * (1 - 0.35 * farK));
      wireCube(ctx, cam, C, 0.29, yb * 1.25, yb * 0.85 + 0.3, COL.blueHot, 0.96 * youA * youDim, 1.7 - 0.5 * farK);
      // YOU label drifts further (smaller/quieter as YOU recedes)
      const qy = cam.project([C[0], C[1] + 0.62, C[2]]);
      if (qy) mono(ctx, 'YOU', qy[0], qy[1] - 8, { size: 9.6 - 1.6 * farK, color: COL.blueHot, alpha: 0.86 * youA * youDim, align: 'center', tracking: 2.4, weight: 500 });
      // ping arrival flash on YOU (when the outbound pulse reaches it)
      for (let k = 0; k < 6; k++) {
        const a = t - (LEFTS[k] + 0.28);
        if (a >= 0 && a < 0.42) {
          const q = a / 0.42;
          glow3(ctx, cam, C, 22 + 14 * (1 - q), k >= 4 ? COL.amberHot : COL.white, 0.75 * (1 - q) * youA);
          ring3(ctx, cam, { c: C, r: 0.35 + 1.0 * q, normal: [0.14, 0.68, 0.72], color: k >= 4 ? COL.amberHot : COL.blueHot, alpha: 0.5 * (1 - q) * youA, width: 1.8, seg: 64 });
        }
      }
    }
    const qm = cam.project([ME_C[0], ME_C[1] + 1.48, ME_C[2] + 0.2]);
    if (qm) mono(ctx, 'ME', qm[0], qm[1] - 6, { size: 9.6, color: COL.greenHot, alpha: 0.82, align: 'center', tracking: 2.4, weight: 500 });
  }

  /* ---- PING pulses (outbound) and ECHOES (returning / dying) along the 3D arcs ---- */
  for (let k = 0; k < 6; k++) {
    const tp = LEFTS[k];
    const arc = ARCS[k];
    // faint full arc for the current ping while it is alive
    const arcLife = k <= 3 ? (t >= tp ? 1 - smooth(clamp((t - (PONG_T[k] + 0.30)) / 0.35)) : 0) : (t >= tp ? 1 - smooth(clamp((t - (k === 4 ? T_LOSS5 + 0.3 : T_TIMEOUT + 0.3)) / 0.4)) : 0);
    if (arcLife > 0.02) {
      glowPoly3(ctx, cam, arc, { color: k >= 4 ? COL.amber : COL.blue, alpha: 0.10 * arcLife * (1 - 0.5 * iso), width: 1.2, under: 0.2, fogMin: 0.2 });
    }
    // outbound pulse: 0.28 s along ME → YOU
    const qo = (t - tp) / 0.28;
    if (qo >= 0 && qo <= 1) {
      const idx = Math.round(qo * 40);
      const head = arc[idx];
      const tr = [];
      for (let j = 0; j <= 10; j++) { const q = Math.max(0, qo - (1 - j / 10) * 0.34); tr.push(arc[Math.round(q * 40)]); }
      const pcol = k >= 4 ? COL.amberHot : COL.blueHot;
      glowPoly3(ctx, cam, tr, { color: pcol, alpha: 0.95, width: 3.2, under: 0.28, fogMin: 0.2 });
      glow3(ctx, cam, head, 13 + 4 * (1 - qo), COL.white, 0.98);
      glow3(ctx, cam, head, 26, pcol, 0.62);
      ring3(ctx, cam, { c: head, r: 0.16 + 0.34 * qo, normal: [0.2, 0.7, 0.68], color: pcol, alpha: 0.6 * (1 - qo * 0.4), width: 1.7, seg: 48 });
    }
    // echo
    let eStart, eDur, eEnd, eAlpha, eTrail, eCol;
    if (k <= 3) { eStart = PONG_T[k]; eDur = 0.26 + 0.03 * k; eEnd = 1; eAlpha = [0.95, 0.86, 0.74, 0.58][k]; eTrail = [0.30, 0.42, 0.56, 0.72][k]; eCol = [COL.greenHot, COL.greenHot, COL.blueHot, COL.amberHot][k]; }
    else if (k === 4) { eStart = 115.60; eDur = 1.80; eEnd = 0.62; eAlpha = 0.58; eTrail = 0.86; eCol = COL.amber; }
    else { eStart = 116.54; eDur = 0.92; eEnd = 0.56; eAlpha = 0.54; eTrail = 0.70; eCol = COL.amberHot; }
    if (t >= eStart) {
      const qe = clamp((t - eStart) / eDur, 0, 1);
      if (qe <= eEnd) {
        const fading = k >= 4 ? (1 - smooth(clamp((qe - (eEnd - 0.30)) / 0.30))) : 1;
        const idx = Math.round((1 - qe) * 40);
        const head = arc[Math.max(0, Math.min(40, idx))];
        const tr = [];
        for (let j = 0; j <= 12; j++) {
          const qq = clamp(1 - qe + (1 - j / 12) * eTrail, 0, 1);
          tr.push(arc[Math.round(qq * 40)]);
        }
        glowPoly3(ctx, cam, tr, { color: eCol, alpha: eAlpha * fading * 0.86, width: 2.8, under: 0.26, fogMin: 0.2 });
        glow3(ctx, cam, head, 11 + 6 * (1 - qe), k <= 1 ? COL.white : eCol, eAlpha * fading);
        glow3(ctx, cam, head, 24, eCol, 0.5 * eAlpha * fading);
        if (k <= 3 && qe > 0.9) {
          // pong arrives at ME: small concentric pulse
          ring3(ctx, cam, { c: ME_C, r: 0.45 + 0.9 * ((qe - 0.9) / 0.1), normal: ME_N, color: eCol, alpha: 0.6 * (1 - (qe - 0.9) / 0.1), width: 2.0, seg: 72 });
        }
      } else if (k >= 4) {
        // echo shattered in flight → dots drifting / falling back toward ME
        const shT = eStart + eDur * eEnd;
        const age = t - shT;
        if (age >= 0 && age < 0.75) {
          const q = age / 0.75;
          const base = arc[Math.max(0, Math.min(40, Math.round((1 - eEnd) * 40)))];
          for (let j = 0; j < 12; j++) {
            const h1 = hash1(j * 3.7 + k * 11.1), h2 = hash1(j * 7.3 + 2.2 + k);
            const px = base[0] + (h1 - 0.5) * 1.9 + (ME_C[0] - base[0]) * 0.28 * q;
            const py = base[1] + (h2 - 0.5) * 1.2 - 0.35 * q + (ME_C[1] - base[1]) * 0.22 * q;
            const pz = base[2] + (h1 - 0.5) * 1.6 + (ME_C[2] - base[2]) * 0.28 * q;
            glow3(ctx, cam, [px, py, pz], 4.2 - 2.4 * q, j % 3 === 0 ? COL.white : eCol, (1 - q) * 0.85);
          }
        }
      }
    }
  }

  /* ---- ISOLATION: ping arcs / echo debris fall back into ME ---- */
  if (t >= T_ISO - 0.02) {
    const fk = smooth(clamp((t - T_ISO) / 0.60));
    for (let k = 0; k < 6; k++) {
      const arc = ARCS[k];
      const pts = [];
      const sink = 0.55 * fk;
      for (let j = 10; j <= 26; j++) {
        const p = arc[Math.round((j / 40) * 40)];
        pts.push([lerp(p[0], ME_C[0], sink), lerp(p[1], ME_C[1], sink), lerp(p[2], ME_C[2], sink)]);
      }
      glowPoly3(ctx, cam, pts, { color: k >= 4 ? COL.amber : COL.blue, alpha: 0.30 * (1 - fk) * (1 - 0.3 * endK), width: 1.6, under: 0.24, fogMin: 0.2 });
      // ember residue drifting into the ring
      for (let j = 0; j < 3; j++) {
        const q = (hash1(j * 5.1 + k * 3.3) + fk * 0.8) % 1;
        const p = arc[Math.max(0, Math.min(40, Math.round((0.35 + 0.5 * hash1(j * 2.9 + k)) * 40)))];
        const s = q;
        glow3(ctx, cam, [lerp(p[0], ME_C[0], s), lerp(p[1], ME_C[1], s), lerp(p[2], ME_C[2], s)], 3.6 - 2.2 * q, j === 0 ? COL.white : (k >= 4 ? COL.amberHot : COL.blueHot), 0.65 * (1 - q) * (1 - 0.4 * endK));
      }
    }
  }

  /* ---- entry afterglow: vibration's COMPLETION body decaying under the new isolation scene ---- */
  if (ho > 0.01) {
    softGlow(ctx, 1150, 470, 660, COL.greenHot, 0.10 * ho);
    softGlow(ctx, 1150, 470, 320, COL.amberHot, 0.20 * ho);
    softGlow(ctx, 1150, 470, 170, COL.white, 0.26 * ho);
    ring3(ctx, cam, { c: ME_C, r: 1.34, normal: [0, 1, 0], color: COL.amberHot, alpha: 0.72 * ho, width: 2.6, seg: 150, ticks: 48, tickLen: 0.09, tickColor: COL.amber });
    ring3(ctx, cam, { c: ME_C, r: 1.46, normal: [0, 1, 0], color: COL.amber, alpha: 0.34 * ho, width: 1.2, seg: 140 });
    sphere3(ctx, cam, ME_C, 1.30, { color: COL.blue, alpha: 0.30 * ho, width: 1.1, lat: 6, lon: 10, seg: 36, ry: t * 0.2, halo: 0.6, haloColor: COL.blue });
    ring3(ctx, cam, { c: ME_C, r: 1.06 + 0.55 * (1 - ho), normal: ME_N, color: COL.white, alpha: 0.42 * ho, width: 2.0, seg: 120 });
    // the empty blue socket YOU left on the sphere's right flank + its dashed trail (2D remnant from vibration)
    const sx = 1442, sy = 440;
    ctx.save();
    ctx.strokeStyle = rgba(COL.blueHot, 0.78 * ho); ctx.lineWidth = 1.6; ctx.setLineDash([4, 7]);
    ctx.beginPath(); ctx.arc(sx, sy, 31, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    for (let j = 0; j < 16; j++) { const a = j / 16 * TAU; ctx.strokeStyle = rgba(COL.blue, 0.6 * ho); ctx.lineWidth = 1.0; ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * 31, sy + Math.sin(a) * 31); ctx.lineTo(sx + Math.cos(a) * 38, sy + Math.sin(a) * 38); ctx.stroke(); }
    for (let j = 0; j < 6; j++) { const x0 = sx + 40 + j * 12, y0 = sy - 2 - j * 1.4; ctx.strokeStyle = rgba(COL.blueHot, (0.6 - j * 0.08) * ho); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + 6, y0 - 0.8); ctx.stroke(); }
    ctx.restore();
  }

  /* ================================================================ HUD / 2D */
  const uiA = smooth(clamp((t - T0) / 0.20));

  // overline: 11.2 COMPLETION → 12.0 ISOLATION (crossfade) ; right label follows the link state
  {
    const aOld = 1 - smooth(clamp((t - T0) / 0.13));
    if (aOld > 0.01) overline(ctx, '11.2', 'CONVERGENCE / COMPLETION', aOld, COL.amberHot, 'OFFSET +0.03 / SIGNAL LOST');
    const a = smooth(clamp((t - (T0 + 0.05)) / 0.15)) * (1 - clamp((t - 118.44) / 0.10));
    if (a > 0.01) {
      let right = 'LINK UP';
      if (kNow === 0) right = t >= PONG_T[0] ? 'RTT 38 ms' : 'PING 01 / WAITING';
      else if (kNow === 1) right = t >= PONG_T[1] ? 'RTT 0.124 s' : 'PING 02 / WAITING';
      else if (kNow === 2) right = t >= PONG_T[2] ? 'RTT 0.389 s' : 'PING 03 / WAITING';
      else if (kNow === 3) right = t >= PONG_T[3] ? 'RTT 1.24 s' : 'PING 04 / WAITING';
      else if (kNow === 4) right = t >= T_LOSS5 ? 'LOSS' : 'PING 05 / WAITING';
      else if (kNow === 5) right = t >= T_TIMEOUT ? 'TIMEOUT' : 'PING 06 / WAITING';
      if (linkDown) right = 'LINK DOWN';
      overline(ctx, '12.0', 'ISOLATION / LEFT BEHIND', a, linkDown ? COL.amberHot : COL.blue, right);
    }
  }

  // lyric backing + lyrics (L64–L69; L70 ISOLATION is the band word)
  lyricBacking(ctx, 0.86 * uiA, 236, 582, 930);
  drawLyric(ctx, t, 'L64', { out: 112.34, outDur: 0.10, hi: COL.white, rest: COL.white, colors: { Though: COL.white, you: COL.blueHot, have: COL.white, left: COL.blueHot } });
  drawLyric(ctx, t, 'L65', { out: 113.28, outDur: 0.10, hi: COL.white, rest: COL.white, colors: { You: COL.blueHot, have: COL.white, left: COL.white } });
  drawLyric(ctx, t, 'L66', { out: 114.21, outDur: 0.10, hi: COL.white, rest: COL.white, colors: { You: COL.blueHot, have: COL.white, left: COL.white } });
  drawLyric(ctx, t, 'L67', { out: 115.11, outDur: 0.10, hi: COL.white, rest: COL.white, colors: { You: COL.blueHot, have: COL.white, left: COL.white } });
  drawLyric(ctx, t, 'L68', { out: 116.06, outDur: 0.10, hi: COL.white, rest: COL.white, colors: { You: COL.blueHot, have: COL.white, left: COL.white } });
  drawLyric(ctx, t, 'L69', { y: 320, size: 78, out: 117.48, outDur: 0.10, hi: COL.white, rest: COL.white, colors: { You: COL.blueHot, have: COL.white, left: COL.white, me: COL.greenHot, in: COL.white } });

  // vibration's COMPLETION band + caption hold for ~0.2 s and fade as isolation takes over
  bandKeyword(ctx, t, { str: 'COMPLETION', start: 109.0, out: 111.02, maxSize: 232, maxW: 1500, tracking: 6, x: 148, y: 958, color: COL.white, accent: COL.amber, label: 'OUTPUT 11.2  /  COMPLETION', index: 'COHERENCE 099.4%  /  OFFSET +0.03', labelColor: COL.amberHot, indexColor: COL.whiteDim });
  {
    const ca = 1 - smooth(clamp((t - (T0 + 0.02)) / 0.16));
    if (ca > 0.01) mono(ctx, 'COMPLETION: 099.4%  /  OFFSET +0.03', 150, 704, { size: 10.5, color: COL.amberHot, alpha: 0.86 * ca, tracking: 2.2, weight: 500 });
  }

  // OUTPUT band — ISOLATION (117.64)
  bandKeyword(ctx, t, {
    str: 'ISOLATION', start: T_ISO, out: 118.44, maxSize: 232, maxW: 1420, tracking: 8,
    x: 148, y: 958, color: linkDown ? COL.blueHot : COL.white, accent: COL.blueHot,
    label: 'OUTPUT 12.0  /  ISOLATION', index: linkDown ? 'LINK DOWN  /  CONTACT LOST 6/6' : 'LEFT BEHIND  /  TARGET: NOT FOUND',
    labelColor: COL.blueHot, indexColor: COL.whiteDim,
  });

  // ---- PING / ECHO monitor (bottom-left) ----
  {
    const a = smooth(clamp((t - (T0 + 0.14)) / 0.22)) * (1 - 0.30 * endK);
    if (a > 0.01) {
      const x = 150, w = 256;
      inkPool(ctx, 300, 620, 292, 88, 0.74 * a);
      line(ctx, x - 10, 544, x - 10, 722, linkDown ? COL.amber : COL.blueHot, 0.58 * a, 1.4);
      mono(ctx, 'PING YOU  /  ORBIT', x, 554, { size: 9.4, color: linkDown ? COL.amberHot : COL.blueHot, alpha: 0.9 * a, tracking: 2.4, weight: 500 });
      mono(ctx, linkDown ? 'LINK DOWN' : (kNow >= 4 ? 'DEGRADED' : 'LINK UP'), x + w, 554, { size: 9.0, color: linkDown ? COL.amberHot : (kNow >= 4 ? COL.amber : COL.greenMid), alpha: 0.86 * a, align: 'right', tracking: 2.0, weight: 500 });
      line(ctx, x, 564, x + w, 564, COL.blueDim, 0.7 * a, 1);

      // current state line
      let cur = 'PING YOU 01'; let curCol = COL.white;
      let big = ''; let bigCol = COL.white; let barK = 0; let barCol = COL.greenHot;
      let status = '';
      if (kNow < 0) { status = 'READY'; big = '—'; bigCol = COL.whiteDim; barK = 0; cur = 'STANDBY'; }
      else {
        const k = kNow;
        cur = 'PING YOU ' + String(k + 1).padStart(2, '0');
        const tPong = k <= 3 ? PONG_T[k] : null;
        const resolved = k <= 3 ? t >= tPong : (k === 4 ? t >= T_LOSS5 : t >= T_TIMEOUT);
        if (k <= 3 && !resolved) {
          status = 'WAITING'; status = 'WAITING'; barK = latPos(Math.min(t - LEFTS[k], LAT[k])); barCol = k <= 2 ? COL.greenHot : COL.blueHot; big = (t - LEFTS[k]).toFixed(2) + ' s / ' + LAT[k].toFixed(1) + ' s'.replace('.0', ''); bigCol = COL.white;
          big = (t - LEFTS[k]).toFixed(2) + ' s'; bigCol = COL.white;
        } else if (k <= 3) {
          status = 'PONG'; barK = latPos(LAT[k]); barCol = [COL.greenHot, COL.greenHot, COL.blueHot, COL.amberHot][k]; big = fmtLat(k); bigCol = [COL.greenHot, COL.greenHot, COL.blueHot, COL.amberHot][k];
        } else if (k === 4) {
          if (!resolved) { status = 'WAITING'; barK = latPos(Math.min(t - LEFTS[k], LAT[k])); barCol = COL.amber; big = (t - LEFTS[k]).toFixed(2) + ' s'; bigCol = COL.white; }
          else { status = 'LOSS'; barK = latPos(LAT[k]); barCol = COL.amber; big = 'ECHO LOST'; bigCol = COL.amber; }
        } else {
          if (!resolved) { status = 'WAITING'; barK = latPos(Math.min(t - LEFTS[k], LAT[k])); barCol = COL.amberHot; big = (t - LEFTS[k]).toFixed(2) + ' s'; bigCol = COL.white; }
          else { status = 'TIMEOUT'; barK = 1; barCol = COL.amberHot; big = '9.6 s'; bigCol = COL.amberHot; }
        }
        if (linkDown) { status = 'LINK DOWN'; barK = 1; barCol = COL.amberHot; big = 'CONTACT LOST 6/6'; bigCol = COL.amberHot; cur = 'NO ROUTE TO HOST'; }
      }
      mono(ctx, cur, x, 579, { size: 11.6, color: COL.white, alpha: 0.95 * a, tracking: 2.2, weight: 500 });
      const scol = status === 'PONG' ? COL.greenHot : status === 'WAITING' ? COL.whiteDim : COL.amberHot;
      mono(ctx, status, x + w, 579, { size: 11.2, color: scol, alpha: 0.95 * a, align: 'right', tracking: 2.2, weight: 500 });
      mono(ctx, big, x, 599, { size: 19.5, color: bigCol, alpha: 0.97 * a, tracking: 2.4, weight: 500 });
      if (kNow === 3 && t >= PONG_T[3] - 0.02 && !linkDown) mono(ctx, 'RETRY 03', x + w, 599, { size: 9.2, color: COL.whiteDim, alpha: 0.7 * a, align: 'right', tracking: 1.8, weight: 500 });
      else if (kNow >= 4 && !linkDown) mono(ctx, 'RETRY 0' + kNow, x + w, 599, { size: 9.2, color: COL.amber, alpha: 0.8 * a, align: 'right', tracking: 1.8, weight: 500 });

      // latency bar: log-ish scale 0 → 10 s with ticks at the six latencies
      {
        const bx = x, bw = w, by = 617;
        line(ctx, bx, by, bx + bw, by, COL.blueDim, 0.85 * a, 1);
        for (let k = 0; k < 6; k++) { const px = bx + bw * latPos(LAT[k]); line(ctx, px, by - 4, px, by + 4, k >= 5 ? COL.amberHot : k >= 4 ? COL.amber : COL.blue, 0.62 * a, 1.1); }
        const fill = bw * barK;
        if (fill > 1) {
          line(ctx, bx, by, bx + fill, by, barCol, 0.96 * a, 3.2);
          softGlow(ctx, bx + fill, by, 12, barCol, 0.6 * a);
        }
        dot(ctx, bx + fill, by, 2.6, COL.white, 0.95 * a);
        mono(ctx, '0', bx, by + 13, { size: 7.6, color: COL.whiteDim, alpha: 0.55 * a, tracking: 1.2 });
        mono(ctx, '10 s', bx + bw, by + 13, { size: 7.6, color: COL.whiteDim, alpha: 0.55 * a, align: 'right', tracking: 1.2 });
        mono(ctx, 'RTT SCALE / LOG', bx + bw / 2, by + 13, { size: 7.4, color: COL.whiteDim, alpha: 0.45 * a, align: 'center', tracking: 1.4 });
      }
      // per-ping history rows
      for (let k = 0; k < 6; k++) {
        const y = 641 + k * 10.2;
        const done = k <= 3 ? t >= PONG_T[k] : (k === 4 ? t >= T_LOSS5 : t >= T_TIMEOUT);
        const active = k === kNow;
        const cIdx = active ? COL.white : COL.blue;
        mono(ctx, '0' + (k + 1), x, y, { size: 9.2, color: cIdx, alpha: (active ? 0.95 : 0.62) * a, tracking: 1.6, weight: 500 });
        if (!done) {
          mono(ctx, active ? '…' : '—', x + 34, y, { size: 9.2, color: COL.blueDim, alpha: 0.7 * a, tracking: 1.6, weight: 500 });
        } else if (k <= 3) {
          mono(ctx, 'PONG', x + 34, y, { size: 9.2, color: COL.greenMid, alpha: 0.95 * a, tracking: 1.8, weight: 500 });
          mono(ctx, fmtLat(k), x + w, y, { size: 9.4, color: active ? COL.white : COL.whiteDim, alpha: 0.9 * a, align: 'right', tracking: 1.6, weight: 500 });
        } else if (k === 4) {
          mono(ctx, 'LOSS', x + 34, y, { size: 9.2, color: COL.amber, alpha: 0.98 * a, tracking: 1.8, weight: 500 });
          mono(ctx, '3.9 s', x + w, y, { size: 9.4, color: COL.amber, alpha: 0.85 * a, align: 'right', tracking: 1.6, weight: 500 });
        } else {
          mono(ctx, 'TIMEOUT', x + 34, y, { size: 9.2, color: COL.amberHot, alpha: 0.98 * a, tracking: 1.8, weight: 500 });
          mono(ctx, '9.6 s', x + w, y, { size: 9.4, color: COL.amberHot, alpha: 0.9 * a, align: 'right', tracking: 1.6, weight: 500 });
        }
      }
      line(ctx, x, 700, x + w, 700, COL.blueDim, 0.7 * a, 1);
      // footer: loss % + retries
      let loss = 0; if (t >= T_LOSS5) loss = 50; if (t >= T_TIMEOUT) loss = 100;
      const retries = linkDown ? 5 : Math.max(0, kNow);
      mono(ctx, 'LOSS ' + String(loss).padStart(3, '0') + '%', x, 714, { size: 9.2, color: loss >= 100 ? COL.amberHot : loss > 0 ? COL.amber : COL.greenMid, alpha: 0.9 * a, tracking: 2.2, weight: 500 });
      mono(ctx, 'RETRY ' + String(retries).padStart(2, '0'), x + w, 714, { size: 9.2, color: COL.whiteDim, alpha: 0.78 * a, align: 'right', tracking: 2.0, weight: 500 });
    }
  }

  // ---- stage readout, bottom-right ----
  {
    const a = smooth(clamp((t - (T0 + 0.08)) / 0.22));
    if (a > 0.01) {
      let rt = 'LINK UP', rc = COL.blueHot;
      if (kNow === 0) rt = t >= PONG_T[0] ? 'PING 01 / PONG 38 ms' : 'PING 01 / WAITING';
      else if (kNow === 1) rt = t >= PONG_T[1] ? 'PING 02 / PONG 0.124 s' : 'PING 02 / WAITING';
      else if (kNow === 2) rt = t >= PONG_T[2] ? 'PING 03 / PONG 0.389 s' : 'PING 03 / WAITING';
      else if (kNow === 3) rt = t >= PONG_T[3] ? 'PING 04 / PONG 1.24 s' : 'PING 04 / WAITING';
      else if (kNow === 4) rt = t >= T_LOSS5 ? 'PING 05 / LOSS' : 'PING 05 / WAITING';
      else if (kNow === 5) rt = t >= T_TIMEOUT ? 'PING 06 / TIMEOUT' : 'PING 06 / WAITING';
      if (linkDown) { rt = 'LINK DOWN / CONTACT LOST 6/6'; rc = COL.amberHot; }
      else if (kNow >= 4) rc = COL.amber;
      else if (kNow >= 0 && !(kNow <= 3 && t >= PONG_T[kNow])) rc = COL.whiteDim;
      mono(ctx, rt, 1774, 934, { size: 10, color: rc, alpha: 0.68 * a, align: 'right', tracking: 2.2, weight: 500 });
      mono(ctx, 'NODE 12 / ISOLATION', 1774, 912, { size: 9.2, color: COL.whiteDim, alpha: 0.4 * a, align: 'right', tracking: 2.0 });
    }
  }

  ctx.restore();
}

/* small spinning wire cube (YOU) */
function wireCube(ctx, cam, c, half, ry, rx, color, alpha, width) {
  const V = [];
  for (let i = 0; i < 8; i++) {
    let p = [(i & 1 ? 1 : -1) * half, (i & 2 ? 1 : -1) * half, (i & 4 ? 1 : -1) * half];
    p = rotY(rotX(p, rx), ry);
    V.push([c[0] + p[0], c[1] + p[1], c[2] + p[2]]);
  }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const [a, b] of E) line3(ctx, cam, V[a], V[b], { color, alpha, width, fade: false });
}

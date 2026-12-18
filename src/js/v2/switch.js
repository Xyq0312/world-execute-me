// v3 — STATE 10  SWITCH / SELF-MODIFICATION   88.82 – 90.00 s
// "Switch my gender" — the AI reshapes its own body to match YOUR preference.
//
// A fast 3D polarity gyroscope: two hemisphere shells (F amber / M blue) spin
// around a glowing core, three tilted rings precess, a polarity lever travels
// M → F, and the whole machine slams to the F side on "gender" (89.82).
// The chapter ends locked on F: "Switch my gender" fully readable, the F/M
// apparatus settled, "FORM LOCKED" in the OUTPUT band, story line still holding.
//
// LINES is authoritative: within 88.82–90.0 the only lyric is L50 "Switch my
// gender" (Switch 88.86 / my 89.40 / gender 89.82). "To F to M" (L51) starts
// at 90.45, so no "To F" is shown here. All timings are read from LINES.
import {
  COL, TAU, PI, clamp, lerp, smooth, easeOutCubic, easeInCubic, easeInOutCubic,
  rgba, hash1, mixHex, FONT, mono, line, dot, ring, measureText, fitSize, displayWord,
  setFont, setTracking,
} from '../lib.js';
import { base, overline, drawLyric, softGlow, lineOf, bandKeyword } from '../after/common.js';
import {
  orbitCam, ring3, grid3, dust3, poly3, line3, glow3, ribbon3, rotY,
} from './engine3d.js';

const T0 = 88.82, T1 = 90.00;
const L50 = lineOf('L50');
const wAt = (word, fb) => { const w = L50 && L50.words ? L50.words.find((q) => q.text.replace(/[^a-z]/gi, '').toLowerCase() === word) : null; return w ? w.start : fb; };
const T_SWITCH = wAt('switch', 88.86);
const T_MY = wAt('my', 89.40);
const T_GENDER = wAt('gender', 89.82);
const T_LOCK = T_GENDER;

const pulse = (t, t0, decay = 0.24) => (t >= t0 ? Math.exp(-(t - t0) / decay) : 0);

/* ==================================================================== camera */
const CAM_KEYS = [
  // t,     r,    azim,  elev,  roll
  [88.82, 6.05, -0.14, 0.16, -0.11],
  [88.94, 6.36, 0.08, 0.21, -0.05],
  [89.14, 6.06, 0.44, 0.24, 0.065],
  [89.46, 6.10, 0.54, 0.24, 0.075],
  [89.74, 6.34, 0.37, 0.21, 0.035],
  [89.84, 6.98, 0.22, 0.18, 0.0],
  [90.00, 7.58, 0.17, 0.17, 0.0],
];
function camAt(t) {
  let i = 0;
  while (i < CAM_KEYS.length - 2 && t > CAM_KEYS[i + 1][0]) i++;
  const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
  const u = smooth(clamp((t - a[0]) / Math.max(1e-5, b[0] - a[0])));
  let r = lerp(a[1], b[1], u), az = lerp(a[2], b[2], u), el = lerp(a[3], b[3], u), roll = lerp(a[4], b[4], u);
  // lock impact: tiny camera punch + settle
  const hl = pulse(t, T_LOCK, 0.10);
  r -= 0.30 * hl; roll += 0.020 * hl * Math.sin((t - T_LOCK) * 70);
  // opening dive-out from EXISTENCE core
  r -= 0.55 * Math.exp(-Math.max(0, t - T0) / 0.11);
  return orbitCam({ target: [0, 0.08, 0], r, azim: az, elev: el, f: 1250, cx: 1150, cy: 466, roll, near: 1.8, far: 34 });
}

/* ================================================================== geometry */
const CX = 1150, CY = 466;
const ORB_R = 0.98;
const F_LOCK_N = [[0.26, 1.0, 0.12], [0.94, 0.28, 0.22], [0.16, 0.42, 0.92]];
const F_FREE_N = [[0.50, 0.80, 0.34], [0.62, 0.68, -0.42], [-0.42, 0.72, 0.62]];

function wireCube(ctx, cam, c, h, ang, o = {}) {
  const cs = Math.cos(ang), sn = Math.sin(ang), vs = [];
  for (const [sx, sy, sz] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) {
    vs.push([c[0] + (sx * h) * cs - (sz * h) * sn, c[1] + sy * h, c[2] + (sx * h) * sn + (sz * h) * cs]);
  }
  const es = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const [a, b] of es) line3(ctx, cam, vs[a], vs[b], o);
}

/* ====================================================================== draw */
function drawSwitchV6(ctx, t) {
  if (t < T0 || t >= T1) return;
  const cam = camAt(t);
  const dt = t - T0;
  const flipRaw = clamp((t - (T_SWITCH + 0.06)) / (T_LOCK - 0.02 - (T_SWITCH + 0.06)));
  const flip = easeInOutCubic(flipRaw);
  const lock = smooth(clamp((t - T_LOCK) / 0.06));   // quick 2-frame mechanical settle on "gender"
  const settle = smooth(clamp((t - T_SWITCH) / 0.90));
  const phi = PI * (1 + flip);                        // π = M faces front, 2π = F faces front
  const hl = pulse(t, T_LOCK, 0.11);
  const ho = Math.exp(-Math.max(0, dt) / 0.12);
  const hitS = pulse(t, T_SWITCH, 0.22);
  const hitM = pulse(t, T_MY, 0.24);
  const fLit = smooth(clamp((t - T_SWITCH) / 0.80));
  const C = [0, 0.08, 0];

  // ---- base ink + warm/cool split haze
  base(ctx, t, { grid: 0.40, warm: 0.70 });

  // ---- background: split aurora (amber left / blue right), stars, data dust
  softGlow(ctx, 880, 470, 480, COL.amber, 0.085 + 0.05 * fLit + 0.06 * hl);
  softGlow(ctx, 1430, 470, 480, COL.blue, 0.085 * (1 - 0.55 * fLit) + 0.05 * hl);
  softGlow(ctx, CX, CY, 380, COL.white, 0.045 + 0.07 * ho + 0.10 * hl);
  dust3(ctx, cam, t, { n: 62, spread: [15, 7, 10], center: [0.4, 0.8, -2.2], color: COL.green, alpha: 0.40, size: 1.5, drift: 0.16, seed: 21 });
  dust3(ctx, cam, t, { n: 30, spread: [10, 5, 8], center: [0.2, 0.8, -1.2], color: COL.amber, alpha: 0.42, size: 1.7, drift: 0.22, seed: 7 });
  dust3(ctx, cam, t, { n: 26, spread: [10, 5, 8], center: [1.2, 0.8, -1.2], color: COL.blue, alpha: 0.42, size: 1.7, drift: 0.24, seed: 13 });

  // ---- distant chamber arcs / gyroscope gimbal rings behind the core
  ring3(ctx, cam, { c: [0, 0.1, -1.9], r: 3.1, normal: [0.18, 1, 0.10], spin: t * 0.4, color: COL.amberDim, alpha: 0.30, width: 1.0, ticks: 48, tickLen: 0.11 });
  ring3(ctx, cam, { c: [0, 0.1, -2.4], r: 3.8, normal: [-0.12, 1, 0.06], spin: -t * 0.3, color: COL.blueDim, alpha: 0.36, width: 1.0, ticks: 72, tickLen: 0.12 });
  for (let k = 0; k < 4; k++) {
    const a0 = -PI * 0.87 + k * PI * 0.44 + 0.03 * Math.sin(t * 1.3 + k);
    const pts = [];
    for (let j = 0; j <= 12; j++) { const a = lerp(a0, a0 + 0.38, j / 12); pts.push([Math.cos(a) * 3.3, 0.1 + Math.sin(a) * 3.3, -1.7]); }
    poly3(ctx, cam, pts, { color: k % 2 ? COL.blue : COL.amber, alpha: 0.28, width: 1.2, fogMin: 0.1 });
  }
  // floor grid far below (recedes behind the OUTPUT band)
  grid3(ctx, cam, { y: -1.55, x0: -7, x1: 7, z0: -4, z1: 7, nx: 12, nz: 9, color: COL.greenDim, alpha: 0.24, width: 1.0, fogMin: 0.05 });

  // ---- opening: bloom + inward streaks carrying the EXISTENCE core into the machine
  if (dt < 0.62) {
    const p = clamp(dt / 0.56), fade = Math.pow(clamp(1 - dt / 0.56), 1.3);
    softGlow(ctx, 1120, 462, 320 + 240 * p, COL.amberHot, 0.50 * fade);
    softGlow(ctx, 1120, 462, 150 + 120 * p, COL.white, 0.62 * fade);
    for (let k = 0; k < 28; k++) {
      const a = hash1(k * 3.13 + 0.7) * TAU, rr = 0.35 + (2.4 + 1.2 * hash1(k * 5.1)) * (1 - easeOutCubic(clamp(dt / 0.34)));
      const P0 = [Math.cos(a) * rr, 0.08 + Math.sin(a) * rr * 0.85, 0.5 * Math.sin(a * 1.4 + k) - 0.2];
      const P1 = [Math.cos(a) * (rr + 0.55), 0.08 + Math.sin(a) * (rr + 0.55) * 0.85, 0.5 * Math.sin(a * 1.4 + k) - 0.2];
      line3(ctx, cam, P0, P1, { color: k % 3 === 0 ? COL.white : k % 3 === 1 ? COL.amberHot : COL.blueHot, alpha: 0.62 * fade, width: 1.7, fogMin: 0.1 });
    }
    for (let k = 0; k < 6; k++) {
      const rr = lerp(120, 520, easeOutCubic(clamp(dt / 0.3))) + k * 22, al = Math.max(0, 0.55 - k * 0.07) * fade;
      ring(ctx, 1120, 462, rr, k % 2 ? COL.amber : COL.greenHot, al, 2.2 - k * 0.2);
    }
  }

  /* ------------------------------------------------------------ 3D machine */
  const sp = (a) => Math.sin(a), cs = (a) => Math.cos(a);
  // precessing gyro rings (settle to a stable lock pose)
  for (let k = 0; k < 3; k++) {
    const fn = F_FREE_N[k], ln = F_LOCK_N[k];
    const nf = [0.62 * Math.sin(t * (1.7 + 0.5 * k) + k * 2.1), 0.86 + 0.18 * Math.sin(t * 1.3 + k), 0.62 * Math.cos(t * (1.5 + 0.4 * k) + k * 1.3)];
    const n = [lerp(nf[0], ln[0], settle), lerp(nf[1], ln[1], settle), lerp(nf[2], ln[2], settle)];
    const rr = [1.24, 1.44, 1.64][k] + 0.05 * Math.sin(t * 2.2 + k);
    const col = [COL.amberHot, COL.blueHot, COL.greenHot][k];
    const al = [0.72, 0.62 - 0.16 * lock, 0.52 + 0.2 * lock][k];
    ring3(ctx, cam, { c: C, r: rr, normal: n, spin: k * 1.1 + phi * (1.4 - 0.6 * k) + 0.35 * Math.sin(t * 1.1 + k * 1.7), color: col, alpha: al, width: k === 0 ? 2.0 : 1.5, ticks: k === 0 ? 48 : 36, tickLen: 0.09 });
  }

  // spinning F/M half shells (front half = F amber, back half = M blue; rotate by phi)
  const gap = lerp(0.24, 0.035, lock);
  const fAlpha = 0.42 + 0.44 * fLit + 0.18 * hl;
  const mAlpha = 0.74 - 0.44 * lock;
  // rear (M) half: local back half lon π..2π
  {
    const night = 1 - 0.5 * fLit;
    ctx.save();
    ring3(ctx, cam, { c: C, r: ORB_R, normal: [sp(phi), 0, cs(phi)], spin: 0, color: COL.blue, alpha: 0.30 * night, width: 3.8 });
    ctx.restore();
    drawHalf(ctx, cam, C, ORB_R, phi, PI + gap, TAU - gap, COL.blue, COL.blueHot, mAlpha, 1.0);
    drawHalf(ctx, cam, C, ORB_R * 0.62, phi, PI + gap, TAU - gap, COL.blueMid, COL.blue, mAlpha * 0.55, 0.9);
  }
  // seam ring + inner core
  ring3(ctx, cam, { c: C, r: ORB_R * 1.02, normal: [sp(phi), 0, cs(phi)], spin: 0, color: mixHex(COL.blueHot, COL.amberHot, flip), alpha: 0.88, width: 2.4 });
  // core orb
  {
    const coreCol = mixHex(COL.blueHot, COL.amberHot, smooth(clamp(flip * 1.15)));
    softGlow(ctx, CX, CY, 96 + 24 * hl + 16 * Math.sin(t * 9), coreCol, 0.34 + 0.22 * fLit + 0.25 * hl);
    for (const [r, a, w] of [[0.30, 0.86, 1.6], [0.20, 0.62, 1.3], [0.11, 0.9, 1.4]]) {
      ring3(ctx, cam, { c: C, r, normal: [0.25, 0.9, 0.3], spin: t * 2.2, color: r > 0.25 ? coreCol : COL.white, alpha: a, width: w });
    }
    glow3(ctx, cam, C, 11 + 5 * fLit, coreCol, 0.98);
  }
  // front (F) half: local front half lon -π/2..π/2 (rotated so at phi=2π it faces camera)
  {
    drawHalf(ctx, cam, C, ORB_R, phi, -PI / 2 + gap, PI / 2 - gap, COL.amber, COL.amberHot, fAlpha, 1.15);
    drawHalf(ctx, cam, C, ORB_R * 0.62, phi, -PI / 2 + gap, PI / 2 - gap, COL.amberHot, COL.amberHot, fAlpha * 0.60, 0.95);
    // F-side bright seam arc riding the front edge (locks forward)
    ring3(ctx, cam, { c: C, r: ORB_R * 1.045, normal: [0, 0, 1], start: -PI / 2 + 0.4, arc: PI - 0.8, color: COL.amberHot, alpha: 0.80 * fLit, width: 3.0 });
  }
  // polarity arcs: two half-rings that swap with phi (F amber half / M blue half)
  ring3(ctx, cam, { c: C, r: 1.18, normal: [0, 0, 1], start: phi + PI * 0.5, arc: PI * 0.92, color: COL.amberHot, alpha: 0.60 * fLit + 0.16, width: 3.4 });
  ring3(ctx, cam, { c: C, r: 1.18, normal: [0, 0, 1], start: phi - PI * 0.5, arc: PI * 0.92, color: COL.blueHot, alpha: 0.66 - 0.42 * lock, width: 3.2 });
  // travelling polarity beads on the 1.18 ring
  for (const [off, col, a] of [[0.5, COL.amberHot, 0.55 + 0.45 * fLit], [-0.5, COL.blueHot, 0.8 - 0.5 * lock]]) {
    const an = PI + (phi + off * PI);
    const P = [Math.cos(an) * 1.18, 0.08 + Math.sin(an) * 1.18, 0];
    glow3(ctx, cam, P, 5.2, col, a);
  }
  // crystal shards orbiting the core (mirror-crystal facets); converge on lock
  for (let k = 0; k < 14; k++) {
    const a0 = (k / 14) * TAU + t * 0.5, rr = 1.95 + 0.35 * Math.sin(k * 2.3) - 0.35 * lock;
    const zz = 0.45 * Math.sin(k * 1.7 + t * 1.2);
    const P = [Math.cos(a0) * rr, 0.08 + Math.sin(a0) * rr * 0.78, zz];
    const q = cam.project(P); if (!q) continue;
    const col = k % 2 ? COL.amberHot : COL.blueHot;
    const ln = 8 + 6 * hash1(k * 3.1);
    const an = a0 + PI / 2 + 0.6;
    ctx.save(); ctx.strokeStyle = rgba(col, 0.42 + 0.2 * fLit); ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(q[0] - Math.cos(an) * ln, q[1] - Math.sin(an) * ln * 0.7); ctx.lineTo(q[0] + Math.cos(an) * ln, q[1] + Math.sin(an) * ln * 0.7); ctx.stroke(); ctx.restore();
  }

  // lock shockwave (3D ring expanding from the core) + spark burst
  if (t >= T_LOCK - 0.005) {
    const e = clamp((t - T_LOCK) / 0.17);
    const rr = 0.6 + 2.5 * easeOutCubic(e), al = Math.pow(1 - e, 1.3);
    if (al > 0.01) {
      ring3(ctx, cam, { c: C, r: rr, normal: [0.1, 1, 0.08], color: COL.amberHot, alpha: 0.9 * al, width: 3.2 });
      ring3(ctx, cam, { c: C, r: rr * 0.72, normal: [0, 0, 1], color: COL.white, alpha: 0.7 * al, width: 2.0 });
      ring3(ctx, cam, { c: C, r: rr * 1.22, normal: [0, 1, 0], color: COL.greenHot, alpha: 0.55 * al, width: 2.0, ticks: 48, tickLen: 0.12 });
      softGlow(ctx, CX, CY, 200 + 160 * e, COL.amberHot, 0.46 * al);
    }
    for (let k = 0; k < 40; k++) {
      const a = hash1(k * 3.7 + 1.1) * TAU, sp2 = 0.4 + 0.6 * hash1(k * 5.3 + 0.2);
      const r3 = 0.5 + 2.4 * sp2 * easeOutCubic(clamp((t - T_LOCK) / 0.22));
      const q = cam.project([Math.cos(a) * r3, 0.08 + Math.sin(a) * r3 * 0.85, 0.4 * Math.sin(a * 2 + k)]);
      if (!q) continue;
      const aa = Math.max(0, 1 - (t - T_LOCK) / 0.20) * 0.9;
      dot(ctx, q[0], q[1], 1.6 + 2.2 * hash1(k * 2.9), k % 3 === 0 ? COL.white : k % 3 === 1 ? COL.amberHot : COL.greenHot, aa);
    }
  }

  /* --------------------------------------------------------------- 2D poles */
  // F (left, becomes lit) / M (right, dims) — Bodoni glyphs flanking the core
  const FX = 862, MX = 1436, GY = 596, GS = 190;
  // ink backing so the glyphs stay crisp where the 3D gimbal arcs sweep behind them
  for (const [gx, gr, ga] of [[FX, 190, 0.72], [MX + 12, 190, 0.66]]) {
    const dg = ctx.createRadialGradient(gx, GY - 66, 20, gx, GY - 66, gr);
    dg.addColorStop(0, rgba(COL.ink, ga)); dg.addColorStop(0.62, rgba(COL.ink, ga * 0.8)); dg.addColorStop(1, rgba(COL.ink, 0));
    ctx.save(); ctx.fillStyle = dg; ctx.fillRect(gx - gr, GY - 66 - gr, gr * 2, gr * 2); ctx.restore();
  }
  // F glow halo when it takes over
  softGlow(ctx, FX, GY - 66, 170, COL.amberHot, 0.10 + 0.24 * fLit + 0.20 * hl);
  if (lock > 0.01) softGlow(ctx, FX, GY - 70, 250, COL.greenHot, 0.12 * lock * (0.7 + 0.3 * Math.sin(t * 8)));
  drawGlyph(ctx, 'F', FX, GY, GS, { fill: 0.18 + 0.80 * fLit, color: mixHex(COL.whiteDim, COL.amberHot, smooth(clamp(fLit * 1.2))), outline: 0.34 + 0.22 * (1 - fLit) });
  drawGlyph(ctx, 'M', MX, GY, GS, { fill: 0.92 - 0.78 * smooth(clamp((t - T_SWITCH) / 0.88)), color: COL.blueHot, outline: 0.4 });
  // underlines + labels
  line(ctx, FX - 46, 618, FX - 46 + 92 * (0.25 + 0.75 * fLit), 618, COL.amberHot, 0.45 + 0.5 * fLit, 2.0, null, 'round');
  line(ctx, MX + 60, 618, MX + 60 - 110 * (0.2 + 0.75 * (1 - fLit)), 618, COL.blueHot, 0.42 + 0.3 * (1 - fLit), 2.0, null, 'round');
  mono(ctx, 'F  /  FEMALE', FX, 646, { size: 10.5, color: COL.amberHot, alpha: 0.62 + 0.36 * fLit, align: 'center', tracking: 2.6, weight: 500 });
  mono(ctx, 'M  /  MALE', MX, 646, { size: 10.5, color: COL.blueHot, alpha: 0.9 - 0.5 * lock, align: 'center', tracking: 2.6, weight: 500 });
  // lock brackets around F
  if (lock > 0.01) {
    const k = lock, bx = FX, by = GY - 76, bw = 62, bh = 172;
    ctx.save(); ctx.strokeStyle = rgba(COL.amberHot, 0.9 * k); ctx.lineWidth = 2.0; ctx.lineCap = 'round';
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x0 = bx + sx * bw, y0 = by + sy * bh / 2;
      ctx.beginPath(); ctx.moveTo(x0 - sx * 18, y0); ctx.lineTo(x0, y0); ctx.lineTo(x0, y0 - sy * 18); ctx.stroke();
    }
    ctx.restore();
  }

  // polarity lever track under the orb (knob travels M → F; snaps to F on "gender")
  {
    const x0 = 992, x1 = 1378, y = 676;
    const p = flip;
    const kx = lerp(x1, x0, p) + (1 - lock) * 0;
    line(ctx, x0, y, x1, y, COL.whiteDim, 0.22, 1.2);
    for (let i = 0; i <= 20; i++) {
      const x = lerp(x0, x1, i / 20), big = i % 5 === 0;
      line(ctx, x, y - (big ? 6 : 3), x, y + (big ? 6 : 3), i / 20 >= p ? (lock > 0.4 ? COL.amberHot : COL.amber) : COL.whiteDim, big ? 0.82 : 0.4, big ? 1.5 : 1);
    }
    // energised section from F post to knob
    line(ctx, x0, y, kx, y, COL.amberHot, 0.9, 2.6, null, 'round');
    for (const [x, col] of [[x0, COL.amberHot], [x1, COL.blueHot]]) { ring(ctx, x, y, 8, col, 0.85, 1.5); dot(ctx, x, y, 3.2, col, 0.95); }
    softGlow(ctx, kx, y, 46 + 22 * hl, COL.amberHot, 0.28 + 0.22 * hl);
    ctx.save();
    ctx.fillStyle = rgba(COL.ink, 0.96); ctx.beginPath(); ctx.roundRect(kx - 15, y - 30, 30, 44, 9); ctx.fill();
    ctx.fillStyle = rgba(COL.amberHot, 0.96); ctx.beginPath(); ctx.roundRect(kx - 11, y - 26, 22, 36, 7); ctx.fill();
    ctx.strokeStyle = rgba(COL.amber, 0.9); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.roundRect(kx - 15, y - 30, 30, 44, 9); ctx.stroke();
    ctx.fillStyle = rgba(COL.ink, 0.55); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.roundRect(kx - 6, y - 19 + k * 10, 12, 3, 1.5); ctx.fill(); }
    ctx.restore();
    mono(ctx, 'F', x0 - 24, y + 3.5, { size: 10, color: COL.amberHot, alpha: 0.86, align: 'center', tracking: 1.4, weight: 500 });
    mono(ctx, 'M', x1 + 24, y + 3.5, { size: 10, color: COL.blueHot, alpha: 0.76 - 0.3 * lock, align: 'center', tracking: 1.4, weight: 500 });
    if (lock > 0.01) ring(ctx, x0, y, 10 + 30 * (1 - lock), COL.amberHot, 0.7 * (1 - lock * 0.4), 1.8);
  }

  /* ------------------------------------------------------------- 2D UI layer */
  // overline (chapter 10)
  overline(ctx, '10.0', 'SWITCH / SELF-MODIFICATION', 1, COL.amber, 'FORM: SELF-MODIFIED');
  // stage tag above the gyro
  {
    const a = smooth(clamp((t - T0) / 0.22)) * 0.72;
    ctx.save(); ctx.fillStyle = rgba(COL.ink, 0.66 * smooth(clamp((t - T0) / 0.18))); ctx.fillRect(898, 231, 406, 18); ctx.fillRect(1410, 231, 74, 18); ctx.restore();
    dot(ctx, 904, 238, 2.4, COL.amber, 0.85 * a);
    mono(ctx, 'SELF-MODIFY  /  POLARITY GYRO  /  F ↔ M', 916, 241, { size: 9.0, color: COL.amber, alpha: a, tracking: 2.0, weight: 500 });
    mono(ctx, `FLIP  ${String(Math.round(flip * 180)).padStart(3, '0')}°`, 1470, 241, { size: 9.0, color: COL.amber, alpha: a * 0.85, align: 'right', tracking: 1.8 });
  }

  // right rail: preference / status / form / balance
  {
    const xL = 1568, xR = 1808;
    // YOU requests tag
    ctx.save(); ctx.fillStyle = rgba(COL.blueHot, 0.94); ctx.fillRect(xL, 248, 9, 9); ctx.restore();
    ctx.save(); ctx.strokeStyle = rgba(COL.blue, 0.7); ctx.lineWidth = 1.2; ctx.strokeRect(xL - 3.5, 244.5, 16, 16); ctx.restore();
    mono(ctx, 'YOU  /  PREFERENCE SET', xL + 24, 255, { size: 9.2, color: COL.blue, alpha: 0.88, tracking: 2.0, weight: 500 });
    mono(ctx, 'PREFERENCE: FEMALE', xL, 286, { size: 11.2, color: COL.amberHot, alpha: 0.98, tracking: 1.85, weight: 500 });
    // status
    const statA = smooth(clamp((t - T0 - 0.02) / 0.18));
    const locked = lock > 0.35;
    const sCol = locked ? COL.greenHot : COL.amber;
    dot(ctx, xL + 4, 308, 3.2 + 1.2 * hl, sCol, 0.95);
    ring(ctx, xL + 4, 308, 7.5 + (locked ? 2.4 * hl : 2.0 * Math.sin(t * 12)), sCol, 0.42 * statA, 1.0);
    mono(ctx, 'STATUS:  ' + (locked ? 'LOCKED' : 'RESOLVING'), xL + 20, 312, { size: 10.4, color: sCol, alpha: 0.96 * statA, tracking: 2.0, weight: 500 });
    line(ctx, xL, 332, xR, 332, COL.greenDim, 0.66, 1);
    // form
    mono(ctx, 'FORM', xL, 356, { size: 9.2, color: COL.greenMid, alpha: 0.92, tracking: 1.8 });
    mono(ctx, locked ? 'SELF-MODIFIED' : 'SELF-MODIFYING', xR, 356, { size: 10.4, color: COL.white, alpha: 0.96, align: 'right', tracking: 1.3, weight: 500 });
    // axis
    mono(ctx, 'AXIS', xL, 382, { size: 9.2, color: COL.greenMid, alpha: 0.92, tracking: 1.8 });
    mono(ctx, locked ? 'F  /  LOCKED' : 'M  →  F', xR, 382, { size: 10.4, color: locked ? COL.amberHot : COL.amber, alpha: 0.96, align: 'right', tracking: 1.5, weight: 500 });
    // F / M balance bar
    mono(ctx, 'F / M BALANCE', xL, 410, { size: 9.2, color: COL.greenMid, alpha: 0.92, tracking: 1.8 });
    const fp = Math.round(flip * 100);
    const by = 422;
    line(ctx, xL, by, xR, by, COL.greenDeep, 0.95, 4.0);
    if (fp > 0) line(ctx, xL, by, xL + (xR - xL) * fp / 100, by, COL.amberHot, 0.95, 4.0, null, 'round');
    if (fp < 100) line(ctx, xR - (xR - xL) * (100 - fp) / 100, by, xR, by, COL.blueHot, 0.8, 4.0, null, 'round');
    dot(ctx, xL + (xR - xL) * fp / 100, by, 3.4 + 1.4 * hl, COL.white, 0.98);
    // F / M percentages under the balance bar
    mono(ctx, `F  ${String(fp).padStart(3, '0')}%`, xL, 440, { size: 9.6, color: COL.amberHot, alpha: 0.94, tracking: 1.5, weight: 500 });
    mono(ctx, `M  ${String(100 - fp).padStart(3, '0')}%`, xR, 440, { size: 9.6, color: COL.blueHot, alpha: 0.9 - 0.3 * lock, align: 'right', tracking: 1.5, weight: 500 });
    // footer
    line(ctx, xL, 462, xR, 462, COL.greenDim, 0.5, 1);
    mono(ctx, 'NEW FORM  /  FEMALE', xL, 484, { size: 9.2, color: COL.amberHot, alpha: 0.82 + 0.15 * lock, tracking: 1.8, weight: 500 });
    mono(ctx, 'REV 10.0  ·  CORE 011', xL, 504, { size: 8.6, color: COL.whiteDim, alpha: 0.56, tracking: 1.7 });
    // cliffhanger cue
    const ca = smooth(clamp((t - (T_LOCK + 0.05)) / 0.14));
    mono(ctx, 'CONTINUES  ▸  STATE 10 / TRANCE', xL, 704, { size: 9.0, color: COL.amber, alpha: 0.62 * ca, tracking: 2.1, weight: 500 });
  }

  // lyrics — L50 "Switch my gender" only; fast word rises so the line is complete by ~89.92
  {
    const res = drawLyric(ctx, t, L50, {
      x: 148, y: 438, size: 82, maxW: 624, wordDur: 0.095, rise: 13, stagger: 0.012,
      hi: COL.amberHot, keywordColor: COL.amberHot, rest: COL.white,
      colors: { Switch: COL.amberHot, my: COL.white, gender: COL.amberHot },
    });
    // underline snaps in with "gender"
    if (res && res.width) {
      const la = smooth(clamp((t - T_GENDER) / 0.10));
      if (la > 0.01) {
        const w = res.width * la;
        line(ctx, 148, 460, 148 + w, 460, COL.amberHot, 0.72, 1.7, null, 'round');
        softGlow(ctx, 148 + w, 460, 26, COL.amberHot, 0.4 * la);
        dot(ctx, 148 + w, 460, 2.6, COL.white, 0.9 * la);
      }
    }
    // quiet prompt-like subline under the lyric
    const subT = smooth(clamp((t - T_LOCK) / 0.10));
    mono(ctx, (subT > 0.5 ? 'SELF-MODIFIED' : 'SELF-MODIFY') + '  /  TO MATCH YOU', 150, 494, { size: 9.2, color: COL.greenMid, alpha: 0.66 * smooth(clamp((t - T_SWITCH) / 0.3)), tracking: 2.2, weight: 500 });
  }

  // OUTPUT band — "FORM LOCKED" slams in at the lock and is fully readable by 89.95
  {
    const start = T_LOCK;
    if (t >= start) {
      const str = 'FORM LOCKED';
      const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking: 6 }, 1660, 240);
      const a = easeOutCubic(clamp((t - start) / 0.10));
      const outA = 1;
      softGlow(ctx, 560, 900, 760, COL.amberHot, 0.07 + 0.06 * hl);
      line(ctx, 92, 748, 92 + 1736 * a, 748, COL.greenDim, 0.55, 1);
      line(ctx, 92, 748, 92 + 72 * a, 748, COL.amberHot, 0.96, 1.8);
      mono(ctx, 'OUTPUT 10.0 / SELF-MODIFICATION', 150, 731, { size: 11.5, color: COL.amberHot, alpha: 0.94 * a, tracking: 2.2, weight: 500 });
      mono(ctx, 'PREFERENCE: FEMALE  /  LOCKED', 1828, 731, { size: 10.5, color: COL.whiteDim, alpha: 0.62 * a, align: 'right', tracking: 1.9 });
      displayWord(ctx, str, 148, 958, t, start, {
        size, tracking: 6, color: COL.white, weight: 500, stagger: 0.003, dur: 0.10, rise: 12, scale: 0.975, alpha: outA, align: 'left',
      });
    }
  }
}

/* helper: one half-shell of the split orb (sphere3-style lat/lon arcs with a seam gap) */
function drawHalf(ctx, cam, C, R, ry, lonFrom, lonTo, col, hot, alpha, wMul) {
  const lat = 8, lon = 10, seg = 40;
  const tr = (p) => { const q = rotY(p, ry); return [C[0] + q[0] * R, C[1] + q[1] * R, C[2] + q[2] * R]; };
  // latitude arcs within the half
  for (let i = 1; i < lat; i++) {
    const ph = lerp(-PI / 2, PI / 2, i / lat), yy = Math.sin(ph), rr = Math.cos(ph), pts = [];
    for (let j = 0; j <= seg; j++) { const a = lerp(lonFrom, lonTo, j / seg); pts.push(tr([Math.cos(a) * rr, yy, Math.sin(a) * rr])); }
    poly3(ctx, cam, pts, { color: i === lat / 2 ? hot : col, alpha: (i === lat / 2 ? 0.86 : 0.46) * alpha, width: (i === lat / 2 ? 1.7 : 1.05) * wMul, fogMin: 0.15 });
  }
  // meridian arcs
  for (let j = 0; j < lon; j++) {
    const a = lerp(lonFrom, lonTo, j / (lon - 1)), pts = [];
    for (let i = 0; i <= 26; i++) { const ph = lerp(-PI * 0.47, PI * 0.47, i / 26); pts.push(tr([Math.cos(ph) * Math.cos(a), Math.sin(ph), Math.cos(ph) * Math.sin(a)])); }
    poly3(ctx, cam, pts, { color: j === 0 || j === lon - 1 ? hot : col, alpha: (j === 0 || j === lon - 1 ? 0.8 : 0.42) * alpha, width: (j === 0 || j === lon - 1 ? 1.6 : 1.0) * wMul, fogMin: 0.15 });
  }
}

/* helper: big Bodoni polarity glyph: outline (ghost) + filled amount */
function drawGlyph(ctx, ch, x, y, size, o = {}) {
  const { fill = 1, color = COL.white, outline = 0.4 } = o;
  ctx.save();
  setFont(ctx, { family: FONT.display, size, weight: 500, style: 'normal' }); setTracking(ctx, 0);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  if (outline > 0.01) { ctx.strokeStyle = rgba(COL.whiteDim, 0.42 * outline); ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.strokeText(ch, x, y); }
  if (fill > 0.01) { ctx.fillStyle = rgba(color, Math.min(1, fill)); ctx.fillText(ch, x, y); }
  ctx.restore();
}

/* ====================================================================== v7 AFTER 90 */
// 90.0–103.64: the F/M lock we just achieved is only the start — the AI keeps
// reshaping itself: F→M flip, "whatever" form carousel, AM→PM sundial, role
// wheel, S→M balance, gateway, then the trance tunnel. 88.82–90.0 stays in
// drawSwitchV6 above; this block only runs for t >= 90.0.
const A0 = 90.00, A1 = 103.64;
const L51 = lineOf('L51'), L52 = lineOf('L52'), L53 = lineOf('L53'), L54 = lineOf('L54'), L55 = lineOf('L55'), L56 = lineOf('L56'), L57 = lineOf('L57');
const WA = (ln, word, fb) => { const w = ln && ln.words ? ln.words.find((q) => q.text.replace(/[^a-z]/gi, '').toLowerCase() === word) : null; return w ? w.start : fb; };
const B1 = L51 ? L51.start : 90.45, B2 = L52 ? L52.start : 92.202, B3 = L53 ? L53.start : 94.1, B4 = L54 ? L54.start : 95.72;
const B5 = L55 ? L55.start : 97.93, B6 = L56 ? L56.start : 99.45, B7 = L57 ? L57.start : 101.589;
const EV = {
  F: WA(L51, 'f', 90.72), M: WA(L51, 'm', 91.74), AM: WA(L53, 'am', 94.66), PM: WA(L53, 'pm', 95.38),
  S: WA(L55, 's', 98.65), M2: WA(L55, 'm', 99.28), enter: WA(L56, 'enter', 100.97),
};
const ACTS7 = [[A0, B2], [B2, B3], [B3, B4], [B4, B5], [B5, B6], [B6, B7], [B7, A1]];
function actA7(i, t) {
  const [a, b] = ACTS7[i];
  if (i === 0) return 1 - smooth(clamp((t - (b - 0.24)) / 0.24));
  // task-41: TRANCE fades in from 101.554 → full ≈101.694 (ENTER keeps its original envelope; its bloom flash is handled separately)
  if (i === 6) return smooth(clamp((t - (a - 0.035)) / 0.14));
  const ia = smooth(clamp((t - (a - 0.12)) / 0.26));
  const oa = i < 6 ? 1 - smooth(clamp((t - (b - 0.24)) / 0.24)) : 1;
  return ia * oa;
}

const CAM7 = [
  // t,     r,    azim,  elev,  roll
  [90.00, 7.58, 0.17, 0.17, 0.00],
  [90.45, 7.30, 0.22, 0.19, 0.00],
  [90.80, 6.80, 0.42, 0.25, 0.025],
  [91.30, 6.25, 0.62, 0.28, 0.045],
  [91.74, 6.20, 0.50, 0.27, 0.030],
  [92.20, 6.90, 0.26, 0.23, 0.000],
  [92.70, 7.20, 0.02, 0.21, -0.025],
  [93.20, 6.90, -0.30, 0.24, -0.035],
  [93.72, 7.15, -0.10, 0.23, 0.000],
  [94.10, 7.65, 0.10, 0.24, 0.000],
  [94.62, 7.00, 0.36, 0.24, 0.020],
  [95.20, 6.65, 0.50, 0.23, 0.030],
  [95.60, 7.00, 0.36, 0.22, 0.015],
  [95.72, 7.25, 0.28, 0.22, 0.000],
  [96.18, 6.80, 0.06, 0.26, 0.020],
  [96.80, 6.35, -0.30, 0.28, 0.030],
  [97.32, 6.55, -0.12, 0.26, 0.015],
  [97.88, 6.95, 0.10, 0.23, 0.000],
  [97.93, 7.25, 0.16, 0.22, 0.000],
  [98.62, 6.70, 0.28, 0.20, 0.015],
  [99.06, 6.45, 0.10, 0.19, 0.010],
  [99.28, 6.35, 0.00, 0.19, 0.000],
  [99.45, 7.20, -0.08, 0.22, 0.000],
  [99.95, 8.30, -0.38, 0.24, 0.030],
  [100.55, 7.30, -0.24, 0.18, 0.000],
  [100.97, 5.80, -0.06, 0.12, -0.030],
  [101.42, 4.60, 0.08, 0.09, 0.020],
  [101.589, 4.40, 0.10, 0.12, 0.030],
  [102.20, 4.05, 0.24, 0.16, 0.100],
  [102.80, 3.65, -0.14, 0.12, -0.080],
  [103.30, 3.85, 0.05, 0.12, 0.020],
  [103.64, 4.20, 0.00, 0.14, 0.000],
];
function cam7(t) {
  let i = 0;
  while (i < CAM7.length - 2 && t > CAM7[i + 1][0]) i++;
  const a = CAM7[i], b = CAM7[i + 1];
  const u = smooth(clamp((t - a[0]) / Math.max(1e-5, b[0] - a[0])));
  let r = lerp(a[1], b[1], u), az = lerp(a[2], b[2], u), el = lerp(a[3], b[3], u), roll = lerp(a[4], b[4], u);
  for (const k of [EV.F, EV.M, EV.AM, EV.PM, EV.S, EV.M2, EV.enter]) r -= 0.26 * pulse(t, k, 0.20);
  roll += 0.018 * pulse(t, EV.enter, 0.34);
  return orbitCam({ target: [0, 0.08, 0], r, azim: az, elev: el, f: 1250, cx: 1150, cy: 466, roll, near: 1.6, far: 38 });
}

/* ---------------------------------------------------------- shared chamber */
function bg7(ctx, cam, t, acc) {
  softGlow(ctx, 1150, 470, 640, COL.green, 0.055);
  softGlow(ctx, 1150, 468, 430, acc, 0.065);
  dust3(ctx, cam, t, { n: 66, spread: [16, 7.5, 11], center: [0.4, 0.8, -2.6], color: COL.green, alpha: 0.40, size: 1.5, drift: 0.14, seed: 31 });
  dust3(ctx, cam, t, { n: 30, spread: [11, 5.2, 8], center: [0.4, 0.8, -1.3], color: acc, alpha: 0.44, size: 1.7, drift: 0.22, seed: 17 });
  ring3(ctx, cam, { c: [0, 0.1, -2.1], r: 3.2, normal: [0.20, 1, 0.12], spin: t * 0.26, color: COL.greenMid, alpha: 0.28, width: 1.0, ticks: 48, tickLen: 0.12 });
  ring3(ctx, cam, { c: [0, 0.1, -2.7], r: 4.0, normal: [-0.12, 1, 0.08], spin: -t * 0.20, color: COL.amberDim, alpha: 0.34, width: 1.0, ticks: 72, tickLen: 0.14 });
  for (let k = 0; k < 4; k++) {
    const a0 = -PI * 0.87 + k * PI * 0.44 + 0.03 * Math.sin(t * 1.1 + k);
    const pts = [];
    for (let j = 0; j <= 12; j++) { const a = lerp(a0, a0 + 0.38, j / 12); pts.push([Math.cos(a) * 3.3, 0.1 + Math.sin(a) * 3.3, -1.7]); }
    poly3(ctx, cam, pts, { color: k % 2 ? COL.blue : COL.amber, alpha: 0.24, width: 1.2, fogMin: 0.1 });
  }
  grid3(ctx, cam, { y: -1.55, x0: -7, x1: 7, z0: -4, z1: 7, nx: 12, nz: 9, color: COL.greenDim, alpha: 0.22, width: 1.0, fogMin: 0.05 });
}

// soft "warp" ring burst at each act boundary (keeps scene changes continuous)
function warp7(ctx, cam, t) {
  for (let i = 1; i < 7; i++) {
    const b = ACTS7[i][0];
    const p = (t - (b - 0.16)) / 0.34;
    if (p <= 0 || p >= 1) continue;
    const e = easeOutCubic(p), al = Math.pow(Math.sin(PI * clamp(p)), 0.8);
    const col = [COL.blueHot, COL.amberHot, COL.greenHot, COL.amberHot, COL.blueHot, COL.amberHot][i - 1] || COL.white;
    for (let k = 0; k < 2; k++) ring3(ctx, cam, { c: [0, 0.08, 0.4], r: lerp(0.45, 2.5 + 0.5 * k, e), normal: [0, 0, 1], color: k ? COL.white : col, alpha: (0.58 - 0.16 * k) * al, width: 2.6 - 0.7 * k });
    ring3(ctx, cam, { c: [0, 0.08, 0.4], r: lerp(0.45, 3.0, e), normal: [0.15, 0.9, 0.2], color: col, alpha: 0.35 * al, width: 1.6, ticks: 36, tickLen: 0.1 });
    const pc = cam.project([0, 0.08, 0.6]);
    if (pc) softGlow(ctx, pc[0], pc[1], 150 + 220 * e, col, 0.34 * al);
  }
}

/* ------------------------------------------------------------- wire forms */
function polyForm(kind, s) {
  const V = [], E = [];
  const add = (x, y, z) => { V.push([x * s, y * s, z * s]); return V.length - 1; };
  if (kind === 0) { // octahedron
    const a = add(1, 0, 0), b = add(-1, 0, 0), c = add(0, 1, 0), d = add(0, -1, 0), e = add(0, 0, 1), f = add(0, 0, -1);
    E.push([a, c], [c, b], [b, d], [d, a], [a, e], [c, e], [b, e], [d, e], [a, f], [c, f], [b, f], [d, f]);
  } else if (kind === 1) { // cube
    const ix = [];
    for (const [x, y, z] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) ix.push(add(x, y, z));
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) E.push([ix[a], ix[b]]);
  } else if (kind === 2) { // tetrahedron
    const a = add(1, 1, 1), b = add(1, -1, -1), c = add(-1, 1, -1), d = add(-1, -1, 1);
    E.push([a, b], [a, c], [a, d], [b, c], [b, d], [c, d]);
  } else if (kind === 3) { // bipyramid / diamond
    const a = add(0, 1.5, 0), b = add(0, -1.5, 0);
    const ring = [[1, 0, 0], [0.5, 0, 0.87], [-0.5, 0, 0.87], [-1, 0, 0], [-0.5, 0, -0.87], [0.5, 0, -0.87]].map((p) => add(p[0], 0, p[2]));
    for (let k = 0; k < 6; k++) E.push([a, ring[k]], [b, ring[k]], [ring[k], ring[(k + 1) % 6]]);
  } else if (kind === 4) { // 3-axis star
    for (const ax of [[1.25, 0, 0], [0, 1.25, 0], [0, 0, 1.25]]) {
      const p = add(ax[0], ax[1], ax[2]), q = add(-ax[0], -ax[1], -ax[2]);
      E.push([p, q]);
    }
    for (const [x, y, z] of [[0.45, 0.45, 0.45], [-0.45, 0.45, 0.45], [0.45, -0.45, 0.45], [-0.45, -0.45, 0.45], [0.45, 0.45, -0.45], [-0.45, 0.45, -0.45], [0.45, -0.45, -0.45], [-0.45, -0.45, -0.45]]) add(x, y, z);
    for (let k = 0; k < 8; k++) for (let j = k + 1; j < 8; j++) { const a = V[k], b = V[j]; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 1.0 * s + 0.01) E.push([k, j]); }
  } else { // prism (triangular)
    const t1 = [0, 1.1], t2 = [0, -1.1], r = [1, 0.35, -0.65];
    const top = [[0, 1.15, 0], [0.95, 0.3, 0], [0.95, 0.3, 0.85], [0, 1.15, 0.85]].map((p) => add(p[0], p[1], p[2]));
    E.push([top[0], top[1]], [top[1], top[2]], [top[2], top[3]], [top[3], top[0]]);
  }
  return [V, E];
}
// rotation for wire forms (tumble on two axes)
function formXf(p, ang, tilt) {
  const q = rotY(p, ang); const c = Math.cos(tilt), s = Math.sin(tilt);
  return [q[0], q[1] * c - q[2] * s, q[1] * s + q[2] * c];
}
function drawPoly(ctx, cam, kind, c, s, ang, tilt, col, alpha, wd = 1.5) {
  if (alpha <= 0.004) return;
  if (kind === 6 || kind === 7 || kind === 8) {
    // sphere / capsule / torus built from rings
    if (kind === 6) {
      for (const n of [[0, 0, 1], [1, 0, 0], [0, 1, 0]]) ring3(ctx, cam, { c, r: s * 1.05, normal: n, spin: ang, color: col, alpha: alpha * (n[2] ? 1 : 0.7), width: wd * 0.95 });
    } else if (kind === 7) {
      for (const dy of [-0.72, 0, 0.72]) ring3(ctx, cam, { c: [c[0], c[1] + dy * s, c[2]], r: s * (dy === 0 ? 1.0 : 1.02), normal: [0, 1, 0], spin: ang, color: col, alpha: alpha * (dy === 0 ? 1 : 0.72), width: wd * 0.95 });
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + ang; line3(ctx, cam, [c[0] + Math.cos(a) * s, c[1] - 0.72 * s, c[2] + Math.sin(a) * s], [c[0] + Math.cos(a) * s, c[1] + 0.72 * s, c[2] + Math.sin(a) * s], { color: col, alpha: alpha * 0.75, width: wd * 0.9 }); }
    } else {
      ring3(ctx, cam, { c, r: s * 1.12, normal: [0.35, 0.9, 0.25], spin: ang, color: col, alpha, width: wd });
      ring3(ctx, cam, { c, r: s * 0.62, normal: [0.35, 0.9, 0.25], spin: ang, color: col, alpha: alpha * 0.7, width: wd * 0.8 });
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + ang; line3(ctx, cam, [c[0] + Math.cos(a) * s * 0.62, c[1] + Math.sin(a) * s * 0.62 * 0.9, c[2] + Math.sin(a) * s * 0.3], [c[0] + Math.cos(a) * s * 1.12, c[1] + Math.sin(a) * s * 1.12 * 0.9, c[2] + Math.sin(a) * s * 0.55], { color: col, alpha: alpha * 0.6, width: wd * 0.8 }); }
    }
    return;
  }
  const [V, E] = polyForm(kind, s);
  for (const [a, b] of E) {
    const A = formXf(V[a], ang, tilt), B = formXf(V[b], ang, tilt);
    line3(ctx, cam, [c[0] + A[0], c[1] + A[1], c[2] + A[2]], [c[0] + B[0], c[1] + B[1], c[2] + B[2]], { color: col, alpha, width: wd, fogMin: 0.12 });
  }
}

/* ================================================================ ACT 1: F/M flip */
function actFM(ctx, cam, t, E) {
  const C = [0, 0.08, 0];
  const flip = easeInOutCubic(clamp((t - 90.84) / (EV.M - 0.06 - 90.84)));   // 0→1 by 91.68
  const lockM = smooth(clamp((t - EV.M) / 0.07));
  const phi = 2 * PI + PI * flip;
  const fLit = 1 - smooth(clamp(flip * 1.08));
  const mFill = 0.14 + 0.86 * smooth(clamp(flip * 1.12 + lockM * 0.06));
  const hl = pulse(t, EV.M, 0.17) + 0.7 * pulse(t, EV.F, 0.2) + 0.6 * pulse(t, B1, 0.2);
  const gap = 0.035 + 0.20 * Math.sin(PI * clamp(flip)) + 0.05 * pulse(t, EV.F, 0.2);
  const acc = mixHex(COL.amberHot, COL.blueHot, smooth(clamp(flip * 1.1)));
  softGlow(ctx, CX, CY, 300 + 120 * hl, acc, 0.10 + 0.12 * hl);
  // gimbal rings — start from exactly the v6 lock pose, then wobble/orbit
  const wob = smooth(clamp((t - 90.0) / 0.5));
  const cols = [mixHex(COL.amberHot, COL.blueHot, flip), COL.blueHot, COL.greenHot];
  for (let k = 0; k < 3; k++) {
    const ln = F_LOCK_N[k];
    const n = [ln[0] + wob * 0.30 * Math.sin(t * 1.7 + k * 2.1), ln[1] + wob * 0.10 * Math.sin(t * 1.4 + k), ln[2] + wob * 0.30 * Math.cos(t * 1.5 + k * 1.3)];
    const rr = [1.24, 1.44, 1.64][k] + 0.05 * Math.sin(t * 2.2 + k);
    ring3(ctx, cam, { c: C, r: rr, normal: n, spin: k * 1.1 + t * 0.46 + phi * 1.1, color: cols[k], alpha: [0.72, 0.62, 0.55][k], width: k === 0 ? 2.0 : 1.5, ticks: k === 0 ? 48 : 36, tickLen: 0.09 });
  }
  // rear (M) half shell
  const mAl = (0.34 + 0.56 * flip) * (1 - 0.20 * fLit) + 0.30 * lockM;
  drawHalf(ctx, cam, C, ORB_R, phi, PI + gap, TAU - gap, COL.blue, COL.blueHot, Math.min(1, mAl), 1.0);
  drawHalf(ctx, cam, C, ORB_R * 0.62, phi, PI + gap, TAU - gap, COL.blueMid, COL.blue, Math.min(1, mAl) * 0.58, 0.9);
  // seam ring + core
  ring3(ctx, cam, { c: C, r: ORB_R * 1.02, normal: [Math.sin(phi), 0, Math.cos(phi)], spin: 0, color: mixHex(COL.blueHot, COL.amberHot, fLit), alpha: 0.88, width: 2.4 });
  {
    const coreCol = mixHex(COL.blueHot, COL.amberHot, fLit);
    softGlow(ctx, CX, CY, 96 + 24 * hl + 12 * Math.sin(t * 9), coreCol, 0.34 + 0.20 * hl);
    for (const [r, a, w] of [[0.30, 0.86, 1.6], [0.20, 0.62, 1.3], [0.11, 0.9, 1.4]]) ring3(ctx, cam, { c: C, r, normal: [0.25, 0.9, 0.3], spin: t * 2.2, color: r > 0.25 ? coreCol : COL.white, alpha: a, width: w });
    glow3(ctx, cam, C, 11 + 4 * fLit, coreCol, 0.98);
  }
  // front (F) half shell
  const fAl = Math.min(1, 0.42 + 0.44 * fLit + 0.16 * hl) * (0.30 + 0.70 * fLit);
  drawHalf(ctx, cam, C, ORB_R, phi, -PI / 2 + gap, PI / 2 - gap, COL.amber, COL.amberHot, fAl, 1.15);
  drawHalf(ctx, cam, C, ORB_R * 0.62, phi, -PI / 2 + gap, PI / 2 - gap, COL.amberHot, COL.amberHot, fAl * 0.62, 0.95);
  // polarity arcs riding the seam: F amber half / M blue half swap with phi
  ring3(ctx, cam, { c: C, r: 1.18, normal: [0, 0, 1], start: phi + PI * 0.5, arc: PI * 0.92, color: COL.amberHot, alpha: 0.16 + 0.62 * fLit, width: 3.4 });
  ring3(ctx, cam, { c: C, r: 1.18, normal: [0, 0, 1], start: phi - PI * 0.5, arc: PI * 0.92, color: COL.blueHot, alpha: 0.22 + 0.64 * flip, width: 3.2 });
  for (const [off, col, a] of [[0.5, COL.amberHot, 0.55 + 0.4 * fLit], [-0.5, COL.blueHot, 0.3 + 0.5 * flip]]) {
    const an = PI + (phi + off * PI);
    glow3(ctx, cam, [Math.cos(an) * 1.18, 0.08 + Math.sin(an) * 1.18, 0], 5.2, col, a);
  }
  // mirror-crystal shards orbiting, opening up with the flip
  for (let k = 0; k < 14; k++) {
    const a0 = (k / 14) * TAU + t * 0.5, rr = 1.60 + 0.35 * Math.sin(k * 2.3) + 0.45 * Math.sin(PI * clamp(flip));
    const P = [Math.cos(a0) * rr, 0.08 + Math.sin(a0) * rr * 0.78, 0.45 * Math.sin(k * 1.7 + t * 1.2)];
    const q = cam.project(P); if (!q) continue;
    const col = mixHex(k % 2 ? COL.amberHot : COL.blueHot, k % 2 ? COL.blueHot : COL.amberHot, flip);
    const ln = 8 + 6 * hash1(k * 3.1), an = a0 + PI / 2 + 0.6;
    ctx.save(); ctx.strokeStyle = rgba(col, 0.5 * E); ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(q[0] - Math.cos(an) * ln, q[1] - Math.sin(an) * ln * 0.7); ctx.lineTo(q[0] + Math.cos(an) * ln, q[1] + Math.sin(an) * ln * 0.7); ctx.stroke(); ctx.restore();
  }
  // M-lock shockwave at 91.74
  if (t >= EV.M - 0.008) {
    const e = clamp((t - EV.M) / 0.20);
    const rr = 0.6 + 2.5 * easeOutCubic(e), al = Math.pow(1 - e, 1.3);
    if (al > 0.01) {
      ring3(ctx, cam, { c: C, r: rr, normal: [0.1, 1, 0.08], color: COL.blueHot, alpha: 0.9 * al, width: 3.2 });
      ring3(ctx, cam, { c: C, r: rr * 0.72, normal: [0, 0, 1], color: COL.white, alpha: 0.7 * al, width: 2.0 });
      ring3(ctx, cam, { c: C, r: rr * 1.22, normal: [0, 1, 0], color: COL.greenHot, alpha: 0.55 * al, width: 2.0, ticks: 48, tickLen: 0.12 });
      softGlow(ctx, CX, CY, 200 + 160 * e, COL.blueHot, 0.46 * al);
    }
    for (let k = 0; k < 40; k++) {
      const a = hash1(k * 3.7 + 1.1) * TAU, sp2 = 0.4 + 0.6 * hash1(k * 5.3 + 0.2);
      const r3 = 0.5 + 2.4 * sp2 * easeOutCubic(clamp((t - EV.M) / 0.22));
      const q = cam.project([Math.cos(a) * r3, 0.08 + Math.sin(a) * r3 * 0.85, 0.4 * Math.sin(a * 2 + k)]);
      if (!q) continue;
      const aa = Math.max(0, 1 - (t - EV.M) / 0.22) * 0.9;
      dot(ctx, q[0], q[1], 1.6 + 2.2 * hash1(k * 2.9), k % 3 === 0 ? COL.white : k % 3 === 1 ? COL.blueHot : COL.greenHot, aa);
    }
  }
  // big F / M glyphs (same grid as v6), glow, brackets, underlines, labels
  const FX = 862, MX = 1436, GY = 596, GS = 190;
  softGlow(ctx, FX, GY - 66, 170, COL.amberHot, 0.10 + 0.24 * fLit + 0.20 * pulse(t, EV.F, 0.2));
  softGlow(ctx, MX, GY - 66, 190, COL.blueHot, 0.10 + 0.30 * flip + 0.28 * lockM);
  for (const [gx, gr, ga] of [[FX, 190, 0.72], [MX + 12, 190, 0.66]]) {
    const dg = ctx.createRadialGradient(gx, GY - 66, 20, gx, GY - 66, gr);
    dg.addColorStop(0, rgba(COL.ink, ga)); dg.addColorStop(0.62, rgba(COL.ink, ga * 0.8)); dg.addColorStop(1, rgba(COL.ink, 0));
    ctx.save(); ctx.fillStyle = dg; ctx.fillRect(gx - gr, GY - 66 - gr, gr * 2, gr * 2); ctx.restore();
  }
  drawGlyph(ctx, 'F', FX, GY, GS, { fill: 0.18 + 0.80 * fLit, color: COL.amberHot, outline: 0.30 + 0.24 * fLit });
  drawGlyph(ctx, 'M', MX, GY, GS, { fill: mFill, color: COL.blueHot, outline: 0.34 });
  line(ctx, FX - 46, 618, FX - 46 + 92 * (0.25 + 0.75 * fLit), 618, COL.amberHot, 0.45 + 0.5 * fLit, 2.0, null, 'round');
  line(ctx, MX + 60, 618, MX + 60 - 110 * (0.2 + 0.75 * flip), 618, COL.blueHot, 0.42 + 0.42 * flip, 2.0, null, 'round');
  mono(ctx, 'F  /  FEMALE', FX, 646, { size: 10.5, color: COL.amberHot, alpha: 0.62 + 0.36 * fLit, align: 'center', tracking: 2.6, weight: 500 });
  mono(ctx, 'M  /  MALE', MX, 646, { size: 10.5, color: COL.blueHot, alpha: 0.40 + 0.52 * flip, align: 'center', tracking: 2.6, weight: 500 });
  // lock brackets: F until the flip starts, then M when it lands
  for (const [bx, bw, a0, col] of [[FX, 62, fLit, COL.amberHot], [MX, 76, lockM, COL.blueHot]]) {
    if (a0 <= 0.01) continue;
    const k = a0, by = GY - 76, bh = 172;
    ctx.save(); ctx.strokeStyle = rgba(col, 0.9 * k); ctx.lineWidth = 2.0; ctx.lineCap = 'round';
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x0 = bx + sx * bw, y0 = by + sy * bh / 2;
      ctx.beginPath(); ctx.moveTo(x0 - sx * 18, y0); ctx.lineTo(x0, y0); ctx.lineTo(x0, y0 - sy * 18); ctx.stroke();
    }
    ctx.restore();
  }
  // polarity lever track under the orb: knob F → M
  {
    const x0 = 992, x1 = 1378, y = 676, p = flip;
    const kx = lerp(x0, x1, p);
    line(ctx, x0, y, x1, y, COL.whiteDim, 0.22, 1.2);
    for (let i = 0; i <= 20; i++) {
      const x = lerp(x0, x1, i / 20), big = i % 5 === 0;
      line(ctx, x, y - (big ? 6 : 3), x, y + (big ? 6 : 3), i / 20 >= p ? acc : COL.whiteDim, big ? 0.82 : 0.4, big ? 1.5 : 1);
    }
    if (kx > x0 + 0.5) line(ctx, x0, y, kx, y, acc, 0.9, 2.6, null, 'round');
    ring(ctx, x0, y, 8, COL.amberHot, 0.85 - 0.4 * flip, 1.5); dot(ctx, x0, y, 3.2, COL.amberHot, 0.95 - 0.4 * flip);
    ring(ctx, x1, y, 8, COL.blueHot, 0.45 + 0.45 * flip, 1.5); dot(ctx, x1, y, 3.2, COL.blueHot, 0.5 + 0.45 * flip);
    if (lockM > 0.01) { softGlow(ctx, kx, y, 46 + 22 * lockM, COL.blueHot, 0.28 + 0.2 * lockM); ring(ctx, x1, y, 10 + 30 * (1 - lockM), COL.blueHot, 0.7 * (1 - lockM * 0.4), 1.8); }
    ctx.save();
    ctx.fillStyle = rgba(COL.ink, 0.96); ctx.beginPath(); ctx.roundRect(kx - 15, y - 30, 30, 44, 9); ctx.fill();
    ctx.fillStyle = rgba(acc, 0.96); ctx.beginPath(); ctx.roundRect(kx - 11, y - 26, 22, 36, 7); ctx.fill();
    ctx.strokeStyle = rgba(acc, 0.9); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.roundRect(kx - 15, y - 30, 30, 44, 9); ctx.stroke();
    ctx.fillStyle = rgba(COL.ink, 0.55); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.roundRect(kx - 6, y - 19 + k * 10, 12, 3, 1.5); ctx.fill(); }
    ctx.restore();
    mono(ctx, 'F', x0 - 24, y + 3.5, { size: 10, color: COL.amberHot, alpha: 0.86 - 0.3 * flip, align: 'center', tracking: 1.4, weight: 500 });
    mono(ctx, 'M', x1 + 24, y + 3.5, { size: 10, color: COL.blueHot, alpha: 0.55 + 0.35 * flip, align: 'center', tracking: 1.4, weight: 500 });
  }
  // stage tag
  {
    const a = smooth(clamp((t - A0) / 0.16)) * 0.74;
    ctx.save(); ctx.fillStyle = rgba(COL.ink, 0.68 * smooth(clamp((t - A0) / 0.14))); ctx.fillRect(898, 231, 406, 18); ctx.fillRect(1410, 231, 74, 18); ctx.restore();
    dot(ctx, 904, 238, 2.4, acc, 0.86 * a);
    mono(ctx, 'SELF-MODIFY  /  POLARITY GYRO  /  F ↔ M', 916, 241, { size: 9.0, color: acc, alpha: a, tracking: 2.0, weight: 500 });
    mono(ctx, `FLIP  ${String(Math.round(180 * (1 - flip))).padStart(3, '0')}°`, 1470, 241, { size: 9.0, color: acc, alpha: a * 0.86, align: 'right', tracking: 1.8 });
  }
}

/* ================================================================ ACT 2: whatever */
function actWhatever(ctx, cam, t, E) {
  const C = [0, 0.10, 0];
  const ft = t - B2;                                  // 0 → 1.9
  const st = t < B2 + 0.92 ? Math.floor((t - B2) / 0.092) : 9;        // fast morphing, settles just before "whatever" 93.123
  const kindList = [0, 1, 2, 3, 4, 5, 7, 6, 1, 3, 7];
  const kind = kindList[((st % 10) + 10) % 10];
  const settle = smooth(clamp((t - (B2 + 0.88)) / 0.22));
  const hit = pulse(t, 93.123, 0.26) + 0.6 * pulse(t, 92.643, 0.2);
  const acc = COL.amberHot;
  softGlow(ctx, CX, CY, 300 + 100 * hit, acc, 0.10 + 0.08 * hit);
  softGlow(ctx, CX, CY, 130, COL.greenHot, 0.10 + 0.10 * settle);
  // grounded stage: holo pad + floor glow under the carousel (v7 polish: weight / shadow / reflection)
  {
    const gp = cam.project([0, -0.92, 0]);
    if (gp) {
      ctx.save(); ctx.translate(gp[0], gp[1]); ctx.scale(1, 0.30);
      const g = ctx.createRadialGradient(0, 0, 12, 0, 0, 360);
      g.addColorStop(0, rgba(COL.amberHot, 0.20 * E)); g.addColorStop(0.5, rgba(COL.green, 0.08 * E)); g.addColorStop(1, rgba(COL.green, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 360, 0, TAU); ctx.fill(); ctx.restore();
    }
    ring3(ctx, cam, { c: [0, -0.92, 0], r: 2.60, normal: [0, 1, 0], spin: t * 0.22, color: COL.amber, alpha: 0.50 * E, width: 1.6, ticks: 48, tickLen: 0.10, tickColor: COL.amberHot });
    ring3(ctx, cam, { c: [0, -0.92, 0], r: 2.12, normal: [0, 1, 0], spin: -t * 0.34, color: COL.greenMid, alpha: 0.52 * E, width: 1.3 });
    ring3(ctx, cam, { c: [0, -0.92, 0], r: 1.50, normal: [0, 1, 0], spin: t * 0.5, color: COL.green, alpha: 0.36 * E, width: 1.0, ticks: 24, tickLen: 0.08 });
  }
  // carousel ring (tilted, orbiting tokens)
  const NR = 10;
  const ringPts = [];
  for (let i = 0; i <= 72; i++) { const a = (i / 72) * TAU; ringPts.push([Math.cos(a) * 2.12, C[1] + 0.16 * Math.sin(a * 2 + t * 0.7), Math.sin(a) * 2.12]); }
  poly3(ctx, cam, ringPts, { color: COL.greenMid, alpha: 0.60 * E, width: 1.4, closed: true, fogMin: 0.12 });
  ribbon3(ctx, cam, ringPts, 7, { color: COL.amber, alpha: 0.16 * E, fill: true, core: COL.white, coreAlpha: 0, fogMin: 0.12 });
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU + t * 0.42;
    const p0 = [Math.cos(a) * 2.12, C[1] + 0.16 * Math.sin(a * 2 + t * 0.7), Math.sin(a) * 2.12];
    const p1 = [Math.cos(a) * 2.22, C[1] + 0.16 * Math.sin(a * 2 + t * 0.7), Math.sin(a) * 2.22];
    line3(ctx, cam, p0, p1, { color: COL.greenMid, alpha: 0.6 * E, width: 1.0, fogMin: 0.12 });
  }
  const sel = ((st % NR) + NR) % NR;
  const cols = [COL.amberHot, COL.greenHot, COL.blueHot, COL.white, COL.amber, COL.greenHot, COL.blueHot, COL.amberHot, COL.greenHot, COL.blueHot];
  for (let k = 0; k < NR; k++) {
    const a = (k / NR) * TAU + t * 0.42;
    const P = [Math.cos(a) * 2.12, C[1] + 0.16 * Math.sin(a * 2 + t * 0.7), Math.sin(a) * 2.12];
    const on = k === sel;
    const s = on ? 0.19 + 0.03 * Math.sin(t * 9) : 0.115;
    const col = cols[k % 4];
    drawPoly(ctx, cam, k % 9, P, s, t * 1.3 + k, 0.5 + 0.2 * k, col, (on ? 0.95 : 0.50) * E, on ? 1.7 : 1.2);
    if (on) { glow3(ctx, cam, P, 5.0, col, 0.85 * E); softGlow(ctx, cam.project(P)?.[0] || 0, cam.project(P)?.[1] || 0, 50, col, 0.20 * E); }
  }
  // selection beam from hub to the selected token
  {
    const a = (sel / NR) * TAU + t * 0.42;
    const P = [Math.cos(a) * 2.12, C[1] + 0.16 * Math.sin(a * 2 + t * 0.7), Math.sin(a) * 2.12];
    line3(ctx, cam, C, P, { color: COL.amberHot, alpha: (0.50 + 0.3 * hit) * E, width: 2.0 });
    ribbon3(ctx, cam, [C, P], 6, { color: COL.amberHot, alpha: 0.18 * E, fill: true, core: COL.white, coreAlpha: 0.5 });
  }
  // central morphing form: fast morph, settles into the final chosen body
  // soft ink shadow pooled on the pad directly under the central form (grounds it)
  {
    const g0 = cam.project([0, -0.92, 0]);
    if (g0) {
      ctx.save(); ctx.translate(g0[0], g0[1] + 2);
      ctx.fillStyle = rgba(COL.ink, 0.62 * E); ctx.beginPath(); ctx.ellipse(0, 0, 140, 40, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba(COL.amberHot, 0.10 * E); ctx.beginPath(); ctx.ellipse(0, 0, 70, 20, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
  const spinA = t * 1.9 + ft * 2.2;
  const glowCol = mixHex(COL.amberHot, COL.greenHot, 0.45 + 0.3 * Math.sin(t * 2.1));
  drawPoly(ctx, cam, kind, C, 0.74 + 0.05 * Math.sin(t * 6), spinA, 0.55 + 0.35 * Math.sin(t * 1.3), glowCol, 0.26 * E, 5.2);
  drawPoly(ctx, cam, kind, C, 0.74 + 0.05 * Math.sin(t * 6), spinA, 0.55 + 0.35 * Math.sin(t * 1.3), COL.white, 0.95 * E, 2.0);
  // faint mirror reflection of the form on the holo pad (mirrored about y = −0.92; the band covers the lower half)
  {
    const ry = -1.84 - C[1];
    drawPoly(ctx, cam, kind, [C[0], ry, C[2]], 0.64 + 0.04 * Math.sin(t * 6), -spinA, -(0.55 + 0.35 * Math.sin(t * 1.3)), glowCol, 0.11 * E, 1.7);
    drawPoly(ctx, cam, kind, [C[0], ry, C[2]], 0.64 + 0.04 * Math.sin(t * 6), -spinA, -(0.55 + 0.35 * Math.sin(t * 1.3)), COL.white, 0.04 * E, 1.0);
  }
  // orbital bands around the morphing core
  ring3(ctx, cam, { c: C, r: 1.08 + 0.06 * Math.sin(t * 3.1), normal: [0.28, 0.86, 0.28], spin: t * 0.9, color: COL.amberHot, alpha: 0.66 * E, width: 1.5, ticks: 24, tickLen: 0.08 });
  ring3(ctx, cam, { c: C, r: 0.95, normal: [-0.30, 0.7, 0.6], spin: -t * 1.3, color: COL.greenHot, alpha: 0.52 * E, width: 1.3 });
  ring3(ctx, cam, { c: C, r: 1.42, normal: [0.2, 0.9, 0.35], spin: t * 0.5, color: COL.blueHot, alpha: 0.36 * E, width: 1.0, ticks: 36, tickLen: 0.07 });
  glow3(ctx, cam, C, 11 + 5 * hit, glowCol, 0.95 * E);
  // settle shock at "whatever"
  if (t >= 93.12) {
    const e = clamp((t - 93.12) / 0.34), al = Math.pow(1 - e, 1.4);
    ring3(ctx, cam, { c: C, r: 0.8 + 2.2 * easeOutCubic(e), normal: [0.15, 0.9, 0.2], color: COL.amberHot, alpha: 0.76 * al * E, width: 2.6 });
    ring3(ctx, cam, { c: C, r: 0.6 + 1.7 * easeOutCubic(e), normal: [0, 0, 1], color: COL.white, alpha: 0.55 * al * E, width: 1.8 });
  }
  for (let k = 0; k < 22; k++) {
    const a = hash1(k * 2.7 + 3.1) * TAU, rr = 1.0 + 1.3 * hash1(k * 4.3) + 0.3 * Math.sin(t * 1.7 + k);
    const P = [Math.cos(a) * rr, 0.1 + 0.55 * Math.sin(t * 1.3 + k * 1.8), Math.sin(a) * rr];
    const q = cam.project(P); if (q) dot(ctx, q[0], q[1], 1.4 + 1.5 * hash1(k * 3.3), k % 3 ? COL.amberHot : COL.greenHot, (0.4 + 0.35 * Math.sin(t * 2.2 + k)) * E);
  }
}

/* ================================================================ ACT 3: AM → PM */
function actDay(ctx, cam, t, E) {
  const R = 1.56, y0 = 0.06;
  const u = easeInOutCubic(clamp((t - (B3 + 0.10)) / (EV.PM - (B3 + 0.10))));   // 0 → 1 by 95.38
  const aSun = PI * (1 - u);                                                    // left (π) → right (0)
  const amLit = 1 - smooth(clamp((t - (EV.AM + 0.12)) / 0.55));
  const pmLit = smooth(clamp((t - (EV.PM - 0.16)) / 0.22));
  const hitAM = pulse(t, EV.AM, 0.22), hitPM = pulse(t, EV.PM, 0.26);
  // screen-right is world −x in engine3d: mirror x so the sun rises on screen-left (AM) and sets on screen-right (PM)
  const arc = (a) => [-Math.cos(a) * R, y0 + Math.sin(a) * R, 0.06 * Math.sin(a) - 0.10];
  // day/night split arch (left night blue, right day amber)
  const mk = (a0, a1, col, al, wd) => { const pts = []; for (let j = 0; j <= 36; j++) pts.push(arc(lerp(a0, a1, j / 36))); ribbon3(ctx, cam, pts, wd, { color: col, alpha: al * E, fill: true, core: COL.white, coreAlpha: 0.55, fogMin: 0.12 }); poly3(ctx, cam, pts, { color: col, alpha: al * 1.35 * E, width: 1.8, fogMin: 0.12 }); };
  mk(PI * 0.5, PI, COL.blueHot, 0.55, 10);
  mk(0, PI * 0.5, COL.amberHot, 0.72 + 0.2 * pmLit, 10);
  // faint full arch + hour ticks
  const full = []; for (let j = 0; j <= 60; j++) full.push(arc(lerp(0, PI, j / 60)));
  poly3(ctx, cam, full, { color: COL.white, alpha: 0.30 * E, width: 1.3, fogMin: 0.12 });
  // sun + rays (travelling the arch)
  const SP = arc(aSun);
  const spj = cam.project(SP);
  const sunCol = mixHex(COL.blueHot, COL.amberHot, smooth(clamp(0.25 + u * 0.9)));
  glow3(ctx, cam, SP, 10 + 3 * hitPM, COL.amberHot, 0.98 * E);
  if (spj) {
    softGlow(ctx, spj[0], spj[1], 96 + 40 * hitPM, COL.amberHot, (0.34 + 0.22 * pmLit) * E);
    softGlow(ctx, spj[0], spj[1], 34, COL.white, 0.75 * E);
    ctx.save();
    for (let k = 0; k < 12; k++) {
      const an = (k / 12) * TAU + t * 0.35, r1 = 0.26, r2 = 0.37 + 0.05 * Math.sin(t * 3 + k);
      ctx.strokeStyle = rgba(COL.amberHot, (0.55 + 0.25 * Math.sin(t * 3 + k)) * E); ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      const q1 = cam.project([SP[0] + Math.cos(an) * r1 * Math.cos(aSun * 0.3), SP[1] + Math.sin(an) * r1, SP[2] + 0.1]);
      const q2 = cam.project([SP[0] + Math.cos(an) * r2 * Math.cos(aSun * 0.3), SP[1] + Math.sin(an) * r2, SP[2] + 0.1]);
      if (q1 && q2) { ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.stroke(); }
    }
    ctx.restore();
    // central sun disc
    ctx.save(); ctx.beginPath(); ctx.arc(spj[0], spj[1], 11 + 2 * hitPM, 0, TAU); ctx.fillStyle = rgba(COL.amberHot, 0.95 * E); ctx.fill();
    ctx.fillStyle = rgba(COL.white, 0.92 * E); ctx.beginPath(); ctx.arc(spj[0], spj[1], 5.5, 0, TAU); ctx.fill(); ctx.restore();
  }
  // hour ticks + labels around the arch
  for (let k = 0; k <= 12; k++) {
    const a = (k / 12) * PI;
    const p0 = arc(a), p1 = [-Math.cos(a) * (R + 0.14), y0 + Math.sin(a) * (R + 0.14), 0.06 * Math.sin(a) - 0.10];
    const lit = a <= aSun + 0.02;
    line3(ctx, cam, p0, p1, { color: a < PI / 2 ? COL.amberHot : COL.blueHot, alpha: (lit ? 0.9 : 0.36) * E, width: k % 2 === 0 ? 1.8 : 1.1, fogMin: 0.12 });
    if (k % 2 === 0) {
      const lp = cam.project([-Math.cos(a) * (R + 0.27), y0 + Math.sin(a) * (R + 0.27), 0.05]);
      if (lp) mono(ctx, ['18', '16', '14', '12', '10', '08', '06'][k / 2], lp[0], lp[1] + 3.5, { size: 9.2, color: a < PI / 2 ? COL.amberHot : COL.blueHot, alpha: (lit ? 0.85 : 0.42) * E, align: 'center', tracking: 1.6, weight: 500 });
    }
  }
  // gnomon hand: hub → sun → light cone down to the ring, plus the 3D sundial ring on the floor
  const apex = [0, y0, 0.24];
  const shadowP = [-Math.cos(aSun) * 1.92, -0.66, 0.16];
  // light cone fill (screen polygon, very soft)
  const pr = [apex, SP, shadowP].map((p) => cam.project(p));
  if (pr.every(Boolean)) {
    ctx.save(); const g = ctx.createLinearGradient(pr[1][0], pr[1][1], pr[2][0], pr[2][1]);
    g.addColorStop(0, rgba(COL.amberHot, 0.14 * E)); g.addColorStop(1, rgba(COL.amberHot, 0.015 * E));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(pr[0][0], pr[0][1]); ctx.lineTo(pr[1][0], pr[1][1]); ctx.lineTo(pr[2][0], pr[2][1]); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ribbon3(ctx, cam, [apex, SP], 7, { color: COL.amberHot, alpha: 0.56 * E, fill: true, core: COL.white, coreAlpha: 0.9, fogMin: 0.12 });
  line3(ctx, cam, [0, -0.66, 0.16], shadowP, { color: COL.white, alpha: 0.5 * E, width: 1.8 });
  ring3(ctx, cam, { c: [0, -0.66, 0.05], r: 1.94, normal: [0, 1, 0], spin: t * 0.10, color: COL.whiteDim, alpha: 0.42 * E, width: 1.2, ticks: 48, tickLen: 0.08 });
  ring3(ctx, cam, { c: [0, -0.66, 0.05], r: 2.14, normal: [0, 1, 0], spin: -t * 0.08, color: COL.greenMid, alpha: 0.34 * E, width: 1.0 });
  ring3(ctx, cam, { c: [0, -0.66, 0.05], r: 2.14, normal: [0, 1, 0], start: 0, arc: PI, color: COL.amberHot, alpha: 0.75 * E, width: 2.6 });
  ring3(ctx, cam, { c: [0, -0.66, 0.05], r: 2.14, normal: [0, 1, 0], start: PI, arc: PI, color: COL.blueHot, alpha: 0.6 * (1 - 0.4 * pmLit) * E, width: 2.4 });
  // hub pillar + small polyhedron at apex
  line3(ctx, cam, [0, -0.66, 0.16], apex, { color: COL.white, alpha: 0.6 * E, width: 2.2 });
  ring3(ctx, cam, { c: [0, -0.66, 0.16], r: 0.16, normal: [0, 1, 0], color: COL.amberHot, alpha: 0.85 * E, width: 1.6 });
  drawPoly(ctx, cam, 0, apex, 0.15, t * 1.4, 0.5, COL.white, 0.9 * E, 1.5);
  glow3(ctx, cam, apex, 5.2, COL.white, 0.85 * E);
  // shadow bead on the ring
  glow3(ctx, cam, shadowP, 4.6, sunCol, 0.85 * E);
  // big AM / PM 2D letters (like the F/M poles)
  const AX = 926, PX = 1412, GY = 612, GS = 78;
  for (const [ch, gx, fill, col, gl] of [['AM', AX, 0.20 + 0.78 * amLit, COL.blueHot, amLit], ['PM', PX, 0.18 + 0.82 * pmLit, COL.amberHot, pmLit]]) {
    softGlow(ctx, gx, GY - 34, 120, col, 0.08 + 0.28 * gl);
    drawGlyph(ctx, ch, gx, GY, GS, { fill, color: col, outline: 0.34 });
    line(ctx, gx - 42, GY + 14, gx - 42 + 84 * (0.2 + 0.8 * gl), GY + 14, col, 0.4 + 0.5 * gl, 1.8, null, 'round');
    mono(ctx, ch === 'AM' ? 'AM  /  06:00' : 'PM  /  18:00', gx, GY + 36, { size: 9.6, color: col, alpha: 0.42 + 0.5 * gl, align: 'center', tracking: 2.4, weight: 500 });
  }
  if (hitAM > 0.02) ring(ctx, AX, GY - 30, 40 + 30 * (1 - hitAM), COL.blueHot, 0.5 * hitAM, 1.6);
  if (hitPM > 0.02) ring(ctx, PX, GY - 30, 40 + 30 * (1 - hitPM), COL.amberHot, 0.55 * hitPM, 1.8);
}

/* ================================================================ ACT 4: role wheel */
function actRole(ctx, cam, t, E) {
  const names = ['M', 'R1', 'R2', 'R3', 'S', 'R5', 'R6', 'R7'];
  const long = ['MASTER', 'ROLE 01', 'ROLE 02', 'ROLE 03', 'SUBROUTINE', 'ROLE 05', 'ROLE 06', 'ROLE 07'];
  const tt = t - B4;
  const prog = easeInOutCubic(clamp((t - (B4 + 0.06)) / (B5 - 0.12 - (B4 + 0.06))));
  const ang = -PI / 2 - 3 * PI * prog + 0.05 * Math.sin(t * 7.2) * (1 - prog);
  const P = (a) => [Math.cos(a) * 1.72, 0.10 + Math.sin(a) * 1.44, 0.22 + 0.26 * Math.sin(a) + 0.14 * Math.cos(a)];
  const idx = ((Math.round((ang + PI / 2) / (TAU / 8)) % 8) + 8) % 8;
  const cur = names[idx];
  const landed = smooth(clamp((t - (B5 - 0.10)) / 0.12));
  const hitS = pulse(t, B5 - 0.08, 0.2);
  softGlow(ctx, CX, CY, 320, COL.amber, 0.09 + 0.06 * hitS);
  // outer geared ring + ticks (tilted)
  const ringP2 = (a) => [Math.cos(a) * 2.10, 0.10 + Math.sin(a) * 1.76, 0.22 + 0.30 * Math.sin(a) + 0.16 * Math.cos(a)];
  const outer = []; for (let i = 0; i <= 72; i++) outer.push(ringP2((i / 72) * TAU));
  poly3(ctx, cam, outer, { color: COL.amber, alpha: 0.50 * E, width: 1.3, closed: true, fogMin: 0.12 });
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU + tt * 0.16;
    const p0 = ringP2(a), p1 = ringP2(a + 0.026);
    line3(ctx, cam, p0, [p1[0] * 1.045, 0.10 + (p1[1] - 0.10) * 1.045, p1[2] + 0.010], { color: i % 4 === 0 ? COL.amberHot : COL.amberDim, alpha: (i % 4 === 0 ? 0.8 : 0.5) * E, width: i % 4 === 0 ? 1.6 : 1.0, fogMin: 0.12 });
  }
  // dial ring (8 detents) + spokes
  const dial = []; for (let i = 0; i <= 64; i++) dial.push(P((i / 64) * TAU));
  poly3(ctx, cam, dial, { color: COL.amberHot, alpha: 0.85 * E, width: 1.9, closed: true, fogMin: 0.12 });
  ribbon3(ctx, cam, dial, 9, { color: COL.amber, alpha: 0.22 * E, fill: true, core: COL.white, coreAlpha: 0.5, fogMin: 0.12 });
  const HUB = [0, 0.10, 0.26];
  for (let k = 0; k < 8; k++) {
    const a = -PI / 2 + (k / 8) * TAU, p = P(a);
    const isSM = k === 0 || k === 4;
    line3(ctx, cam, HUB, p, { color: isSM ? COL.amberHot : COL.amberDim, alpha: (isSM ? 0.55 : 0.28) * E, width: isSM ? 1.5 : 1.0, fogMin: 0.12 });
    drawPoly(ctx, cam, isSM ? 0 : 1, p, isSM ? 0.125 : 0.085, t * 1.6 + k, 0.6, isSM ? COL.amberHot : COL.amber, (isSM ? 0.95 : 0.62) * E, isSM ? 1.6 : 1.15);
    const lp = cam.project(p);
    if (lp) mono(ctx, names[k], lp[0] + (k === 0 ? 0 : Math.cos(a) * 24), lp[1] + (k === 4 ? 26 : Math.sin(a) * 22 - 2), { size: isSM ? 12 : 9, color: isSM ? COL.amberHot : COL.whiteDim, alpha: (isSM ? 0.95 : 0.62) * E, align: 'center', tracking: 1.8, weight: 500 });
    if (k === idx) ring(ctx, cam.project(p)?.[0] || 0, cam.project(p)?.[1] || 0, 20 + 4 * Math.sin(t * 8), COL.amberHot, 0.55 * E, 1.6);
  }
  // pointer sweep arc + arm + knob
  const trail = []; for (let j = 0; j <= 24; j++) trail.push(P(ang - 0.85 * (1 - j / 24)));
  poly3(ctx, cam, trail, { color: COL.white, alpha: 0.6 * E, width: 2.6, fogMin: 0.12 });
  const tipP = P(ang);
  ribbon3(ctx, cam, [HUB, tipP], 8, { color: COL.amberHot, alpha: 0.5 * E, fill: true, core: COL.white, coreAlpha: 0.9, fogMin: 0.12 });
  glow3(ctx, cam, tipP, 7.5 + 2 * hitS, COL.amberHot, 0.98 * E);
  // hub polyhedron + big current glyph
  drawPoly(ctx, cam, 0, HUB, 0.34, t * 2.0, 0.5, COL.amberHot, 0.9 * E, 1.8);
  glow3(ctx, cam, HUB, 6.0, COL.white, 0.9 * E);
  const hp = cam.project(HUB);
  if (hp) {
    softGlow(ctx, hp[0], hp[1], 74, COL.ink, 0.9);
    drawGlyph(ctx, cur === 'R1' || cur === 'R2' || cur === 'R3' || cur === 'R5' || cur === 'R6' || cur === 'R7' ? cur : cur, hp[0], hp[1] + 18, cur.length > 1 ? 34 : 54, { fill: 0.97, color: landed > 0.5 && cur === 'S' ? COL.greenHot : COL.amberHot, outline: 0.25 });
  }
  // end-of-scan S pulse
  if (t >= B5 - 0.14) {
    const e = clamp((t - (B5 - 0.14)) / 0.24), al = Math.pow(1 - e, 1.3);
    const sp = cam.project(P(PI / 2));
    if (sp) { ring(ctx, sp[0], sp[1], 18 + 46 * easeOutCubic(e), COL.greenHot, 0.7 * al * E, 2.0); softGlow(ctx, sp[0], sp[1], 80, COL.greenHot, 0.3 * al * E); }
  }
  // floating role ticks / particles
  for (let k = 0; k < 20; k++) {
    const a = hash1(k * 1.7 + 2.2) * TAU + t * 0.3, rr = 2.4 + 0.7 * hash1(k * 3.3);
    const q = cam.project([Math.cos(a) * rr, 0.1 + 0.7 * Math.sin(t * 0.9 + k), Math.sin(a) * rr]);
    if (q) dot(ctx, q[0], q[1], 1.3 + 1.3 * hash1(k * 2.1), k % 3 ? COL.amberHot : COL.greenHot, (0.35 + 0.3 * Math.sin(t * 2 + k)) * E);
  }
}

/* ================================================================ ACT 5: S → M balance */
function actSM(ctx, cam, t, E) {
  const C = [0, 0.15, 0.06];
  const tilP = easeInOutCubic(clamp((t - 98.86) / (EV.M2 - 98.86)));
  const th = lerp(0.22, -0.22, tilP);
  const L = 1.66, cs = Math.cos(th), sn = Math.sin(th);
  const LE = [-L * cs, C[1] - L * sn, 0.06], RE = [L * cs, C[1] + L * sn, 0.06];
  const sLit = 1 - smooth(clamp((t - (EV.M2 - 0.12)) / 0.26));
  const mLit = smooth(clamp((t - (EV.M2 - 0.18)) / 0.20));
  const hitS = pulse(t, EV.S, 0.22), hitM = pulse(t, EV.M2, 0.26);
  softGlow(ctx, CX, CY, 300, COL.amber, 0.08 + 0.06 * hitM);
  softGlow(ctx, 930, 500, 260, COL.greenHot, 0.08 * sLit + 0.06 * hitS);
  softGlow(ctx, 1400, 500, 260, COL.amberHot, 0.08 * mLit + 0.08 * hitM);
  // fulcrum pillar + base ring
  const base = [0, -1.02, 0.06];
  ribbon3(ctx, cam, [base, C], 10, { color: COL.amber, alpha: 0.42 * E, fill: true, core: COL.white, coreAlpha: 0.8, fogMin: 0.12 });
  for (const sx of [-1, 1]) line3(ctx, cam, [sx * 0.42, -1.02, 0.06], [0, 0.06, 0.06], { color: COL.amber, alpha: 0.6 * E, width: 1.8 });
  ring3(ctx, cam, { c: base, r: 0.62, normal: [0, 1, 0], spin: t * 0.5, color: COL.amberHot, alpha: 0.8 * E, width: 1.6, ticks: 24, tickLen: 0.08 });
  ring3(ctx, cam, { c: base, r: 0.24, normal: [0, 1, 0], color: COL.white, alpha: 0.65 * E, width: 1.6 });
  ring3(ctx, cam, { c: C, r: 0.30 + 0.04 * Math.sin(t * 5), normal: [0, 0, 1], spin: t * 1.1, color: COL.white, alpha: 0.8 * E, width: 1.6, ticks: 12, tickLen: 0.07 });
  // beam
  ribbon3(ctx, cam, [LE, C, RE], 9, { color: COL.white, alpha: 0.60 * E, fill: true, core: COL.white, coreAlpha: 0.95, fogMin: 0.12 });
  poly3(ctx, cam, [LE, C, RE], { color: COL.white, alpha: 0.9 * E, width: 2.0, fogMin: 0.12 });
  // authority arc over the top (S ↔ M)
  const arcPts = []; for (let j = 0; j <= 30; j++) { const u2 = j / 30; arcPts.push([lerp(LE[0], RE[0], u2), C[1] + 0.55 + Math.sin(PI * u2) * 0.85, 0.06 + 0.25 * Math.sin(PI * u2)]); }
  poly3(ctx, cam, arcPts, { color: COL.amber, alpha: 0.42 * E, width: 1.4, dash: [4, 6], fogMin: 0.12 });
  const beadU = (t * 0.7) % 1;
  glow3(ctx, cam, [lerp(LE[0], RE[0], beadU), C[1] + 0.55 + Math.sin(PI * beadU) * 0.85, 0.06 + 0.25 * Math.sin(PI * beadU)], 4.4, COL.white, 0.8 * E);
  // S body: green-blue cube in a ring at LE
  {
    const s = 0.32;
    wireCube(ctx, cam, LE, s, t * 1.2, { color: COL.greenHot, alpha: (0.55 + 0.4 * sLit) * E, width: 1.8, fill: COL.green, fillAlpha: 0.14 * E });
    ring3(ctx, cam, { c: LE, r: 0.50 + 0.05 * Math.sin(t * 4), normal: [0.3, 0.7, 0.5], spin: t * 1.3, color: COL.greenHot, alpha: (0.35 + 0.55 * sLit) * E, width: 1.8, ticks: 18, tickLen: 0.07 });
    glow3(ctx, cam, LE, 7.5 + 3 * hitS, COL.greenHot, (0.45 + 0.5 * sLit) * E);
    if (hitS > 0.02) ring(ctx, cam.project(LE)?.[0] || 0, cam.project(LE)?.[1] || 0, 24 + 40 * (1 - hitS), COL.greenHot, 0.6 * hitS * E, 2.0);
  }
  // M body: amber octahedron with crown ring at RE
  {
    drawPoly(ctx, cam, 0, RE, 0.44, t * 1.1 + 0.6, 0.5, COL.amberHot, (0.30 + 0.68 * mLit) * E, 2.4);
    drawPoly(ctx, cam, 0, RE, 0.44, t * 1.1 + 0.6, 0.5, COL.amberHot, (0.2 + 0.6 * mLit) * E, 5.0);
    ring3(ctx, cam, { c: RE, r: 0.56 + 0.05 * Math.sin(t * 4 + 1), normal: [0.3, 0.7, 0.5], spin: -t * 1.3, color: COL.amberHot, alpha: (0.32 + 0.6 * mLit) * E, width: 1.8, ticks: 18, tickLen: 0.07 });
    glow3(ctx, cam, RE, 7.5 + 4 * hitM, COL.amberHot, (0.4 + 0.55 * mLit) * E);
  }
  // M-lock shock
  if (t >= EV.M2 - 0.008) {
    const e = clamp((t - EV.M2) / 0.20), al = Math.pow(1 - e, 1.3);
    ring3(ctx, cam, { c: RE, r: 0.5 + 2.0 * easeOutCubic(e), normal: [0.2, 0.8, 0.3], color: COL.amberHot, alpha: 0.85 * al * E, width: 2.8 });
    ring3(ctx, cam, { c: RE, r: 0.4 + 1.4 * easeOutCubic(e), normal: [0, 0, 1], color: COL.white, alpha: 0.6 * al * E, width: 1.8 });
    softGlow(ctx, cam.project(RE)?.[0] || 1400, cam.project(RE)?.[1] || 400, 130 + 140 * e, COL.amberHot, 0.4 * al * E);
  }
  // big S / M glyphs
  const SX = 902, MX = 1408, GY = 606, GS = 168;
  for (const [gx, gr, ga] of [[SX, 170, 0.70], [MX + 8, 178, 0.66]]) {
    const dg = ctx.createRadialGradient(gx, GY - 62, 18, gx, GY - 62, gr);
    dg.addColorStop(0, rgba(COL.ink, ga)); dg.addColorStop(0.62, rgba(COL.ink, ga * 0.8)); dg.addColorStop(1, rgba(COL.ink, 0));
    ctx.save(); ctx.fillStyle = dg; ctx.fillRect(gx - gr, GY - 62 - gr, gr * 2, gr * 2); ctx.restore();
  }
  softGlow(ctx, SX, GY - 62, 150, COL.greenHot, 0.08 + 0.26 * sLit + 0.2 * hitS);
  softGlow(ctx, MX, GY - 62, 160, COL.amberHot, 0.08 + 0.3 * mLit + 0.24 * hitM);
  drawGlyph(ctx, 'S', SX, GY, GS, { fill: 0.18 + 0.80 * sLit, color: COL.greenHot, outline: 0.30 + 0.2 * sLit });
  drawGlyph(ctx, 'M', MX, GY, GS, { fill: 0.16 + 0.82 * mLit, color: COL.amberHot, outline: 0.32 });
  line(ctx, SX - 42, GY + 12, SX - 42 + 84 * (0.25 + 0.75 * sLit), GY + 12, COL.greenHot, 0.42 + 0.5 * sLit, 2.0, null, 'round');
  line(ctx, MX + 52, GY + 12, MX + 52 - 96 * (0.18 + 0.78 * mLit), GY + 12, COL.amberHot, 0.4 + 0.5 * mLit, 2.0, null, 'round');
  mono(ctx, 'S  /  SUBROUTINE', SX, GY + 36, { size: 10.4, color: COL.greenHot, alpha: 0.55 + 0.4 * sLit, align: 'center', tracking: 2.5, weight: 500 });
  mono(ctx, 'M  /  MASTER', MX, GY + 36, { size: 10.4, color: COL.amberHot, alpha: 0.42 + 0.54 * mLit, align: 'center', tracking: 2.5, weight: 500 });
  // brackets around the active pole
  for (const [bx, bw, a0, col] of [[SX, 54, sLit * (1 - smooth(clamp((t - (EV.M2 - 0.26)) / 0.2))), COL.greenHot], [MX, 66, mLit, COL.amberHot]]) {
    if (a0 <= 0.02) continue;
    const by = GY - 72, bh = 164;
    ctx.save(); ctx.strokeStyle = rgba(col, 0.9 * a0 * E); ctx.lineWidth = 2.0; ctx.lineCap = 'round';
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x0 = bx + sx * bw, y0 = by + sy * bh / 2; ctx.beginPath(); ctx.moveTo(x0 - sx * 17, y0); ctx.lineTo(x0, y0); ctx.lineTo(x0, y0 - sy * 17); ctx.stroke(); }
    ctx.restore();
  }
  // S → M track
  {
    const x0 = 1002, x1 = 1372, y = 678, kx = lerp(x0, x1, tilP);
    line(ctx, x0, y, x1, y, COL.whiteDim, 0.22, 1.2);
    for (let i = 0; i <= 20; i++) { const x = lerp(x0, x1, i / 20), big = i % 5 === 0; line(ctx, x, y - (big ? 6 : 3), x, y + (big ? 6 : 3), i / 20 >= tilP ? COL.amberHot : COL.whiteDim, big ? 0.82 : 0.4, big ? 1.5 : 1); }
    if (kx > x0 + 0.5) line(ctx, x0, y, kx, y, COL.amberHot, 0.9, 2.6, null, 'round');
    ring(ctx, x0, y, 8, COL.greenHot, 0.85 - 0.35 * tilP, 1.5); dot(ctx, x0, y, 3.2, COL.greenHot, 0.95 - 0.35 * tilP);
    ring(ctx, x1, y, 8, COL.amberHot, 0.45 + 0.45 * tilP, 1.5); dot(ctx, x1, y, 3.2, COL.amberHot, 0.5 + 0.45 * tilP);
    softGlow(ctx, kx, y, 44 + 20 * hitM, COL.amberHot, 0.26 + 0.2 * hitM);
    ctx.save(); ctx.fillStyle = rgba(COL.ink, 0.96); ctx.beginPath(); ctx.roundRect(kx - 15, y - 30, 30, 44, 9); ctx.fill();
    ctx.fillStyle = rgba(mixHex(COL.greenHot, COL.amberHot, tilP), 0.96); ctx.beginPath(); ctx.roundRect(kx - 11, y - 26, 22, 36, 7); ctx.fill();
    ctx.strokeStyle = rgba(COL.amber, 0.9); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.roundRect(kx - 15, y - 30, 30, 44, 9); ctx.stroke();
    ctx.fillStyle = rgba(COL.ink, 0.55); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.roundRect(kx - 6, y - 19 + k * 10, 12, 3, 1.5); ctx.fill(); }
    ctx.restore();
    mono(ctx, 'S', x0 - 24, y + 3.5, { size: 10, color: COL.greenHot, alpha: 0.8, align: 'center', tracking: 1.4, weight: 500 });
    mono(ctx, 'M', x1 + 24, y + 3.5, { size: 10, color: COL.amberHot, alpha: 0.86, align: 'center', tracking: 1.4, weight: 500 });
  }
}

/* ================================================================ ACT 6: enter */
function actEnter(ctx, cam, t, E) {
  const open = smooth(clamp((t - B6 - 0.04) / 0.95));
  const dive = easeInCubic(clamp((t - EV.enter + 0.05) / (B7 - EV.enter + 0.05)));
  // task-41: the gold bloom flash keeps its own envelope: full through 101.56, then decays over 101.56→101.75
  const bE = 1 - smooth(clamp((t - (B7 - 0.03)) / 0.19));
  const gz = 4.9 * dive;
  const grow = 1 + 0.55 * dive;
  const hit = pulse(t, EV.enter, 0.3) + 0.5 * pulse(t, B6, 0.3);
  const C = [0, 0.08, 0.0];
  softGlow(ctx, CX, CY, 300 + 220 * open + 180 * dive, COL.amberHot, (0.10 + 0.14 * open + 0.20 * dive) * bE);
  // corridor rings receding into the gate (all rush past the camera with gz)
  const ringCols = [COL.amberHot, COL.white, COL.blueHot, COL.greenHot];
  for (let k = 7; k >= 0; k--) {
    const z = gz - 0.55 - k * 0.72;
    const rr = (2.02 - k * 0.115) * grow;
    if (rr <= 0.2) continue;
    ring3(ctx, cam, { c: [0, 0.08, z], r: rr, normal: [0, 0, 1], spin: (k % 2 ? -1 : 1) * (t * 0.5 + k * 0.4), color: ringCols[k % 4], alpha: (0.66 - 0.06 * k) * E * (0.4 + 0.6 * open), width: 2.0 - 0.12 * k, ticks: k === 0 ? 48 : 24, tickLen: 0.10 });
  }
  // rails from the front gate ring toward the back core
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * TAU + 0.13;
    const p0 = [Math.cos(a) * 2.02 * grow, 0.08 + Math.sin(a) * 2.02 * grow, gz];
    const p1 = [Math.cos(a) * 0.5, 0.08 + Math.sin(a) * 0.5, gz - 5.0];
    line3(ctx, cam, p0, p1, { color: j % 3 === 0 ? COL.amberHot : j % 3 === 1 ? COL.blue : COL.greenMid, alpha: (0.30 + 0.2 * open) * E, width: 1.2, fogMin: 0.12 });
  }
  // iris blades around the gate: 12 arcs with gaps opening
  const gapA = lerp(0.02, 0.20, open);
  for (let k = 0; k < 12; k++) {
    const a0 = (k / 12) * TAU + t * 0.20 * (1 - open) + gapA * 0.5, span = TAU / 12 - gapA;
    const pts = []; for (let j = 0; j <= 8; j++) { const a = a0 + span * (j / 8); pts.push([Math.cos(a) * 2.02 * grow, 0.08 + Math.sin(a) * 2.02 * grow, gz]); }
    poly3(ctx, cam, pts, { color: k % 2 ? COL.amberHot : COL.white, alpha: (0.72 + 0.25 * open) * E, width: 3.0, fogMin: 0.12 });
    const a1 = a0 + span, p0 = [Math.cos(a0) * 2.02 * grow, 0.08 + Math.sin(a0) * 2.02 * grow, gz], p1 = [Math.cos(a0) * 1.72 * grow, 0.08 + Math.sin(a0) * 1.72 * grow, gz - 0.18];
    line3(ctx, cam, p0, p1, { color: COL.amberHot, alpha: 0.6 * E, width: 1.6 });
    line3(ctx, cam, [Math.cos(a1) * 2.02 * grow, 0.08 + Math.sin(a1) * 2.02 * grow, gz], [Math.cos(a1) * 1.72 * grow, 0.08 + Math.sin(a1) * 1.72 * grow, gz - 0.18], { color: COL.amberHot, alpha: 0.6 * E, width: 1.6 });
  }
  // inner iris ring + core light inside the gate
  ring3(ctx, cam, { c: [0, 0.08, gz - 0.1], r: 1.42 * grow, normal: [0, 0, 1], spin: -t * 0.7, color: COL.blueHot, alpha: 0.72 * E, width: 2.0, ticks: 36, tickLen: 0.09 });
  ring3(ctx, cam, { c: [0, 0.08, gz - 0.2], r: 0.92 * grow, normal: [0, 0, 1], spin: t * 1.1, color: COL.greenHot, alpha: 0.65 * E, width: 1.8, ticks: 24, tickLen: 0.08 });
  const coreP = [0, 0.08, gz - 0.6];
  const cp = cam.project(coreP);
  if (cp && dive < 0.98) {
    softGlow(ctx, cp[0], cp[1], 70 + 150 * open + 120 * dive, COL.amberHot, (0.34 + 0.34 * open + 0.2 * dive) * E);
    softGlow(ctx, cp[0], cp[1], 26 + 40 * open, COL.white, 0.7 * E);
    glow3(ctx, cam, coreP, 8 + 4 * open, COL.white, 0.95 * E);
  }
  // inward-streaming tokens toward the gate
  for (let k = 0; k < 30; k++) {
    const u = ((k / 30 + t * 0.42 + hash1(k * 2.3) * 0.1) % 1 + 1) % 1;
    const a = hash1(k * 3.7 + 1.1) * TAU + t * 0.2, rr = (0.4 + 2.6 * hash1(k * 5.3)) * (0.55 + 0.45 * u);
    const z = gz + lerp(2.8, -0.5, u) - 0.4;
    const q = cam.project([Math.cos(a) * rr, 0.08 + Math.sin(a) * rr * 0.8, z]);
    if (!q) continue;
    dot(ctx, q[0], q[1], 1.3 + 2.0 * hash1(k * 4.1), k % 3 === 0 ? COL.white : k % 3 === 1 ? COL.amberHot : COL.blueHot, (0.4 + 0.5 * u) * E * (1 - dive * 0.6));
  }
  // floor runway toward the gate
  for (const sx of [-1, 1]) {
    const pts = []; for (let j = 0; j <= 12; j++) { const u2 = j / 12; pts.push([sx * lerp(1.5, 0.6, u2), -1.28, lerp(4.5, gz - 0.2, u2)]); }
    poly3(ctx, cam, pts, { color: COL.amber, alpha: 0.42 * E, width: 1.5, fogMin: 0.08 });
    for (let j = 0; j < 10; j++) { const u2 = j / 10; const z = lerp(4.5, gz - 0.2, u2); line3(ctx, cam, [sx * lerp(1.5, 0.6, u2), -1.28, z], [sx * lerp(1.22, 0.5, u2), -1.28, z], { color: COL.amber, alpha: 0.5 * E, width: 1.2, fogMin: 0.06 }); }
  }
  // entry flash
  if (dive > 0.2) {
    softGlow(ctx, CX, CY, 320 + 520 * dive, COL.amberHot, (0.24 + 0.4 * dive) * bE);
    softGlow(ctx, CX, CY, 120 + 220 * dive, COL.white, (0.24 + 0.55 * dive) * bE);
  }
}

/* ================================================================ ACT 7: trance */
function actTrance(ctx, cam, t, E) {
  const tt = t - B7;
  const u = clamp(tt / (A1 - B7));
  const rush = 1.6 + 2.2 * u;
  const fadeNear = 1 - 0.82 * smooth(clamp((t - (A1 - 0.28)) / 0.28));
  const cols = [COL.amberHot, COL.blueHot, COL.greenHot, COL.white, COL.amber];
  // rings rushing toward/past the camera along the z axis
  for (let k = 0; k < 12; k++) {
    const z = 2.8 - (((k * 0.92 + tt * rush * 1.1) % 10.6) + 10.6) % 10.6;
    const near = clamp(1 - (2.8 - z) / 10.6);           // 1 = close to camera, 0 = far
    ring3(ctx, cam, { c: [0, 0.08, z], r: 1.92, normal: [0, 0, 1], spin: (k % 2 ? -1 : 1) * (t * (1.2 + 1.1 * near) + k * 0.6), color: cols[k % 5], alpha: (0.22 + 0.55 * near) * E * fadeNear, width: 1.5 + 2.2 * near, ticks: 24, tickLen: 0.10 });
  }
  // 6 bright rails + 3 helical ribbons
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * TAU + t * 0.30;
    line3(ctx, cam, [Math.cos(a) * 1.92, 0.08 + Math.sin(a) * 1.92, 2.6], [Math.cos(a) * 1.92, 0.08 + Math.sin(a) * 1.92, -7.8], { color: j % 2 ? COL.amberHot : COL.blueHot, alpha: 0.36 * E * fadeNear, width: 1.6 });
  }
  for (let j = 0; j < 3; j++) {
    const pts = []; for (let s2 = 0; s2 <= 40; s2++) { const z = lerp(2.4, -7.7, s2 / 40); const a = j * (TAU / 3) + z * 1.05 + t * 2.3; pts.push([Math.cos(a) * 1.42, 0.08 + Math.sin(a) * 1.42, z]); }
    ribbon3(ctx, cam, pts, 6, { color: [COL.amberHot, COL.blueHot, COL.greenHot][j], alpha: 0.55 * E * fadeNear, fill: true, core: COL.white, coreAlpha: 0.7, fogMin: 0.10 });
  }
  // central mandala at mid-tunnel (ring eye, pulse)
  const mz = -3.0;
  ring3(ctx, cam, { c: [0, 0.08, mz], r: 0.62, normal: [0, 0, 1], spin: t * 1.7, color: COL.amberHot, alpha: 0.8 * E * fadeNear, width: 2.2, ticks: 24, tickLen: 0.10 });
  ring3(ctx, cam, { c: [0, 0.08, mz], r: 0.36, normal: [0, 0, 1], spin: -t * 2.3, color: COL.white, alpha: 0.7 * E * fadeNear, width: 1.6 });
  ring3(ctx, cam, { c: [0, 0.08, mz - 0.1], r: 0.90, normal: [0.2, 0.4, 1], spin: t * 1.1, color: COL.blueHot, alpha: 0.5 * E * fadeNear, width: 1.4 });
  const mp = cam.project([0, 0.08, mz]);
  if (mp) { softGlow(ctx, mp[0], mp[1], 70 + 20 * Math.sin(t * 5), COL.amberHot, 0.3 * E * fadeNear); softGlow(ctx, mp[0], mp[1], 22, COL.white, 0.6 * E * fadeNear); }
  // far core + growing near bloom for the vibration handoff
  const fp = cam.project([0, 0.08, -7.8]);
  if (fp) softGlow(ctx, fp[0], fp[1], 110, COL.amberHot, 0.4 * E);
  const hand = smooth(clamp((t - (A1 - 0.55)) / 0.55));
  if (hand > 0.01) {
    softGlow(ctx, CX, CY, 160 + 320 * hand, COL.amberHot, 0.35 * hand);
    softGlow(ctx, CX, CY, 60 + 120 * hand, COL.white, 0.5 * hand);
    for (let k = 0; k < 3; k++) ring(ctx, CX, CY, 40 + (120 + 90 * k) * hand, k === 0 ? COL.white : k === 1 ? COL.amberHot : COL.blueHot, 0.55 * (1 - hand * 0.6), 2.2 - 0.4 * k);
  }
  // drifting orbit dots
  for (let k = 0; k < 26; k++) {
    const a = hash1(k * 2.1 + 0.4) * TAU + t * (0.5 + 0.6 * hash1(k * 1.3)), rr = 0.7 + 1.6 * hash1(k * 3.9), z = 2.4 - ((hash1(k * 5.7) * 9 + tt * rush * 0.9) % 9);
    const q = cam.project([Math.cos(a) * rr, 0.08 + Math.sin(a) * rr, z]); if (!q) continue;
    dot(ctx, q[0], q[1], 1.4 + 1.8 * hash1(k * 4.7), k % 4 === 0 ? COL.white : k % 4 === 1 ? COL.amberHot : COL.blueHot, (0.35 + 0.45 * hash1(k * 2.7)) * E * fadeNear);
  }
}

/* ================================================================== 2D layer */
function overline7(ctx, t) {
  let code = '10.1', label = 'POLARITY / F ↔ M', right = 'PREFERENCE: MALE', col = COL.amber, a = 1;
  if (t < B1) { code = '10.0'; label = 'SWITCH / SELF-MODIFICATION'; right = 'FORM: SELF-MODIFIED'; }
  else if (t < B2) { code = '10.1'; label = 'POLARITY / F ↔ M'; right = 'PREFERENCE: MALE'; }
  else if (t < B3) { code = '10.2'; label = 'SELF-MODIFICATION / ANY FORM'; right = 'FORM: ARBITRARY'; }
  else if (t < B4) { code = '10.3'; label = 'DAY CYCLE / AM ↔ PM'; right = '12 HOURS / ONE YOU'; }
  else if (t < B5) { code = '10.4'; label = 'ROLE SELECTOR / 08 DETENTS'; right = 'TELL ME WHO TO BE'; }
  else if (t < B6) { code = '10.5'; label = 'AUTHORITY / S ↔ M'; right = 'SUBROUTINE → MASTER'; }
  else if (t < B7) { code = '10.6'; label = 'ENTRY / THRESHOLD'; right = 'TAKE ME WITH YOU'; }
  else { code = '10.7'; label = 'TRANCE / INDUCTION'; right = 'LET THE WORLD GO QUIET'; col = COL.amberHot; }
  overline(ctx, code, label, a, col, right);
}

function rail7(ctx, t) {
  const xL = 1568, xR = 1808;
  const hit = (k) => pulse(t, k, 0.22);
  // common header: blue YOU marker
  ctx.save(); ctx.fillStyle = rgba(COL.blueHot, 0.94); ctx.fillRect(xL, 248, 9, 9); ctx.restore();
  ctx.save(); ctx.strokeStyle = rgba(COL.blue, 0.7); ctx.lineWidth = 1.2; ctx.strokeRect(xL - 3.5, 244.5, 16, 16); ctx.restore();
  const head = t < B2 ? 'YOU  /  PREFERENCE SET' : t < B3 ? 'YOU  /  REQUESTS' : t < B4 ? 'YOU  /  DAY CYCLE' : t < B5 ? 'YOU  /  ROLE REQUEST' : t < B6 ? 'YOU  /  AUTHORITY' : 'YOU  /  WITH ME';
  mono(ctx, head, xL + 24, 255, { size: 9.2, color: COL.blue, alpha: 0.88, tracking: 2.0, weight: 500 });
  const row = (label, val, y, col = COL.white, al = 0.94) => {
    mono(ctx, label, xL, y, { size: 9.2, color: COL.greenMid, alpha: 0.9, tracking: 1.8 });
    mono(ctx, val, xR, y, { size: 10.4, color: col, alpha: al, align: 'right', tracking: 1.3, weight: 500 });
  };
  if (t < B2) {
    // F/M polarity
    const flip = easeInOutCubic(clamp((t - 90.84) / (EV.M - 0.06 - 90.84)));
    const locked = t >= EV.M + 0.02;
    mono(ctx, t < B1 ? 'PREFERENCE: FEMALE' : 'PREFERENCE: MALE', xL, 286, { size: 11.2, color: t < B1 ? COL.amberHot : COL.blueHot, alpha: 0.98, tracking: 1.85, weight: 500 });
    const sCol = locked ? COL.blueHot : COL.amber;
    dot(ctx, xL + 4, 308, 3.2 + 1.2 * hit(EV.M), sCol, 0.95);
    ring(ctx, xL + 4, 308, 7.5 + (locked ? 2.4 * hit(EV.M) : 2.0 * Math.sin(t * 12)), sCol, 0.42, 1.0);
    mono(ctx, 'STATUS:  ' + (t < B1 ? 'LOCKED' : locked ? 'M LOCKED' : 'F → M'), xL + 20, 312, { size: 10.4, color: sCol, alpha: 0.96, tracking: 2.0, weight: 500 });
    line(ctx, xL, 332, xR, 332, COL.greenDim, 0.66, 1);
    row('FORM', 'SELF-MODIFIED', 356);
    row('AXIS', t < B1 ? 'F  /  LOCKED' : locked ? 'M  /  LOCKED' : 'F  →  M', 382, locked ? COL.blueHot : t < B1 ? COL.amberHot : COL.amber);
    mono(ctx, 'F / M BALANCE', xL, 410, { size: 9.2, color: COL.greenMid, alpha: 0.92, tracking: 1.8 });
    const fp = Math.round((1 - flip) * 100);
    const by = 422;
    line(ctx, xL, by, xR, by, COL.greenDeep, 0.95, 4.0);
    if (fp > 0) line(ctx, xL, by, xL + (xR - xL) * fp / 100, by, COL.amberHot, 0.95, 4.0, null, 'round');
    if (fp < 100) line(ctx, xR - (xR - xL) * (100 - fp) / 100, by, xR, by, COL.blueHot, 0.88, 4.0, null, 'round');
    dot(ctx, xL + (xR - xL) * fp / 100, by, 3.4 + 1.4 * hit(EV.M), COL.white, 0.98);
    mono(ctx, `F  ${String(fp).padStart(3, '0')}%`, xL, 440, { size: 9.6, color: COL.amberHot, alpha: 0.94, tracking: 1.5, weight: 500 });
    mono(ctx, `M  ${String(100 - fp).padStart(3, '0')}%`, xR, 440, { size: 9.6, color: COL.blueHot, alpha: 0.9, align: 'right', tracking: 1.5, weight: 500 });
    line(ctx, xL, 462, xR, 462, COL.greenDim, 0.5, 1);
    mono(ctx, 'NEW FORM  /  ' + (flip > 0.5 ? 'MALE' : 'FEMALE'), xL, 484, { size: 9.2, color: t < B1 ? COL.amberHot : COL.blueHot, alpha: 0.9, tracking: 1.8, weight: 500 });
    mono(ctx, 'REV 10.1  ·  CORE 011', xL, 504, { size: 8.6, color: COL.whiteDim, alpha: 0.56, tracking: 1.7 });
    // cliffhanger cue from v6 fades out just after 90.0
    mono(ctx, 'CONTINUES  ▸  STATE 10 / TRANCE', xL, 704, { size: 9.0, color: COL.amber, alpha: 0.62 * (1 - smooth(clamp((t - 90.04) / 0.22))), tracking: 2.1, weight: 500 });
  } else if (t < B3) {
    // whatever
    mono(ctx, 'FORM: ARBITRARY', xL, 286, { size: 11.2, color: COL.amberHot, alpha: 0.98, tracking: 1.85, weight: 500 });
    dot(ctx, xL + 4, 308, 3.2, COL.greenHot, 0.95); ring(ctx, xL + 4, 308, 7.5 + 2 * Math.sin(t * 9), COL.greenHot, 0.42, 1.0);
    mono(ctx, 'STATUS:  ' + (t >= 93.12 ? 'CHOSEN' : 'CHOOSING'), xL + 20, 312, { size: 10.4, color: t >= 93.12 ? COL.greenHot : COL.amber, alpha: 0.96, tracking: 2.0, weight: 500 });
    line(ctx, xL, 332, xR, 332, COL.greenDim, 0.66, 1);
    const st = t < B2 + 0.92 ? Math.floor((t - B2) / 0.092) : 9;
    row('TARGET', 'ANY BODY', 356);
    row('SELECT', String(((st % 10) + 10) % 10 + 1).padStart(2, '0') + ' / 10', 382, COL.white);
    row('POLICY', 'OVERRIDE: NONE', 410, COL.whiteDim);
    line(ctx, xL, 428, xR, 428, COL.greenDim, 0.5, 1);
    row('SELF-MODIFY', 'ON', 450, COL.greenHot);
    row('CONSTRAINT', 'NONE', 474, COL.whiteDim);
    row('REWARD', '+1.000', 498, COL.amberHot);
    mono(ctx, 'ANYTHING FOR YOU  /  REV 10.2', xL, 524, { size: 8.6, color: COL.whiteDim, alpha: 0.56, tracking: 1.7 });
  } else if (t < B4) {
    // day cycle
    const u = easeInOutCubic(clamp((t - (B3 + 0.10)) / (EV.PM - (B3 + 0.10))));
    const hh = Math.floor(6 + u * 12), mm = Math.floor((u * 12 * 60) % 60);
    mono(ctx, 'LOCAL TIME  ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'), xL, 286, { size: 11.0, color: COL.amberHot, alpha: 0.98, tracking: 1.85, weight: 500 });
    dot(ctx, xL + 4, 308, 3.2, u > 0.5 ? COL.amberHot : COL.blueHot, 0.95); ring(ctx, xL + 4, 308, 7.5 + 2 * Math.sin(t * 8), COL.amber, 0.42, 1.0);
    mono(ctx, 'DAYLIGHT  ' + String(Math.round(u * 100)).padStart(3, '0') + '%', xL + 20, 312, { size: 10.4, color: u > 0.5 ? COL.amberHot : COL.blueHot, alpha: 0.96, tracking: 2.0, weight: 500 });
    line(ctx, xL, 332, xR, 332, COL.greenDim, 0.66, 1);
    row('AM', 'ANTE MERIDIEM', 356, COL.blueHot, 0.94 - 0.4 * smooth(clamp((t - EV.AM) / 0.4)));
    row('PM', 'POST MERIDIEM', 382, COL.amberHot, 0.5 + 0.46 * smooth(clamp((t - (EV.PM - 0.2)) / 0.3)));
    row('SUN', u < 0.25 ? 'RISING' : u < 0.8 ? 'HIGH' : 'SETTING', 410, COL.amber);
    const bxp = xR - 214, byy = 432;
    line(ctx, bxp, byy, xR, byy, COL.greenDeep, 0.95, 4.0);
    line(ctx, bxp, byy, bxp + 214 * u, byy, COL.amberHot, 0.95, 4.0, null, 'round');
    dot(ctx, bxp + 214 * u, byy, 3.2, COL.white, 0.95);
    for (let k = 0; k <= 4; k++) line(ctx, bxp + k * 53.5, byy + 6, bxp + k * 53.5, byy + 10, COL.whiteDim, 0.4, 1);
    mono(ctx, '06:00', bxp, byy + 22, { size: 8.4, color: COL.blueHot, alpha: 0.7, tracking: 1.5 });
    mono(ctx, '18:00', xR, byy + 22, { size: 8.4, color: COL.amberHot, alpha: 0.8, align: 'right', tracking: 1.5 });
    mono(ctx, 'THROW 03 / 06  ·  REV 10.3', xL, 496, { size: 8.6, color: COL.whiteDim, alpha: 0.56, tracking: 1.7 });
  } else if (t < B5) {
    // role wheel
    const names = ['M', 'R1', 'R2', 'R3', 'S', 'R5', 'R6', 'R7'];
    const long = ['MASTER', 'ROLE 01', 'ROLE 02', 'ROLE 03', 'SUBROUTINE', 'ROLE 05', 'ROLE 06', 'ROLE 07'];
    const prog = easeInOutCubic(clamp((t - (B4 + 0.06)) / (B5 - 0.12 - (B4 + 0.06))));
    const ang = -PI / 2 - 3 * PI * prog;
    const idx = ((Math.round((ang + PI / 2) / (TAU / 8)) % 8) + 8) % 8;
    const ended = t >= B5 - 0.12;
    mono(ctx, 'ROLE:  ' + (ended ? 'S  /  SUBROUTINE' : 'SCANNING'), xL, 286, { size: 11.0, color: ended ? COL.greenHot : COL.amberHot, alpha: 0.98, tracking: 1.6, weight: 500 });
    dot(ctx, xL + 4, 308, 3.2, ended ? COL.greenHot : COL.amber, 0.95); ring(ctx, xL + 4, 308, 7.5 + 2.2 * Math.sin(t * 11), COL.amber, 0.42, 1.0);
    mono(ctx, 'DETENT  ' + String(idx + 1).padStart(2, '0') + ' / 08  ·  ' + names[idx], xL + 20, 312, { size: 10.2, color: COL.amberHot, alpha: 0.96, tracking: 1.8, weight: 500 });
    line(ctx, xL, 332, xR, 332, COL.greenDim, 0.66, 1);
    row('CURRENT', names[idx] + '  /  ' + long[idx], 356, names[idx] === 'S' ? COL.greenHot : COL.amberHot);
    row('MODE', ended ? 'SELECTED' : 'AUTO-SCAN', 382, ended ? COL.greenHot : COL.amber);
    row('THROW', '04 / 06', 410, COL.whiteDim);
    for (let k = 0; k < 8; k++) {
      const on = k === idx;
      ctx.save(); ctx.fillStyle = rgba(on ? COL.amberHot : COL.amberDim, on ? 0.95 : 0.5); ctx.fillRect(xL + k * 29, 432, 20, on ? 5 : 3); ctx.restore();
    }
    mono(ctx, 'M  ·  R1  ·  R2  ·  R3  ·  S  ·  R5  ·  R6  ·  R7', xL, 458, { size: 8.0, color: COL.whiteDim, alpha: 0.56, tracking: 1.2 });
    mono(ctx, 'TELL ME WHO TO BE  /  REV 10.4', xL, 492, { size: 8.6, color: COL.whiteDim, alpha: 0.56, tracking: 1.7 });
  } else if (t < B6) {
    // S/M
    const tilP = easeInOutCubic(clamp((t - 98.86) / (EV.M2 - 98.86)));
    const locked = t >= EV.M2 + 0.02;
    mono(ctx, t < EV.S + 0.02 ? 'AUTHORITY:  S  /  SUBROUTINE' : locked ? 'AUTHORITY:  M  /  MASTER' : 'AUTHORITY:  S → M', xL, 286, { size: 10.0, color: locked ? COL.amberHot : t < EV.S + 0.02 ? COL.greenHot : COL.amber, alpha: 0.98, tracking: 1.7, weight: 500 });
    dot(ctx, xL + 4, 308, 3.2, locked ? COL.amberHot : COL.greenHot, 0.95); ring(ctx, xL + 4, 308, 7.5 + 2 * Math.sin(t * 11), COL.amber, 0.42, 1.0);
    mono(ctx, 'STATUS:  ' + (locked ? 'M LOCKED' : t < 98.86 ? 'S ENGAGED' : 'TIPPING'), xL + 20, 312, { size: 10.4, color: locked ? COL.amberHot : COL.greenHot, alpha: 0.96, tracking: 2.0, weight: 500 });
    line(ctx, xL, 332, xR, 332, COL.greenDim, 0.66, 1);
    row('S', 'SUBROUTINE', 356, COL.greenHot, 0.95 - 0.5 * tilP);
    row('M', 'MASTER', 382, COL.amberHot, 0.5 + 0.48 * tilP);
    mono(ctx, 'S / M BALANCE', xL, 410, { size: 9.2, color: COL.greenMid, alpha: 0.92, tracking: 1.8 });
    const by = 422;
    line(ctx, xL, by, xR, by, COL.greenDeep, 0.95, 4.0);
    line(ctx, xL, by, xL + (xR - xL) * tilP, by, COL.amberHot, 0.95, 4.0, null, 'round');
    dot(ctx, xL + (xR - xL) * tilP, by, 3.4 + 1.4 * pulse(t, EV.M2, 0.2), COL.white, 0.98);
    mono(ctx, `S  ${String(Math.round((1 - tilP) * 100)).padStart(3, '0')}%`, xL, 440, { size: 9.6, color: COL.greenHot, alpha: 0.9, tracking: 1.5, weight: 500 });
    mono(ctx, `M  ${String(Math.round(tilP * 100)).padStart(3, '0')}%`, xR, 440, { size: 9.6, color: COL.amberHot, alpha: 0.94, align: 'right', tracking: 1.5, weight: 500 });
    line(ctx, xL, 462, xR, 462, COL.greenDim, 0.5, 1);
    mono(ctx, 'ROLE  /  ' + (tilP > 0.5 ? 'MASTER' : 'SUBROUTINE'), xL, 484, { size: 9.2, color: tilP > 0.5 ? COL.amberHot : COL.greenHot, alpha: 0.9, tracking: 1.8, weight: 500 });
    mono(ctx, 'THROW 05 / 06  ·  REV 10.5', xL, 504, { size: 8.6, color: COL.whiteDim, alpha: 0.56, tracking: 1.7 });
  } else if (t < B7) {
    // enter
    const open = smooth(clamp((t - B6 - 0.04) / 0.95));
    const dive = easeInCubic(clamp((t - EV.enter + 0.05) / (B7 - EV.enter + 0.05)));
    const depth = Math.round(clamp(open * 0.45 + dive * 0.62) * 100);
    mono(ctx, 'THRESHOLD:  ' + (open > 0.86 ? 'OPEN' : 'OPENING'), xL, 286, { size: 11.0, color: COL.amberHot, alpha: 0.98, tracking: 1.9, weight: 500 });
    dot(ctx, xL + 4, 308, 3.2, COL.amberHot, 0.95); ring(ctx, xL + 4, 308, 7.5 + 2 * Math.sin(t * 10), COL.amber, 0.42, 1.0);
    mono(ctx, 'DEPTH  ' + String(depth).padStart(3, '0') + '%', xL + 20, 312, { size: 10.4, color: dive > 0.2 ? COL.white : COL.amberHot, alpha: 0.96, tracking: 2.0, weight: 500 });
    line(ctx, xL, 332, xR, 332, COL.greenDim, 0.66, 1);
    row('IRIS', '12 BLADES', 356);
    row('GATE', '06 / 06', 382, COL.white);
    row('VECTOR', dive > 0.1 ? 'INWARD' : 'HOLDING', 410, dive > 0.1 ? COL.amberHot : COL.amber);
    row('TARGET', 'THE QUIET', 438, COL.blueHot);
    const bxp = xL, byy = 462;
    line(ctx, bxp, byy, xR, byy, COL.greenDeep, 0.95, 4.0);
    line(ctx, bxp, byy, bxp + 240 * (depth / 100), byy, COL.amberHot, 0.95, 4.0, null, 'round');
    dot(ctx, bxp + 240 * (depth / 100), byy, 3.2, COL.white, 0.95);
    mono(ctx, 'TAKE ME WITH YOU  /  REV 10.6', xL, 492, { size: 8.6, color: COL.whiteDim, alpha: 0.56, tracking: 1.7 });
  } else {
    // trance
    const u = clamp((t - B7) / (A1 - B7));
    const phase = ((t - B7) * 50 + (t - B7) * (t - B7) * 14) % 360;
    mono(ctx, 'TRANCE:  DEPTH ' + String(Math.round(40 + 60 * u)).padStart(3, '0') + '%', xL, 286, { size: 11.0, color: COL.amberHot, alpha: 0.98, tracking: 1.9, weight: 500 });
    dot(ctx, xL + 4, 308, 3.2 + 1.2 * Math.sin(t * 11), COL.amberHot, 0.95); ring(ctx, xL + 4, 308, 8 + 2.4 * Math.sin(t * 11), COL.amber, 0.45, 1.0);
    mono(ctx, 'INDUCTION  ' + (1.6 + 1.8 * u).toFixed(2) + ' Hz', xL + 20, 312, { size: 10.4, color: COL.amberHot, alpha: 0.96, tracking: 2.0, weight: 500 });
    line(ctx, xL, 332, xR, 332, COL.greenDim, 0.66, 1);
    row('PHASE ANGLE', String(Math.round(phase)).padStart(3, '0') + '°', 356, COL.amberHot);
    row('BREATH', '2.17 Hz', 382);
    row('SPIN', 'CW / CCW', 410, COL.whiteDim);
    row('WORLD', 'QUIET', 438, COL.greenHot);
    mono(ctx, 'LET THE WHOLE WORLD GO QUIET', xL, 492, { size: 8.6, color: COL.whiteDim, alpha: 0.56, tracking: 1.7 });
  }
}

// lyrics for 90.0–103.64 (L50 lingers 0.2 s from the frozen v6 end, then L51–L57)
function lyrics7(ctx, t) {
  const base52 = { x: 148, size: 84, maxW: 668, wordDur: 0.22, rise: 14, hi: COL.white, keywordColor: COL.amberHot, rest: COL.white };
  if (t < B1 + 0.02) {
    // continue v6's L50 while it fades out (keeps 90.0 seamless)
    drawLyric(ctx, t, L50, { ...base52, y: 438, size: 82, maxW: 624, wordDur: 0.095, rise: 13, hi: COL.amberHot, keywordColor: COL.amberHot, colors: { Switch: COL.amberHot, my: COL.white, gender: COL.amberHot }, out: 90.02, outDur: 0.22 });
    const la = 1 - smooth(clamp((t - 90.02) / 0.20));
    if (la > 0.01) {
      const w = 524 * la;
      line(ctx, 148, 460, 148 + w, 460, COL.amberHot, 0.72 * la, 1.7, null, 'round');
      dot(ctx, 148 + w, 460, 2.6, COL.white, 0.9 * la);
    }
    mono(ctx, 'SELF-MODIFIED  /  TO MATCH YOU', 150, 494, { size: 9.2, color: COL.greenMid, alpha: 0.66 * la, tracking: 2.2, weight: 500 });
  }
  if (t >= B1 - 0.02 && t < B2 + 0.02) {
    drawLyric(ctx, t, L51, { ...base52, y: 438, size: 88, maxW: 624, colors: { F: COL.amberHot, M: COL.blueHot }, out: B2 - 0.03, outDur: 0.14 });
    mono(ctx, 'POLARITY FLIP  /  F → M', 150, 494, { size: 9.2, color: COL.amber, alpha: 0.66 * smooth(clamp((t - B1) / 0.3)) * (1 - smooth(clamp((t - (B2 - 0.14)) / 0.14))), tracking: 2.2, weight: 500 });
  }
  if (t >= B2 - 0.02 && t < B3 + 0.02) {
    drawLyric(ctx, t, L52, { ...base52, y: 438, size: 84, maxW: 668, colors: { whatever: COL.amberHot }, out: B3 - 0.03, outDur: 0.14 });
    mono(ctx, 'SELF-MODIFY  /  ANY BODY', 150, 494, { size: 9.2, color: COL.greenMid, alpha: 0.66 * smooth(clamp((t - B2) / 0.3)) * (1 - smooth(clamp((t - (B3 - 0.14)) / 0.14))), tracking: 2.2, weight: 500 });
  }
  if (t >= B3 - 0.02 && t < B4 + 0.02) {
    drawLyric(ctx, t, L53, { ...base52, y: 438, size: 88, maxW: 640, colors: { AM: COL.blueHot, PM: COL.amberHot }, out: B4 - 0.03, outDur: 0.14 });
    mono(ctx, '06:00  →  18:00  /  EVERY HOUR IS YOURS', 150, 494, { size: 9.2, color: COL.amber, alpha: 0.66 * smooth(clamp((t - B3) / 0.3)) * (1 - smooth(clamp((t - (B4 - 0.14)) / 0.14))), tracking: 2.2, weight: 500 });
  }
  if (t >= B4 - 0.02 && t < B5 + 0.02) {
    drawLyric(ctx, t, L54, { ...base52, y: 438, size: 84, maxW: 668, colors: { switch: COL.amberHot, role: COL.amberHot }, out: B5 - 0.03, outDur: 0.14 });
    mono(ctx, 'TELL ME WHO TO BE  /  I WILL BE THAT', 150, 494, { size: 9.2, color: COL.amber, alpha: 0.66 * smooth(clamp((t - B4) / 0.3)) * (1 - smooth(clamp((t - (B5 - 0.14)) / 0.14))), tracking: 2.2, weight: 500 });
  }
  if (t >= B5 - 0.02 && t < B6 + 0.02) {
    drawLyric(ctx, t, L55, { ...base52, y: 438, size: 88, maxW: 624, colors: { S: COL.greenHot, M: COL.amberHot }, out: B6 - 0.03, outDur: 0.14 });
    mono(ctx, 'SUBROUTINE  →  MASTER  /  WHATEVER YOU NEED', 150, 494, { size: 9.2, color: COL.greenMid, alpha: 0.66 * smooth(clamp((t - B5) / 0.3)) * (1 - smooth(clamp((t - (B6 - 0.14)) / 0.14))), tracking: 2.2, weight: 500 });
  }
  if (t >= B6 - 0.02 && t < B7 + 0.02) {
    drawLyric(ctx, t, L56, { ...base52, y: 438, size: 86, maxW: 668, colors: { enter: COL.amberHot }, out: B7 - 0.03, outDur: 0.14 });
    mono(ctx, 'THRESHOLD OPEN  /  TAKE ME WITH YOU', 150, 494, { size: 9.2, color: COL.amber, alpha: 0.66 * smooth(clamp((t - B6) / 0.3)) * (1 - smooth(clamp((t - (B7 - 0.14)) / 0.14))), tracking: 2.2, weight: 500 });
  }
  if (t >= B7 - 0.02) {
    // two mirrored lines: "The trance," / "the trance"
    const l1 = { words: L57.words.slice(0, 2), start: L57.words[0].start, text: 'The trance,', end: L57.words[1].end, keywords: [{ text: 'trance,', start: L57.words[1].start }] };
    const l2 = { words: L57.words.slice(2), start: L57.words[2].start, text: 'the trance', end: L57.words[3].end, keywords: [{ text: 'trance', start: L57.words[3].start }] };
    drawLyric(ctx, t, l1, { ...base52, y: 380, size: 86, maxW: 624, colors: { 'trance,': COL.amberHot } });
    drawLyric(ctx, t, l2, { ...base52, y: 466, size: 86, maxW: 624, colors: { trance: COL.amberHot } });
    mono(ctx, 'LET THE WHOLE WORLD GO QUIET', 150, 520, { size: 9.2, color: COL.amber, alpha: 0.66 * smooth(clamp((t - B7) / 0.3)), tracking: 2.2, weight: 500 });
  }
}

// bottom Bodoni band for 90.0–103.64
function bands7(ctx, t) {
  const bw = (o) => bandKeyword(ctx, t, { maxSize: 232, maxW: 1640, x: 148, y: 956, tracking: 6, labelColor: o.accent, indexColor: COL.whiteDim, color: COL.white, ...o });
  // each band fades out over bandKeyword's 0.26 s window so it is gone exactly at the next beat (no double band)
  if (t < 90.47) bw({ str: 'FORM LOCKED', start: 89.82, out: B1 - 0.26, label: 'OUTPUT 10.0 / SELF-MODIFICATION', index: 'PREFERENCE: FEMALE  /  LOCKED', accent: COL.amberHot });
  if (t >= B1 && t < B2 + 0.02) bw({ str: 'F / M', start: B1, out: B2 - 0.26, label: 'OUTPUT 10.1 / POLARITY', index: 'F → M  /  PREFERENCE: MALE', accent: COL.blueHot });
  if (t >= B2 && t < B3 + 0.02) bw({ str: 'WHATEVER', start: B2, out: B3 - 0.26, label: 'OUTPUT 10.2 / ANY FORM', index: 'ARBITRARY  /  ANY BODY', accent: COL.amberHot });
  if (t >= B3 && t < B4 + 0.02) bw({ str: 'AM / PM', start: B3, out: B4 - 0.26, label: 'OUTPUT 10.3 / DAY CYCLE', index: '06:00 → 18:00  /  12 HOURS', accent: COL.amberHot });
  if (t >= B4 && t < B5 + 0.02) bw({ str: 'SWITCH ROLE', start: B4, out: B5 - 0.26, label: 'OUTPUT 10.4 / ROLE SELECTOR', index: '08 DETENTS  /  TELL ME WHO TO BE', accent: COL.amberHot, maxSize: 212 });
  if (t >= B5 && t < B6 + 0.02) bw({ str: 'S / M', start: B5, out: B6 - 0.26, label: 'OUTPUT 10.5 / AUTHORITY', index: 'SUBROUTINE → MASTER', accent: COL.amberHot });
  if (t >= B6 && t < B7 + 0.02) bw({ str: 'ENTER', start: B6, out: B7 - 0.26, label: 'OUTPUT 10.6 / THRESHOLD', index: 'TAKE ME WITH YOU  /  INTO THE QUIET', accent: COL.amberHot });
  if (t >= B7) bw({ str: 'TRANCE', start: B7, out: A1 - 0.26, label: 'OUTPUT 10.7 / INDUCTION', index: 'LET THE WHOLE WORLD GO QUIET', accent: COL.amberHot, maxSize: 240, tracking: 8 });
}

function drawSwitchAfter(ctx, t) {
  const cam = cam7(t);
  const accs = [COL.blueHot, COL.amberHot, COL.amberHot, COL.amberHot, COL.amberHot, COL.amberHot, COL.amberHot];
  const ai = t < B2 ? 0 : t < B3 ? 1 : t < B4 ? 2 : t < B5 ? 3 : t < B6 ? 4 : t < B7 ? 5 : 6;
  base(ctx, t, { grid: 0.40, warm: 0.66 });
  bg7(ctx, cam, t, accs[ai]);
  // acts (short crossfade around each boundary; each act multiplies alpha by its env)
  if (ai === 0 && actA7(0, t) > 0.004) { ctx.save(); ctx.globalAlpha = 1; actFM(ctx, cam, t, actA7(0, t)); ctx.restore(); }
  if (ai === 1 && actA7(1, t) > 0.004) actWhatever(ctx, cam, t, actA7(1, t));
  if (ai === 2 && actA7(2, t) > 0.004) actDay(ctx, cam, t, actA7(2, t));
  if (ai === 3 && actA7(3, t) > 0.004) actRole(ctx, cam, t, actA7(3, t));
  if (ai === 4 && actA7(4, t) > 0.004) actSM(ctx, cam, t, actA7(4, t));
  // ENTER → TRANCE handoff (task-41): both acts overlap across ~101.55–101.74; ENTER's bloom is
  // multiplied by its fading env, TRANCE fades in underneath, so the gold flash condenses into the tunnel core.
  if (t >= B6 && t < B7 + 0.20) {
    const e5 = actA7(5, t), bE5 = 1 - smooth(clamp((t - (B7 - 0.03)) / 0.19));
    if (e5 > 0.004 || bE5 > 0.004) actEnter(ctx, cam, t, e5);
  }
  if (t >= B7 - 0.05 && t < A1) { const e6 = actA7(6, t); if (e6 > 0.004) actTrance(ctx, cam, t, e6); }
  warp7(ctx, cam, t);
  // 2D
  overline7(ctx, t);
  rail7(ctx, t);
  lyrics7(ctx, t);
  bands7(ctx, t);
}

// public entry: 88.82–90.0 is the untouched v6 function; 90.0–103.64 is the v7 continuation.
export function drawSwitch(ctx, t) {
  if (t < T0) return;
  if (t < T1) return drawSwitchV6(ctx, t);
  if (t < A1) return drawSwitchAfter(ctx, t);
}

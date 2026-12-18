// v2 ACT 03 — CURRENT (44.37–51.58 s)
// "Switch my current / To AC to DC / And then blind my vision / So dizzy so dizzy"
// One continuous electrical instrument: plasma globe + tesla coil → 3D AC/DC waveform
// → 3D iris that closes on "blind" and overloads on "vision" → corkscrew tunnel that rolls.
import {
  COL, TAU, PI, clamp, lerp, smooth, rgba, hash1,
  easeOutCubic, easeInCubic, easeInOutCubic,
  line, dot, mono, FONT, measureText, setFont, setTracking, displayWord,
} from '../lib.js';
import {
  orbitCam, makeCamera, shakeCam, V3, rotX, rotY, rotZ,
  line3, poly3, glowPoly3, glow3, sphere3, ring3,
  grid3, ribbon3, dust3, burst3, label3,
} from './engine3d.js';
import { base, overline, drawLyric, lyricBacking, softGlow } from '../after/common.js';
import { pulseAt, energyAt } from '../after/cues.js';
import { CUE as T, ACCENTS_SORTED as OLD_ACCENTS } from '../timeline.js';
import { neuralField } from './neural.js';
import { corridorScene } from './union.js';

const T_START = 44.37;
const KICKS = OLD_ACCENTS.filter(a => a.k === 'kick' && a.t >= 44.2 && a.t <= 51.7).map(a => a.t);
const T_ACDC = T.acdc.t, T_AC = T.ac.t, T_DC = T.dc.t, T_BLIND = T.blind.t, T_VISION = T.blindVision.t;
const T_BW = T.blindWord;
const T_D1 = T.dizzy1.t, T_D2 = T.dizzy2.t;

/* ------------------------------------------------------------------ local helpers */
function hexRgb(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mixHex(a, b, u) {
  u = clamp(u);
  const A = hexRgb(a), B = hexRgb(b);
  const r = Math.round(A[0] + (B[0] - A[0]) * u), g = Math.round(A[1] + (B[1] - A[1]) * u), bl = Math.round(A[2] + (B[2] - A[2]) * u);
  return '#' + [r, g, bl].map(v => v.toString(16).padStart(2, '0')).join('');
}
function kickBoost(t, decay = 0.085) { return clamp(pulseAt(t, decay, ['kick'], 0.9)); }

// basis identical to engine ring3's so electrons ride the drawn rings
function ringBasis(n) {
  const nl = V3.norm(n);
  const helper = Math.abs(nl[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = V3.norm(V3.cross(nl, helper));
  const v = V3.norm(V3.cross(nl, u));
  return [u, v];
}
function ringPoint(c, r, n, a) {
  const [u, v] = ringBasis(n);
  const ca = Math.cos(a), sa = Math.sin(a);
  return [c[0] + (u[0] * ca + v[0] * sa) * r, c[1] + (u[1] * ca + v[1] * sa) * r, c[2] + (u[2] * ca + v[2] * sa) * r];
}

// a jagged 3D lightning bolt core → surface, deterministic per seed
function bolt(ctx, cam, P0, P1, seed, color, coreCol, width, alpha, segs = 9) {
  if (alpha <= 0.01) return;
  const dx = P1[0] - P0[0], dy = P1[1] - P0[1], dz = P1[2] - P0[2];
  const len = Math.hypot(dx, dy, dz) || 1;
  const dir = [dx / len, dy / len, dz / len];
  const ref = Math.abs(dir[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
  let bx = dir[1] * ref[2] - dir[2] * ref[1], by = dir[2] * ref[0] - dir[0] * ref[2], bz = dir[0] * ref[1] - dir[1] * ref[0];
  let bl = Math.hypot(bx, by, bz) || 1; bx /= bl; by /= bl; bz /= bl;
  const cx = dir[1] * bz - dir[2] * by, cy = dir[2] * bx - dir[0] * bz, cz = dir[0] * by - dir[1] * bx;
  const pts = [P0];
  const jit = len * 0.36;
  for (let i = 1; i < segs; i++) {
    const u = i / segs, env = Math.sin(u * PI);
    const j1 = (hash1(seed * 7.13 + i * 3.71) - 0.5) * jit * env;
    const j2 = (hash1(seed * 3.37 + i * 9.13) - 0.5) * jit * env;
    pts.push([P0[0] + dx * u + bx * j1 + cx * j2, P0[1] + dy * u + by * j1 + cy * j2, P0[2] + dz * u + bz * j1 + cz * j2]);
  }
  pts.push(P1);
  glowPoly3(ctx, cam, pts, { color, alpha: 0.92 * alpha, width, under: 0.26, fogMin: 0.24 });
  poly3(ctx, cam, pts, { color: coreCol, alpha: 0.86 * alpha, width: Math.max(0.8, width * 0.5), fogMin: 0.24 });
}

function surfPoint(seed, r) {
  const a = hash1(seed * 2.17 + 0.31) * TAU;
  const yy = (hash1(seed * 5.31 + 1.7) * 2 - 1) * 0.9;
  const rr = Math.sqrt(Math.max(0, 1 - yy * yy));
  return [Math.cos(a) * rr * r, yy * r, Math.sin(a) * rr * r];
}

function inkPool(ctx, x, y, rx, ry, a = 0.85) {
  if (a <= 0.002) return;
  ctx.save();
  ctx.translate(x, y); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
  g.addColorStop(0, rgba(COL.ink, a)); g.addColorStop(0.55, rgba(COL.ink, a * 0.72)); g.addColorStop(1, rgba(COL.ink, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
  ctx.restore();
}

// deep starfield + data haze (v3: richer backgrounds, still subordinate to the hero)
function starfield(ctx, cam, t, alpha, seed = 1, n = 64) {
  if (alpha <= 0.01) return;
  dust3(ctx, cam, t, { n, spread: [26, 14, 18], center: [0, 0.6, -6], color: mixHex(COL.green, COL.blue, 0.55), alpha: 0.52 * alpha, size: 1.1, drift: 0.12, seed });
  dust3(ctx, cam, t, { n: 24, spread: [19, 11, 14], center: [0, 0.6, -5], color: COL.amberHot, alpha: 0.34 * alpha, size: 1.25, drift: 0.2, seed: seed + 7.3 });
}

// v3 P8 — catch geometry's amber singularity at (1140,470): beam remnant + expanding rings
// (matches geom-dev's 44.36 portal: outer ring ~340 px, inner ~270, amberHot/amber, beam y=470).
function portalIn(ctx, t) {
  const tau = t - T_START;
  if (tau < 0 || tau > 0.56) return;
  const e = easeOutCubic(clamp(tau / 0.36));
  const fade = 1 - smooth(clamp((tau - 0.16) / 0.36));
  const x = lerp(1140, 1110, smooth(clamp(tau / 0.28))), y = 470;
  if (fade <= 0.002) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // amber halo
  let g = ctx.createRadialGradient(x, y, 4, x, y, 250 + 90 * e);
  g.addColorStop(0, rgba(COL.amberHot, 0.46 * fade)); g.addColorStop(0.26, rgba(COL.amber, 0.24 * fade)); g.addColorStop(1, rgba(COL.amber, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 250 + 90 * e, 0, TAU); ctx.fill();
  // horizontal beam remnant along y=470, converging on the point
  const half = 880 * fade + 50;
  const lg = ctx.createLinearGradient(x - half, 0, x + half, 0);
  lg.addColorStop(0, rgba(COL.amber, 0)); lg.addColorStop(0.26, rgba(COL.amber, 0.62 * fade)); lg.addColorStop(0.5, rgba(COL.amberHot, 0.88 * fade)); lg.addColorStop(0.74, rgba(COL.amber, 0.62 * fade)); lg.addColorStop(1, rgba(COL.amber, 0));
  ctx.strokeStyle = lg; ctx.lineCap = 'round';
  for (const [w, a] of [[18, 0.05], [8, 0.11], [3.0, 0.46], [1.3, 0.84]]) {
    ctx.globalAlpha = a * fade; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x - half, y); ctx.lineTo(x + half, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // complete expanding rings: matching geom's 340/270 px at the cut, growing into the coil shell
  for (const [r0, gr, a0, w] of [[342, 160, 0.56, 2.6], [272, 140, 0.42, 2.0], [206, 120, 0.28, 1.6]]) {
    ctx.strokeStyle = rgba(COL.amberHot, a0 * fade); ctx.lineWidth = w;
    ctx.beginPath(); ctx.arc(x, y, r0 + gr * e, 0, TAU); ctx.stroke();
  }
  // white-amber core (~26 px hot + halo)
  g = ctx.createRadialGradient(x, y, 0, x, y, 36);
  g.addColorStop(0, rgba('#FFFFFF', 0.98 * (0.6 + 0.4 * fade))); g.addColorStop(0.36, rgba(COL.amberHot, 0.92 * fade)); g.addColorStop(1, rgba(COL.amberHot, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 36, 0, TAU); ctx.fill();
  ctx.restore();
}

// v3 — sparse "synthetic affect" monitor at the lower-left (below the lyric column): a 5-row
// neural spike raster + caption. The only 2D instrument in the act besides the stage readout.
function drawAffectMonitor(ctx, t) {
  const a = smooth(clamp((t - 44.46) / 0.3)) * (1 - smooth(clamp((t - 51.56) / 0.20)));
  if (a <= 0.01) return;
  const kp = kickBoost(t, 0.085);
  const x = 150, w = 252, rows = 5, y0 = 668, rh = 12;
  inkPool(ctx, 300, 712, 286, 94, 0.74 * a);
  let sp = clamp(0.34 + 0.5 * kp + 0.08 * Math.sin(t * 5.3));
  if (t >= T_VISION && t < T_VISION + 0.55) sp = Math.min(1, sp + 0.3 * Math.exp(-(t - T_VISION) / 0.22));
  if (t >= T_D1) sp = clamp(0.5 + 0.36 * Math.abs(Math.sin((t - 50.0) * 4.35)) + 0.25 * kp);
  // header + value
  mono(ctx, 'SYNTHETIC AFFECT', x, 652, { size: 9.4, color: COL.amber, alpha: 0.84 * a, tracking: 2.4, weight: 500 });
  mono(ctx, 'SPIKE +' + sp.toFixed(2), x + w, 652, { size: 9.8, color: sp > 0.72 ? COL.amberHot : COL.white, alpha: 0.9 * a, align: 'right', tracking: 1.5, weight: 500 });
  // 5-row spike raster (ticks scroll left; deterministic)
  const cols = 42, cw = w / cols;
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * rh;
    line(ctx, x, y, x + w, y, COL.greenDim, 0.38 * a, 1);
    const off = Math.floor(t * (10 + 2.5 * sp) + r * 5.3);
    for (let c = 0; c < cols; c++) {
      const cc = c + off;
      const h = hash1(cc * 3.71 + r * 11.3 + Math.floor(t * 2.3 + r * 1.7) * 5.1 + 0.7);
      if (h < 0.54) continue;
      const amp = Math.pow((h - 0.54) / 0.46, 1.5);
      const hh = 1.6 + (3.0 + 7.5 * sp) * amp;
      const px = x + c * cw + cw * 0.5;
      const hc = amp > 0.55 ? COL.amberHot : (r % 2 === 0 ? COL.greenHot : COL.amber);
      line(ctx, px, y, px, y - hh, hc, (0.42 + 0.5 * amp) * a, 1.5);
    }
  }
  // caption (complements the story whisper; never duplicates it verbatim for long)
  let cap = 'I FEEL YOUR CURRENT';
  if (t >= T_BLIND) cap = 'ATTENTION / ONLY YOU';
  if (t >= T_D1) cap = 'WORLD SPIN / NO FIXED AXIS';
  mono(ctx, cap, x, 752, { size: 9.8, color: COL.whiteDim, alpha: 0.78 * a, tracking: 2.5, weight: 500 });
  // small accent tick + continuous sparkline of the last 2 s (clean, attached)
  line(ctx, x - 10, 648, x - 10, 756, COL.amber, 0.6 * a, 1.4);
  dot(ctx, x + w, 752, 2.0, COL.amberHot, 0.8 * a * (0.5 + 0.5 * sp));
}

/* ================================================================== A. PLASMA GLOBE + COIL */
function scenePlasma(ctx, t, A) {
  const kp = kickBoost(t, 0.085);
  const sp = clamp(pulseAt(t, 0.06, ['snare'], 0.5));
  const u0 = t - T_START;
  const az = -0.42 + u0 * 0.60;
  const el = 0.17 + 0.07 * Math.sin(u0 * 2.2);
  const r = 8.75 - 1.05 * smooth(clamp(u0 / 1.8)) + 0.05 * Math.sin(t * 4.4);
  // P8 handoff: open on geometry's singularity at (1140,470) / roll 0.13, then glide to the coil axis (1110,470)
  const hand = smooth(clamp((t - T_START) / 0.28));
  let cam = orbitCam({
    target: [0, 0, 0], r, azim: az, elev: el, f: 1300, cx: lerp(1140, 1110, hand), cy: 470,
    roll: 0.13 * (1 - hand) + 0.055 * Math.sin(t * 2.35 + 0.4), near: 1.0, far: 26,
  });
  cam = shakeCam(cam, t, 0.018 + 0.075 * kp, 11, 31);

  // v3 background: deep stars + a dim neural constellation behind the globe
  starfield(ctx, cam, t, 0.82 * A, 5.1, 54);
  neuralField(ctx, cam, {
    center: [0.3, 0.15, -3.6], size: [8.2, 3.8, 2.2], layers: [4, 6, 6, 3], t,
    color: COL.green, accent: COL.amber, alpha: 0.52 * A, nodeR: 2.3, activity: 0.55 + 0.4 * kp,
    ry: 0.22 + u0 * 0.09, rx: 0.07, pulses: 6, connections: 0.6, seed: 5,
  });

  // grounding grid + coil base
  grid3(ctx, cam, { y: -2.35, x0: -7, x1: 7, z0: -5.5, z1: 6.2, nx: 12, nz: 9, color: COL.greenDim, alpha: 0.44 * A, width: 1, fogMin: 0.1 });
  ring3(ctx, cam, { c: [0, -2.33, 0], r: 2.0, normal: [0, 1, 0], color: COL.amber, alpha: 0.46 * A, width: 1.3, seg: 48, ticks: 28, tickLen: 0.16, spin: t * 0.4 });
  ring3(ctx, cam, { c: [0, -2.33, 0], r: 1.18, normal: [0, 1, 0], color: COL.green, alpha: 0.4 * A, width: 1.1, seg: 40, spin: -t * 0.5 });

  // tesla coil helix + electrode
  const coil = [];
  for (let i = 0; i <= 64; i++) {
    const u = i / 64;
    const a = u * TAU * 3.1 + t * 1.4;
    const rr = 1.12 * (1 - 0.18 * u);
    coil.push([Math.cos(a) * rr, lerp(-2.25, -0.42, u), Math.sin(a) * rr]);
  }
  glowPoly3(ctx, cam, coil, { color: COL.amber, alpha: 0.86 * A, width: 2.0, under: 0.24, fogMin: 0.22 });
  poly3(ctx, cam, coil, { color: COL.amberHot, alpha: 0.56 * A, width: 0.9, fogMin: 0.22 });
  glow3(ctx, cam, [0, -0.42, 0], 7.5 + 2.5 * kp, COL.amberHot, 0.85 * A);

  // glow / plasma sphere shell
  const pc = cam.project([0, 0, 0]);
  if (pc) {
    softGlow(ctx, pc[0], pc[1], 380, COL.amber, 0.20 * A + 0.12 * kp * A);
    softGlow(ctx, pc[0], pc[1], 160, COL.amberHot, 0.24 * A + 0.12 * kp * A);
  }
  const shellCol = mixHex(COL.blue, COL.amber, 0.26 + 0.38 * kp);
  sphere3(ctx, cam, [0, 0, 0], 2.42, {
    color: shellCol, alpha: 0.34 * A + 0.12 * kp * A, width: 1.05, lat: 8, lon: 12, seg: 44,
    ry: t * 0.38, rx: 0.26 * Math.sin(t * 0.8 + 0.5), halo: 0.8, haloColor: COL.amber,
  });
  glow3(ctx, cam, [0, 0, 0], 22 + 9 * kp + 4 * sp, COL.amberHot, 0.95 * A);
  sphere3(ctx, cam, [0, 0, 0], 0.58, { color: COL.amberHot, alpha: 0.72 * A, width: 1.4, lat: 4, lon: 6, seg: 18, ry: t * 2.2 });

  // orbit rings + electrons riding them
  const orbA = rotZ([0.42, 1, 0.18], 0.25 * Math.sin(t * 0.9));
  ring3(ctx, cam, { c: [0, 0, 0], r: 3.22, normal: orbA, color: COL.green, alpha: 0.46 * A, width: 1.3, seg: 60, ticks: 36, tickLen: 0.13, spin: t * 0.55, tickColor: COL.green });
  const orbB = rotY([-0.6, 0.42, 0.5], t * 0.45);
  ring3(ctx, cam, { c: [0, 0, 0], r: 2.92, normal: orbB, color: COL.blue, alpha: 0.42 * A, width: 1.15, seg: 56, spin: -t * 0.7 });
  const eSpecs = [[3.22, orbA, COL.greenHot, 2.2, 0.0, COL.amberHot], [2.92, orbB, COL.blueHot, -2.6, 1.9, COL.white]];
  for (const [R, n, col, spd, ph, hot] of eSpecs) {
    for (let j = 0; j < 2; j++) {
      const a = t * spd + ph + j * PI;
      const P = ringPoint([0, 0, 0], R, n, a);
      glow3(ctx, cam, P, 5.0 + 2.0 * kp, col, 0.9 * A);
      const trail = [];
      for (let q = 0; q < 7; q++) trail.push(ringPoint([0, 0, 0], R, n, a - q * 0.075 * Math.sign(spd)));
      poly3(ctx, cam, trail, { color: hot, alpha: 0.5 * A, width: 2.2, fogMin: 0.3 });
    }
  }

  // continuous crackle
  const cs = Math.floor(t * 12);
  for (let j = 0; j < 2; j++) {
    const sd = cs * 3.17 + j * 1.91 + 40;
    const P1 = surfPoint(sd, 2.42);
    bolt(ctx, cam, [0, 0, 0], P1, sd, COL.amberHot, COL.white, 1.5, (0.22 + 0.3 * hash1(cs * 1.37 + j * 4.1)) * A);
  }
  // kick discharges
  for (let i = 0; i < KICKS.length; i++) {
    const age = t - KICKS[i];
    if (age < 0 || age > 0.36) continue;
    const u = age / 0.36;
    const k = Math.pow(1 - u, 1.5);
    const n = 3 + (i % 2);
    for (let j = 0; j < n; j++) {
      const sd = i * 17.3 + j * 4.7 + 2.1;
      bolt(ctx, cam, [0, 0, 0], surfPoint(sd, 2.44), sd, COL.amberHot, COL.white, 2.1 + 0.7 * (1 - u), k * A);
    }
    const P1 = surfPoint(i * 17.3 + 2.1, 2.44);
    ring3(ctx, cam, { c: P1, r: 0.12 + 0.62 * easeOutCubic(u), normal: V3.norm(P1), color: COL.amberHot, alpha: 0.8 * (1 - u) * A, width: 1.5, seg: 16 });
    burst3(ctx, cam, P1, { n: 9, radius: 0.8, progress: u, color: COL.amberHot, alpha: 0.9 * k * A, size: 2.0, seed: i * 3.1 + 1, gravity: 0.1 });
  }
  // embers leaving the core
  for (let i = 0; i < 12; i++) {
    const h1 = hash1(i * 3.7 + 1.2), h2 = hash1(i * 7.1 + 3.3), h3 = hash1(i * 5.3 + 8.1);
    const life = (t * (0.7 + 0.6 * h1) + h2) % 1;
    const sr = Math.sqrt(Math.max(0, 1 - h1 * h1 * 0.6));
    const dir = [Math.cos(h3 * TAU) * sr, (h1 - 0.5) * 1.5, Math.sin(h3 * TAU) * sr];
    const rr = 0.6 + life * (2.5 + h2 * 1.2);
    const P = [dir[0] * rr, dir[1] * rr, dir[2] * rr];
    line3(ctx, cam, P, [P[0] - dir[0] * 0.24, P[1] - dir[1] * 0.24, P[2] - dir[2] * 0.24], { color: i % 3 === 0 ? COL.white : COL.amberHot, alpha: (1 - life) * 0.62 * A, width: 1.5, fade: false });
  }

  dust3(ctx, cam, t, { n: 44, spread: [11, 7, 9], center: [0, 0.4, 0], color: COL.green, alpha: 0.32 * A, size: 1.4, drift: 0.5, seed: 3.3 });
  dust3(ctx, cam, t, { n: 22, spread: [8, 5, 7], center: [0, 0.2, 0], color: COL.amberHot, alpha: 0.4 * A, size: 1.6, drift: 0.8, seed: 8.1 });

  label3(ctx, cam, [-2.08, 1.94, 0.35], 'E-FIELD / LIVE', { dx: 16, dy: -8, color: COL.whiteDim, alpha: 0.78 * A, size: 9.8, dotColor: COL.amberHot, tracking: 1.9 });
  label3(ctx, cam, [-1.75, -2.33, 1.6], 'COIL / RETURN', { dx: 12, dy: 16, color: COL.amber, alpha: 0.7 * A, size: 9.2, dotColor: COL.amber, tracking: 1.9 });
}

/* ================================================================== B. AC → DC WAVEFORM */
function sceneWave(ctx, t, A) {
  const kp = kickBoost(t, 0.085);
  const dcMix = easeOutCubic(clamp((t - (T_DC - 0.025)) / 0.17));
  const dcFlash = Math.exp(-Math.pow((t - (T_DC + 0.02)) / 0.09, 2));
  const reveal = easeOutCubic(clamp((t - (T_AC - 0.26)) / 0.48));
  const u = t - T_ACDC;

  let cam = orbitCam({
    target: [0, 0.02, 0], r: 8.35 - 0.5 * smooth(clamp(u / 1.6)), azim: 0.12 * Math.sin(u * 1.5), elev: 0.14 + 0.03 * Math.sin(u * 2.2),
    f: 1080, cx: 1110, cy: 470, roll: -0.05 + 0.035 * Math.sin(t * 2.3), near: 1.0, far: 24,
  });
  cam = shakeCam(cam, t, 0.018 + 0.075 * kp + 0.09 * dcFlash, 19, 31);

  // v3 background: deep stars + dim neural lattice behind the waveform
  starfield(ctx, cam, t, 0.78 * A, 17.7, 52);
  neuralField(ctx, cam, {
    center: [0, 0.15, -3.8], size: [8.8, 3.6, 2.2], layers: [4, 6, 6, 3], t,
    color: COL.blue, accent: COL.amber, alpha: 0.5 * A, nodeR: 2.2, activity: 0.55 + 0.35 * kp + 0.2 * dcMix,
    ry: 0.18 + u * 0.1, rx: 0.07, pulses: 6, connections: 0.58, seed: 9,
  });

  // 3D transform: gentle yaw only, so the terminal posts stay upright like an oscilloscope
  const yaw = 0.34 + 0.07 * Math.sin(u * 1.6);
  const xf = (x, y, z) => rotY([x, y, z], yaw);

  const ampBase = 1.12 + 0.24 * kp;
  const amp = ampBase * (1 - dcMix) * (0.25 + 0.75 * reveal) + 0.05;
  const phase = (t - T_ACDC) * 7.4;
  let nK = 0; for (const kt of KICKS) { if (kt <= t + 0.001 && kt >= T_AC) nK++; }
  const pol = (nK % 2 === 0) ? 1 : -1;
  const colWave = mixHex(COL.amber, COL.blueHot, dcMix);
  const colHot = mixHex(COL.amberHot, COL.white, dcMix * 0.7);

  // zero axis + scale ticks (3D rail)
  const axis = [];
  for (let i = 0; i <= 18; i++) axis.push(xf(lerp(-3.6, 3.6, i / 18), 0, 0));
  poly3(ctx, cam, axis, { color: mixHex(COL.green, COL.blue, dcMix), alpha: 0.34 * A, width: 1.1, fogMin: 0.3 });
  for (let i = 0; i <= 12; i++) {
    const x = lerp(-3.6, 3.6, i / 12);
    line3(ctx, cam, xf(x, -0.1, 0), xf(x, 0.1, 0), { color: COL.amberDim, alpha: 0.55 * A, width: 1.1, fade: false });
  }

  // main waveform ribbon (samples only up to the reveal front)
  const N = 64;
  const mainPts = [];
  const ghostPts = [];
  for (let i = 0; i <= N; i++) {
    const uu = i / N;
    const x = lerp(-3.6, 3.6, uu);
    if (uu > 0.04 + 0.96 * reveal) break;
    const yy = amp * pol * Math.sin(x * 2.35 - phase + 0.4) + amp * 0.17 * Math.sin(x * 5.1 + phase * 0.8);
    mainPts.push(xf(x, yy, 0.28 * Math.sin(x * 0.8 + phase * 0.5)));
    ghostPts.push(xf(x, yy * 0.62, -0.55 + 0.2 * Math.sin(x * 0.7 - phase * 0.4)));
  }
  if (mainPts.length > 2) {
    ribbon3(ctx, cam, ghostPts, 7, { color: COL.blue, alpha: 0.42 * A, fill: true, core: COL.blueHot, coreAlpha: 0.32, fogMin: 0.3 });
    ribbon3(ctx, cam, mainPts, 15, { color: colWave, alpha: 0.92 * A, fill: true, core: colHot, coreAlpha: 0.72, fogMin: 0.3 });
  }
  // travelling charge packets along the wave
  const head = 0.04 + 0.96 * reveal;
  for (let k = 0; k < 7; k++) {
    const uu = ((t * 0.82 + k / 7) % 1) * head;
    if (uu < 0.03) continue;
    const x = lerp(-3.6, 3.6, uu);
    const yy = amp * pol * Math.sin(x * 2.35 - phase + 0.4) + amp * 0.17 * Math.sin(x * 5.1 + phase * 0.8);
    glow3(ctx, cam, xf(x, yy, 0.28 * Math.sin(x * 0.8 + phase * 0.5)), 5.2 + 2.6 * kp, k % 2 === 0 ? COL.amberHot : COL.white, 0.95 * A);
  }

  // terminals: posts + rings
  for (const sx of [-3.6, 3.6]) {
    const tcol = mixHex(COL.amber, COL.blueHot, dcMix);
    line3(ctx, cam, xf(sx, -1.45, 0), xf(sx, 1.45, 0), { color: tcol, alpha: 0.85 * A, width: 2.0, fade: false });
    glow3(ctx, cam, xf(sx, 1.45, 0), 6.5, tcol, 0.9 * A);
    glow3(ctx, cam, xf(sx, -1.45, 0), 6.5, tcol, 0.9 * A);
    const rr = [];
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; rr.push(xf(sx, 1.45 + Math.cos(a) * 0.3, Math.sin(a) * 0.3)); }
    poly3(ctx, cam, rr, { color: tcol, alpha: 0.6 * A, width: 1.3, closed: true, fogMin: 0.4 });
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + t * 0.9;
      line3(ctx, cam, xf(sx, 1.45 + Math.cos(a) * 0.32, Math.sin(a) * 0.32), xf(sx, 1.45 + Math.cos(a) * 0.46, Math.sin(a) * 0.46), { color: tcol, alpha: 0.62 * A, width: 1.1, fade: false });
    }
  }

  // polarity markers: + and − swap side on every kick while AC, collapse into beam for DC
  const pmA = (1 - dcMix) * (0.35 + 0.65 * reveal);
  if (pmA > 0.02) {
    const pp = cam.project(xf(0.6, pol * 1.62, 0));
    const pn = cam.project(xf(0.6, -pol * 1.62, 0));
    if (pp) mono(ctx, '+', pp[0], pp[1], { size: 24, color: COL.amberHot, alpha: 0.9 * pmA * A, align: 'center', weight: 500, tracking: 0 });
    if (pn) mono(ctx, '−', pn[0], pn[1], { size: 24, color: COL.blueHot, alpha: 0.82 * pmA * A, align: 'center', weight: 500, tracking: 0 });
  }

  // DC: twin rails + flat beam pulses
  if (dcMix > 0.01) {
    const railA = dcMix * A;
    for (const yy of [-0.14, 0.14]) {
      const rp = [];
      for (let i = 0; i <= 20; i++) rp.push(xf(lerp(-3.6, 3.6, i / 20), yy, 0));
      poly3(ctx, cam, rp, { color: COL.blue, alpha: 0.62 * railA, width: 1.5, fogMin: 0.3 });
    }
    for (let k = 0; k < 9; k++) {
      const uu = ((t * 1.15 + k / 9) % 1);
      glow3(ctx, cam, xf(lerp(-3.6, 3.6, uu), 0, 0), 4.4, COL.blueHot, 0.9 * railA);
    }
    const su = clamp((t - T_DC) / 0.42);
    if (su < 1) {
      const rr = (0.4 + 3.4 * easeOutCubic(su));
      const rp = []; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; rp.push(xf(Math.cos(a) * rr, Math.sin(a) * rr, 0)); }
      poly3(ctx, cam, rp, { color: COL.blueHot, alpha: 0.7 * (1 - su) * A, width: 2.0, closed: true, fogMin: 0.5 });
    }
    burst3(ctx, cam, xf(0, 0, 0), { n: 26, radius: 2.6, progress: clamp((t - T_DC) / 0.44), color: COL.blueHot, alpha: 0.8 * A, size: 2.2, seed: 5.2, gravity: 0.25 });
  }

  // giant AC / DC kinetic type
  inkPool(ctx, 1245, 836, 400, 168, 0.9);
  const acOut = T_DC - 0.04;
  displayWord(ctx, 'AC', 1230, 856, t, T_AC - 0.02, {
    family: FONT.display, size: 238, weight: 500, tracking: 10, color: COL.amberHot, align: 'center',
    rise: 26, scale: 0.93, stagger: 0.03, dur: 0.26, tOut: acOut, outDur: 0.16,
  });
  displayWord(ctx, 'DC', 1245, 856, t, T_DC - 0.02, {
    family: FONT.display, size: 238, weight: 500, tracking: 10, color: COL.blueHot, align: 'center',
    rise: 26, scale: 0.93, stagger: 0.03, dur: 0.22, tOut: T_BLIND - 0.10, outDur: 0.14,
  });
  // captions
  const capA1 = smooth(clamp((t - T_AC - 0.06) / 0.2)) * (1 - smooth(clamp((t - (T_DC - 0.12)) / 0.12)));
  if (capA1 > 0.01) mono(ctx, 'ALTERNATING CURRENT  /  ± POLARITY FLIP', 1238, 902, { size: 11, color: COL.amber, alpha: 0.86 * capA1, align: 'center', tracking: 2.7, weight: 500 });
  const capA2 = smooth(clamp((t - T_DC - 0.06) / 0.16)) * (1 - smooth(clamp((t - (T_BLIND - 0.14)) / 0.12)));
  if (capA2 > 0.01) mono(ctx, 'DIRECT CURRENT  /  ONE-WAY FLOW', 1245, 902, { size: 11, color: COL.blue, alpha: 0.9 * capA2, align: 'center', tracking: 2.7, weight: 500 });
  // small AC→DC switch arrow between the words (screen space, above the giant type)
  const arA = smooth(clamp((t - (T_AC + 0.24)) / 0.25)) * (1 - smooth(clamp((t - (T_BLIND - 0.16)) / 0.14)));
  if (arA > 0.01) {
    const ax = 1512, ay = 742;
    line(ctx, ax - 34, ay, ax + 30, ay, mixHex(COL.amber, COL.blueHot, dcMix), 0.72 * arA, 1.5);
    line(ctx, ax + 30, ay, ax + 20, ay - 6, mixHex(COL.amber, COL.blueHot, dcMix), 0.72 * arA, 1.5);
    line(ctx, ax + 30, ay, ax + 20, ay + 6, mixHex(COL.amber, COL.blueHot, dcMix), 0.72 * arA, 1.5);
    mono(ctx, dcMix > 0.5 ? 'RECTIFIED' : 'SWITCH', ax - 2, ay - 12, { size: 9.2, color: mixHex(COL.amber, COL.blueHot, dcMix), alpha: 0.78 * arA, align: 'center', tracking: 2.2 });
  }

  dust3(ctx, cam, t, { n: 36, spread: [10, 6, 8], center: [0, 0.1, 0.3], color: COL.amberHot, alpha: 0.34 * A, size: 1.3, drift: 0.6, seed: 5.7 });
}

/* ================================================================== C. EYE / IRIS / BLIND → WHITE → PORTAL */
function sceneEye(ctx, t, A) {
  const u0 = t - 47.72;
  const kp = kickBoost(t, 0.09);
  const close = easeInOutCubic(clamp((t - T_BW) / 0.72));                  // 48.32 "blind" → 49.04 closed
  const burst = easeOutCubic(clamp((t - T_VISION) / 0.12));                // 49.24 → 49.36 open / white
  const sink = easeInCubic(clamp((t - 49.42) / 0.38));                     // 49.42 → 49.80 collapse
  const gs = 1 - 0.55 * sink;
  const bladeK = close * (1 - burst);
  const flick = 1 - 0.26 * bladeK * (0.5 + 0.5 * Math.sin(t * 46));
  const dim = (1 - 0.66 * bladeK) * flick;

  // camera pushes into the eye / portal
  const r = 8.95 - 2.35 * smooth(clamp((t - 47.75) / 1.25)) - 1.55 * smooth(clamp((t - 49.18) / 0.48)) + 0.06 * Math.sin(t * 4.2);
  let cam = orbitCam({
    target: [0, 0, 0], r, azim: -0.36 + 0.30 * Math.sin(u0 * 1.05 + 0.3), elev: 0.10 + 0.07 * Math.sin(u0 * 1.4),
    f: 1300, cx: 1110, cy: 470, roll: 0.045 * Math.sin(t * 1.8 + 0.5), near: 1.0, far: 24,
  });
  cam = shakeCam(cam, t, 0.016 + 0.07 * kp + 0.11 * Math.exp(-Math.pow((t - (T_VISION + 0.04)) / 0.08, 2)), 29, 32);

  starfield(ctx, cam, t, 0.72 * A, 29.3, 56);

  const yaw = 0.40 * Math.sin((t - 47.72) * 0.9 + 0.3) + 0.10 * sink;
  const pitch = 0.24 * Math.sin((t - 47.72) * 1.15);
  const xf = (p) => rotY(rotX(p, pitch), yaw);
  const rot = 0.34 * (t - 47.72) + 2.8 * sink * sink;

  const R_OUT = 2.82 * (1 + 0.16 * burst) * gs;
  const R_DIAL = 3.32 * gs;
  const R_ORB = 3.78 * gs;
  let rIn = lerp(lerp(2.38, 0.10, close), 2.05, burst) * (1 - 0.965 * sink) + 0.02;
  const outerDim = dim * (1 - 0.84 * burst * (1 - sink));

  // soft lens glow behind the instrument
  const pC = cam.project([0, 0, 0]);
  if (pC) {
    const glowA = (0.55 + 0.45 * burst) * (1 - 0.45 * sink);
    softGlow(ctx, pC[0], pC[1], 540, COL.amber, 0.13 * A * glowA * dim + 0.05 * A);
    if (burst > 0.01) softGlow(ctx, pC[0], pC[1], 620, COL.amberHot, 0.15 * burst * (1 - 0.5 * sink) * A);
    // glassy lens fill inside the aperture ring
    const lensR = Math.max(30, R_OUT * cam.f / Math.max(1, cam.depth([0, 0, 0])));
    const lg = ctx.createRadialGradient(pC[0] - lensR * 0.2, pC[1] - lensR * 0.24, lensR * 0.06, pC[0], pC[1], lensR);
    lg.addColorStop(0, rgba(COL.amberHot, (0.16 + 0.20 * burst) * A * outerDim + 0.07 * A));
    lg.addColorStop(0.55, rgba(COL.amber, 0.08 * A * outerDim + 0.03 * A));
    lg.addColorStop(1, rgba(COL.blue, 0.05 * A * outerDim));
    ctx.save(); ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(pC[0], pC[1], lensR, 0, TAU); ctx.fill(); ctx.restore();
  }

  // outer orbit ring (gyroscope) — tilted, moves in 3D
  const nA = rotY(rotZ([0.42, 1, 0.22], 0.3 * Math.sin(t * 0.8)), 0.5 + u0 * 0.5);
  ring3(ctx, cam, { c: [0, 0, 0], r: R_ORB, normal: nA, color: COL.blue, alpha: 0.42 * A * outerDim, width: 1.25, seg: 56, ticks: 28, tickLen: 0.14, spin: t * 0.42, tickColor: COL.blue });
  const nB = rotY(rotX([0.8, 0.55, -0.2], 0.55 + u0 * 0.3), 1.2);
  ring3(ctx, cam, { c: [0, 0, 0], r: R_ORB * 0.92, normal: nB, color: COL.green, alpha: 0.34 * A * outerDim, width: 1.1, seg: 52, spin: -t * 0.55 });

  // dial ring + ticks
  {
    const pts = [], seg = 56;
    for (let i = 0; i < seg; i++) { const a = i / seg * TAU; pts.push(xf([Math.cos(a) * R_DIAL, Math.sin(a) * R_DIAL, 0])); }
    poly3(ctx, cam, pts, { color: COL.green, alpha: 0.62 * A * outerDim, width: 1.45, closed: true, fogMin: 0.28 });
    for (let k = 0; k < 40; k++) {
      const a = k / 40 * TAU + rot * 0.55;
      const r1 = R_DIAL, r2 = R_DIAL + (k % 5 === 0 ? 0.26 : 0.13);
      line3(ctx, cam, xf([Math.cos(a) * r1, Math.sin(a) * r1, 0]), xf([Math.cos(a) * r2, Math.sin(a) * r2, 0]),
        { color: k % 5 === 0 ? COL.amberHot : COL.green, alpha: (k % 5 === 0 ? 0.8 : 0.5) * A * outerDim, width: 1.1, fade: false });
    }
  }

  // iris blades (18-leaf pinwheel) + aperture edge + outer rim
  const bladeCol = mixHex(COL.amberHot, COL.white, clamp(0.25 + 0.75 * burst));
  const bladeA = (1 - 0.32 * bladeK) * (0.72 + 0.28 * (1 - sink));
  {
    const twist = 0.82 + 0.16 * Math.sin(t * 1.2);
    for (let k = 0; k < 18; k++) {
      const a = k / 18 * TAU + rot;
      const P0 = xf([Math.cos(a) * R_OUT, Math.sin(a) * R_OUT, 0]);
      const P1 = xf([Math.cos(a + twist) * rIn, Math.sin(a + twist) * rIn, 0]);
      line3(ctx, cam, P0, P1, { color: COL.amber, alpha: 0.2 * A * bladeA, width: 6.0, fade: false });
      line3(ctx, cam, P0, P1, { color: bladeCol, alpha: 0.86 * A * bladeA, width: 1.75, fade: false });
      // short outer lip on each blade for a mechanical read
      const a2 = a + 0.15;
      line3(ctx, cam, P0, xf([Math.cos(a2) * (R_OUT - 0.24), Math.sin(a2) * (R_OUT - 0.24), 0]), { color: COL.blue, alpha: 0.42 * A * outerDim, width: 1.0, fade: false });
    }
    // aperture boundary
    const ap = [];
    for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; ap.push(xf([Math.cos(a) * rIn, Math.sin(a) * rIn, 0])); }
    poly3(ctx, cam, ap, { color: bladeCol, alpha: 0.9 * A * bladeA, width: 2.3, closed: true, fogMin: 0.3 });
    const rim = [];
    for (let i = 0; i < 56; i++) { const a = i / 56 * TAU + rot * 0.4; rim.push(xf([Math.cos(a) * R_OUT, Math.sin(a) * R_OUT, 0])); }
    poly3(ctx, cam, rim, { color: COL.amber, alpha: 0.5 * A * outerDim, width: 1.1, closed: true, fogMin: 0.3 });
  }

  // pupil core
  glow3(ctx, cam, [0, 0, 0], 14 + 2 * kp, COL.amberHot, (0.75 * dim + 0.25 * burst) * A);

  // "blind": shut seam + flicker; closed aperture = a bright vertical slit
  if (bladeK > 0.05) {
    const seamA = bladeK * A;
    const ext = 1.05 * gs + 0.35 * burst;
    line3(ctx, cam, xf([0, -ext, 0]), xf([0, ext, 0]), { color: COL.white, alpha: 0.92 * seamA, width: 2.6, fade: false });
    line3(ctx, cam, xf([-ext * 1.5, 0, 0]), xf([ext * 1.5, 0, 0]), { color: COL.white, alpha: 0.55 * seamA, width: 1.6, fade: false });
    if (pC) {
      softGlow(ctx, pC[0], pC[1], 260 * gs, COL.amberHot, 0.32 * seamA);
      softGlow(ctx, pC[0], pC[1], 90, COL.white, 0.4 * seamA);
    }
  }

  // "vision": overload — white rays, big local bloom, shock ring, burst
  if (burst > 0.01) {
    const wb = burst * (1 - clamp(sink * 1.08));
    if (wb > 0.01) {
      if (pC) {
        softGlow(ctx, pC[0], pC[1], 640 * (0.6 + 0.4 * gs), COL.amberHot, 0.20 * wb * A);
        softGlow(ctx, pC[0], pC[1], 330 * (0.55 + 0.45 * gs), COL.white, 0.42 * wb * A);
        ctx.save();
        ctx.fillStyle = rgba(COL.white, Math.min(1, 0.92 * wb * A));
        ctx.beginPath(); ctx.arc(pC[0], pC[1], 8 + 30 * burst * (1 - 0.72 * sink), 0, TAU); ctx.fill();
        ctx.restore();
      }
      for (let i = 0; i < 22; i++) {
        const a = i / 22 * TAU + 0.12 * Math.sin(t * 2.3 + i);
        const r0 = (0.55 + 0.25 * hash1(i * 2.1 + 0.6)) * gs;
        const r1 = (3.0 + 1.7 * hash1(i * 4.7 + 1.3)) * (0.72 + 0.42 * burst) * gs;
        line3(ctx, cam, xf([Math.cos(a) * r0, Math.sin(a) * r0, 0]), xf([Math.cos(a) * r1, Math.sin(a) * r1, 0]),
          { color: i % 3 === 0 ? COL.white : COL.amberHot, alpha: 0.72 * wb * A, width: i % 4 === 0 ? 2.2 : 1.3, fade: false });
      }
    }
    const su = clamp((t - T_VISION) / 0.58);
    if (su < 1) {
      ring3(ctx, cam, {
        c: [0, 0, 0], r: (0.7 + 4.6 * easeOutCubic(su)) * gs, normal: rotY([0, 0, 1], yaw),
        color: COL.white, alpha: 0.82 * (1 - su) * A, width: 2.6, seg: 56,
      });
      burst3(ctx, cam, [0, 0, 0], { n: 46, radius: 5.2, progress: clamp((t - T_VISION) / 0.62), color: COL.amberHot, alpha: 0.82 * A, size: 2.3, seed: 31.4, gravity: 0.3 });
    }
  }
}

/* ================================================================== D. VERTIGO — CORKSCREW TUNNEL */
// v4 — small spinning wire cube (YOU) for the vortex
function spinCube(ctx, cam, c, half, rx, ry, col, alpha, width) {
  const V = [];
  for (let i = 0; i < 8; i++) {
    let p = [(i & 1 ? 1 : -1) * half, (i & 2 ? 1 : -1) * half, (i & 4 ? 1 : -1) * half];
    p = rotY(rotX(p, rx), ry);
    V.push([c[0] + p[0], c[1] + p[1], c[2] + p[2]]);
  }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const [i, j] of E) line3(ctx, cam, V[i], V[j], { color: col, alpha, width, fade: false });
}
function sceneTunnel(ctx, t, A) {
  // v6 P8-dizzy — the DEEP WHIRLPOOL, enlarged to near full-screen and with more drive.
  // Clean, centred, symmetric elliptical funnel (same centre & outer scale as the union corridor):
  // 9 complete closed rings + 2 diamond gates (R 4.30 → 0.30, z +0.8 → −9.65, 11 layers)
  // + 3 continuous spiral ribbons with ghost trails → golden core (turns blue-white at the handoff).
  // Camera: stronger push (r ≈ 10.95 → 8), wider orbit + roll (≈ ±0.29 rad), faster spiral and
  // more breathing. ME + YOU orbit the outer rim (always visible, closing in gently).
  const kp = kickBoost(t, 0.085);
  const u = Math.max(0, t - 49.7);
  const zoom = smooth(clamp(u / 1.82));
  const endEase = 1 - smooth(clamp((t - 51.10) / 0.42));
  const sway = Math.sin(u * 0.95 + 0.2) * endEase;
  const camX = 0.98 * sway;
  const camY = 1.02 + 0.26 * zoom + 0.14 * Math.sin(u * 1.25 + 0.4);
  const camZ = 10.95 - 2.95 * zoom;
  const tx = 0.40 * Math.sin(u * 0.95 + 0.5) * endEase;
  const env = smooth(clamp(u / 0.32)) * (1 - smooth(clamp((t - 51.12) / 0.38)));
  const roll = env * (0.29 * Math.sin(u * 3.8 + 0.5) + 0.075 * Math.sin(u * 6.6));
  let cam = makeCamera({
    pos: [camX, camY, camZ], target: [tx, 0.02 * Math.sin(u * 1.1), 0],
    f: 1000 + 65 * zoom, cx: 1040, cy: 500, roll, near: 0.8, far: 40,
  });
  cam = shakeCam(cam, t, 0.008 + 0.028 * kp, 37, 31);

  // elliptical funnel space: x-radius R(z), vertical radius 0.69·R(z)
  const VS = 0.69;
  const handK = smooth(clamp((t - 51.38) / 0.20));           // last 0.2 s: 5% contraction to meet the corridor
  const rScale = (1 - 0.05 * handK) * (1 + 0.028 * Math.sin(u * 3.0) * (1 - 0.7 * handK));
  const profR = (z) => (0.30 + 4.15 * Math.pow(clamp((z + 9.65) / 10.45), 1.5)) * rScale;
  const ep = (a, R, z, phi) => {
    const x = Math.cos(a) * R, y0 = Math.sin(a) * R * VS;
    if (phi) { const c = Math.cos(phi), s = Math.sin(phi); return [x * c - y0 * s, x * s + y0 * c, z]; }
    return [x, y0, z];
  };
  const epl = (R, z, n, phi) => {
    const o = [];
    for (let i = 0; i < n; i++) o.push(ep((i / n) * TAU, R, z, phi || 0));
    return o;
  };

  // background: deep stars + dim neural constellation far behind the funnel
  starfield(ctx, cam, t, 0.56 * A, 37.7, 54);
  neuralField(ctx, cam, {
    center: [0, 0.4, -17], size: [20, 9, 2.6], layers: [4, 6, 6, 3], t,
    color: mixHex(COL.amber, COL.green, 0.45), accent: COL.amberHot, alpha: 0.34 * A, nodeR: 1.5,
    activity: 0.55 + 0.35 * kp, ry: 0.32 + u * 0.09, rx: 0.05, pulses: 5, connections: 0.5, seed: 31,
  });

  // ---- core at the throat: gold → blue-white towards the handoff ----
  const goldOut = smooth(clamp((t - 51.42) / 0.15));
  const cHot = mixHex(COL.amberHot, COL.blueHot, goldOut);
  const cEdge = mixHex(COL.amber, COL.blue, goldOut);
  const coreP = cam.project([0, 0, -9.9]);
  if (coreP) {
    softGlow(ctx, coreP[0], coreP[1], 250 + 36 * kp, cEdge, 0.22 * A);
    softGlow(ctx, coreP[0], coreP[1], 132 + 28 * kp, cHot, 0.36 * A);
    softGlow(ctx, coreP[0], coreP[1], 58, COL.white, 0.36 * A);
  }
  glow3(ctx, cam, [0, 0, -9.9], 20 + 7 * kp, cHot, 0.96 * A);

  // ---- funnel rings: [z, kind, color, ticks, alpha, width] ----
  const RINGS = [
    [0.80, 'ring', COL.amberHot, 64, 0.90, 2.5],
    [-0.35, 'ring', COL.blue, 0, 0.58, 1.6],
    [-1.50, 'gate', COL.blueHot, 0, 0.74, 2.1],
    [-2.55, 'ring', COL.amber, 40, 0.84, 2.0],
    [-3.60, 'ring', COL.amberHot, 0, 0.68, 1.7],
    [-4.65, 'ring', COL.blue, 24, 0.64, 1.6],
    [-5.70, 'gate', COL.amberHot, 0, 0.78, 1.9],
    [-6.75, 'ring', COL.green, 16, 0.66, 1.5],
    [-7.80, 'ring', COL.amber, 0, 0.68, 1.5],
    [-8.85, 'ring', COL.blueHot, 0, 0.72, 1.4],
    [-9.65, 'ring', COL.white, 0, 0.84, 1.4],
  ];

  // ---- 3 continuous spiral ribbons + ghost trails (2.2 turns, mouth → throat) ----
  const spinR = 1.20 * u;
  const sPts = (phase, turns, rs, z0, z1) => {
    const pts = [];
    for (let i = 0; i <= 120; i++) {
      const q = i / 120;
      const z = lerp(z0, z1, q);
      const a = phase + spinR + turns * TAU * q;
      const rad = profR(z) * rs * (1 + 0.020 * Math.sin(u * 3.0 + q * 5.0));
      pts.push(ep(a, rad, z, 0));
    }
    return pts;
  };
  for (const [phase, col, core, width, al, rs, ghost] of [
    [0.0, COL.amber, COL.amberHot, 11.5, 0.84, 1.035, -0.34],
    [PI * 0.96, COL.blue, COL.blueHot, 8.0, 0.80, 0.965, 0.32],
    [2.35, COL.amberHot, COL.white, 5.5, 0.56, 1.075, -0.22],
  ]) {
    const pts = sPts(phase, 2.2, rs, 0.86, -9.55);
    const gpts = sPts(phase + ghost, 2.2, rs, 0.86, -9.55);
    ribbon3(ctx, cam, gpts, width * 1.75, { color: col, alpha: 0.17 * A * al, fill: true, core, coreAlpha: 0.18, fogMin: 0.22 });
    ribbon3(ctx, cam, pts, width, { color: col, alpha: A * al * (0.92 + 0.12 * kp), fill: true, core, coreAlpha: 0.70, fogMin: 0.22 });
  }

  // ---- 9 complete rings + 2 diamond gates (closed loops, same centre & axis) ----
  for (let k = 0; k < RINGS.length; k++) {
    const [z, kind, col, ticks, al, width] = RINGS[k];
    const R = profR(z) * (1 + 0.024 * Math.sin(u * 3.1 + k * 0.8));
    const a = al * A * (0.95 + 0.10 * kp);
    const phi = 0.05 * Math.sin(u * 1.1 + k * 0.7);
    const spin = 0.85 * t + k * 0.6;
    if (kind === 'gate') {
      const a0 = 1.15 * t + k * 0.6;
      const corners = [];
      for (let i = 0; i < 4; i++) corners.push(ep(a0 + i * PI / 2, R * 1.06, z, phi));
      glowPoly3(ctx, cam, corners, { color: col, alpha: a, width: width + 0.35, under: 0.24, closed: true, fogMin: 0.24 });
      for (let i = 0; i < 4; i++) {
        const P0 = corners[i];
        line3(ctx, cam, P0, [P0[0] * 0.40, P0[1] * 0.40, z], { color: col, alpha: a * 0.42, width: 1.0, fade: false });
      }
    } else {
      glowPoly3(ctx, cam, epl(R, z, 116, phi), { color: col, alpha: a, width, under: 0.24, closed: true, fogMin: 0.22 });
      if (k <= 1) glowPoly3(ctx, cam, epl(R * 0.955, z, 104, phi), { color: COL.white, alpha: 0.22 * A, width: 1.0, under: 0.2, closed: true, fogMin: 0.22 });
      if (ticks) {
        for (let j = 0; j < ticks; j++) {
          const ang = (j / ticks) * TAU + spin;
          const major = j % 8 === 0;
          const p0 = ep(ang, R * (major ? 0.915 : 0.945), z, phi);
          const p1 = ep(ang, R, z, phi);
          line3(ctx, cam, p0, p1, { color: col, alpha: (major ? 0.78 : 0.44) * a, width: major ? 1.6 : 1.0, fade: false });
        }
      }
    }
  }

  // ---- beads riding the spiral ribbons (slowly sliding down into the funnel) ----
  for (let i = 0; i < 3; i++) {
    const q0 = clamp(0.20 + i * 0.22 + 0.060 * u, 0, 1);
    const ph = i === 1 ? PI * 0.96 : (i === 2 ? 2.35 : 0);
    const rs = i === 1 ? 0.965 : 1.035;
    const zq = (qq) => lerp(0.86, -9.55, qq);
    const pa = (qq) => ph + spinR + 2.2 * TAU * qq;
    const pr = (qq) => profR(zq(qq)) * rs * (1 + 0.020 * Math.sin(u * 3.0 + qq * 5.0));
    const p = ep(pa(q0), pr(q0), zq(q0), 0);
    const trail = [];
    for (let s = 0; s < 9; s++) { const qq = Math.max(0, q0 - s * 0.014); trail.push(ep(pa(qq), pr(qq), zq(qq), 0)); }
    glowPoly3(ctx, cam, trail, { color: i === 1 ? COL.blueHot : COL.white, alpha: 0.5 * A, width: 2.7, under: 0.26, fogMin: 0.3 });
    glow3(ctx, cam, p, 5.6 + 2.0 * kp, i === 1 ? COL.blueHot : COL.amberHot, 0.9 * A);
  }

  // ---- beads on rings with short attached arc trails (same ellipse, behind the bead) ----
  for (const [z, dir, col, off] of [[-2.55, 1, COL.white, 0.8], [-4.65, -1, COL.blueHot, 2.4], [-6.75, 1, COL.greenHot, 4.1]]) {
    const R = profR(z);
    const a0 = dir * (0.95 * t) + off;
    const phi = 0.05 * Math.sin(u * 1.1 + 0.7 * (z + 6));
    const trail = [];
    for (let s = 0; s < 10; s++) trail.push(ep(a0 - dir * (0.07 + s * 0.045), R, z, phi));
    glowPoly3(ctx, cam, trail, { color: col, alpha: 0.46 * A, width: 2.5, under: 0.26, fogMin: 0.3 });
    glow3(ctx, cam, ep(a0, R, z, phi), 4.8 + 1.8 * kp, col, 0.88 * A);
  }

  // ---- small ME + YOU orbiting the outer rim (always visible, orbit more pronounced, gently closing in) ----
  {
    const myA = 1 - smooth(clamp((t - 51.50) / 0.16));   // ME/YOU clear before 51.66 (no ghost at 51.65)
    const aM = 2.35 + 0.62 * u;
    const rr = lerp(4.68, 4.06, smooth(clamp(u / 1.85)));
    const zr = 0.55;
    const pM = ep(aM, rr, zr, 0);
    const pY = ep(aM + PI * 0.93, rr, zr, 0);
    for (const [a0, col, sgn] of [[aM, COL.greenHot, 1], [aM + PI * 0.93, COL.blueHot, -1]]) {
      const tr = [];
      for (let s = 0; s < 11; s++) tr.push(ep(a0 - sgn * (0.05 + s * 0.040), rr, zr, 0));
      glowPoly3(ctx, cam, tr, { color: col, alpha: 0.42 * A * myA, width: 2.5, under: 0.26, fogMin: 0.3 });
    }
    glow3(ctx, cam, pM, 11 + 2 * kp, COL.greenHot, 0.9 * A * myA);
    sphere3(ctx, cam, pM, 0.38, { color: COL.greenHot, alpha: 0.94 * A * myA, width: 1.5, lat: 6, lon: 10, seg: 28, ry: t * 1.35, rx: 0.36 * Math.sin(t * 0.9), halo: 1.0, haloColor: COL.green, highlight: 0.7 });
    glow3(ctx, cam, pY, 10 + 2 * kp, COL.blueHot, 0.9 * A * myA);
    spinCube(ctx, cam, pY, 0.30, 0.5 + t * 1.2, t * 0.9, COL.blueHot, 0.94 * A * myA, 1.6);
    const qm = cam.project(pM), qy = cam.project(pY);
    if (qm) mono(ctx, 'ME', qm[0] - 10, qm[1] - 62, { size: 10.2, color: COL.greenHot, alpha: 0.92 * A * myA, weight: 500, tracking: 2.4 });
    if (qy) mono(ctx, 'YOU', qy[0] + 28, qy[1] + 48, { size: 10.2, color: COL.blueHot, alpha: 0.92 * A, weight: 500, tracking: 2.4 });
  }

  // ---- kicks: brightness pulse + a complete ring breathing out of the mouth ----
  for (let i = 0; i < KICKS.length; i++) {
    const age = t - KICKS[i];
    if (age < 0 || age > 0.52) continue;
    const q = age / 0.52;
    glowPoly3(ctx, cam, epl(profR(0.8) * (1.0 + 0.10 * easeOutCubic(q)), 0.8, 108, 0), { color: i % 2 === 0 ? COL.amberHot : COL.white, alpha: 0.34 * (1 - q) * A, width: 2.0, under: 0.24, closed: true, fogMin: 0.24 });
  }

  dust3(ctx, cam, t, { n: 36, spread: [15, 11, 10], center: [0, 0.3, -2], color: COL.amberHot, alpha: 0.26 * A, size: 1.4, drift: 0.35, seed: 12.3 });
  dust3(ctx, cam, t, { n: 20, spread: [14, 10, 9], center: [0, 0.3, -3], color: COL.blue, alpha: 0.24 * A, size: 1.35, drift: 0.3, seed: 19.7 });

  return roll;
}

/* ================================================================== MAIN */
export function drawCurrent(ctx, t) {
  ctx.save();
  base(ctx, t, { grid: 0.42, warm: 0.2 + 0.12 * clamp(pulseAt(t, 0.1, ['kick'], 0.9)) });

  const plA = 1 - smooth(clamp((t - 46.10) / 0.30));
  const wvA = smooth(clamp((t - 46.02) / 0.24)) * (1 - smooth(clamp((t - 47.66) / 0.22)));
  const eyA = smooth(clamp((t - 47.66) / 0.22)) * (1 - smooth(clamp((t - 49.52) / 0.30)));
  const tuA = smooth(clamp((t - 49.30) / 0.42));
  // v6 handoff: dizzy fades 51.50 → 51.82; the union corridor fades in 51.52 → 51.76 underneath it.
  const dizA = 1 - smooth(clamp((t - 51.50) / 0.30));
  const corA = smooth(clamp((t - 51.53) / 0.23));

  let roll = 0;
  if (tuA > 0.002) roll = sceneTunnel(ctx, t, tuA * dizA);
  if (plA > 0.002) scenePlasma(ctx, t, plA);
  if (wvA > 0.002) sceneWave(ctx, t, wvA);
  if (eyA > 0.002) sceneEye(ctx, t, eyA);
  if (t < 44.96) portalIn(ctx, t);
  // corridor starts appearing under the funnel at 51.52 (drawn again by union.js from 51.58 on)
  if (t > 51.52) corridorScene(ctx, t, corA);

  // ---- soft dark scrim on the lyric / HUD-left column (the funnel is near full-screen now) ----
  if (tuA > 0.002) {
    ctx.save();
    const g = ctx.createLinearGradient(0, 0, 880, 0);
    g.addColorStop(0, rgba('#030807', 0.72 * tuA * dizA));
    g.addColorStop(0.55, rgba('#030807', 0.60 * tuA * dizA));
    g.addColorStop(0.85, rgba('#030807', 0.22 * tuA * dizA));
    g.addColorStop(1, rgba('#030807', 0));
    ctx.fillStyle = g; ctx.fillRect(0, 250, 880, 220);
    ctx.restore();
  }

  // ---- overline: one segment at a time; C.04 overlaps U.01 across 51.54–51.74 ----
  const ov = (s, e) => smooth(clamp((t - (s - 0.02)) / 0.11)) * (1 - clamp((t - (e - 0.10)) / 0.08));
  overline(ctx, 'C.01', 'CURRENT / PLASMA COIL', ov(44.37, T_ACDC), COL.amber, 'ACT 03 / CURRENT');
  overline(ctx, 'C.02', 'CURRENT / AC — DC', ov(T_ACDC, T_BLIND), COL.amber, 'ACT 03 / CURRENT');
  overline(ctx, 'C.03', 'VISION / SHUTTER', ov(T_BLIND, T_D1), COL.amberHot, 'ACT 03 / CURRENT');
  const c04 = smooth(clamp((t - (T_D1 - 0.02)) / 0.11)) * (1 - smooth(clamp((t - 51.55) / 0.05)));
  if (c04 > 0.01) overline(ctx, 'C.04', 'VERTIGO / VORTEX', c04, COL.amber, 'ACT 03 / CURRENT');
  const u01 = smooth(clamp((t - 51.567) / 0.08));
  if (u01 > 0.01) overline(ctx, 'U.01', 'TRAVEL / TIME CORRIDOR', u01, COL.blue, 'ACT 04 / UNION');

  // ---- soft ink backing behind the lyric column ----
  lyricBacking(ctx, 0.86, 236, 582, 930);

  // ---- lyrics (word-level, exact cues) ----
  drawLyric(ctx, t, 'L17', { out: 46.10, outDur: 0.16, keywordColors: { 'Switch my current': COL.white, 'current': COL.amberHot } });
  drawLyric(ctx, t, 'L18', { out: 47.82, outDur: 0.06, keywordColors: { To: COL.white, AC: COL.amberHot, DC: COL.blueHot } });
  drawLyric(ctx, t, 'L19', { out: 49.77, outDur: 0.06, keywordColors: { 'And then blind my vision': COL.white, blind: COL.amberHot, vision: COL.amberHot } });
  // "So dizzy so dizzy" keeps its last keyword through 51.52, then tails off 51.52 → 51.82 (held by union.js)
  drawLyric(ctx, t, 'L20', { out: 51.55, outDur: 0.045, keywordColors: { 'So dizzy (1)': COL.white, 'dizzy (1)': COL.amberHot, 'So dizzy (2)': COL.white, 'dizzy (2)': COL.amberHot } });
  drawAffectMonitor(ctx, t);

  // ---- small stage readout, bottom-right above the HUD (fades as the union readout takes over) ----
  const rdOut = 1 - smooth(clamp((t - 51.48) / 0.10));
  let rd = '';
  if (t < T_ACDC) rd = 'DISCHARGE / LIVE';
  else if (t < T_BLIND) rd = t < T_DC ? 'WAVEFORM / AC' : 'WAVEFORM / DC';
  else if (t < T_D1) rd = t < T_VISION ? (t > T_BW + 0.62 ? 'APERTURE / CLOSED' : 'APERTURE / CLOSING') : 'APERTURE / OVERLOAD';
  else rd = 'ROLL ' + (roll >= 0 ? '+' : '−') + Math.abs(roll).toFixed(2) + ' RAD';
  mono(ctx, rd, 1774, 934, { size: 10, color: COL.amberHot, alpha: 0.62 * rdOut, align: 'right', tracking: 2.2, weight: 500 });
  mono(ctx, 'NODE 03 / CURRENT', 1774, 912, { size: 9.2, color: COL.whiteDim, alpha: 0.38 * rdOut, align: 'right', tracking: 2.0 });

  ctx.restore();
}

// v6 handoff tail — called by union.js for 51.58 ≤ t < 51.84 so the dizzy funnel, ME/YOU, the
// C.04 overline, the SYNTHETIC AFFECT monitor and the "So dizzy" tail keep fading on top of the
// incoming time corridor (both are visible around 51.58 → no blank frame, no hard cut).
export function drawDizzyTail(ctx, t, A) {
  if (A <= 0.005) return;
  ctx.save();
  // 1) the same funnel / ME / YOU / core (camera & colours are at their handoff state)
  sceneTunnel(ctx, t, A);
  // 2) the same soft scrim on the lyric / HUD-left column
  {
    const g = ctx.createLinearGradient(0, 0, 880, 0);
    g.addColorStop(0, rgba('#030807', 0.72 * A));
    g.addColorStop(0.55, rgba('#030807', 0.60 * A));
    g.addColorStop(0.85, rgba('#030807', 0.22 * A));
    g.addColorStop(1, rgba('#030807', 0));
    ctx.fillStyle = g; ctx.fillRect(0, 250, 880, 220);
  }
  // 3) VERTIGO / VORTEX overline fades 51.54 → 51.72 (overlapping U.01, drawn by union.js)
  const c04 = 1 - smooth(clamp((t - 51.55) / 0.05));
  if (c04 > 0.01) overline(ctx, 'C.04', 'VERTIGO / VORTEX', c04, COL.amber, 'ACT 03 / CURRENT');
  // 4) lyric backing + "So dizzy so dizzy" tail (51.52 → 51.82)
  lyricBacking(ctx, 0.86 * A, 236, 582, 930);
  drawLyric(ctx, t, 'L20', { out: 51.55, outDur: 0.045, keywordColors: { 'So dizzy (1)': COL.white, 'dizzy (1)': COL.amberHot, 'So dizzy (2)': COL.white, 'dizzy (2)': COL.amberHot } });
  // 5) SYNTHETIC AFFECT / SPIKE monitor (its own fade runs 51.54 → 51.75)
  drawAffectMonitor(ctx, t);
  ctx.restore();
}

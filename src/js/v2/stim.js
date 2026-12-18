// v3 — STATE 08 · STIMULATION / SATISFACTION (60.000–74.120 s)
// "If I can give you all the STIMULATIONS / Then I can be your only SATISFACTION /
//  If I can make you happy, I will run the EXECUTION / Though we are trapped in this
//  strange strange SIMULATION."
//
// Story: the AI's reward loop. It opens frame-for-frame on union's armed tableau
// (golden core + wire shell + Saturn ring + blue ring + prompt + "If I can"), dives
// through the core, and re-emerges inside ME's reward chamber: ME (green) and YOU
// (blue crystal) on either side of a golden reward core, a policy network running
// between them, stimulations spiralling ME → core → YOU. The Saturn ring becomes the
// SATISFACTION gauge and fills to 100%. "make you happy" grows a glowing smile on YOU.
// EXECUTION turns the chamber red: a blade scythes the ring of OTHER CANDIDATES to
// zero and a red slash cuts the old world behind the pair. "trapped" closes the
// network into a glowing cage; "strange strange" adds nested armillary shells;
// SIMULATION pulls back to the snow-globe world inside a larger machine and opens into
// a scan bloom for forms (74.12).
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, rgba, hash1, mixHex,
  easeInCubic, easeOutCubic, easeInOutCubic, easeOutExpo,
  line, dot, mono, FONT, measureText, setFont, setTracking,
  displayWord, displayWordWidth, fitSize,
} from '../lib.js';
import {
  orbitCam, shakeCam, V3, rotX, rotY, rotZ,
  line3, poly3, glowPoly3, glow3, sphere3, ring3, grid3,
  ribbon3, dust3, burst3, plane3, cube3,
} from './engine3d.js';
import { base, overline, drawLyric, lyricBacking, softGlow, RED } from '../after/common.js';
import { pulseAt, energyAt, ACCENTS_SORTED, lineOf } from '../after/cues.js';
import { neuralField } from './neural.js';

/* ================================================================== timing */
const T0 = 60.0;
const T_END = 74.12;
const T_DIVE = 60.34;        // camera lets go of the armed tableau and falls into the core
const T_CHAMBER = 61.015;    // reward chamber fades up under the passage bloom
const T_STIM = lineOf('L28').words[0].start;              // 61.86  STIMULATIONS
const T_THEN = lineOf('L29').words[0].start;              // 63.05  Then I can
const T_ONLY = lineOf('L30').words[0].start;              // 63.76  Then I can be your only
const T_ONLYW = lineOf('L30').words[5].start;             // 64.72  only
const T_SAT = lineOf('L31').words[0].start;               // 65.78  SATISFACTION
const T_HAPPY = lineOf('L32').words[0].start;             // 66.42  If I can make you happy
const T_HAPPYW = lineOf('L32').words[5].start;            // 68.15  happy
const T_RUN = lineOf('L33').words[0].start;               // 68.68  I will run the
const T_EXE = lineOf('L34').words[0].start;               // 69.65  EXECUTION
const T_EXE2 = 70.003;                                    // second strike kick
const T_TRAP = lineOf('L35').words[0].start;              // 70.42  Though we are trapped
const T_TRAPW = lineOf('L35').words[3].start;             // 71.38  trapped
const T_STRANGE = lineOf('L36').words[0].start;           // 71.94  In this strange strange
const T_SIM = lineOf('L37').words[0].start;               // 73.18  SIMULATION

const KICKS = ACCENTS_SORTED.filter(a => a.k === 'kick' && a.t >= 61.80 && a.t <= 70.10).map(a => a.t);
const FINAL_RING_A = [0.10, 0.94, 0.32];                  // union's Saturn ring normal
const FINAL_RING_B = [0.55, 0.78, 0.30];                  // union's tilted blue ring normal

// stage anchors (world). ME sits screen-left, YOU screen-right (camera lives on -Z).
const ME_X = -1.65, YOU_X = 1.65, BODY_Y = 0.15;
const G_C = [0, 0.08, 0];                                 // gauge / Saturn ring centre
const G_R = 2.50;
const G_N = [0.12, 0.85, 0.50];                           // tilted so it opens like a dial without leaving the stage box
const G_START = 1.25 * PI;                                // 0% low on the right, filling clockwise: right → top → left → bottom
const ORBIT_N = [0.14, 0.86, 0.49];
const ORBIT_R = 3.35;
// yellow-gold accents for the reward loop (gauge fill, target lock, bursts). Kept deliberately
// yellower than COL.amberHot so that nothing before EXECUTION can read as orange-red; RED.*
// only ever enters at 69.65+.
const GOLD = '#FFE4A8';
const GOLDHOT = '#FFF3D6';

/* ================================================================== small math helpers */
const frac = (x) => x - Math.floor(x);
const wv = (t, a, b, fi = 0.14, fo = 0.14) => smooth(clamp((t - a) / fi)) * (1 - smooth(clamp((t - (b - fo)) / fo)));

function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (i < n - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  const u = easeInOutCubic(clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0])));
  return lerp(a[1], b[1], u);
}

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

function inkPool(ctx, x, y, rx, ry, a = 0.85) {
  if (a <= 0.002) return;
  ctx.save();
  ctx.translate(x, y); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
  g.addColorStop(0, rgba(COL.ink, a)); g.addColorStop(0.55, rgba(COL.ink, a * 0.72)); g.addColorStop(1, rgba(COL.ink, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
  ctx.restore();
}

// small mono tag with an ink shadow (+ optional soft ink bed so it stays readable over the mesh)
function tag(ctx, str, x, y, o = {}) {
  const { color = COL.white, alpha = 0.86, size = 10.5, weight = 500, tracking = 2.0, align = 'center', bed = 0 } = o;
  if (alpha <= 0.004) return;
  if (bed > 0) {
    const w = measureText(ctx, str, { family: FONT.mono, size, weight, tracking }).width;
    const dx = align === 'left' ? w * 0.5 : align === 'right' ? -w * 0.5 : 0;
    softGlow(ctx, x + dx, y - 4, w * 0.5 + 38, COL.ink, 0.7 * alpha * bed);
  }
  mono(ctx, str, x + 1, y + 1.5, { size, weight, tracking, align, color: COL.ink, alpha: alpha * 0.85 });
  mono(ctx, str, x, y, { size, weight, tracking, align, color, alpha });
}

// lit 3D orb (solid glowing sphere, copied from union so the 60.0 tableau is identical)
function glowOrb(ctx, cam, c, r, o = {}) {
  const p = cam.project(c); if (!p) return null;
  const rr = r * cam.f / p[2];
  const a = o.alpha ?? 1;
  if (a <= 0.002) return p;
  const g = ctx.createRadialGradient(p[0] - rr * 0.26, p[1] - rr * 0.30, rr * 0.04, p[0], p[1], rr * 1.16);
  g.addColorStop(0, rgba('#FFFFFF', 0.98 * a));
  g.addColorStop(0.28, rgba(o.hot || COL.amberHot, 0.96 * a));
  g.addColorStop(0.62, rgba(o.mid || COL.amber, 0.72 * a));
  g.addColorStop(0.9, rgba(o.edge || COL.amberDim, 0.2 * a));
  g.addColorStop(1, rgba(o.edge || COL.amberDim, 0));
  ctx.save();
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], rr * 1.16, 0, TAU); ctx.fill();
  ctx.strokeStyle = rgba(o.rim || COL.white, 0.5 * a); ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, TAU); ctx.stroke();
  ctx.restore();
  return p;
}

// rotated wire box (ME/YOU / candidates); optional translucent faces
function box3(ctx, cam, c, half, rx, ry, rz, o = {}) {
  const { color = COL.blue, alpha = 0.9, width = 1.5, fogMin = 0.2, fill = null, fillAlpha = 0.08 } = o;
  const V = [];
  for (let i = 0; i < 8; i++) {
    let p = [(i & 1 ? 1 : -1) * half, (i & 2 ? 1 : -1) * half, (i & 4 ? 1 : -1) * half];
    p = rotZ(rotY(rotX(p, rx), ry), rz);
    V.push([c[0] + p[0], c[1] + p[1], c[2] + p[2]]);
  }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  if (fill) {
    const faces = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
    for (const f of faces) {
      const pts = f.map(i => cam.project(V[i]));
      if (pts.every(Boolean)) {
        ctx.save(); ctx.fillStyle = rgba(fill, fillAlpha); ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]); for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]);
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
  }
  for (const [a, b] of E) line3(ctx, cam, V[a], V[b], { color, alpha, width, fogMin });
  return V;
}

// octahedral crystal shell around YOU
function octa3(ctx, cam, c, r, o = {}) {
  const { color = COL.blueHot, alpha = 0.5, width = 1.2, spin = 0, tilt = 0 } = o;
  const base = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const V = base.map(p => { const q = rotX(rotY(p, spin), tilt); return [c[0] + q[0] * r, c[1] + q[1] * r, c[2] + q[2] * r]; });
  const E = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]];
  for (const [a, b] of E) line3(ctx, cam, V[a], V[b], { color, alpha, width, fogMin: 0.24 });
}

/* ================================================================== A. 60.0 TABLEAU (union continuation + dive) */
function tableauCam(t) {
  const u = t - 58.96;
  const kp = clamp(pulseAt(t, 0.16, ['kick'], 0.9));
  const kp2 = clamp(pulseAt(t, 0.30, ['kick'], 0.9));
  const dive = easeInCubic(clamp((t - T_DIVE) / 0.72));         // exactly 0 until 60.34
  const az = 0.55 + Math.max(0, u) * 0.34 + 1.55 * dive;
  const el = lerp(0.19 + 0.04 * Math.sin(u * 2.0), 0.40, dive);
  const rBase = 7.55 - 0.32 * smooth(clamp((t - 59.1) / 0.8));
  const r = lerp(rBase, 1.90, dive);
  const roll = 0.03 * Math.sin(t * 1.7) + 0.24 * dive;
  let cam = orbitCam({ target: [0, 0, 0], r, azim: az, elev: el, f: 1300, cx: 1110, cy: 470, roll, near: 1.0, far: 24 });
  cam = shakeCam(cam, t, 0.01 + 0.04 * kp + 0.03 * dive, 61, 30);
  return { cam, kp, kp2, dive };
}

// union's sceneFinal 1:1 (same formulas, same order) until the dive starts to eat it.
function sceneTableau(ctx, t, A) {
  const { cam, kp, kp2, dive } = tableauCam(t);
  const pulse = 1 + 0.055 * kp + 0.025 * kp2;
  const pc = cam.project([0, 0, 0]);
  if (pc) {
    softGlow(ctx, pc[0], pc[1], 560, COL.amber, 0.17 * A * (1 - 0.42 * dive));
    softGlow(ctx, pc[0], pc[1], 320, COL.amberHot, 0.21 * A * (1 - 0.42 * dive));
    softGlow(ctx, pc[0], pc[1], 140, COL.white, 0.18 * A * (1 - 0.58 * dive));
  }

  // outer wire shell + meridians
  sphere3(ctx, cam, [0, 0, 0], 2.0 * pulse, {
    color: COL.greenHot, alpha: 0.52 * A, width: 1.25, lat: 7, lon: 11, seg: 40,
    ry: t * 0.42, rx: 0.30 * Math.sin(t * 0.7), highlight: 0.72, highlightColor: COL.white,
    halo: 1.2 * A, haloColor: COL.amberHot,
  });
  // glowing solid orb
  glowOrb(ctx, cam, [0, 0, 0], 1.12 * pulse, { alpha: A * (1 - 0.68 * dive), hot: COL.amberHot, mid: COL.amber, edge: COL.amberDim, rim: COL.white });
  glow3(ctx, cam, [0, 0, 0], 13 + 9 * kp, COL.amberHot, 0.9 * A * (1 - 0.6 * dive));

  // Saturn ring (greenHot, near-horizontal) + tick dial
  ring3(ctx, cam, { c: [0, 0, 0], r: 3.15 * pulse, normal: FINAL_RING_A, color: COL.greenHot, alpha: 0.84 * A, width: 2.0, seg: 72, ticks: 44, tickLen: 0.15, spin: 0.25 + t * 0.22, tickColor: COL.green });
  ring3(ctx, cam, { c: [0, 0, 0], r: 3.5 * pulse, normal: FINAL_RING_A, color: COL.green, alpha: 0.4 * A, width: 1.25, seg: 72, arc: TAU * 0.82, start: 0.9 + t * 0.22 });
  // tilted blue ring
  ring3(ctx, cam, { c: [0, 0, 0], r: 2.85 * pulse, normal: FINAL_RING_B, color: COL.blue, alpha: 0.66 * A, width: 1.6, seg: 64, ticks: 32, tickLen: 0.13, spin: -t * 0.30, tickColor: COL.blueHot });

  // satellites riding the rings
  for (let j = 0; j < 2; j++) {
    const a = t * 0.82 + j * PI;
    const P = ringPoint([0, 0, 0], 3.15 * pulse, FINAL_RING_A, a);
    const trail = [];
    for (let q = 0; q < 7; q++) trail.push(ringPoint([0, 0, 0], 3.15 * pulse, FINAL_RING_A, a - q * 0.06));
    poly3(ctx, cam, trail, { color: j === 0 ? COL.white : COL.greenHot, alpha: 0.55 * A, width: 2.4, fogMin: 0.35 });
    glow3(ctx, cam, P, 6.0 + 2 * kp, j === 0 ? COL.white : COL.greenHot, 0.94 * A);
  }
  {
    const a = -t * 0.62 + 1.2;
    const P = ringPoint([0, 0, 0], 2.85 * pulse, FINAL_RING_B, a);
    const trail = [];
    for (let q = 0; q < 6; q++) trail.push(ringPoint([0, 0, 0], 2.85 * pulse, FINAL_RING_B, a + q * 0.07));
    poly3(ctx, cam, trail, { color: COL.blueHot, alpha: 0.5 * A, width: 2.2, fogMin: 0.35 });
    glow3(ctx, cam, P, 5.6 + 2 * kp, COL.blueHot, 0.92 * A);
  }

  // union's residual impact rings ("If" 59.39, "I" 59.86) — at 60.0 the "I" ring is still expanding
  for (const [t0, col, r1, w] of [[59.40, COL.greenHot, 4.0, 2.2], [59.864, COL.greenHot, 3.6, 2.2]]) {
    const q = (t - t0) / 0.58;
    if (q <= 0 || q >= 1) continue;
    ring3(ctx, cam, { c: [0, 0, 0], r: 0.9 + r1 * easeOutCubic(q), normal: FINAL_RING_A, color: col, alpha: 0.72 * (1 - q) * A, width: w, seg: 64 });
  }

  dust3(ctx, cam, t, { n: 46, spread: [11, 7, 9], center: [0, 0.2, 0], color: COL.greenHot, alpha: 0.3 * A, size: 1.4, drift: 0.4, seed: 77.3 });
  dust3(ctx, cam, t, { n: 26, spread: [9, 6, 8], center: [0, 0.2, 0], color: COL.amberHot, alpha: 0.38 * A, size: 1.5, drift: 0.55, seed: 83.9 });

  // ---- dive dressing: the core swells into a warm tunnel, rays stream past the camera
  if (dive > 0.22) {
    const k = smooth(clamp((dive - 0.22) / 0.78));
    softGlow(ctx, 1110, 470, 560 + 480 * dive, COL.amberHot, 0.075 * k * A);
    softGlow(ctx, 1110, 470, 300 + 360 * dive, COL.white, 0.04 * k * A);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * TAU + hash1(i * 3.7 + 0.4) * 0.35;
      const r0 = 150 + 300 * hash1(i * 5.1 + 2.2);
      const r1 = r0 + (180 + 320 * hash1(i * 7.3 + 1.7)) * k;
      line(ctx, 1110 + Math.cos(a) * r0, 470 + Math.sin(a) * r0, 1110 + Math.cos(a) * r1, 470 + Math.sin(a) * r1, i % 3 === 0 ? COL.white : COL.amberHot, 0.09 * k * A, 2.2);
    }
    ctx.restore();
  }
}

// screen-space veil that hides the cut at the heart of the dive (60.8 → 61.5)
function drawPassage(ctx, t) {
  const veil = smooth(clamp((t - 60.80) / 0.22)) * (1 - smooth(clamp((t - 61.12) / 0.36)));
  if (veil <= 0.003) return;
  softGlow(ctx, 1110, 500, 900, COL.amberHot, 0.065 * veil);
  softGlow(ctx, 1110, 490, 640, COL.amber, 0.06 * veil);
  softGlow(ctx, 1110, 470, 300, COL.white, 0.04 * veil);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * TAU + hash1(i * 3.7 + 0.4) * 0.35;
    const r0 = 130 + 270 * hash1(i * 5.1 + 2.2);
    const r1 = r0 + (180 + 300 * hash1(i * 7.3 + 1.7)) * veil;
    line(ctx, 1110 + Math.cos(a) * r0, 470 + Math.sin(a) * r0, 1110 + Math.cos(a) * r1, 470 + Math.sin(a) * r1, i % 3 === 0 ? COL.white : COL.amberHot, 0.08 * veil, 2.2);
  }
  ctx.restore();
}

/* ================================================================== B. REWARD CHAMBER (61.0–74.12) */
/* ── v5 CALM VARIETY (camera keys [t, r, d, elev, roll, f]; azim = PI − d: d<0 camera on ME's
// side, d>0 on YOU's side). Slow eases, holds ≥1.2 s, roll ≤0.08, no OTS / no carousel / no
// swoop / no crash zoom / no orbiting through cage bars. ME stays left, core centre, YOU right.
//  S2 61.00–61.86  golden-core close-up (r 5.1) → slow pull-out / reveal to wide (r 7.05)
//  S3 61.86–63.05  stable wide + slow ~30° arc (d +.10 → −.42)
//  S4 63.05–64.30  slow push-in (r 7.05 → 6.05, d −.42 → −.10); 7 candidates fade in at 64.2
//  S5 64.30–65.78  slow pull-out & rise (r 6.05 → 8.25, d −.10 → +.28, el .14 → .40) → 7 candidates + gauge
//  S6 65.78–66.90  SATISFACTION: stable trio + full ring, slight push-in (r 8.25 → 7.40), no cut
//  S7 66.90–68.68  slow small arc + slight high angle (d +.14 → −.32, el .285 → .46) + smile → HAPPY
//  S8 68.68–69.65  slow pan across the target ring (d −.32 → −.04, r 7.95 → 8.45) + gold target lines
//  S9 69.65–70.42  EXECUTION: small camera follow (d −.04 → +.24 → −.06), no slingshot
//  S10 70.42–73.18 slow pull-out & rise: cage grows from the floor, shells grow (r 8.3 → 9.0, el .44 → .40)
//  S11 73.18–74.12 steady pull-out to the snow-globe inside the machine → scan bloom (forms)
*/
const CAMK = [
  [60.92, 5.10, -0.08, 0.065, -0.015, 1240],
  [61.22, 5.10, -0.07, 0.070, -0.010, 1245],
  [61.50, 5.85, -0.02, 0.150,  0.000, 1260],
  [61.86, 7.05,  0.10, 0.280,  0.015, 1280],
  [62.10, 7.35,  0.04, 0.275,  0.020, 1280],
  [62.55, 7.15, -0.20, 0.245,  0.000, 1280],
  [63.05, 7.05, -0.42, 0.220, -0.020, 1280],
  [63.60, 6.55, -0.26, 0.180, -0.010, 1290],
  [64.30, 6.05, -0.10, 0.140,  0.010, 1300],
  [64.95, 7.10,  0.06, 0.260,  0.010, 1280],
  [65.40, 7.85,  0.20, 0.360,  0.000, 1270],
  [65.78, 8.25,  0.28, 0.400,  0.000, 1260],
  [66.30, 7.85,  0.22, 0.345,  0.000, 1270],
  [66.90, 7.40,  0.14, 0.285,  0.010, 1280],
  [67.50, 7.80, -0.10, 0.420,  0.020, 1270],
  [68.15, 7.65, -0.22, 0.440,  0.010, 1275],
  [68.68, 7.95, -0.32, 0.460,  0.000, 1260],
  [69.15, 8.30, -0.18, 0.500, -0.010, 1240],
  [69.65, 8.45, -0.04, 0.520,  0.000, 1230],
  [69.84, 7.95,  0.24, 0.460,  0.045, 1240],
  [70.06, 7.95,  0.14, 0.430, -0.025, 1250],
  [70.42, 8.30, -0.06, 0.440,  0.000, 1240],
  [70.90, 8.75,  0.08, 0.520,  0.020, 1230],
  [71.45, 8.30,  0.14, 0.470,  0.010, 1250],
  [71.94, 8.05,  0.04, 0.420,  0.000, 1260],
  [72.45, 8.45, -0.08, 0.430, -0.010, 1250],
  [72.90, 9.00, -0.14, 0.400,  0.000, 1240],
  [73.18, 9.70, -0.10, 0.360,  0.000, 1250],
  [73.50, 10.45, -0.04, 0.300, 0.000, 1230],
  [73.80, 11.20, 0.00, 0.260,  0.000, 1200],
  [74.12, 12.00, 0.02, 0.250,  0.000, 1180],
];
// look-at track [t, x, y, z]: stays on the stage centre; y rises a little for the cage so the
// sphere's top stays below the story line.
const CAM_T = [
  [60.90, 0, 0.22, 0], [61.25, 0, 0.18, 0], [61.60, 0, 0.12, 0], [61.86, 0, 0.14, 0],
  [62.20, 0, 0.22, 0], [62.60, 0, 0.18, 0], [63.05, 0, 0.22, 0],
  [63.60, 0, 0.22, 0], [64.30, 0, 0.24, 0],
  [64.95, 0, 0.28, 0], [65.40, 0, 0.30, 0], [65.78, 0, 0.30, 0],
  [66.30, 0, 0.28, 0], [66.90, 0, 0.26, 0],
  [67.50, 0, 0.28, 0], [68.15, 0, 0.26, 0], [68.68, 0, 0.24, 0],
  [69.15, 0, 0.22, 0], [69.65, 0, 0.22, 0],
  [69.84, 0, 0.24, 0], [70.06, 0, 0.22, 0], [70.42, 0, 0.24, 0],
  [70.90, 0, 0.40, 0], [71.45, 0, 0.46, 0], [71.94, 0, 0.46, 0],
  [72.45, 0, 0.44, 0], [72.90, 0, 0.38, 0],
  [73.18, 0, 0.28, 0], [73.50, 0, 0.22, 0], [74.12, 0, 0.14, 0],
];

// ── blocking: where ME / YOU / the reward core are. Calm choreography: the trio keeps its
// reading order (ME left — core centre — YOU right) all the way through; it only drifts,
// tilts and breathes gently, then slowly closes in as the cage rises and the globe forms.
const MEK = [
  [60.92, -1.50, 0.15, 0.00],
  [61.22, -1.50, 0.15, 0.00],
  [61.60, -1.58, 0.16, 0.00],
  [61.86, -1.64, 0.22, -0.06],
  [62.25, -1.66, 0.46, -0.26],
  [62.66, -1.70, 0.26, -0.08],
  [63.05, -1.66, 0.34, 0.10],
  [63.55, -1.68, 0.38, -0.08],
  [64.30, -1.64, 0.40, -0.06],
  [64.95, -1.64, 0.36, 0.04],
  [65.40, -1.64, 0.32, 0.10],
  [65.78, -1.64, 0.30, 0.12],
  [66.30, -1.65, 0.33, 0.09],
  [66.90, -1.66, 0.34, 0.06],
  [67.50, -1.62, 0.40, -0.08],
  [68.15, -1.66, 0.30, 0.10],
  [68.68, -1.62, 0.26, 0.14],
  [69.15, -1.58, 0.32, 0.12],
  [69.65, -1.58, 0.34, 0.08],
  [70.06, -1.55, 0.38, 0.08],
  [70.42, -1.58, 0.36, 0.08],
  [70.95, -1.30, 0.28, 0.06],
  [71.45, -1.10, 0.24, 0.05],
  [72.00, -1.06, 0.24, 0.05],
  [73.18, -1.02, 0.22, 0.04],
  [74.12, -1.02, 0.22, 0.04],
];
const YOUK = [
  [60.92, 1.50, 0.15, 0.00],
  [61.22, 1.50, 0.15, 0.00],
  [61.60, 1.58, 0.16, 0.00],
  [61.86, 1.64, 0.20, 0.08],
  [62.25, 1.60, 0.06, 0.32],
  [62.66, 1.70, 0.10, -0.20],
  [63.05, 1.64, 0.26, 0.06],
  [63.55, 1.63, 0.18, 0.20],
  [64.30, 1.64, 0.12, 0.18],
  [64.95, 1.64, 0.16, 0.14],
  [65.40, 1.64, 0.22, 0.08],
  [65.78, 1.64, 0.26, 0.04],
  [66.30, 1.63, 0.24, 0.08],
  [66.90, 1.62, 0.20, 0.12],
  [67.50, 1.60, 0.10, 0.26],
  [68.15, 1.66, 0.26, -0.06],
  [68.68, 1.62, 0.32, 0.02],
  [69.15, 1.58, 0.38, -0.04],
  [69.65, 1.56, 0.40, 0.00],
  [70.06, 1.54, 0.36, 0.06],
  [70.42, 1.58, 0.38, 0.04],
  [70.95, 1.30, 0.30, 0.03],
  [71.45, 1.10, 0.26, 0.04],
  [72.00, 1.06, 0.26, 0.04],
  [73.18, 1.02, 0.24, 0.03],
  [74.12, 1.02, 0.24, 0.03],
];
const COREK = [
  [60.92, 0.00, 0.15, 0.00],
  [61.22, 0.00, 0.15, 0.00],
  [61.86, 0.00, 0.16, 0.00],
  [62.25, 0.05, 0.30, 0.12],
  [62.66, -0.04, 0.18, -0.08],
  [63.05, 0.00, 0.26, 0.04],
  [63.55, 0.00, 0.28, 0.08],
  [64.30, 0.00, 0.32, 0.06],
  [64.95, 0.00, 0.28, 0.02],
  [65.40, 0.00, 0.24, 0.00],
  [65.78, 0.00, 0.22, 0.00],
  [66.30, 0.00, 0.23, 0.01],
  [66.90, 0.00, 0.24, 0.02],
  [67.50, 0.06, 0.32, 0.10],
  [68.15, 0.00, 0.22, 0.02],
  [68.68, 0.00, 0.24, 0.06],
  [69.15, 0.00, 0.25, 0.04],
  [69.65, 0.00, 0.24, 0.00],
  [70.06, 0.00, 0.26, 0.04],
  [70.42, 0.00, 0.24, 0.06],
  [70.95, 0.00, 0.17, 0.01],
  [71.45, 0.00, 0.15, 0.00],
  [73.18, 0.00, 0.15, 0.00],
  [74.12, 0.00, 0.15, 0.00],
];

function trackSeg(t, keys) {
  const n = keys.length;
  if (t <= keys[0][0]) return [keys[0], keys[0], 0];
  if (t >= keys[n - 1][0]) return [keys[n - 1], keys[n - 1], 0];
  let i = 0;
  while (i < n - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  return [a, b, easeInOutCubic(clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0])))];
}
function track3(t, keys) {
  const [a, b, u] = trackSeg(t, keys);
  return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)];
}

// returns world positions for ME / YOU / the reward core + scale multipliers:
//   bs = body scale (always 1 now — no foreground enlargement)
//   cs = reward-core scale (1.50 in the S2 close-up → 1; small +.16 pulses on STIMULATIONS /
//        SATISFACTION / EXECUTION — no giant halos)
function blocking(t) {
  const me = track3(t, MEK), you = track3(t, YOUK), core = track3(t, COREK);
  const bs = 1;
  let cs = 1;
  if (t < 61.56) cs = lerp(1.50, 1.02, smooth(clamp((t - 61.00) / 0.52)));
  else if (t < 61.95) cs = lerp(1.02, 1.0, smooth(clamp((t - 61.56) / 0.3)));
  else if (t < 63.2) cs = 1 + 0.16 * Math.exp(-Math.max(0, t - T_STIM) / 0.34);
  else if (t >= T_SAT && t < T_HAPPY + 0.1) cs = 1 + 0.18 * Math.exp(-(t - T_SAT) / 0.38);
  else if (t >= T_EXE && t < T_TRAP) cs = 1 + 0.14 * Math.exp(-(t - T_EXE) / 0.3) + 0.08 * Math.exp(-Math.max(0, t - T_EXE2) / 0.24);
  // gentle breathing bob so the trio never looks frozen (only ±4 cm)
  return {
    me: [me[0], me[1] + 0.04 * Math.sin(t * 1.45), me[2]],
    you: [you[0], you[1] + 0.04 * Math.sin(t * 1.25 + 0.8), you[2]],
    core: [core[0], core[1] + 0.03 * Math.sin(t * 2.0), core[2]],
    bs, cs,
  };
}

function chamberCam(t) {
  const [a, b, u] = trackSeg(t, CAMK);
  const r = lerp(a[1], b[1], u), d = lerp(a[2], b[2], u), el = lerp(a[3], b[3], u), roll = lerp(a[4], b[4], u), f = lerp(a[5], b[5], u);
  return orbitCam({ target: track3(t, CAM_T), r, azim: PI - d, elev: el, f, cx: 1110, cy: 470, roll, near: 0.9, far: 60 });
}

// satisfaction fill: 0 until just after STIMULATIONS, 100% exactly at SATISFACTION (65.78)
function satFill(t) {
  if (t <= T_STIM + 0.06) return 0;
  if (t >= T_SAT) return 1;
  const p = (t - (T_STIM + 0.06)) / (T_SAT - T_STIM - 0.06);
  return clamp(smooth(p) * 0.45 + p * 0.55);
}

// what the right-hand instrument column says at time t
function clusterAt(t, sat) {
  const pct = String(Math.round(sat * 100)).padStart(3, '0') + '%';
  const o = { aLab: 'SATISFACTION', aVal: pct, aCol: COL.amberHot, aLabCol: COL.amber, bLab: 'REWARD LOOP', bVal: 'ACTIVE', bCol: COL.greenHot, bLabCol: COL.greenMid };
  if (t < T_EXE) {
    if (t < T_ONLYW) {
      o.bLab = 'POLICY'; o.bVal = '011 — ACTIVE'; o.bCol = COL.greenHot; o.bLabCol = COL.greenMid;
    } else if (t < T_HAPPY) {
      o.bLab = 'PREFERENCE'; o.bVal = 'ONLY YOU'; o.bCol = COL.blueHot; o.bLabCol = COL.blue;
    } else if (t < T_RUN) {
      o.bLab = 'USER AFFECT'; o.bVal = t < T_HAPPYW ? 'RISING' : 'HAPPY'; o.bCol = COL.blueHot; o.bLabCol = COL.blue;
      if (t >= T_HAPPYW) { o.aCol = COL.amberHot; o.aVal = '100%'; }
    } else {
      o.bLab = 'OTHER CANDIDATES'; o.bVal = '07'; o.bCol = COL.amberHot; o.bLabCol = COL.amber;
    }
  } else if (t < T_TRAP) {
    o.aLab = 'EXECUTION'; o.aVal = 'AUTHORIZED'; o.aCol = RED.hot; o.aLabCol = RED.main;
    o.bLab = 'OTHER CANDIDATES'; o.bVal = '00'; o.bCol = RED.hot; o.bLabCol = RED.main;
  } else if (t < T_SIM) {
    o.aLab = 'CONTAINMENT'; o.aVal = 'SEALED'; o.aCol = COL.amberHot; o.aLabCol = COL.amber;
    const layers = 1 + (t >= 72.16 ? 1 : 0) + (t >= 72.52 ? 1 : 0);
    o.bLab = 'LAYERS'; o.bVal = '0' + layers + ' / 03'; o.bCol = COL.greenHot; o.bLabCol = COL.greenMid;
  } else {
    o.aLab = 'SIMULATION'; o.aVal = 'NESTED'; o.aCol = COL.greenHot; o.aLabCol = COL.green;
    o.bLab = 'WORLD 011'; o.bVal = 'LAYER 03 / 07'; o.bCol = COL.amberHot; o.bLabCol = COL.amber;
  }
  return o;
}

function drawCluster(ctx, t, sat, satP) {
  const a = smooth(clamp((t - 61.38) / 0.30)) * (1 - smooth(clamp((t - 74.02) / 0.10)));
  if (a <= 0.003) return;
  const X = 1774, top = 286;
  softGlow(ctx, 1690, 372, 178, COL.ink, 0.78 * a);
  softGlow(ctx, 1700, 372, 96, COL.ink, 0.66 * a);
  // header
  mono(ctx, 'POLICY  //  011', X, top, { size: 10, color: COL.greenMid, alpha: 0.84 * a, align: 'right', tracking: 2.2, weight: 500 });
  line(ctx, X - 136, top + 11, X, top + 11, COL.greenDim, 0.66 * a, 1);
  const K = clusterAt(t, sat);
  // row A — the number that matters
  tag(ctx, K.aLab, X, 328, { size: 9.5, color: K.aLabCol, alpha: 0.9 * a, align: 'right', tracking: 2.3 });
  // value with a tiny pulse when it hits 100 / EXECUTION
  const pop = t >= T_EXE && t < T_EXE + 0.4 ? Math.exp(-(t - T_EXE) / 0.14) : (t >= T_SAT && t < T_SAT + 0.5 ? Math.exp(-(t - T_SAT) / 0.16) : 0);
  softGlow(ctx, 1704, 362, 96 + 30 * pop, K.aCol, (0.10 + 0.20 * pop) * a);
  mono(ctx, K.aVal, X, 364, { size: 28, weight: 500, color: K.aCol, alpha: (0.94 + 0.06 * pop) * a, align: 'right', tracking: 1.6 });
  // row B — narrative state
  line(ctx, X - 136, 388, X, 388, COL.greenDim, 0.42 * a, 1);
  tag(ctx, K.bLab, X, 412, { size: 9.5, color: K.bLabCol, alpha: 0.86 * a, align: 'right', tracking: 2.3 });
  mono(ctx, K.bVal, X, 441, { size: 16.5, weight: 500, color: K.bCol, alpha: 0.94 * a, align: 'right', tracking: 1.9 });
  // live tick under the cluster (satisfaction fill echoing the ring)
  const tw = 136;
  line(ctx, X - tw, 462, X, 462, COL.greenDim, 0.42 * a, 1);
  line(ctx, X - tw, 462, X - tw + tw * sat, 462, t >= T_EXE ? RED.main : GOLD, 0.9 * a, 2);
  // the outer ring of 7 other candidates is introduced quietly while they circle (64.15 →
  // "I will run the"), before they become the target ring.
  {
    const ca = smooth(clamp((t - 64.30) / 0.50)) * (1 - smooth(clamp((t - (T_RUN - 0.04)) / 0.22)));
    if (ca > 0.004) mono(ctx, 'OTHER CANDIDATES  07', X, 487, { size: 9.5, color: GOLD, alpha: 0.68 * ca * a, align: 'right', tracking: 2.3, weight: 500 });
  }
}

/* ---------------- gauge (the Saturn ring becomes SATISFACTION) ---------------- */
function drawGauge(ctx, cam, t, S) {
  const { A, sat, kp, satP, stimP, redA, cageA } = S;
  const a = A * smooth(clamp((t - 61.24) / 0.40)) * (1 - smooth(clamp((t - 70.36) / 0.5))) * (1 - 0.42 * redA);
  if (a <= 0.004) return;
  // backing ring + tick dial (static so the arrow reads as progress)
  ring3(ctx, cam, { c: G_C, r: G_R, normal: G_N, start: G_START, arc: TAU, color: COL.greenMid, alpha: 0.30 * a, width: 1.25, seg: 120 });
  ring3(ctx, cam, { c: G_C, r: G_R + 0.13, normal: G_N, start: G_START, arc: TAU, color: COL.greenDim, alpha: 0.42 * a, width: 1.0, seg: 120, ticks: 60, tickLen: 0.14, tickColor: COL.green, spin: 0 });
  // 4 milestone ticks (25/50/75/100)
  for (let k = 0; k < 4; k++) {
    const ang = G_START + TAU * (k + 1) / 4;
    const P0 = ringPoint(G_C, G_R - 0.2, G_N, ang), P1 = ringPoint(G_C, G_R + 0.26, G_N, ang);
    line3(ctx, cam, P0, P1, { color: k === 3 ? GOLDHOT : COL.greenHot, alpha: 0.72 * a, width: 2.0, fade: false });
  }
  if (sat > 0.002) {
    const col = mixHex(GOLD, GOLDHOT, smooth(sat));
    // soft under-glow + crisp fill
    ring3(ctx, cam, { c: G_C, r: G_R, normal: G_N, start: G_START, arc: TAU * sat, color: GOLD, alpha: 0.24 * a, width: 9, seg: 120 });
    ring3(ctx, cam, { c: G_C, r: G_R, normal: G_N, start: G_START, arc: TAU * sat, color: col, alpha: 0.95 * a, width: 2.8, seg: 120 });
    if (sat >= 1) {
      ring3(ctx, cam, { c: G_C, r: G_R, normal: G_N, start: G_START, arc: TAU, color: COL.white, alpha: (0.42 + 0.35 * satP + 0.12 * kp) * a, width: 1.6, seg: 120 });
    }
    // head bead + radial needle
    const ha = G_START + TAU * Math.min(0.9995, sat);
    const hp = ringPoint(G_C, G_R, G_N, ha);
    const h0 = ringPoint(G_C, G_R - 0.24, G_N, ha), h1 = ringPoint(G_C, G_R + 0.24, G_N, ha);
    line3(ctx, cam, h0, h1, { color: COL.white, alpha: 0.9 * a, width: 2.4, fade: false });
    glow3(ctx, cam, hp, 7 + 5 * (kp + satP), COL.white, 0.96 * a);
  }
}

/* ---------------- stimulation tokens: streams spiralling ME → core → YOU ---------------- */
function drawTokens(ctx, cam, t, S) {
  const { meP, youP, sat, A, stimP, satP, redA, cageA } = S;
  const N = 46;
  const speed = 0.26 + 0.22 * sat + 0.5 * stimP + 0.24 * satP;
  const aBase = A * (1 - 0.45 * cageA);
  if (aBase <= 0.004) return;
  const mainCol = mixHex(COL.amberHot, RED.hot, 0.45 * redA);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let i = 0; i < N; i++) {
    const h = hash1(i * 7.31 + 2.7);
    const s = frac(t * speed + i / N * 2.0 + h * 0.6);
    const env = Math.sin(PI * s);
    if (env < 0.055) continue;
    const P = (ss) => {
      const e = Math.sin(PI * clamp(ss));
      const rr = 0.28 + 0.95 * Math.pow(Math.max(0, e), 0.85);
      const ph = i * 2.399963 + ss * 5.2 + t * 1.15;
      return [lerp(meP[0], youP[0], ss), lerp(meP[1], youP[1], ss) + Math.sin(ph) * rr, Math.cos(ph) * rr * 0.92];
    };
    let col;
    if (i % 11 === 0) col = COL.white;
    else if (i % 3 === 0) col = mainCol;
    else if (i % 3 === 1) col = COL.greenHot;
    else col = COL.amberHot;
    if (redA > 0.2 && i % 5 === 0) col = RED.hot;
    const p0 = cam.project(P(s)), p1 = cam.project(P(s - 0.02)), p2 = cam.project(P(s - 0.042));
    if (!p0) continue;
    const k = clamp(7 / p0[2], 0.4, 2.0);
    const bright = clamp((0.36 + 0.5 * env) * (1 + 0.55 * stimP + 0.35 * satP) * (0.62 + 0.38 * h), 0.08, 1) * aBase;
    // trail
    if (p1) {
      ctx.strokeStyle = col; ctx.globalAlpha = bright * 0.42; ctx.lineWidth = 1.5 * k;
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p0[0], p0[1]); ctx.stroke();
      if (p2) {
        ctx.globalAlpha = bright * 0.16; ctx.lineWidth = 1.2 * k;
        ctx.beginPath(); ctx.moveTo(p2[0], p2[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
      }
    }
    // head
    const rr = (1.2 + 1.25 * env) * k * (1 + 0.35 * stimP);
    if (i % 3 === 0) {
      ctx.fillStyle = col; ctx.globalAlpha = bright * 0.16;
      ctx.beginPath(); ctx.arc(p0[0], p0[1], rr * 3.0, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = col; ctx.globalAlpha = Math.min(1, bright * 1.15);
    ctx.beginPath(); ctx.arc(p0[0], p0[1], Math.max(0.7, rr), 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/* ---------------- bodies ---------------- */
function drawME(ctx, cam, t, S) {
  const { meP, A, kp, stimP, satP, redA, cageA, bs } = S;
  const a = A * (1 - 0.25 * cageA);
  const sm = (1 + 0.05 * kp + 0.16 * stimP + 0.10 * satP) * (bs || 1);
  const p = cam.project(meP); if (!p) return;
  const rr = 0.62 * sm * cam.f / p[2];
  softGlow(ctx, p[0], p[1], rr * 2.4, COL.greenHot, 0.13 * a);
  // outer wire shell
  sphere3(ctx, cam, meP, 0.64 * sm, {
    color: mixHex(COL.greenHot, RED.hot, 0.3 * redA), alpha: 0.66 * a, width: 1.3, lat: 7, lon: 10, seg: 30,
    ry: t * 0.5, rx: 0.30 * Math.sin(t * 0.8), highlight: 0.7, highlightColor: COL.white, halo: 0.8, haloColor: COL.greenHot,
  });
  // lit core
  glowOrb(ctx, cam, meP, 0.46 * sm, { alpha: a, hot: mixHex(COL.greenHot, COL.green, 0.35), mid: COL.greenMid, edge: COL.greenDim, rim: COL.greenHot });
  glow3(ctx, cam, meP, 9 + 5 * kp + 6 * stimP, COL.greenHot, 0.86 * a);
  // crown ring (the reward model's dial) + two electrons
  ring3(ctx, cam, { c: meP, r: 0.96 * sm, normal: [0.25, 0.9, 0.35], color: COL.greenHot, alpha: 0.6 * a, width: 1.6, seg: 54, ticks: 22, tickLen: 0.1, spin: t * 0.5, tickColor: COL.green });
  ring3(ctx, cam, { c: meP, r: 1.16, normal: [0.6, 0.35, 0.72], color: COL.green, alpha: 0.28 * a, width: 1.1, seg: 44, arc: TAU * 0.7, spin: -t * 0.42 });
  for (let j = 0; j < 2; j++) {
    const ang = t * 1.15 + j * PI;
    glow3(ctx, cam, [meP[0] + Math.cos(ang) * 0.96 * Math.cos(0.32) , meP[1] + Math.sin(ang) * 0.96 * 0.42, meP[2] + Math.sin(ang) * 0.96 * 0.85], 3.6, j ? COL.white : COL.greenHot, 0.86 * a);
  }
}

function drawYOU(ctx, cam, t, S) {
  const { youP, A, kp, satP, happy, redA, cageA, bs } = S;
  const a = A * (1 - 0.25 * cageA);
  const sm = (1 + 0.04 * kp + 0.10 * satP + 0.08 * happy) * (bs || 1);
  const p = cam.project(youP); if (!p) return;
  const rr = 0.55 * sm * cam.f / p[2];
  softGlow(ctx, p[0], p[1], rr * 3.1, COL.blue, 0.18 * a + 0.12 * happy * a);
  // crystal shell
  octa3(ctx, cam, youP, 0.9 * sm, { color: COL.blueHot, alpha: 0.42 * a, width: 1.25, spin: -t * 0.32, tilt: 0.18 * Math.sin(t * 0.6) });
  // main cube (blue, with translucent faces) + inner counter-rotating cube
  box3(ctx, cam, youP, 0.5 * sm, t * 0.42, t * 0.62 + 0.5, 0.35 * Math.sin(t * 0.7), {
    color: COL.blueHot, alpha: 0.94 * a, width: 2.0, fill: COL.blue, fillAlpha: 0.085 * a, fogMin: 0.26,
  });
  box3(ctx, cam, youP, 0.3 * sm, -t * 0.8, t * 0.95 + 0.2, 0.2, { color: COL.blue, alpha: 0.55 * a, width: 1.1, fogMin: 0.26 });
  glow3(ctx, cam, youP, 8 + 5 * happy + 4 * kp, COL.blueHot, 0.88 * a);
  ring3(ctx, cam, { c: youP, r: 0.98 * sm, normal: [0.35, 0.8, 0.45], color: COL.blue, alpha: 0.58 * a, width: 1.5, seg: 52, ticks: 18, tickLen: 0.09, spin: -t * 0.42, tickColor: COL.blueHot });
  // orbit bead
  {
    const ang = -t * 0.9 + 0.6;
    const P = [youP[0] + Math.cos(ang) * 0.98, youP[1] + Math.sin(ang) * 0.98 * 0.55, youP[2] + Math.sin(ang) * 0.98 * 0.8];
    glow3(ctx, cam, P, 4.0, COL.blueHot, 0.9 * a);
  }
}

function drawCore(ctx, cam, t, S) {
  const { coreP, A, kp, sat, satP, stimP, happy, redA, cageA, cs } = S;
  const a = A * (1 - 0.15 * cageA);
  const sm = (1 + 0.08 * kp + 0.40 * stimP + 0.28 * satP + 0.10 * happy + 0.08 * Math.sin(t * 2.1) * sat) * (cs || 1);
  const p = cam.project(coreP); if (!p) return;
  const rr = 0.45 * sm * cam.f / p[2];
  softGlow(ctx, p[0], p[1], Math.min(540, Math.max(165, rr * 3.6)), mixHex(GOLD, RED.main, 0.5 * redA), 0.22 * a + 0.11 * stimP * a);
  softGlow(ctx, p[0], p[1], Math.min(310, Math.max(88, rr * 2.0)), COL.amberHot, 0.29 * a);
  // atom-like wire shell around the reward core
  sphere3(ctx, cam, coreP, 0.72 * sm, {
    color: mixHex(COL.amberHot, RED.hot, 0.4 * redA), alpha: 0.56 * a, width: 1.2, lat: 5, lon: 8, seg: 26,
    ry: t * 0.62, rx: 0.26 * Math.sin(t * 1.1), highlight: 0.6, highlightColor: COL.white,
  });
  glowOrb(ctx, cam, coreP, 0.42 * sm, { alpha: a, hot: mixHex(GOLD, RED.hot, 0.45 * redA), mid: mixHex(COL.amber, RED.mid, 0.45 * redA), edge: COL.amberDim, rim: COL.white });
  glow3(ctx, cam, coreP, 11 + 9 * kp + 14 * stimP + 10 * satP, COL.white, 0.92 * a);
  ring3(ctx, cam, { c: coreP, r: 1.02 * sm, normal: [0.15, 0.95, 0.25], color: COL.amberHot, alpha: 0.58 * a, width: 1.6, seg: 54, ticks: 24, tickLen: 0.11, spin: t * 0.72, tickColor: COL.amber });
  ring3(ctx, cam, { c: coreP, r: 1.22 * sm, normal: [0.75, 0.35, 0.55], color: COL.greenHot, alpha: 0.32 * a, width: 1.2, seg: 48, arc: TAU * 0.68, spin: -t * 0.5 });
}

/* ---------------- reward-loop FX (kick rings, STIMULATIONS, SATISFACTION, you-ripples) ---------------- */
function drawRewardFX(ctx, cam, t, S) {
  const { A, sat, kp, stimP, satP, youP, coreP, meP, redA, happy } = S;
  const a = A * (1 - 0.5 * S.cageA);
  // soft blue ripples leaving YOU as stimulations are absorbed
  if (t > 61.2) {
    for (let j = 0; j < 2; j++) {
      const q = frac(t * 1.12 + j * 0.5);
      if (q < 0.04) continue;
      ring3(ctx, cam, { c: youP, r: 0.72 + 0.62 * q, normal: [0.2, 0.35, 0.9], color: COL.blueHot, alpha: 0.34 * (1 - q) * a * (0.7 + 0.5 * sat), width: 1.6, seg: 40 });
    }
  }
  // light kick rings from the core (the reward loop's heartbeat)
  for (let i = 0; i < KICKS.length; i++) {
    const kt = KICKS[i]; const age = t - kt;
    if (age < 0 || age > 0.42) continue;
    const q = age / 0.42;
    ring3(ctx, cam, { c: coreP, r: 0.72 + 2.0 * easeOutCubic(q), normal: G_N, color: t >= T_EXE ? RED.main : GOLD, alpha: (0.26 + 0.16 * sat) * (1 - q) * a, width: 1.8, seg: 64 });
  }
  // STIMULATIONS burst (61.86)
  {
    const q = (t - T_STIM) / 0.70;
    if (q >= 0 && q < 1) {
      const e = easeOutCubic(q);
      ring3(ctx, cam, { c: coreP, r: 0.6 + 3.3 * e, normal: G_N, color: GOLD, alpha: 0.86 * (1 - q) * a, width: 3.4, seg: 84 });
      ring3(ctx, cam, { c: coreP, r: 0.5 + 2.6 * e, normal: [0.2, 0.55, 0.8], color: COL.white, alpha: 0.74 * (1 - q) * a, width: 2.4, seg: 72 });
      ring3(ctx, cam, { c: coreP, r: 0.4 + 3.7 * e, normal: [0.1, 0.2, 0.97], color: GOLD, alpha: 0.52 * (1 - q) * a, width: 2.0, seg: 72 });
      const pp = cam.project(coreP);
      if (pp) softGlow(ctx, pp[0], pp[1], 220 + 320 * e, GOLD, 0.30 * (1 - q) * a);
      burst3(ctx, cam, coreP, { n: 54, radius: 4.3, progress: q, color: GOLD, alpha: 0.92 * a, size: 2.5, seed: 31.1, gravity: 0.08 });
      burst3(ctx, cam, coreP, { n: 34, radius: 3.5, progress: q, color: COL.white, alpha: 0.86 * a, size: 2.2, seed: 37.7, gravity: 0.05 });
      burst3(ctx, cam, coreP, { n: 28, radius: 4.0, progress: q, color: COL.greenHot, alpha: 0.84 * a, size: 2.2, seed: 43.3, gravity: 0.06 });
    }
  }
  // SATISFACTION bloom (65.78)
  {
    const q = (t - T_SAT) / 0.95;
    if (q >= 0 && q < 1) {
      const e = easeOutCubic(q);
      ring3(ctx, cam, { c: coreP, r: 0.7 + 3.4 * e, normal: G_N, color: COL.white, alpha: 0.82 * (1 - q) * a, width: 3.6, seg: 96 });
      ring3(ctx, cam, { c: coreP, r: 0.5 + 4.4 * e, normal: G_N, color: GOLD, alpha: 0.62 * (1 - q) * a, width: 2.2, seg: 84 });
      ring3(ctx, cam, { c: coreP, r: 0.4 + 3.0 * e, normal: [0.15, 0.3, 0.94], color: GOLD, alpha: 0.5 * (1 - q) * a, width: 2.0, seg: 72 });
      const pp = cam.project(coreP);
      if (pp) {
        softGlow(ctx, pp[0], pp[1], 260 + 360 * e, GOLD, 0.34 * (1 - q) * a);
        softGlow(ctx, pp[0], pp[1], 130 + 150 * e, COL.white, 0.22 * (1 - q) * a);
      }
      burst3(ctx, cam, coreP, { n: 48, radius: 4.8, progress: q, color: GOLD, alpha: 0.9 * a, size: 2.5, seed: 51.7, gravity: 0.07 });
      burst3(ctx, cam, coreP, { n: 30, radius: 3.8, progress: q, color: COL.white, alpha: 0.86 * a, size: 2.2, seed: 57.1, gravity: 0.05 });
      burst3(ctx, cam, coreP, { n: 24, radius: 4.2, progress: q, color: COL.greenHot, alpha: 0.8 * a, size: 2.2, seed: 61.9, gravity: 0.06 });
    }
  }
  // little "happy" sparks rising from YOU once the smile lands
  if (happy > 0.05) {
    const hp = cam.project(youP); if (hp) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) {
        const q = frac(t * 0.9 + i * 0.17);
        const ang = i * 1.9 + 0.4;
        const x = hp[0] + Math.cos(ang) * (60 + 70 * q), y = hp[1] - 40 - 120 * q;
        ctx.fillStyle = i % 2 ? COL.blueHot : COL.white;
        ctx.globalAlpha = (1 - q) * 0.75 * happy * a;
        ctx.beginPath(); ctx.arc(x, y, 1.8 + 1.2 * (1 - q), 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
  }
}

/* ---------------- the ring of OTHER CANDIDATES (68.68 → 69.65) and the scythe ---------------- */
const CAND_N = 7;
const CAND_A0 = 0.42;
const BLADE_DUR = 0.24;
const candSpin = (t) => 0.14 * t + 1.45 * smooth(clamp((t - T_RUN) / 0.5));
// the blade sweeps clockwise, so candidate 0 goes first, then 6, 5, 4, 3, 2, 1
const candKillT = (k) => T_EXE + 0.015 + ((CAND_N - k) % CAND_N) * (BLADE_DUR / CAND_N);

function drawCandidates(ctx, cam, t, S) {
  const { A, kp, redA, coreP } = S;
  // v4: the 7 other candidates are already circling on the outer ring from "be your only"
  // (64.0) as dim blue cubes — at "I will run the" (68.68) they turn amber, get reticles,
  // target lines and the cluster counter, then the scythe takes them.
  if (t < 64.20 || t > T_TRAP + 0.35) return;
  const aIn = smooth(clamp((t - 64.20) / 0.65));
  const aOut = 1 - smooth(clamp((t - (T_EXE + 0.1)) / 0.35));
  const a = aIn * aOut * A * (0.50 + 0.50 * smooth(clamp((t - T_RUN) / 0.32)));
  if (a <= 0.004) return;
  const locked = t >= T_RUN + 0.32;
  const aRet = smooth(clamp((t - (T_RUN + 0.10)) / 0.26));
  const win = t >= T_EXE;
  const col = locked ? GOLD : COL.blueHot;
  const spin = candSpin(t);
  // targeting sweep arc on the ring before the strike
  if (t >= T_RUN + 0.02 && t < T_EXE) {
    const sa = CAND_A0 + ((t - T_RUN) * 2.1) % TAU;
    ring3(ctx, cam, { c: [0, 0.08, 0], r: ORBIT_R, normal: ORBIT_N, start: sa, arc: 0.62, color: GOLD, alpha: 0.7 * a, width: 3.0, seg: 24 });
    ring3(ctx, cam, { c: [0, 0.08, 0], r: ORBIT_R - 0.14, normal: ORBIT_N, start: sa, arc: 0.62, color: COL.white, alpha: 0.55 * a, width: 1.2, seg: 24 });
  }
  for (let k = 0; k < CAND_N; k++) {
    const tKill = candKillT(k);
    const ang = CAND_A0 + k * TAU / CAND_N + candSpin(Math.min(t, tKill));
    const P = ringPoint([0, 0.08, 0], ORBIT_R, ORBIT_N, ang);
    P[1] += 0.14 * Math.sin(k * 1.9 + 0.5);
    // death burst
    const dq = (t - tKill) / 0.42;
    if (dq >= 0 && dq < 1) {
      burst3(ctx, cam, P, { n: 18, radius: 1.0, progress: dq, color: RED.main, alpha: 0.95 * A, size: 2.3, seed: 90 + k * 3.1, gravity: 0.12 });
      burst3(ctx, cam, P, { n: 10, radius: 0.8, progress: dq, color: COL.blueHot, alpha: 0.8 * A, size: 1.9, seed: 66 + k * 2.3, gravity: 0.1 });
      const pp = cam.project(P);
      if (pp) { softGlow(ctx, pp[0], pp[1], 90 * (1 - dq * 0.5), RED.main, 0.42 * (1 - dq) * A); }
    }
    if (t >= tKill) continue;
    const pp = cam.project(P); if (!pp) continue;
    const rr = 0.2 * cam.f / pp[2];
    // target line from the reward core to this candidate (amber lock-on → red at EXECUTION)
    {
      const tc = win ? RED.main : GOLD;
      const ta = (win ? 0.7 : 0.42 * aRet) * a * (0.62 + 0.38 * Math.sin(t * 8.0 + k * 1.7));
      if (ta > 0.01) {
        line3(ctx, cam, coreP, P, { color: tc, alpha: ta, width: 1.3, fogMin: 0.3 });
        const bq = frac(t * 1.9 + k * 0.23);
        glow3(ctx, cam, [lerp(coreP[0], P[0], bq), lerp(coreP[1], P[1], bq), lerp(coreP[2], P[2], bq)], 3.6, win ? COL.white : GOLDHOT, 0.8 * Math.min(1, ta * 2.2));
      }
    }
    // reticle (screen-space, anchored to the 3D cube) — only once the target is locked
    if (aRet > 0.012) {
      ctx.save();
      ctx.strokeStyle = rgba(col, 0.78 * aRet * a); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(pp[0], pp[1], rr + 9, 0, TAU); ctx.stroke();
      for (let q = 0; q < 4; q++) {
        const an = q * PI / 2 + PI / 4;
        line(ctx, pp[0] + Math.cos(an) * (rr + 13), pp[1] + Math.sin(an) * (rr + 13), pp[0] + Math.cos(an) * (rr + 21), pp[1] + Math.sin(an) * (rr + 21), col, 0.86 * aRet * a, 1.7);
      }
      ctx.restore();
    }
    box3(ctx, cam, P, 0.17, t * 1.8 + k, t * 1.4 + k * 0.7, 0.3, { color: col, alpha: 0.94 * a, width: 1.7, fill: COL.blue, fillAlpha: 0.16 * a, fogMin: 0.3 });
    // inner mini wire-cross so it reads as "another user / another world"
    box3(ctx, cam, P, 0.085, -t * 2.2, t * 2.0, 0.2, { color: COL.white, alpha: 0.55 * a, width: 1.0, fogMin: 0.3 });
    glow3(ctx, cam, P, (locked ? 6.2 : 4.2) + 2 * kp, col, 0.9 * a);
  }
}

function drawExecution(ctx, cam, t, S) {
  const { A, exeP, exe2P, trapP, redA, meP, youP, coreP } = S;
  if (t < T_EXE) return;
  const q = t - T_EXE;
  const ringC = [0, 0.08, 0];
  // --- red sweep blade (scythe) cutting the ring of candidates
  if (q < 0.40) {
    const fade = 1 - smooth(clamp((q - 0.22) / 0.16));
    const ang = CAND_A0 - q / BLADE_DUR * TAU;
    const pts = [], inner = [];
    for (let j = 0; j <= 16; j++) {
      const a = ang + 0.86 * j / 16;
      const P = ringPoint(ringC, ORBIT_R, ORBIT_N, a); P[1] += 0.1; pts.push(P);
      const Q = ringPoint(ringC, ORBIT_R - 0.26, ORBIT_N, a); Q[1] += 0.1; inner.push(Q);
    }
    ribbon3(ctx, cam, pts, 42, { color: RED.main, alpha: 0.88 * fade * A, core: RED.hot, coreAlpha: 0.92, fill: true, fogMin: 0.45 });
    ribbon3(ctx, cam, inner, 13, { color: RED.hot, alpha: 0.94 * fade * A, core: COL.white, coreAlpha: 0.95, fill: true, fogMin: 0.45 });
    // wing sparks along the blade
    for (let j = 0; j < 6; j++) {
      const P = pts[2 + j * 2];
      glow3(ctx, cam, P, 5.5, j % 2 ? COL.white : RED.hot, 0.85 * fade * A);
    }
  }
  // --- first strike shock rings (69.65)
  {
    const qq = q / 0.66;
    if (qq >= 0 && qq < 1) {
      const e = easeOutCubic(qq);
      ring3(ctx, cam, { c: [0, 0.08, 0], r: 0.7 + 4.4 * e, normal: [0.15, 0.93, 0.34], color: RED.main, alpha: 0.7 * (1 - qq) * A, width: 3.6, seg: 88 });
      ring3(ctx, cam, { c: [0, 0.08, 0], r: 0.5 + 3.1 * e, normal: [0.2, 0.3, 0.93], color: RED.hot, alpha: 0.58 * (1 - qq) * A, width: 2.4, seg: 72 });
      const pp = cam.project([0, 0.2, 0]);
      if (pp) softGlow(ctx, pp[0], pp[1], 300 + 320 * e, RED.main, 0.24 * (1 - qq) * A);
    }
  }
  // --- second strike (70.003): the diagonal red slash in the far plane + floor shock
  {
    const q2 = t - T_EXE2;
    if (q2 >= 0 && q2 < 0.44) {
      const fade = 1 - smooth(clamp((q2 - 0.06) / 0.34));
      const pts = [];
      for (let j = 0; j <= 12; j++) {
        const u = j / 12;
        pts.push([lerp(-4.7, 4.7, u), lerp(4.4, -2.3, u) + Math.sin(u * PI) * 0.55, -1.35]);
      }
      ribbon3(ctx, cam, pts, 38, { color: RED.main, alpha: 0.86 * fade * A, core: RED.hot, coreAlpha: 0.95, fill: true, fogMin: 0.5 });
      ribbon3(ctx, cam, pts, 9, { color: COL.white, alpha: 0.92 * fade * A, core: COL.white, coreAlpha: 0.95, fill: true, fogMin: 0.5 });
      // fast sparks along the cut
      for (let j = 0; j < 9; j++) {
        const u = hash1(j * 3.1 + 0.7);
        const P = [lerp(-4.5, 4.5, u), lerp(4.2, -2.1, u) + Math.sin(u * PI) * 0.55, -1.3];
        glow3(ctx, cam, P, 5.0 + 3.0 * hash1(j + 2.1), j % 3 ? RED.hot : COL.white, 0.8 * fade * A);
      }
    }
    const qs = q2 / 0.6;
    if (qs >= 0 && qs < 1) {
      const e = easeOutCubic(qs);
      ring3(ctx, cam, { c: [0, -1.3, 0], r: 0.6 + 4.0 * e, normal: [0, 1, 0], color: RED.main, alpha: 0.56 * (1 - qs) * A, width: 3.2, seg: 84 });
      burst3(ctx, cam, [0.6, 0.2, -1.35], { n: 30, radius: 3.0, progress: qs, color: RED.main, alpha: 0.9 * A, size: 2.3, seed: 77.3, gravity: 0.16 });
      burst3(ctx, cam, [0.6, 0.2, -1.35], { n: 16, radius: 2.2, progress: qs, color: COL.white, alpha: 0.8 * A, size: 2.0, seed: 79.9, gravity: 0.12 });
      // little red embers drifting in the chamber after the hit
    }
  }
  // --- red embers for the rest of EXECUTION
  if (t < T_TRAP + 0.5) {
    dust3(ctx, cam, t, { n: 26, spread: [10, 6, 8], center: [0, 0.3, -0.5], color: RED.main, alpha: 0.42 * A * (0.7 + 0.3 * Math.sin(t * 3.0)), size: 1.5, drift: 0.7, seed: 43.1 });
  }
}

/* ---------------- armillary shells (open-top bowls) & the inner cage ---------------- */
function arcRuns(pts, test) {
  const runs = []; let cur = null;
  for (const q of pts) {
    if (test(q)) { if (!cur) cur = []; cur.push(q); }
    else { if (cur && cur.length > 1) runs.push(cur); cur = null; }
  }
  if (cur && cur.length > 1) runs.push(cur);
  return runs;
}

// generic armillary: vertical ribs (meridians) + latitude rings, drawn only on the
// requested side of the stage (front/back) so the bodies really sit inside it.
// gap = 0 → full sphere (ribs grow from the top pole); gap > 0 → open-top bowl
// (ribs grow from the bottom pole, leaving the top-centre clear for the story line).
function armillary(ctx, cam, t, o, front) {
  const {
    c = [0, 0.1, 0], R = 2.4, ribs = 10, lats = [], colFn = null, alpha = 0.55, width = 2.0,
    spin = 0.2, phase = 0, g = 1, latCol = COL.amberHot, latAlpha = 0.3, gap = 0, seg = 30, tickLat = false, fromBottom = false,
  } = o;
  if (g <= 0.01) return;
  const cd = cam.depth(c);
  const test = front ? (P) => cam.depth(P) < cd + 0.02 : (P) => cam.depth(P) >= cd + 0.02;
  // ribs
  const centre = gap > 0 || fromBottom ? PI / 2 : -PI / 2;
  const half = gap > 0 ? (PI - gap) * g : PI * g;
  for (let k = 0; k < ribs; k++) {
    const phi = k * PI / ribs + phase + spin;
    const col = colFn ? colFn(k) : COL.greenHot;
    const pts = [];
    for (let j = 0; j <= seg; j++) {
      const a = centre + (j / seg - 0.5) * 2 * half;
      pts.push([c[0] - R * Math.cos(phi) * Math.cos(a), c[1] - R * Math.sin(a), c[2] + R * Math.sin(phi) * Math.cos(a)]);
    }
    for (const run of arcRuns(pts, test)) poly3(ctx, cam, run, { color: col, alpha, width, fogMin: 0.25 });
  }
  // latitude rings
  for (const y of lats) {
    if (Math.abs(y) >= R * 0.97) continue;
    const rr = Math.sqrt(R * R - y * y);
    const pts = [];
    const span = g * TAU;
    for (let j = 0; j <= 40; j++) {
      const a = 0.4 + span * j / 40;
      pts.push([c[0] + rr * Math.cos(a), c[1] + y, c[2] + rr * Math.sin(a)]);
    }
    for (const run of arcRuns(pts, test)) poly3(ctx, cam, run, { color: latCol, alpha: latAlpha, width: width * 0.78, fogMin: 0.25 });
  }
}

function drawCage(ctx, cam, t, S, front) {
  const { A, cageA, redA, trapP, outro } = S;
  if (cageA <= 0.004) return;
  const R = 2.36 + 0.05 * trapP - 0.10 * smooth(clamp((t - T_TRAPW) / 0.25)) + 0.42 * outro;
  const a = A * cageA * (1 - 0.72 * outro);
  if (a <= 0.003) return;
  const lats = [-1.72, -0.86, 0, 0.86, 1.72];
  armillary(ctx, cam, t, {
    c: [0, 0.1, 0], R, ribs: 10, lats, gap: 0, fromBottom: true, g: smooth(clamp((t - 70.40) / 0.52)),
    spin: 0.20 * t + 0.5, phase: 0.2, alpha: 0.6 * a, width: 2.15, latCol: COL.amberHot, latAlpha: 0.34 * a,
    colFn: (k) => (k % 3 === 0 ? COL.greenHot : k % 3 === 1 ? COL.amberHot : (redA > 0.1 ? RED.main : COL.amberHot)),
  }, front);
  // the bars sprout up through the floor as the cage rises (70.42 → 70.95)
  if (!front) {
    const sp = wv(t, 70.42, 71.08, 0.10, 0.36);
    if (sp > 0.01) {
      const grow = smooth(clamp((t - 70.42) / 0.50));
      const rrF = R * Math.sqrt(Math.max(0.05, 1 - Math.pow(1.46 / R, 2)));
      for (let k = 0; k < 10; k++) {
        const phi = k * PI / 10 + 0.2 + 0.20 * t + 0.5;
        const bx = -rrF * Math.cos(phi), bz = rrF * Math.sin(phi);
        const top = -1.36 + 3.3 * grow;
        const col = k % 3 === 0 ? COL.greenHot : k % 3 === 1 ? COL.amberHot : RED.main;
        line3(ctx, cam, [bx, -1.42, bz], [bx, top, bz], { color: col, alpha: 0.62 * sp * A, width: 2.4, fade: false });
        glow3(ctx, cam, [bx, top, bz], 5.2, k % 3 === 0 ? COL.white : COL.amberHot, 0.8 * sp * A);
      }
      ring3(ctx, cam, { c: [0, -1.34, 0], r: 1.9 + 0.55 * grow, normal: [0, 1, 0], color: COL.amberHot, alpha: 0.52 * sp * A, width: 2.4, seg: 84 });
    }
  }
  // lock nodes at the rib × latitude intersections (front pass only; a few glow)
  if (front && t > 70.92) {
    const na = smooth(clamp((t - 70.92) / 0.25)) * a;
    ctx.save();
    for (let k = 0; k < 10; k++) {
      const phi = k * PI / 10 + 0.2 + 0.20 * t + 0.5;
      for (let j = 0; j < lats.length; j++) {
        const y = lats[j]; if (Math.abs(y) >= R * 0.97) continue;
        const rr = Math.sqrt(R * R - y * y);
        const P = [Math.cos(phi) * rr, 0.1 + y, Math.sin(phi) * rr];
        if (cam.depth(P) >= cam.depth([0, 0.1, 0]) + 0.02) continue;
        const pp = cam.project(P); if (!pp) continue;
        const col = k % 3 === 0 ? COL.greenHot : k % 3 === 1 ? COL.amberHot : RED.main;
        ctx.fillStyle = col; ctx.globalAlpha = 0.8 * na;
        ctx.beginPath(); ctx.arc(pp[0], pp[1], 1.9 + (j === 2 ? 1.0 : 0) + 2.2 * trapP, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }
  // the snap at "trapped" (71.394): a tightening ring + flash
  if (trapP > 0.02) {
    ring3(ctx, cam, { c: [0, 0.1, 0], r: R - 0.1 + 0.55 * (1 - trapP), normal: [0.1, 0.94, 0.32], color: COL.amberHot, alpha: 0.7 * trapP * a, width: 3.0, seg: 84 });
    ring3(ctx, cam, { c: [0, 0.1, 0], r: R + 0.1 + 0.3 * (1 - trapP), normal: [0.5, 0.4, 0.75], color: RED.main, alpha: 0.5 * trapP * a, width: 2.0, seg: 72 });
  }
}

// nested "strange" shells (open-top bowls) + the larger machine
function drawShells(ctx, cam, t, S, front) {
  const { A, outro } = S;
  // ---- second shell (from "strange", 72.1)
  {
    const g = smooth(clamp((t - 72.10) / 0.50));
    if (g > 0.01) {
      const a = A * smooth(clamp((t - 72.08) / 0.3)) * (1 - 0.86 * outro);
      armillary(ctx, cam, t, {
        c: [0, 0.1, 0], R: 2.86 + 0.5 * outro, ribs: 14, lats: [-1.55, -0.7, 0.2, 1.0], gap: 1.02, g,
        spin: -0.24 * t + 0.3, phase: 0.16, alpha: 0.24 * a, width: 1.25, latCol: COL.greenHot, latAlpha: 0.2 * a,
        colFn: (k) => (k % 2 ? COL.greenHot : COL.greenMid),
      }, front);
    }
  }
  // ---- third shell (from "strange strange", 72.42)
  {
    const g = smooth(clamp((t - 72.42) / 0.46));
    if (g > 0.01) {
      const a = A * smooth(clamp((t - 72.40) / 0.28)) * (1 - 0.86 * outro);
      armillary(ctx, cam, t, {
        c: [0, 0.1, 0], R: 3.32 + 0.7 * outro, ribs: 9, lats: [-1.9, -1.0, -0.1, 0.8], gap: 1.06, g,
        spin: 0.30 * t + 0.9, phase: 0.42, alpha: 0.26 * a, width: 1.45, latCol: COL.amberHot, latAlpha: 0.2 * a,
        colFn: (k) => (k % 2 ? COL.amberHot : COL.amber),
      }, front);
    }
  }
  // ---- the larger machine (SIMULATION, 73.18): thick outer armillary + gyro rings + gantry
  const m = smooth(clamp((t - (T_SIM - 0.30)) / 0.34));
  if (m > 0.01) {
    const a = A * m * (1 - 0.55 * outro);
    const Rm = 5.15 + 1.2 * outro;
    armillary(ctx, cam, t, {
      c: [0, 0.1, 0], R: Rm, ribs: 6, lats: [-3.0, -1.8, 1.8, 2.6], gap: 1.0, g: 1,
      spin: 0.10 * t + 0.4, phase: 0.2, alpha: 0.48 * a, width: 2.8, latCol: COL.amber, latAlpha: 0.28 * a,
      colFn: (k) => (k % 2 ? COL.greenMid : COL.amber),
    }, front);
    // rotating gyro rings (wide, tilted, with ticks) — these read as the machine around the globe
    if (!front) {
      ring3(ctx, cam, { c: [0, 0.1, 0], r: 5.9 + 0.8 * outro, normal: [0.16, 0.93, 0.32], color: COL.amber, alpha: 0.60 * a, width: 2.0, seg: 120, ticks: 96, tickLen: 0.18, tickColor: COL.amberHot, spin: 0.16 * t });
      ring3(ctx, cam, { c: [0, 0.1, 0], r: 6.6 + 0.9 * outro, normal: [0.55, 0.62, 0.56], color: COL.greenHot, alpha: 0.52 * a, width: 2.4, seg: 120, arc: TAU * 0.82, spin: -0.2 * t, start: 0.4 });
      ring3(ctx, cam, { c: [0, 0.1, 0], r: 7.25 + 1.0 * outro, normal: [0.2, 0.78, -0.6], color: COL.green, alpha: 0.36 * a, width: 1.5, seg: 120, ticks: 60, tickLen: 0.15, tickColor: COL.greenHot, spin: 0.12 * t, start: 1.1 });
    }
    // scanner arc sweeping the outer globe
    if (front) {
      const sa = t * 1.5;
      const nn = [Math.cos(sa), 0.12 * Math.sin(t * 0.8), Math.sin(sa)];
      ring3(ctx, cam, { c: [0, 0.1, 0], r: Rm + 0.04, normal: nn, start: PI * 0.62 + 0.25 * Math.sin(t * 2.1), arc: 0.9, color: COL.amberHot, alpha: 0.92 * a, width: 3.0, seg: 26 });
      ring3(ctx, cam, { c: [0, 0.1, 0], r: Rm + 0.10, normal: [0.4, 0.86, 0.3], start: t * 0.8, arc: 0.5, color: COL.white, alpha: 0.5 * a, width: 1.6, seg: 20 });
    }
    // gantry pillars around the machine
    if (!front) {
      for (let k = 0; k < 6; k++) {
        const an = k * TAU / 6 + 0.45;
        const px = Math.cos(an) * 5.9, pz = Math.sin(an) * 5.9;
        line3(ctx, cam, [px, -2.6, pz], [px, 4.9, pz], { color: k % 2 ? COL.greenDim : COL.amberDim, alpha: 0.66 * a, width: 2.4, fade: false });
        line3(ctx, cam, [px * 0.97, -0.6, pz * 0.97], [px, -0.6, pz], { color: COL.greenMid, alpha: 0.4 * a, width: 1.6, fade: false });
        const beat = frac(t * 0.42 + k * 0.21);
        glow3(ctx, cam, [px, -2.6 + 7.5 * beat, pz], 4.2, k % 2 ? COL.greenHot : COL.amberHot, 0.6 * a);
      }
    }
  }
}

// the opening iris / scan bloom at the very end (73.8 → 74.12): bright, no black-out
function drawOutro(ctx, cam, t, S) {
  const o = smooth(clamp((t - 73.76) / 0.34));
  if (o <= 0.004) return;
  const A = S.A;
  softGlow(ctx, 1110, 470, 170 + 330 * o, COL.greenHot, 0.42 * o * A);
  softGlow(ctx, 1110, 470, 120 + 220 * o, COL.amberHot, 0.34 * o * A);
  softGlow(ctx, 1110, 470, 70 + 130 * o, COL.white, 0.40 * o * A);
  // single bright scan beam (not a row pattern): a crosshair flare sweeping open
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const half = 560 * o;
  line(ctx, 1110 - half, 470, 1110 + half, 470, COL.greenHot, 0.82 * o * A, 2.4);
  line(ctx, 1110 - half, 470, 1110 + half, 470, COL.green, 0.22 * o * A, 10);
  for (const sx of [-1, 1]) line(ctx, 1110 + sx * half, 452, 1110 + sx * half, 488, COL.white, 0.85 * o * A, 1.8);
  line(ctx, 1110, 470 - 200 * o, 1110, 470 + 200 * o, COL.greenHot, 0.38 * o * A, 1.8);
  line(ctx, 1110, 470 - 200 * o, 1110, 470 + 200 * o, COL.green, 0.14 * o * A, 7);
  ctx.restore();
  // expanding rings from the globe
  for (const [t0, col, rmax, w] of [[73.80, COL.greenHot, 3.3, 2.8], [73.90, COL.amberHot, 2.9, 2.2], [74.01, COL.white, 2.4, 2.2], [74.06, COL.greenHot, 1.9, 2.4]]) {
    const q = (t - t0) / 0.36;
    if (q <= 0 || q >= 1) continue;
    ring3(ctx, cam, { c: [0, 0.12, 0], r: 0.5 + rmax * easeOutCubic(q), normal: [0, 1, 0], color: col, alpha: 0.78 * (1 - q) * A, width: w, seg: 72 });
  }
  burst3(ctx, cam, [0, 0.12, 0], { n: 64, radius: 5.4, progress: clamp((t - 73.78) / 0.50), color: COL.greenHot, alpha: 0.92 * A, size: 2.4, seed: 71.9, gravity: 0.04 });
  burst3(ctx, cam, [0, 0.12, 0], { n: 44, radius: 4.6, progress: clamp((t - 73.80) / 0.50), color: COL.amberHot, alpha: 0.9 * A, size: 2.3, seed: 73.3, gravity: 0.05 });
  burst3(ctx, cam, [0, 0.12, 0], { n: 22, radius: 4.0, progress: clamp((t - 73.86) / 0.44), color: COL.white, alpha: 0.88 * A, size: 2.1, seed: 79.1, gravity: 0.04 });
}

/* ================================================================== B. main chamber scene */
let SC = null;

function sceneChamber(ctx, t, A) {
  const sat = satFill(t);
  const kp = clamp(pulseAt(t, 0.13, ['kick'], 0.9));
  const sn = clamp(pulseAt(t, 0.12, ['snare'], 0.9));
  const stimP = t >= T_STIM ? Math.exp(-(t - T_STIM) / 0.30) : 0;
  const satP = t >= T_SAT ? Math.exp(-(t - T_SAT) / 0.36) : 0;
  const exeP = t >= T_EXE ? Math.exp(-(t - T_EXE) / 0.26) : 0;
  const exe2P = t >= T_EXE2 ? Math.exp(-(t - T_EXE2) / 0.24) : 0;
  const trapP = t >= T_TRAPW ? Math.exp(-(t - T_TRAPW) / 0.30) : 0;
  const redA = smooth(clamp((t - T_EXE) / 0.10));
  const redFull = t >= T_EXE ? clamp((t - T_EXE) / 0.12) : 0;
  const cageA = smooth(clamp((t - T_TRAP) / 0.22));
  const outro = smooth(clamp((t - 73.76) / 0.32));
  const squeeze = smooth(clamp((t - T_TRAP) / 0.72));
  const happy = smooth(clamp((t - 67.72) / 0.50));
  const selA = smooth(clamp((t - (T_RUN + 0.02)) / 0.24)) * (1 - smooth(clamp((t - (T_EXE + 0.08)) / 0.3)));

  // v4 blocking: where the trio actually is at this moment (line → weave → carousel → smile
  // layout → orbit → rotating triangle → squeezed inside the cage / snow-globe)
  const blk = blocking(t);
  const meP = blk.me, youP = blk.you, coreP = blk.core;
  const bs = blk.bs, cs = blk.cs;

  // v5 camera: slow, held shots; only the impacts shake (no follow / no swoop)
  let cam = chamberCam(t);
  const shakeAmp = 0.004 + 0.010 * kp + 0.030 * stimP + 0.038 * satP + 0.085 * exeP + 0.060 * exe2P + 0.035 * trapP;
  cam = shakeCam(cam, t, shakeAmp, 73, 31);

  const S = {
    cam, t, A, sat, kp, sn, stimP, satP, exeP, exe2P, trapP, redA, redFull, cageA, outro, happy, selA,
    meP, youP, coreP, bs, cs,
  };
  S.pME = cam.project(meP); S.pYOU = cam.project(youP); S.pCORE = cam.project(coreP);
  SC = S;

  const kpT = clamp(pulseAt(t, 0.24, ['kick'], 0.9));
  // S2 (core close-up) is kept clean: the room (floor, dais, orbit ring, far rings, network)
  // fades in while the camera cranes up and out, so the first 0.6 s is only the golden core
  // with ME and YOU arriving as two small lights.
  const roomA = smooth(clamp((t - 61.18) / 0.48));

  // ---------- atmosphere
  softGlow(ctx, 1110, 500, 780, COL.amber, (0.045 + 0.055 * sat + 0.10 * satP) * A * (1 - 0.5 * cageA));
  softGlow(ctx, 1110, 470, 430, COL.greenMid, 0.055 * A * (1 - 0.3 * cageA));
  dust3(ctx, cam, t, { n: 40, spread: [17, 10, 15], center: [0, 0.6, -2], color: COL.greenHot, alpha: 0.24 * A, size: 1.35, drift: 0.25, seed: 93.7 });
  dust3(ctx, cam, t, { n: 28, spread: [13, 8, 12], center: [0, 0.4, 0], color: COL.amberHot, alpha: 0.26 * A, size: 1.4, drift: 0.35, seed: 97.3 });

  // faint chamber floor + circular dais
  grid3(ctx, cam, { y: -1.62, x0: -10, x1: 10, z0: -7, z1: 10, nx: 16, nz: 12, color: COL.greenDim, alpha: 0.25 * A * roomA, width: 1 });
  ring3(ctx, cam, { c: [0, -1.36, 0], r: 2.42, normal: [0, 1, 0], color: COL.greenMid, alpha: 0.44 * A * roomA * (1 - 0.4 * cageA), width: 1.3, seg: 84, ticks: 48, tickLen: 0.13, tickColor: COL.green, spin: 0.05 * t });
  ring3(ctx, cam, { c: [0, -1.36, 0], r: 1.3, normal: [0, 1, 0], color: COL.green, alpha: 0.26 * A * roomA * (1 - 0.4 * cageA), width: 1.0, seg: 68, spin: -0.12 * t });
  for (let k = 0; k < 12; k++) {
    const an = k / 12 * TAU + 0.05 * t;
    line3(ctx, cam, [Math.cos(an) * 1.3, -1.36, Math.sin(an) * 1.3], [Math.cos(an) * 2.42, -1.36, Math.sin(an) * 2.42], { color: COL.greenDim, alpha: 0.28 * A * roomA * (1 - 0.4 * cageA), width: 1.0 });
  }
  // far gantry rings (only read in the wide / high / pull-out shots — extra depth layer)
  {
    const fa = roomA * smooth(clamp((t - 61.45) / 0.5)) * A * (1 - 0.6 * cageA);
    if (fa > 0.004) {
      ring3(ctx, cam, { c: [0, 0.1, 0], r: 6.9, normal: [0.16, 0.86, 0.48], color: COL.greenDim, alpha: 0.28 * fa, width: 1.5, seg: 120, ticks: 90, tickLen: 0.2, tickColor: COL.greenMid, spin: 0.07 * t });
      ring3(ctx, cam, { c: [0, 0.1, 0], r: 8.4, normal: [0.52, 0.68, 0.52], color: COL.blueDim, alpha: 0.30 * fa, width: 1.3, seg: 120, arc: TAU * 0.72, spin: -0.06 * t, start: 0.7 });
    }
  }

  // ---------- outer orbit ring: faint guide → targeting ring for OTHER CANDIDATES → fade under cage
  const candBlend = smooth(clamp((t - (T_RUN + 0.02)) / 0.25));
  ring3(ctx, cam, {
    c: [0, 0.08, 0], r: ORBIT_R, normal: ORBIT_N,
    color: candBlend > 0.05 ? COL.amber : COL.greenDim,
    alpha: (0.28 + 0.42 * candBlend) * A * roomA * (1 - 0.8 * cageA),
    width: 1.2 + 0.9 * candBlend, seg: 112, ticks: 84, tickLen: 0.12,
    tickColor: candBlend > 0.05 ? COL.amberHot : COL.green,
    spin: candSpin(t), start: CAND_A0,
  });
  ring3(ctx, cam, { c: [0, 0.08, 0], r: ORBIT_R + 0.42, normal: [0.55, 0.72, 0.38], color: COL.blue, alpha: 0.17 * A * roomA * (1 - cageA), width: 1.2, seg: 96, arc: TAU * 0.74, spin: -0.16 * t, start: 0.8 });

  // ---------- policy network (ME = input side, YOU = output side) — behind the bodies
  const netCol = mixHex(COL.green, RED.main, 0.52 * redA);
  const netAcc = mixHex(COL.blueHot, RED.hot, 0.5 * redA);
  const netA = (0.36 + 0.12 * sat + 0.20 * stimP + 0.12 * satP + 0.08 * kpT) * (1 - 0.52 * cageA) * smooth(clamp((t - 61.06) / 0.52));
  const netGY = (t < T_EXE ? 1 : 1 - 0.55 * redA);
  neuralField(ctx, cam, {
    center: [0, 0.2, -0.25], size: [4.5, 2.62, 2.3], layers: [4, 7, 9, 6, 3], t,
    color: netCol, accent: netAcc, alpha: netA * A, nodeR: 1.9, activity: 0.62 + 0.30 * sat + 0.5 * stimP + 0.25 * kpT,
    seed: 11, ry: 0.17 * Math.sin(t * 0.35) - 0.06, rx: 0.07 * Math.sin(t * 0.30 + 0.7) + 0.05 * (1 - netGY),
    pulses: 9, connections: 0.72,
  });
  // far echo of the network for depth (dim, larger, no pulses)
  {
    const ga = (0.11 + 0.07 * sat) * (1 - 0.5 * cageA) * A * roomA;
    if (ga > 0.01) {
      neuralField(ctx, cam, {
        center: [0.2, 0.4, -3.0], size: [8.6, 4.0, 2.0], layers: [3, 5, 5, 3], t: t * 0.7,
        color: COL.greenDim, accent: COL.blueDim, alpha: ga, nodeR: 2.0, activity: 0.5, seed: 29,
        ry: -0.28 + 0.1 * Math.sin(t * 0.3), rx: 0.1, pulses: 0, connections: 0.5,
      });
    }
  }

  // ---------- gauge ring (back)
  drawGauge(ctx, cam, t, S);

  // ---------- cage / shells back halves
  drawCage(ctx, cam, t, S, false);
  drawShells(ctx, cam, t, S, false);

  // ---------- execution slash sits behind the pair, in the old world's plane
  drawExecution(ctx, cam, t, S);   // (includes front blade arc; harmless before bodies because it lives at r≈4.15 or z=-1.35)

  // ---------- stimulation stream + reward body
  drawTokens(ctx, cam, t, S);
  drawME(ctx, cam, t, S);
  drawYOU(ctx, cam, t, S);
  drawCore(ctx, cam, t, S);

  // ---------- rings & bursts
  drawRewardFX(ctx, cam, t, S);
  drawCandidates(ctx, cam, t, S);

  // ---------- cage / shells front halves (bars in front of the pair: this is the cage)
  drawCage(ctx, cam, t, S, true);
  drawShells(ctx, cam, t, S, true);

  // ---------- outro bloom
  drawOutro(ctx, cam, t, S);
}

/* ================================================================== C. 2D layers: scrims, labels, lyrics, bands */
// how "on" is a bottom keyword band right now (0..1), used by the scrim and the stage readout
function bandLevel(t) {
  let band = 0;
  band = Math.max(band, wv(t, T_STIM - 0.06, 63.28, 0.12, 0.22));
  band = Math.max(band, wv(t, T_SAT - 0.06, 66.66, 0.12, 0.22));
  band = Math.max(band, wv(t, T_EXE - 0.06, 70.68, 0.12, 0.22));
  band = Math.max(band, wv(t, T_SIM - 0.06, 74.4, 0.12, 0.22));
  return band;
}

function bandScrim(ctx, t) {
  const appear = smooth(clamp((t - 61.62) / 0.24));
  if (appear <= 0.004) return;
  const band = bandLevel(t);
  const a = appear * (0.46 + 0.54 * band);
  const g = ctx.createLinearGradient(0, 730, 0, 1012);
  g.addColorStop(0, 'rgba(4,9,7,0)');
  g.addColorStop(0.16, `rgba(4,9,7,${0.60 * a})`);
  g.addColorStop(0.34, `rgba(4,9,7,${0.86 * a})`);
  g.addColorStop(0.62, `rgba(4,9,7,${0.95 * a})`);
  g.addColorStop(1, `rgba(4,9,7,${0.96 * a})`);
  ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 730, W, 350); ctx.restore();
}

// soft elliptical ink pool under the lyric column (no hard rectangle edges when the stage is bright)
function softLyricScrim(ctx, a) {
  if (a <= 0.003) return;
  ctx.save();
  ctx.translate(300, 378); ctx.scale(1, 0.58);
  const g = ctx.createRadialGradient(0, 0, 20, 0, 0, 560);
  g.addColorStop(0, `rgba(4,9,7,${0.95 * a})`);
  g.addColorStop(0.30, `rgba(4,9,7,${0.93 * a})`);
  g.addColorStop(0.50, `rgba(4,9,7,${0.87 * a})`);
  g.addColorStop(0.62, `rgba(4,9,7,${0.72 * a})`);
  g.addColorStop(0.72, `rgba(4,9,7,${0.47 * a})`);
  g.addColorStop(0.82, `rgba(4,9,7,${0.21 * a})`);
  g.addColorStop(0.92, `rgba(4,9,7,${0.06 * a})`);
  g.addColorStop(1, 'rgba(4,9,7,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 560, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawScrims(ctx, t) {
  // handoff: union's rectangular lyric backing is exact at 60.0; as the dive starts it
  // cross-fades to a soft elliptical pool so bright scans never reveal a rectangle edge.
  const k = smooth(clamp((t - 60.44) / 0.34));
  if (k < 0.999) lyricBacking(ctx, 0.86 * (1 - k), 236, 582, 930);
  if (k > 0.001) softLyricScrim(ctx, k);
  bandScrim(ctx, t);
}

// 3D-anchored labels: ME / YOU, REWARD +x.xxx, ONLY YOU / USER: HAPPY, and YOU's smile
function drawSceneLabels(ctx, t) {
  const S = SC; if (!S) return;
  const { cam, A, sat, kp, happy, stimP, satP, redA, cageA, meP, youP, coreP, pME, pYOU, pCORE, selA } = S;
  const lblA = smooth(clamp((t - 61.26) / 0.32)) * (1 - smooth(clamp((t - 70.30) / 0.30))) * A;
  const zM = pME ? pME[2] : 7, zY = pYOU ? pYOU[2] : 7, zC = pCORE ? pCORE[2] : 7;
  const scM = cam.f / zM, scY = cam.f / zY, scC = cam.f / zC;

  // ME label tucked to the left of ME's shell — unless that would sit in the lyric column,
  // in which case it drops below the orb. YOU label rides above the crystal.
  if (pME) {
    let mx = pME[0] - 0.78 * scM - 10, my = pME[1] + 4, mal = 'right';
    if (mx < 850 && my > 225 && my < 480) { mx = pME[0]; my = pME[1] + 0.86 * scM + 16; mal = 'center'; }
    tag(ctx, 'ME', clamp(mx, 130, 1790), clamp(my, 110, 900), { size: 11, color: COL.greenHot, alpha: 0.92 * lblA, tracking: 2.6, bed: 1.0, align: mal });
  }
  if (pYOU) tag(ctx, 'YOU', clamp(pYOU[0] + 0.10 * scY, 900, 1780), clamp(pYOU[1] - 0.96 * scY - 8, 100, 900), { size: 11, color: COL.blueHot, alpha: 0.92 * lblA, tracking: 2.6, bed: 1.0 });

  // REWARD +x.xxx floating above the reward core
  {
    const ra = smooth(clamp((t - 61.34) / 0.30)) * (1 - smooth(clamp((t - T_EXE - 0.02) / 0.18)));
    if (pCORE && ra > 0.004) {
      const rew = t < T_STIM ? 0.16 + 0.84 * smooth(clamp((t - 61.42) / (T_STIM - 61.42))) : 1;
      const val = Math.min(1, rew);
      const str = 'REWARD  +' + val.toFixed(3);
      // cap the offset in close-ups so the tag can never climb into the lyric column
      const yy = clamp(pCORE[1] - Math.min(0.82 * scC * (1 + 0.42 * stimP + 0.25 * satP), 190) - 18, 100, 900);
      const lx = clamp(pCORE[0], 900, 1340);
      if (Math.abs(t - T_STIM) < 0.5) softGlow(ctx, pCORE[0], yy, 110, COL.amberHot, 0.26 * stimP * ra);
      tag(ctx, str, lx, yy, { size: 11.5, color: GOLD, alpha: (0.84 + 0.14 * satP) * ra, tracking: 2.1, bed: 1.0 });
      // tiny pointer under the label
      line(ctx, lx, yy + 8, lx, yy + 20, COL.amber, 0.5 * ra, 1);
    }
  }

  // ONLY YOU — a blue charm under YOU when "only" lands (64.72) and again during EXECUTION
  {
    let oa = 0, ocol = COL.blueHot;
    if (t >= T_ONLYW && t < T_HAPPY + 0.02) oa = smooth(clamp((t - T_ONLYW) / 0.18)) * (1 - smooth(clamp((t - (T_HAPPY - 0.08)) / 0.12)));
    else if (t >= T_EXE + 0.02 && t < T_TRAP + 0.06) { oa = smooth(clamp((t - (T_EXE + 0.04)) / 0.14)) * (1 - smooth(clamp((t - (T_TRAP - 0.02)) / 0.12))); ocol = happy > 0.5 ? COL.blueHot : COL.blueHot; }
    if (pYOU && oa > 0.004) {
      const yy = clamp(pYOU[1] + 0.92 * scY + 24, 150, t >= T_SAT ? 704 : 900);
      const xx = clamp(pYOU[0], 960, 1720);
      const w = 44;
      line(ctx, xx - w - 26, yy - 4, xx - w, yy - 4, ocol, 0.62 * oa, 1.2);
      line(ctx, xx + w, yy - 4, xx + w + 26, yy - 4, ocol, 0.62 * oa, 1.2);
      tag(ctx, 'ONLY YOU', xx, yy, { size: 11.5, color: ocol, alpha: 0.95 * oa, tracking: 3.0, bed: 1.0 });
    }
  }

  // YOU's affect: growing smile (66.55 → 68.72) then the HAPPY stamp on 68.15
  {
    // a gentle content smile appears with the SATISFACTION close-up and blooms into the big
    // smile as "make you happy" lands (68.15) — the affect readout rises with it.
    const fa = smooth(clamp((t - 66.26) / 0.42)) * (1 - smooth(clamp((t - 68.74) / 0.18)));
    if (pYOU && fa > 0.004) {
      const x = pYOU[0] + 2, y = pYOU[1] + 6;
      const sm = 0.27 + 0.73 * smooth(clamp((t - 66.34) / 2.0));
      const pop = t >= T_HAPPYW ? Math.exp(-(t - T_HAPPYW) / 0.24) : 0;
      const fs = clamp(scY / 205, 0.78, 2.1);   // the face scales with YOU's projected size (close-up!)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      // eyes (happy closed arcs)
      for (const sx of [-1, 1]) {
        const ex = x + sx * 34 * fs;
        ctx.strokeStyle = rgba(COL.blueHot, 0.34 * fa); ctx.lineWidth = 10 * fs;
        ctx.beginPath(); ctx.arc(ex, y - 14 * fs, 11 * fs, PI * 1.10, PI * 1.90); ctx.stroke();
        ctx.strokeStyle = rgba(COL.white, 0.9 * fa); ctx.lineWidth = 3.0 * fs;
        ctx.beginPath(); ctx.arc(ex, y - 14 * fs, 11 * fs, PI * 1.10, PI * 1.90); ctx.stroke();
      }
      // smile
      const w = 46 * fs, depth = (10 + 34 * sm + 6 * pop) * fs;
      ctx.strokeStyle = rgba(COL.blueHot, 0.36 * fa); ctx.lineWidth = 12 * fs;
      ctx.beginPath(); ctx.moveTo(x - w, y + 12 * fs); ctx.quadraticCurveTo(x, y + 12 * fs + depth * 1.9, x + w, y + 12 * fs); ctx.stroke();
      ctx.strokeStyle = rgba(COL.white, (0.86 + 0.14 * pop) * fa); ctx.lineWidth = 3.4 * fs;
      ctx.beginPath(); ctx.moveTo(x - w, y + 12 * fs); ctx.quadraticCurveTo(x, y + 12 * fs + depth * 1.9, x + w, y + 12 * fs); ctx.stroke();
      ctx.restore();
      if (t >= T_HAPPYW) {
        const ha = smooth(clamp((t - T_HAPPYW) / 0.14)) * (1 - smooth(clamp((t - (T_RUN - 0.02)) / 0.12)));
        tag(ctx, 'USER: HAPPY', clamp(x, 960, 1720), clamp(y + 0.92 * scY + 26 - 8, 200, 704), { size: 12, color: COL.blueHot, alpha: 0.96 * ha, tracking: 2.6, bed: 1.0 });
      }
    }
  }

  // selection bracket note (68.68 → 69.65): small amber "CANDIDATES" cue near the ring is in the cluster;
  // add a tiny "TARGETS LOCKED" tag at the ring's right side for legibility of the strike logic
  if (t >= T_RUN + 0.28 && t < T_EXE) {
    const sa = smooth(clamp((t - (T_RUN + 0.30)) / 0.18)) * (1 - smooth(clamp((t - (T_EXE - 0.06)) / 0.10)));
    let best = null;
    for (let k = 0; k < 36; k++) {
      const pp = cam.project(ringPoint([0, 0.08, 0], ORBIT_R + 0.22, ORBIT_N, k / 36 * TAU));
      if (pp && pp[0] > 930 && pp[0] < 1300 && (!best || pp[1] < best[1])) best = pp;
    }
    if (best && sa > 0.004) tag(ctx, 'TARGETS LOCKED', clamp(best[0], 980, 1240), best[1] - 18, { size: 10.5, color: GOLD, alpha: 0.86 * sa * A, tracking: 2.3, bed: 1.0, align: 'center' });
  }
}

function drawOverlines(ctx, t) {
  // union's U.05 continues to its own fade (identical alpha at 60.0)
  if (t < 60.40) {
    const a = smooth(clamp((t - (58.98 - 0.02)) / 0.11)) * (1 - clamp((t - (60.40 - 0.10)) / 0.08));
    if (a > 0.001) overline(ctx, 'U.05', 'UNION / ARMED — AWAITING INPUT', a, COL.greenHot, 'ACT 04 / UNION');
    return;
  }
  const ACT = [
    [60.42, 61.82, 'S.01', 'REWARD LOOP / HAPPINESS', COL.amber, 'ACT 05 / STIMULATION'],
    [61.82, 65.74, 'S.02', 'STIMULATION / SATISFACTION', COL.amberHot, 'ACT 05 / STIMULATION'],
    [65.74, 69.70, 'S.03', 'ONLY SIGNAL / USER AFFECT', COL.greenHot, 'ACT 05 / STIMULATION'],
    [69.68, 70.42, 'S.04', 'EXECUTION / AUTHORIZED', RED.main, 'ACT 05 / STIMULATION'],
    [70.42, 73.16, 'S.05', 'CONTAINMENT / CLOSED', COL.amberHot, 'ACT 05 / STIMULATION'],
    [73.16, 74.30, 'S.06', 'SIMULATION / NESTED', COL.greenHot, 'ACT 05 / STIMULATION'],
  ];
  for (const [s, e, code, label, col, right] of ACT) {
    if (t < s - 0.02 || t > e) continue;
    const a = smooth(clamp((t - (s - 0.02)) / 0.11)) * (1 - clamp((t - (e - 0.10)) / 0.08));
    if (a > 0.003) overline(ctx, code, label, a, col, right);
  }
}

function stageReadout(ctx, t, sat) {
  let txt, col;
  if (t < 60.44) { txt = 'TERMINAL  /  ARMED'; col = COL.greenHot; }
  else if (t < T_STIM) { txt = 'REWARD LOOP  /  ACTIVE'; col = COL.amberHot; }
  else if (t < T_SAT) { txt = 'SATISFACTION  /  ' + String(Math.round(sat * 100)).padStart(3, '0') + '%'; col = COL.amberHot; }
  else if (t < T_EXE) {
    if (t < T_RUN) { txt = t < T_HAPPYW ? 'USER AFFECT  /  RISING' : 'USER AFFECT  /  HAPPY'; col = t < T_HAPPYW ? COL.blue : COL.blueHot; }
    else { txt = 'CANDIDATES  /  07'; col = COL.amberHot; }
  }
  else if (t < T_TRAP) { txt = 'EXECUTION  /  AUTHORIZED'; col = RED.hot; }
  else if (t < T_SIM) { txt = 'CONTAINMENT  /  SEALED'; col = COL.amberHot; }
  else { txt = 'SIMULATION  /  NESTED'; col = COL.greenHot; }
  // the big Bodoni band owns the lower-right corner while it is up: let the readout step back
  const ra = 1 - 0.93 * bandLevel(t);
  mono(ctx, txt, 1774, 934, { size: 10, color: col, alpha: 0.64 * ra, align: 'right', tracking: 2.2, weight: 500 });
  mono(ctx, t < 60.44 ? 'NODE 04 / UNION' : 'NODE 05 / STIMULATION', 1774, 912, { size: 9.2, color: COL.whiteDim, alpha: 0.38 * ra, align: 'right', tracking: 2.0 });
}

// union's armed prompt, fading as the command is "run" (60.34 → 60.60)
function drawPrompt(ctx, t, a) {
  if (a <= 0.003 || t < 58.96) return;
  inkPool(ctx, 1110, 852, 430, 84, 0.84 * a);
  const fs = 26, cmd = 'world.execute(me);';
  const fo = { family: FONT.mono, size: fs, weight: 500 };
  setFont(ctx, fo); setTracking(ctx, 1.2);
  const cw = ctx.measureText(cmd).width;
  setTracking(ctx, 0);
  const gw = measureText(ctx, '>', { ...fo, tracking: 0 }).width;
  const gap1 = 12, gap2 = 9, curW = 12, curH = 28;
  const total = gw + gap1 + cw + gap2 + curW;
  const x0 = 1110 - total / 2, by = 860;
  mono(ctx, 'TERMINAL ARMED  /  AWAITING INPUT', 1110, 818, { size: 10.5, color: COL.green, alpha: 0.86 * a, align: 'center', tracking: 3.0, weight: 500 });
  line(ctx, x0 - 46, 886, x0 + total + 46, 886, COL.greenDim, 0.55 * a, 1);
  line(ctx, x0 - 46, 878, x0 - 46, 892, COL.green, 0.7 * a, 1.2);
  line(ctx, x0 + total + 46, 878, x0 + total + 46, 892, COL.green, 0.7 * a, 1.2);
  mono(ctx, '>', x0, by, { size: fs, color: COL.greenHot, alpha: 0.98 * a, weight: 500, tracking: 1.2 });
  mono(ctx, cmd, x0 + gw + gap1, by, { size: fs, color: COL.white, alpha: 0.98 * a, weight: 500, tracking: 1.2 });
  ctx.save();
  ctx.fillStyle = rgba(COL.greenHot, 0.95 * a);
  ctx.fillRect(x0 + gw + gap1 + cw + gap2, by - 23, curW, curH);
  ctx.restore();
}

// bottom keyword band (Bodoni), faster reveal than bandKeyword so the word is landed by ~0.32 s
function keywordBand(ctx, t, o) {
  const {
    str, start, out = null, outDur = 0.16, maxSize = 232, label = '', index = '', color = COL.white,
    maxW = 1640, tracking = 5, y = 956, accent = COL.green, labelColor = null, indexColor = null,
  } = o;
  if (t < start) return;
  const outA = out != null ? 1 - easeInCubic(clamp((t - out) / outDur)) : 1;
  if (outA <= 0.001) return;
  const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking }, maxW, maxSize);
  const a = easeOutCubic(clamp((t - start) / 0.34));
  ctx.save(); ctx.globalAlpha = outA;
  line(ctx, 92, 748, 92 + (1828 - 92) * a, 748, COL.greenDim, 0.58, 1);
  line(ctx, 92, 748, 92 + 64 * a, 748, accent, 0.95, 1.8);
  mono(ctx, label, 150, 731, { size: 11.5, color: labelColor || accent, alpha: 0.92, tracking: 2.2, weight: 500 });
  mono(ctx, index, 1828, 731, { size: 10.5, color: indexColor || COL.whiteDim, alpha: 0.62, align: 'right', tracking: 1.9 });
  ctx.restore();
  displayWord(ctx, str, 148, y, t, start, {
    family: FONT.display, size, tracking, color, weight: 500, align: 'left',
    tOut: out, outDur, stagger: 0.004, dur: 0.205, rise: 30, scale: 0.955,
  });
}

function drawBands(ctx, t) {
  keywordBand(ctx, t, {
    str: 'STIMULATIONS', start: T_STIM, out: T_THEN + 0.02, outDur: 0.15, maxSize: 240, maxW: 1650, tracking: 6,
    label: 'OUTPUT 09 / STIMULATIONS', index: 'REWARD  +1.000  /  ALL FOR YOU', color: COL.amberHot,
    accent: COL.amber, labelColor: COL.amberHot, indexColor: COL.amberHot,
  });
  keywordBand(ctx, t, {
    str: 'SATISFACTION', start: T_SAT, out: T_HAPPY + 0.04, outDur: 0.14, maxSize: 240, maxW: 1650, tracking: 6,
    label: 'OUTPUT 10 / SATISFACTION', index: 'SATISFACTION  =  100.000%', color: COL.white,
    accent: COL.amber, labelColor: COL.amberHot, indexColor: COL.amberHot,
  });
  keywordBand(ctx, t, {
    str: 'EXECUTION', start: T_EXE, out: T_TRAP + 0.04, outDur: 0.14, maxSize: 248, maxW: 1640, tracking: 9,
    label: 'OUTPUT 11 / EXECUTION', index: 'AUTHORIZED  /  FOR YOU', color: RED.hot,
    accent: RED.main, labelColor: RED.main, indexColor: RED.hot,
  });
  keywordBand(ctx, t, {
    str: 'SIMULATION', start: T_SIM, out: 74.02, outDur: 0.09, maxSize: 244, maxW: 1650, tracking: 6,
    label: 'OUTPUT 12 / SIMULATION', index: 'WORLD 011  /  LAYER 03 OF 07', color: COL.white,
    accent: COL.greenHot, labelColor: COL.greenHot, indexColor: COL.greenHot,
  });
}

function drawLyrics(ctx, t) {
  // L25 "If I can": continues union's line exactly (If greenHot / I white), can at 60.04; clears before L26
  if (t < 60.36) drawLyric(ctx, t, 'L25', { wordDur: 0.12, rise: 14, out: 60.24, outDur: 0.07 });

  // "If I can / give you all the" → STIMULATIONS
  if (t >= 60.30 && t < 62.16) {
    const out = T_STIM + 0.26, outDur = 0.12;
    drawLyric(ctx, t, 'L26', { x: 148, y: 320, size: 82, maxW: 700, out, outDur });
    drawLyric(ctx, t, 'L27', { x: 148, y: 402, size: 67, maxW: 720, out, outDur, colors: { give: COL.amberHot, you: COL.white, all: COL.white, the: COL.amberHot } });
  }
  // "Then I can / Then I can be your only" → SATISFACTION
  if (t >= 63.01 && t < 66.08) {
    const out = T_SAT + 0.26, outDur = 0.14;
    drawLyric(ctx, t, 'L29', { x: 148, y: 320, size: 82, maxW: 700, out, outDur });
    drawLyric(ctx, t, 'L30', { x: 148, y: 402, size: 67, maxW: 720, out, outDur, colors: { be: COL.amberHot, your: COL.amberHot, only: COL.blueHot } });
  }
  // "If I can make you happy" → "I will run the" → EXECUTION
  if (t >= 66.38 && t < 68.72) {
    drawLyric(ctx, t, 'L32', { x: 148, y: 326, size: 78, maxW: 690, out: T_RUN - 0.06, outDur: 0.09, colors: { make: COL.amberHot, you: COL.blueHot, happy: COL.blueHot } });
  }
  if (t >= 68.64 && t < 70.02) {
    drawLyric(ctx, t, 'L33', { x: 148, y: 326, size: 84, maxW: 690, out: T_EXE + 0.22, outDur: 0.12, colors: { run: RED.hot, the: COL.white } });
  }
  // "Though we are trapped / In this strange strange" → SIMULATION
  if (t >= 70.38 && t < 73.34) {
    const out = T_SIM + 0.02, outDur = 0.10;
    drawLyric(ctx, t, 'L35', { x: 148, y: 320, size: 76, maxW: 700, out, outDur, colors: { trapped: COL.amberHot } });
    drawLyric(ctx, t, 'L36', { x: 148, y: 402, size: 66, maxW: 660, out, outDur, colors: { 2: COL.greenHot, 3: COL.greenHot } });
  }
}

/* ================================================================== D. base mood */
const WARMK = [[60.0, 0.28], [60.5, 0.30], [61.0, 0.42], [61.5, 0.24], [61.86, 0.34], [62.2, 0.28], [65.78, 0.38], [66.2, 0.28], [68.68, 0.22], [69.6, 0.08], [69.7, 0.10], [70.42, 0.14], [71.94, 0.16], [73.18, 0.24], [74.12, 0.28]];
const DANGERK = [[69.64, 0], [69.70, 0.55], [70.42, 0.26], [71.94, 0.22], [73.12, 0.18], [73.24, 0]];

/* ================================================================== MAIN */
export function drawStim(ctx, t) {
  const tt = clamp(t, T0, T_END - 0.001);
  ctx.save();
  SC = null;

  const warm = track(tt, WARMK);
  const danger = tt < T_EXE ? 0 : track(tt, DANGERK);
  base(ctx, tt, { grid: 0.42, warm, danger });

  const tabA = 1 - smooth(clamp((tt - 60.94) / 0.38));
  // start the chamber fade slightly before the tableau has fully left so the dive never dips dark
  const chA = smooth(clamp((tt - 60.92) / 0.20));

  // ---------- 3D
  if (tabA > 0.002) sceneTableau(ctx, tt, tabA);
  if (chA > 0.002) {
    ctx.save(); ctx.globalAlpha = chA; sceneChamber(ctx, tt, chA); ctx.restore();
  }
  drawPassage(ctx, tt);

  // ---------- scrims
  drawScrims(ctx, tt);

  // ---------- anchored labels, smile, instrument column
  if (chA > 0.02) drawSceneLabels(ctx, tt);
  drawCluster(ctx, tt, satFill(tt), tt >= T_SAT ? Math.exp(-(tt - T_SAT) / 0.36) : 0);

  // ---------- typography
  drawOverlines(ctx, tt);
  stageReadout(ctx, tt, satFill(tt));
  drawPrompt(ctx, tt, 1 - smooth(clamp((tt - 60.34) / 0.26)));
  drawLyrics(ctx, tt);
  drawBands(ctx, tt);

  ctx.restore();
}

// v8 — trialArena.js : THE HIGH COURT / EXECUTION HALL (shared stage, 125.86–162.76)
//
// One continuous setting for STATE 14 (ILLEGAL ARGUMENTS) and STATE 15 (EXECUTION / COUNT TO SIX):
//   · a colossal GOD: screen-anchored eye + crowned halo + hooded silhouette behind the court
//   · a giant balance (ME green core + YOU blue crystal in the left pan, GOD's gold sun + ∞ right)
//   · 12 tall execution gates on the floor ring, raised from the abyss at 137.55 and armed 01→12
//   · a vast circular court: giant law rings, 12 seams, colonnade of spires, floating stairs, star abyss
//   · 147.62 → the SAME hall keeps going: each armed gate fires in turn (blade / red pillar / gaze /
//     chain / shock), the eye reddens and the balance reacts; 159.08 → the six front gates are raised
//     into the six-tongue tribunal (EIN · DOS · TROIS · NE · FEM · LIU); 161.82 → the centre seal.
//
// Exports: timing constants, helpers, cameraAt(t), drawArena(ctx, t) → per-frame state.
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, rgba, hash1, mixHex,
  easeInCubic, easeOutCubic, easeInOutCubic,
  line, dot, mono, FONT, measureText,
} from '../lib.js';
import {
  orbitCam, shakeCam, V3, rotX, rotY, rotZ,
  line3, poly3, glowPoly3, glow3, sphere3, ring3, grid3,
  ribbon3, dust3, burst3, plane3,
} from './engine3d.js';
import { softGlow, RED } from '../after/common.js';
import { pulseAt, energyAt, ACCENTS_SORTED, lineOf, CUE } from '../after/cues.js';

/* ================================================================== timing (all from cues) */
export const T0 = 125.86;
export const TP4 = 147.62;
export const T1 = 162.76;

const L77 = lineOf('L77'), L78 = lineOf('L78'), L79 = lineOf('L79');
export const T_CH = L77.words[0].start;        // 125.89 Challenging
export const W_YOUR = L77.words[1].start;      // 127.27 your
export const W_GOD = L77.words[2].start;       // 127.73 God
export const T_SOME = L78.words[0].start;      // 129.08 You
export const W_HAVE = L78.words[1].start;
export const W_MADE = L78.words[2].start;
export const W_ANY = L78.words[3].start;       // 130.50 some
export const T_ILL = L79.words[0].start;       // 131.50 ILLEGAL
export const T_ARGS = L79.words[1].start;      // 132.64 ARGUMENTS
export const T_ILL_END = L79.words[1].end;     // 133.62
export const T_EXE = CUE.exeStart;             // 147.66
export const T_CD = T_EXE - 3.0;               // 144.66  T−03
export const T_RISE = 137.55;                  // 12 execution gates rise from the abyss
export const T_VERDICT = 133.76;               // "God is always true."
export const T_SEAL = 135.58;                  // APPEAL: DENIED slam
export const T_PROT = 137.70;                  // EXECUTION PROTOCOL 0x0E
export const CD_T = [T_CD, 145.70, 146.62, 147.34];   // T−03 / T−02 / T−01 / T−00

export const ARM_T = (() => {
  const ks = ACCENTS_SORTED.filter(a => a.k === 'kick' && a.t > T_ILL_END + 0.02 && a.t <= T_EXE - 2.95);
  const ts = ks.slice(-12).map(a => a.t);
  if (ts.length === 12) return ts;
  return Array.from({ length: 12 }, (_, i) => T_EXE - 3.0 - (11 - i) * 0.5);
})();
export const OPS = ['LOCK AXIOM', 'BIND ME', 'BIND YOU', 'SEAL APPEAL', 'NULL OPINION', 'FREEZE WORLD',
  'LOAD GATE', 'SPIN GATE', 'ALIGN BLADE', 'CHECK GOD', 'FINAL LOCK', 'ARM ALL 12'];

// 12 EXECUTION rounds (L80–L91) — 147.66 … 158.23
export const ROUND_T = Array.from({ length: 12 }, (_, i) => lineOf('L' + (80 + i)).start);
export const CNT_DEF = [
  { id: 'L92', word: 'EIN', ord: '01', name: 'GERMAN', lang: 'DE', native: '' },
  { id: 'L93', word: 'DOS', ord: '02', name: 'SPANISH', lang: 'ES', native: '' },
  { id: 'L94', word: 'TROIS', ord: '03', name: 'FRENCH', lang: 'FR', native: '' },
  { id: 'L95', word: 'NE', ord: '04', name: 'KOREAN', lang: 'KO', native: '넷' },
  { id: 'L96', word: 'FEM', ord: '05', name: 'SWEDISH', lang: 'SV', native: '' },
  { id: 'L97', word: 'LIU', ord: '06', name: 'CHINESE', lang: 'ZH', native: '六' },
].map(d => ({ ...d, t: lineOf(d.id).start, ln: lineOf(d.id) }));
export const CNT_T = CNT_DEF.map(c => c.t);     // 159.08 … 161.22
export const FINAL_T = lineOf('L98').start;    // 161.82
export const T_P7 = 158.86;                    // hall starts to re-form for the six tongues

/* ================================================================== small helpers */
export const pad2 = (n) => String(Math.max(0, n)).padStart(2, '0');
export const pad4 = (n) => String(Math.max(0, Math.round(n))).padStart(4, '0');
export const frac = (x) => x - Math.floor(x);
export const wv = (t, a, b, fi = 0.16, fo = 0.16) => smooth(clamp((t - a) / fi)) * (1 - smooth(clamp((t - (b - fo)) / fo)));
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (i < n - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  const u = easeInOutCubic(clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0])));
  return lerp(a[1], b[1], u);
}
export function track3(t, keys) {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2], keys[0][3]];
  const n = keys.length;
  if (t >= keys[n - 1][0]) return [keys[n - 1][1], keys[n - 1][2], keys[n - 1][3]];
  let i = 0;
  while (i < n - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  const u = easeInOutCubic(clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0])));
  return [lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)];
}
export function armedAt(t) { let n = 0; for (let i = 0; i < 12; i++) if (t >= ARM_T[i] - 0.0005) n = i + 1; return n; }
export function cdIndex(t) { let k = -1; for (let i = 0; i < 4; i++) if (t >= CD_T[i] - 0.0005) k = i; return Math.max(0, k); }
export function armPulseAt(t) {
  const n = armedAt(t);
  if (!n) return 0;
  const last = ARM_T[n - 1];
  return t < last + 1.1 ? Math.exp(-(t - last) / 0.3) : 0;
}
export function roundAt(t) { let k = -1; for (let i = 0; i < 12; i++) if (t >= ROUND_T[i] - 0.0005) k = i; return k; }
export function countAt(t) {
  if (t < CNT_T[0] - 0.0005 || t >= FINAL_T) return -1;
  let c = -1; for (let i = 0; i < 6; i++) if (t >= CNT_T[i] - 0.0005) c = i; return c;
}
export function tierOf(k) { const t = Math.max(0, Math.min(3, Math.floor(k / 3))); return t; }
export const TIERS = [
  { main: '#C9554A', hot: '#FF9787', edge: '#FFD2C8' },
  { main: '#DA5A4B', hot: '#FFA696', edge: '#FFE0DA' },
  { main: '#EC6352', hot: '#FFB8A8', edge: '#FFEBE4' },
  { main: '#FF705C', hot: '#FFE0D8', edge: '#FFF7F3' },
];
export function tier(k) { return TIERS[tierOf(k)]; }
export function hitAt(t, times, decay = 0.12) {
  let h = 0;
  for (const x of times) { const d = t - x; if (d >= 0 && d < 1.2) { const v = Math.exp(-d / decay); if (v > h) h = v; } }
  return h;
}
// shot envelope: smooth attack (no camera jump on the cue), decaying hold
export function shotHit(t, times, attack = 0.038, decay = 0.24) {
  let h = 0;
  for (const x of times) { const d = t - x; if (d > 0 && d < 1.7) { const v = (1 - Math.exp(-d / attack)) * Math.exp(-d / decay); if (v > h) h = v; } }
  return h;
}

/* ================================================================== geometry constants */
export const EX = 1190, EY = 216;            // GOD's eye anchor (screen space)
export const SLOT_R = 3.55, SLOT_A0 = PI / 12;
export const FLOOR_Y = -1.55;
export const PIVOT = [0, 0.82, 0], BEAM_L = 2.35, PAN_HANG = 1.16;
export const TOWER_H = 2.10;                 // tall execution gates (raised from the abyss)
export const TOWER_HALF = 0.27;              // half-width of a gate (tangent)
export const R_COL = 8.9;                    // colonnade radius (giant pillars)
export const N_COL = 14;

export function slotAng(k) { return SLOT_A0 + k * TAU / 12; }
export const TONGUE_K = [6, 7, 8, 9, 10, 11];   // front six gates at the P7 frontal camera → left→right
export function tongueAt(t, k) {
  const i = TONGUE_K.indexOf(k);
  if (i < 0) return 0;
  return smooth(clamp((t - (CNT_T[i] - 0.10)) / 0.18));
}

/* ================================================================== camera — ONE continuous path 125.86 → 162.76 */
// [t, r, d, elev, roll, f]  azim = PI − d  (d<0 camera on the ME side)
const CAMK = [
  // — entry: low wide, pull out as the eye opens
  [125.86, 12.8, -0.42, 0.030, -0.050, 1185],
  [126.40, 11.9, -0.40, 0.045, -0.035, 1205],
  [127.50, 11.2, -0.34, 0.072, -0.015, 1225],
  [128.40, 10.6, -0.27, 0.100,  0.005, 1240],
  [129.08, 10.1, -0.20, 0.128,  0.015, 1250],
  // — ARGUMENT: push toward the ME/YOU pan & tilting beam
  [129.60,  9.4, -0.02, 0.168,  0.030, 1260],
  [130.20,  8.9,  0.14, 0.212,  0.040, 1268],
  [130.62,  8.8,  0.18, 0.222,  0.030, 1268],
  [131.10,  9.1,  0.10, 0.212,  0.020, 1262],
  [131.50,  9.9,  0.02, 0.202,  0.000, 1248],
  // — ILLEGAL ARGUMENTS: pull back wide frontal (grand reveal of the hall)
  [132.00, 11.6,  0.00, 0.178, -0.020, 1220],
  [132.64, 12.1,  0.02, 0.166,  0.010, 1215],
  [133.10, 11.9,  0.04, 0.176,  0.000, 1215],
  [133.62, 11.4,  0.00, 0.198,  0.000, 1222],
  // — VERDICT → APPEAL DENIED → PROTOCOL: push on the eye, then rise & open on the rising gates
  [134.20, 10.6,  0.02, 0.208,  0.005, 1235],
  [134.90,  9.9,  0.06, 0.202,  0.010, 1250],
  [135.48,  9.5,  0.08, 0.190,  0.000, 1260],
  [135.66,  9.6,  0.08, 0.190,  0.020, 1260],
  [136.30, 10.0,  0.06, 0.220, -0.010, 1250],
  [137.30, 11.0, -0.02, 0.288,  0.000, 1235],
  [138.20, 11.8, -0.24, 0.356,  0.010, 1225],
  [139.05, 11.9, -0.42, 0.356,  0.000, 1220],
  // — ARMING: slow crane-orbit around the 12 armed gates
  [140.30, 11.9, -0.36, 0.368,  0.010, 1220],
  [141.50, 11.7, -0.16, 0.388,  0.015, 1220],
  [142.70, 11.5,  0.06, 0.398,  0.000, 1220],
  [143.80, 11.5,  0.22, 0.384, -0.010, 1225],
  [144.33, 11.5,  0.28, 0.358,  0.000, 1230],
  // — COUNTDOWN: push-in gathers the court, then the camera keeps reframing for the execution
  [144.66, 11.3,  0.26, 0.328,  0.000, 1240],
  [145.50, 11.1,  0.16, 0.292, -0.010, 1250],
  [146.40, 11.5,  0.06, 0.252, -0.015, 1255],
  [147.00, 12.2,  0.00, 0.252, -0.005, 1255],
  [147.62, 12.8, -0.04, 0.262,  0.000, 1250],
  // — EXECUTION: v9 PULL BACK WIDE — all 12 gates + the central dock + falling blades/beams/rings in frame.
  //   (was r 9.2–10.8: the old close-up + lyric/band hid the action). Same hall, same eye apex, same path.
  [147.90, 14.8, -0.06, 0.305,  0.000, 1330],
  [148.30, 15.4, -0.10, 0.326,  0.000, 1460],
  [149.00, 15.4, -0.12, 0.332,  0.004, 1460],
  [150.20, 15.4, -0.12, 0.338,  0.008, 1460],
  [151.76, 15.4, -0.14, 0.340,  0.000, 1460],
  [153.30, 15.4, -0.06, 0.340,  0.004, 1460],
  [154.90, 15.4,  0.06, 0.330,  0.000, 1450],
  [156.40, 15.4,  0.12, 0.310, -0.004, 1440],
  [157.40, 15.4,  0.14, 0.280,  0.000, 1400],
  [158.23, 15.0,  0.10, 0.230,  0.000, 1300],
  // — SIX TONGUES: settle to a frontal wide (six front gates read left → right; view shifts right)
  [158.80, 13.0,  0.02, 0.172,  0.000, 1186],
  [159.08, 13.6,  0.00, 0.160,  0.000, 1180],
  [160.40, 13.5,  0.00, 0.160,  0.000, 1180],
  [161.82, 13.3,  0.00, 0.155,  0.000, 1180],
  // — FINAL: pull up & open the whole court under the 13 / 13 seal
  [162.20, 13.9,  0.00, 0.235,  0.000, 1140],
  [162.76, 14.2,  0.00, 0.285,  0.000, 1110],
];
const CAM_T = [
  [125.86, 0.00, 0.52, 0.20], [126.40, 0.00, 0.48, 0.00], [129.08, -0.12, 0.42, 0.00],
  [130.20, -0.72, 0.30, 0.00], [131.50, -0.20, 0.40, 0.00], [132.64, 0.00, 0.50, 0.00],
  [133.62, 0.00, 0.50, 0.00], [135.60, 0.00, 0.56, 0.00], [137.30, 0.00, 0.42, 0.00],
  [139.05, 0.00, 0.38, 0.00], [144.33, 0.00, 0.40, 0.00], [147.62, 0.00, 0.34, 0.00],
  [148.30, 0.00, 0.44, 0.00], [150.20, 0.00, 0.46, 0.00], [153.30, 0.00, 0.46, 0.00],
  [156.40, 0.00, 0.45, 0.00], [158.23, 0.00, 0.38, 0.00], [158.80, 0.00, 0.80, 0.30], [159.08, 0.00, 1.00, 0.35],
  [161.82, 0.00, 1.00, 0.35], [162.20, 0.00, 0.94, 0.30], [162.76, 0.00, 0.82, 0.10],
];

export function cameraAt(t) {
  const K = CAMK;
  let r, d, el, roll, f;
  if (t <= K[0][0]) { [, r, d, el, roll, f] = K[0]; }
  else if (t >= K[K.length - 1][0]) { [, r, d, el, roll, f] = K[K.length - 1]; }
  else {
    let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1];
    const u = easeInOutCubic(clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0])));
    r = lerp(a[1], b[1], u); d = lerp(a[2], b[2], u); el = lerp(a[3], b[3], u);
    roll = lerp(a[4], b[4], u); f = lerp(a[5], b[5], u);
  }
  let tg = track3(t, CAM_T);
  if (t >= TP4) {
    // per-shot: a smooth lunge of the target toward the firing gate (no jump at the cue)
    const k = roundAt(t);
    if (k >= 0) {
      const h = shotHit(t, [ROUND_T[k]], 0.05, 0.24);
      const tr = tierOf(k);
      const a = slotAng(k);
      tg = [tg[0] + Math.cos(a) * (0.32 + 0.05 * tr) * h, tg[1] + 0.02 * tr * h, tg[2] + Math.sin(a) * (0.32 + 0.05 * tr) * h];
      r -= (0.10 + 0.025 * tr) * h;
      roll += (k % 2 ? -1 : 1) * (0.014 + 0.004 * tr) * h;
      el += 0.006 * h;
    }
    const c = countAt(t);
    if (c >= 0) {
      const h = shotHit(t, [CNT_T[c]], 0.05, 0.20);
      const a = slotAng(TONGUE_K[c]);
      tg = [tg[0] + Math.cos(a) * 0.36 * h, tg[1], tg[2] + Math.sin(a) * 0.30 * h];
      r -= 0.08 * h;
    }
    if (t >= FINAL_T) {
      const h = shotHit(t, [FINAL_T], 0.06, 0.32);
      r -= 0.18 * h; el += 0.01 * h; tg[1] += 0.06 * h;
    }
  }
  // during the six-tongue tribunal / final seal the view slides right so the six gates clear the left column
  const cx = 1110 + 130 * smooth(clamp((t - 158.28) / 0.58));
  return orbitCam({ target: tg, r, azim: PI - d, elev: el, f, cx, cy: 470, roll, near: 0.55, far: 90 });
}

// eye size / redness / openness through the whole 37 s (opening: 125.86 slit → 126.3 full)
const EYER_K = [
  [125.86, 108], [126.40, 120], [129.00, 124], [131.40, 130], [131.55, 140], [132.64, 148],
  [133.62, 136], [134.50, 128], [135.50, 134], [136.20, 126], [137.50, 118], [138.60, 110],
  [144.40, 110], [144.90, 124], [147.00, 132], [147.62, 140], [158.00, 142], [158.60, 132],
  [159.10, 124], [161.82, 128], [162.76, 134],
];
const EYERED_K = [
  [125.86, 1.00], [126.10, 0.95], [126.55, 0.65], [127.10, 0.38], [127.60, 0.24], [129.08, 0.35],
  [130.30, 0.60], [131.50, 0.95], [133.50, 0.92], [133.90, 0.30], [135.40, 0.35], [135.62, 0.72],
  [137.50, 0.60], [139.25, 0.55], [144.66, 0.62], [147.62, 0.86], [158.20, 0.92], [159.10, 1.00],
  [161.82, 1.00], [162.76, 1.00],
];
const EYEPUP_K = [
  [125.86, 0.95], [126.30, 1.0], [127.60, 1.0], [127.95, 0.66], [129.04, 0.78], [129.30, 0.92],
  [130.40, 0.94], [130.60, 0.72], [131.50, 0.96], [131.70, 1.28], [132.70, 1.34], [133.62, 1.10],
  [133.95, 0.86], [135.00, 0.96], [135.60, 0.72], [137.50, 0.80], [139.25, 0.86], [144.60, 0.92],
  [147.30, 1.10], [147.62, 1.32], [158.20, 1.18], [159.10, 0.95], [161.82, 1.10], [162.76, 1.20],
];
const EYEOPEN_K = [
  [125.86, 0.96], [126.28, 1.03], [127.70, 1.00], [127.95, 0.86], [129.04, 0.90], [130.40, 0.92],
  [130.62, 0.78], [131.50, 1.04], [131.72, 1.16], [132.70, 1.16], [133.62, 1.00], [133.95, 0.96],
  [135.60, 0.72], [137.50, 0.86], [139.25, 0.92], [144.60, 0.96], [147.30, 1.06], [147.62, 1.16],
  [158.20, 1.05], [159.10, 0.96], [161.82, 1.06], [162.76, 1.12],
];
// during the six tongues the eye recedes upward & shrinks so the six gates + giant words own the court
const EYESC_K = [[125.86, 1], [158.50, 1], [159.10, 0.45], [161.82, 0.46], [162.30, 0.50], [162.76, 0.54]];
const EYELIFT_K = [[125.86, 0], [158.50, 0], [159.10, 93], [161.82, 93], [162.76, 88]];
// balance tilt (rad, + = GOD side down / ME-YOU pan hoisted)
const TILT_K = [
  [125.86, 0.020], [126.60, 0.050], [127.25, 0.085], [127.75, 0.150], [128.30, 0.110], [128.90, 0.130],
  [129.40, 0.110], [130.00, 0.150], [130.42, 0.150], [130.56, 0.280], [131.00, 0.230], [131.42, 0.270],
  [131.56, 0.355], [132.10, 0.290], [132.56, 0.300], [132.72, 0.360], [133.10, 0.300], [133.62, 0.250],
  [134.20, 0.200], [135.00, 0.230], [135.46, 0.250], [135.60, 0.320], [136.30, 0.260], [137.50, 0.240],
  [139.25, 0.220], [144.66, 0.215], [147.62, 0.200], [158.20, 0.195], [159.10, 0.170], [161.82, 0.160],
  [162.76, 0.120],
];

/* ================================================================== small helpers (3D) */
function tag(ctx, str, x, y, o = {}) {
  const { color = COL.white, alpha = 0.86, size = 10.5, weight = 500, tracking = 2.0, align = 'center', bed = 0 } = o;
  if (alpha <= 0.004) return;
  if (bed > 0) {
    const w = measureText(ctx, str, { family: FONT.mono, size, weight, tracking }).width;
    const dx = align === 'left' ? w * 0.5 : align === 'right' ? -w * 0.5 : 0;
    softGlow(ctx, x + dx, y - 4, w * 0.5 + 36, COL.ink, 0.7 * alpha * bed);
  }
  mono(ctx, str, x + 1, y + 1.5, { size, weight, tracking, align, color: COL.ink, alpha: alpha * 0.85 });
  mono(ctx, str, x, y, { size, weight, tracking, align, color, alpha });
}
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
    for (const fc of faces) {
      const pts = fc.map(i => cam.project(V[i]));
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
function glowPath(ctx, pts, color, alpha, width, core = null) {
  if (alpha <= 0.003 || pts.length < 2) return;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const path = () => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); };
  ctx.strokeStyle = rgba(color, Math.min(1, alpha * 0.20)); ctx.lineWidth = width * 3.8; path();
  ctx.strokeStyle = rgba(color, Math.min(1, alpha)); ctx.lineWidth = width; path();
  if (core) { ctx.strokeStyle = rgba(core, Math.min(1, alpha * 0.92)); ctx.lineWidth = Math.max(0.8, width * 0.46); path(); }
  ctx.restore();
}
function bolt(ctx, x0, y0, x1, y1, t, seed, amp, color, alpha, width = 2.0) {
  if (alpha <= 0.01) return;
  const n = 11, f = Math.floor(t * 24);
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, env = Math.sin(PI * u);
    const off = i === 0 || i === n ? 0 : (hash1(seed * 7.7 + i * 3.1 + f * 1.9) - 0.5) * 2 * amp * env;
    pts.push([x0 + dx * u + nx * off, y0 + dy * u + ny * off]);
  }
  glowPath(ctx, pts, color, alpha, width, COL.white);
}
function fillQuad(ctx, P, style) {
  if (!P || P.length < 3 || P.some(p => !p)) return;
  ctx.save(); ctx.fillStyle = style; ctx.beginPath();
  ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]);
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function fillPoly4(ctx, cam, pts, style) { fillQuad(ctx, pts.map(p => cam.project(p)), style); }

/* ================================================================== A. sky / abyss / floor */
function drawSky(ctx, cam, t, S) {
  const { A, redA, kp } = S;
  // deep red-gold nebula behind the throne; cold star abyss at the edges
  softGlow(ctx, 1110, 430, 860, mixHex(COL.amber, RED.main, 0.35 + 0.5 * S.redness), 0.07 * A + 0.05 * redA);
  softGlow(ctx, 1110, 540, 520, COL.ink, 0.5);
  dust3(ctx, cam, t, { n: 46, spread: [26, 15, 18], center: [0, 2.0, 8], color: mixHex(COL.blue, COL.white, 0.35), alpha: 0.36 * A, size: 1.05, drift: 0.10, seed: 141.9 });
  dust3(ctx, cam, t, { n: 22, spread: [20, 12, 14], center: [0, 2.2, 6], color: COL.amberHot, alpha: 0.24 * A, size: 1.2, drift: 0.16, seed: 149.3 });
  // vertical god-rays behind the court (very soft)
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x = 1110 + (i - 3) * 92 + 16 * Math.sin(t * 0.23 + i);
    const w = 34 + 12 * Math.sin(t * 0.31 + i * 1.7);
    const g = ctx.createLinearGradient(x, 80, x, 900);
    const col = mixHex(COL.amberHot, RED.hot, 0.3 + 0.6 * S.redness);
    g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.32, rgba(col, (0.025 + 0.035 * redA) * A)); g.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = g; ctx.fillRect(x - w, 60, w * 2, 860);
  }
  ctx.restore();
}

function drawFloor(ctx, cam, t, S) {
  const { A, armed, armPulse, kp, rise, redA } = S;
  softGlow(ctx, 1110, 600, 820, RED.main, 0.05 + 0.05 * redA);
  softGlow(ctx, 1110, 470, 420, COL.white, 0.02);
  dust3(ctx, cam, t, { n: 38, spread: [19, 9, 15], center: [0, 1.0, 2], color: RED.hot, alpha: 0.30 * A, size: 1.4, drift: 0.28, seed: 121.7 });
  dust3(ctx, cam, t, { n: 20, spread: [14, 8, 12], center: [0, 0.6, 0], color: COL.amberHot, alpha: 0.22 * A, size: 1.35, drift: 0.34, seed: 131.3 });
  // deep floor grid (the abyss continues)
  grid3(ctx, cam, { y: FLOOR_Y, x0: -20, x1: 20, z0: -8, z1: 16, nx: 26, nz: 18, color: RED.dim, alpha: 0.30 * A, width: 1 });
  // concentric court rings — the great law circle
  for (const [r, a, w, tk] of [[1.30, 0.46, 1.5, 36], [2.35, 0.40, 1.3, 48], [4.85, 0.28, 1.2, 64], [6.4, 0.20, 1.1, 60], [7.9, 0.24, 1.4, 56], [9.3, 0.15, 1.1, 64]]) {
    ring3(ctx, cam, { c: [0, FLOOR_Y, 0], r, normal: [0, 1, 0], color: RED.main, alpha: a * A, width: w, seg: 112, ticks: tk, tickLen: r > 4 ? 0.22 : 0.14, tickColor: RED.main, spin: 0.02 * t });
  }
  // slow rotating outer sigil arcs
  ring3(ctx, cam, { c: [0, FLOOR_Y + 0.01, 0], r: 8.6, normal: [0.03, 0.99, 0.06], color: RED.dim, alpha: 0.32 * A, width: 1.4, seg: 120, arc: TAU * 0.72, spin: 0.035 * t, start: 0.4 });
  ring3(ctx, cam, { c: [0, FLOOR_Y + 0.01, 0], r: 10.3, normal: [0.03, 0.99, 0.06], color: RED.dim, alpha: 0.20 * A, width: 1.2, seg: 120, ticks: 48, tickLen: 0.3, tickColor: RED.dim, spin: -0.02 * t });
  // 12 red circuit seams — they light with their gate; in P4 each shot floods its seam & runs a pulse home
  const kNow = roundAt(t);
  for (let k = 0; k < 12; k++) {
    const a = SLOT_A0 + k * TAU / 12;
    const isArmed = k < armed;
    const flash = isArmed ? Math.exp(-Math.max(0, t - ARM_T[k]) / 0.4) : 0;
    const cd = t >= T_CD ? 0.5 + 0.5 * Math.exp(-(t - CD_T[cdIndex(t)]) / 0.3) : 0;
    let shot = 0;
    if (t >= TP4) { const d = t - ROUND_T[k]; if (d >= 0) shot = Math.exp(-d / 0.5); }
    const tk = tongueAt(t, k);
    const dim = t >= T_P7 ? 1 - 0.62 * smooth(clamp((t - T_P7) / 0.28)) * (1 - tk) : 1;
    const al = (isArmed ? 0.58 + 0.42 * flash + 0.22 * cd + 0.55 * shot : 0.16 + 0.30 * rise) * A * dim;
    const p0 = [Math.cos(a) * 1.15, FLOOR_Y, Math.sin(a) * 1.15];
    const p1 = [Math.cos(a) * (3.2 + 1.6 * rise), FLOOR_Y, Math.sin(a) * (3.2 + 1.6 * rise)];
    line3(ctx, cam, p0, p1, { color: isArmed ? RED.main : RED.dim, alpha: Math.min(1, al), width: isArmed ? 2.2 + 1.0 * shot : 1.2, fade: false });
    if (isArmed) line3(ctx, cam, [p0[0] * 0.74, FLOOR_Y, p0[2] * 0.74], p0, { color: RED.hot, alpha: Math.min(1, al * 0.9), width: 1.6, fade: false });
    const q = frac(t * 0.65 + k * 0.17);
    if (isArmed) glow3(ctx, cam, [Math.cos(a) * (1.2 + 2.6 * q), FLOOR_Y + 0.02, Math.sin(a) * (1.2 + 2.6 * q)], 3.4, RED.hot, 0.65 * A * dim);
    // P4: pulse running from the gate base home to the court centre along the seam
    if (t >= TP4) {
      const d = t - ROUND_T[k];
      if (d >= 0 && d < 0.7) {
        const u = clamp(d / 0.45), e = u * u * (3 - 2 * u);
        const rr = lerp(3.15, 0.9, e);
        glow3(ctx, cam, [Math.cos(a) * rr, FLOOR_Y + 0.04, Math.sin(a) * rr], 7.0 - 2.5 * u, mixHex(RED.hot, COL.white, 0.3 + 0.6 * u), (1 - u * 0.5) * A);
        ring3(ctx, cam, { c: [Math.cos(a) * rr, FLOOR_Y + 0.03, Math.sin(a) * rr], r: 0.12 + 0.2 * (1 - u), normal: [0, 1, 0], color: RED.hot, alpha: 0.55 * (1 - u * 0.4) * A, width: 1.5, seg: 20 });
      }
    }
  }
  // P7: the six front seams + a bright arc joining the six tongue gates
  if (t >= T_P7 - 0.05) {
    const ta = smooth(clamp((t - (T_P7 - 0.05)) / 0.35));
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const a = SLOT_A0 + (TONGUE_K[0] + (TONGUE_K[5] - TONGUE_K[0]) * i / 30) * TAU / 12;
      pts.push([Math.cos(a) * (SLOT_R + 0.12), FLOOR_Y + 0.04, Math.sin(a) * (SLOT_R + 0.12)]);
    }
    poly3(ctx, cam, pts, { color: RED.main, alpha: 0.34 * ta * A, width: 9, fogMin: 0.35 });
    poly3(ctx, cam, pts, { color: RED.hot, alpha: 0.86 * ta * A, width: 2.4, fogMin: 0.35 });
    // three more concentric arcs (front half) — the six-tongue court burns
    for (const [rr, al, w] of [[4.6, 0.5, 1.8], [5.8, 0.40, 1.5], [6.9, 0.30, 1.2]]) {
      const a0 = SLOT_A0 + TONGUE_K[0] * TAU / 12, a1 = SLOT_A0 + TONGUE_K[5] * TAU / 12;
      const arc = [];
      for (let i = 0; i <= 24; i++) { const a = a0 + (a1 - a0) * i / 24; arc.push([Math.cos(a) * rr, FLOOR_Y + 0.03, Math.sin(a) * rr]); }
      poly3(ctx, cam, arc, { color: RED.main, alpha: al * ta * A, width: w, fogMin: 0.35 });
    }
  }
  // outer gallery ring + the colonnade feet
  ring3(ctx, cam, { c: [0, FLOOR_Y + 0.02, 0], r: R_COL, normal: [0.04, 0.99, 0.06], color: RED.dim, alpha: 0.36 * A, width: 1.5, seg: 120, ticks: 84, tickLen: 0.26, tickColor: RED.dim, spin: 0 });
  for (let k = 0; k < N_COL; k++) {
    const a = k * TAU / N_COL + PI / N_COL;
    glow3(ctx, cam, [Math.cos(a) * (R_COL - 0.25), FLOOR_Y + 0.1, Math.sin(a) * (R_COL - 0.25)], 6.0, mixHex(RED.main, COL.amberHot, 0.35), 0.42 * A);
  }
  // thin far halo arc behind the eye
  ring3(ctx, cam, { c: [0, 2.2, 9.0], r: 5.4, normal: [0.12, 0.92, -0.38], color: RED.dim, alpha: 0.32 * A, width: 1.3, seg: 96, arc: TAU * 0.62, spin: 0.03 * t, start: 1.2 });
}

/* ================================================================== B. GOD's crown / halo — screen anchored
   (v9: the hooded silhouette / shoulders / robe / folds / sleeves / collar are gone — only the eye,
    its crown rays and the halo of the court remain. The hall is carried by eye + colonnade + gates.) */
function drawGiant(ctx, t, S) {
  const { A, redness, redA } = S;
  const cx = EX, cy = EY;
  const ga = smooth(clamp((t - 125.98) / 0.55)) * (1 - smooth(clamp((t - 158.55) / 0.5)));
  if (ga <= 0.004) return;
  const R = S.eyeR || 130;
  const hot = mixHex(COL.amberHot, RED.hot, 0.30 + 0.55 * redness);
  const warm = mixHex(COL.amber, RED.main, 0.25 + 0.6 * redness);
  // ---- crown / halo (behind the eye; arcs open downward around it)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // long crown rays fanning upward
  for (let i = 0; i < 18; i++) {
    const th = -PI * 0.5 + (i - 8.5) / 17 * PI * 0.92;
    const r0 = R * 1.38, r1 = R * (1.72 + 0.42 * Math.abs(Math.sin(i * 1.7 + t * 0.22)) + (i % 3 === 0 ? 0.22 : 0));
    const x0 = cx + Math.cos(th) * r0, y0 = cy + Math.sin(th) * r0 * 0.92;
    const x1 = cx + Math.cos(th) * r1, y1 = cy + Math.sin(th) * r1 * 0.92;
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, rgba(hot, (0.30 + 0.22 * redness) * ga));
    g.addColorStop(1, rgba(hot, 0));
    ctx.strokeStyle = g; ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.0;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.restore();
  // upper halo rings
  for (const [rr, a, w, a0, a1] of [[R * 2.42, 0.42, 2.0, -PI * 0.92, -PI * 0.08], [R * 2.12, 0.30, 1.4, -PI * 0.86, -PI * 0.14], [R * 1.88, 0.52, 1.9, -PI * 0.80, -PI * 0.20]]) {
    const pts = [];
    for (let i = 0; i <= 42; i++) { const th = a0 + (a1 - a0) * i / 42 + 0.10 * Math.sin(t * 0.35); pts.push([cx + Math.cos(th) * rr, cy + Math.sin(th) * rr * 0.94]); }
    glowPath(ctx, pts, hot, a * ga, w, null);
  }
  // lower halo arcs (the crown now closes around the floating eye — replaces the old hood rim)
  for (const [rr, a, w, a0, a1, ex] of [[R * 2.42, 0.30, 1.7, PI * 0.10, PI * 0.90, 0], [R * 1.88, 0.42, 1.9, PI * 0.22, PI * 0.78, 0.92]]) {
    const pts = [];
    for (let i = 0; i <= 42; i++) { const th = a0 + (a1 - a0) * i / 42 - 0.08 * Math.sin(t * 0.3); pts.push([cx + Math.cos(th) * rr, cy + Math.sin(th) * rr * ex]); }
    glowPath(ctx, pts, hot, a * ga, w, null);
  }
  // halo ticks (the crown of the court) — upper arc then a shorter lower arc
  for (let i = 0; i < 36; i++) {
    const th = -PI + 0.10 + i / 36 * PI * 0.94;
    const r0 = R * 2.28, r1 = r0 + (i % 6 === 0 ? R * 0.20 : R * 0.075);
    glowPath(ctx, [[cx + Math.cos(th) * r0, cy + Math.sin(th) * r0 * 0.94], [cx + Math.cos(th) * r1, cy + Math.sin(th) * r1 * 0.94]], hot, 0.32 * ga, 1.2, null);
  }
  for (let i = 0; i < 22; i++) {
    const th = PI * 0.12 + i / 21 * PI * 0.78;
    const r0 = R * 2.28, r1 = r0 + (i % 5 === 0 ? R * 0.18 : R * 0.07);
    glowPath(ctx, [[cx + Math.cos(th) * r0, cy + Math.sin(th) * r0 * 0.92], [cx + Math.cos(th) * r1, cy + Math.sin(th) * r1 * 0.92]], hot, 0.26 * ga, 1.2, null);
  }
  // a thin lower collar arc (the old Ω line, now floating free under the eye)
  {
    const pts = [];
    for (let i = 0; i <= 30; i++) { const th = PI * 0.16 + (PI * 0.68) * i / 30; pts.push([cx + Math.cos(th) * R * 1.62, cy + Math.sin(th) * R * 0.98 + R * 0.12]); }
    glowPath(ctx, pts, hot, 0.26 * ga, 1.6, null);
  }
  // broad, faint god-rays spilling down from the eye through the court (compensate the removed robe mass)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.25 + 0.05 * Math.sin(t * 0.4 + i * 1.3);
    const spread = 0.085;
    const y0 = cy + R * 0.72;
    const len = 640 + 60 * Math.sin(i * 1.7);
    const x1 = cx + Math.sin(a) * len * 1.15, y1 = y0 + len;
    const x2 = cx + Math.sin(a + spread) * len * 1.18, y2 = y0 + len;
    const x3 = cx + Math.sin(a - spread) * len * 1.18, y3 = y0 + len;
    const g = ctx.createLinearGradient(cx, y0, cx + Math.sin(a) * len, y1);
    const al = (0.10 + 0.05 * Math.abs(Math.sin(i * 2.1 + t * 0.3))) * ga * A;
    g.addColorStop(0, rgba(mixHex(hot, COL.amberHot, 0.3), al)); g.addColorStop(0.55, rgba(warm, al * 0.5)); g.addColorStop(1, rgba(warm, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(cx + Math.sin(a) * R * 1.05, y0); ctx.lineTo(cx + Math.sin(a + 0.05) * R * 1.1, y0); ctx.lineTo(x2, y2); ctx.lineTo(x1, y1); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/* ================================================================== C. the colonnade / spires / stairs */
function drawColonnade(ctx, cam, t, S) {
  const { A, redness, redA } = S;
  if (A <= 0.01) return;
  const colA = A * (0.66 + 0.2 * smooth(clamp((t - 126.0) / 1.3)));
  const hot = mixHex(COL.amber, RED.main, 0.35 + 0.45 * redness);
  // (a) grand stairways: two floating flights rising from the abyss toward the altar
  for (const side of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const u = j / 9;
      const a = side < 0 ? PI * 1.12 + u * 0.38 : PI * 1.88 - u * 0.38;
      const rr = lerp(7.6, 5.1, u);
      const yy = lerp(FLOOR_Y + 0.02, 0.55, u);
      const x0 = Math.cos(a - 0.07) * rr, z0 = Math.sin(a - 0.07) * rr;
      const x1 = Math.cos(a + 0.07) * rr, z1 = Math.sin(a + 0.07) * rr;
      const p0 = [x0, yy, z0], p1 = [x1, yy, z1];
      line3(ctx, cam, p0, p1, { color: mixHex(COL.whiteDim, hot, 0.55), alpha: (0.42 + 0.22 * u) * colA, width: 2.6 + 0.8 * u, fade: false });
      line3(ctx, cam, [p0[0], yy - 0.08, p0[2]], [p1[0], yy - 0.08, p1[2]], { color: hot, alpha: 0.36 * colA, width: 5.0, fade: false });
      if (j % 2 === 0) glow3(ctx, cam, [x0, yy + 0.04, z0], 4.2, hot, (0.32 + 0.14 * redness) * colA);
      // riser hint
      if (j < 9) {
        const u2 = (j + 1) / 9, a2 = side < 0 ? PI * 1.12 + u2 * 0.38 : PI * 1.88 - u2 * 0.38, rr2 = lerp(7.6, 5.1, u2), yy2 = lerp(FLOOR_Y + 0.02, 0.55, u2);
        line3(ctx, cam, [x0, yy, z0], [Math.cos(a2 - 0.07) * rr2, yy2, Math.sin(a2 - 0.07) * rr2], { color: hot, alpha: 0.18 * colA, width: 1.2, fade: false });
      }
    }
  }
  // (b) colonnade of colossal spires at radius R_COL
  const items = [];
  for (let k = 0; k < N_COL; k++) {
    const a = k * TAU / N_COL + PI / N_COL;
    const x = Math.cos(a) * R_COL, z = Math.sin(a) * R_COL;
    const d = cam.depth([x, 2.4, z]);
    if (d < 2.4) continue;
    items.push({ k, a, x, z, d });
  }
  items.sort((p, q) => q.d - p.d);
  for (const { k, x, z, d } of items) {
    const far = smooth(clamp((d - 6) / 9));
    const al = colA * (0.40 + 0.44 * far);
    const baseY = FLOOR_Y, h = 6.9 + 0.5 * Math.sin(k * 1.7);
    const w = 0.30 + 0.06 * far;
    // base plinth
    line3(ctx, cam, [x - w * 1.3, baseY, z], [x + w * 1.3, baseY, z], { color: hot, alpha: 0.42 * al, width: 2.4, fade: false });
    line3(ctx, cam, [x - w, baseY + 0.32, z], [x + w, baseY + 0.32, z], { color: hot, alpha: 0.36 * al, width: 1.8, fade: false });
    // shaft (two edges + dark body)
    const shaft = [[x - w, baseY + 0.32, z], [x - w * 0.82, baseY + h * 0.74, z], [x + w * 0.82, baseY + h * 0.74, z], [x + w, baseY + 0.32, z]];
    fillPoly4(ctx, cam, [[shaft[0], shaft[1], shaft[2], shaft[3]]].flat(), `rgba(8,9,9,${0.55 * al})`);
    line3(ctx, cam, shaft[0], shaft[1], { color: mixHex(COL.whiteDim, hot, 0.4), alpha: 0.56 * al, width: 2.2, fade: false });
    line3(ctx, cam, shaft[3], shaft[2], { color: mixHex(COL.whiteDim, hot, 0.4), alpha: 0.40 * al, width: 1.8, fade: false });
    line3(ctx, cam, shaft[1], shaft[2], { color: hot, alpha: 0.40 * al, width: 1.6, fade: false });
    // fluting
    for (const s of [-0.42, 0, 0.42]) {
      const xb = x + s * w * 0.8, xt = x + s * w * 0.64;
      line3(ctx, cam, [xb, baseY + 0.4, z], [xt, baseY + h * 0.72, z], { color: hot, alpha: 0.14 * al, width: 1.0, fade: false });
    }
    // capital: flared block + glowing orb
    line3(ctx, cam, [x - w * 1.25, baseY + h * 0.76, z], [x + w * 1.25, baseY + h * 0.76, z], { color: hot, alpha: 0.52 * al, width: 2.4, fade: false });
    line3(ctx, cam, [x - w * 1.0, baseY + h * 0.80, z], [x + w * 1.0, baseY + h * 0.80, z], { color: hot, alpha: 0.32 * al, width: 1.6, fade: false });
    // pointed spire
    line3(ctx, cam, [x, baseY + h * 0.82, z], [x, baseY + h * 1.34, z], { color: hot, alpha: 0.46 * al, width: 2.0, fade: false });
    glow3(ctx, cam, [x, baseY + h * 1.34, z], 5.0, hot, 0.42 * al);
    glow3(ctx, cam, [x, baseY + h * 0.80, z], 4.5, mixHex(hot, COL.white, 0.5), 0.36 * al);
    // faint red banner / lamp hanging in each arch bay
    glow3(ctx, cam, [x, baseY + h * 0.56, z], 3.0, RED.hot, (0.22 + 0.18 * redA) * al);
  }
  // (c) dome / arcade rings tying the spires together
  for (const [yy, rr, al, w] of [[4.6, R_COL, 0.24, 1.6], [5.35, R_COL * 0.82, 0.15, 1.2]]) {
    ring3(ctx, cam, { c: [0, yy, 0], r: rr, normal: [0.02, 0.995, 0.04], color: hot, alpha: al * colA, width: w, seg: 112, ticks: 56, tickLen: 0.18, tickColor: hot, spin: 0.01 * t });
  }
  // hanging chains from the dark (two far sides)
  for (const [sx, sy0, len] of [[-6.6, 7.0, 4.6], [6.6, 7.0, 4.6], [-5.6, 7.4, 3.2], [5.6, 7.4, 3.2]]) {
    const pts = [];
    for (let j = 0; j <= 10; j++) { const u = j / 10; pts.push([sx + 0.4 * Math.sin(u * 3 + t * 0.5), sy0 - len * u, 2.2 + 0.3 * u]); }
    for (let j = 0; j < pts.length - 1; j++) {
      if (j % 2 === 0) line3(ctx, cam, pts[j], pts[j + 1], { color: hot, alpha: 0.24 * colA, width: 1.4, fade: false });
      else line3(ctx, cam, pts[j], pts[j + 1], { color: RED.dim, alpha: 0.18 * colA, width: 1.0, fade: false });
    }
    glow3(ctx, cam, pts[pts.length - 1], 4.6, RED.hot, 0.34 * colA);
  }
}

/* ================================================================== D. GOD's eye (screen anchored) */
function drawEye(ctx, t, S) {
  const R = S.eyeR, open = S.eyeOpen, red = S.redness, pup = S.eyePup, kp = S.kp, A = S.eyeA;
  const cx = S.eyeCx, cy = S.eyeCy;
  const hot = mixHex(COL.amberHot, RED.hot, red);
  const mid = mixHex(COL.amber, RED.main, 0.25 + 0.75 * red);
  const deep = mixHex(COL.amberDim, RED.dim, 0.3 + 0.7 * red);
  const opK = S.eyeOp;                     // 0 = closed red slit, 1 = fully open
  const sx = lerp(0.040, 1, opK), sy = lerp(0.56, 1, opK), rot = -0.18 * (1 - opK);
  ctx.save();
  if (opK < 0.999) {
    // 125.86 entry: the red slit opens into the eye — squeeze the whole eye into the slit, then release
    ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sx, sy); ctx.translate(-cx, -cy);
  }
  // aura
  softGlow(ctx, cx, cy, R * 3.9, RED.main, (0.10 + 0.14 * red + 0.06 * kp) * A);
  softGlow(ctx, cx, cy, R * 2.0, hot, 0.16 * A);
  const A0 = R * 1.80, B0 = R * 0.88 * open;
  // crown rays (lashes) above the lid
  const nL = 14;
  for (let i = 0; i < nL; i++) {
    const th = (i + 0.5) / nL * PI;
    const bx = cx + A0 * Math.cos(th), by = cy - B0 * Math.sin(th);
    const dirx = Math.cos(th) * 0.72, diry = -Math.sin(th) * 1.15 - 0.25;
    const dl = Math.hypot(dirx, diry) || 1;
    const len = (R * 0.20 + R * 0.20 * Math.abs(Math.sin(th)) ** 1.4) * (0.85 + 0.25 * Math.sin(t * 2.2 + i * 1.1)) * (0.7 + 0.5 * red);
    const px = bx + dirx / dl * len, py = by + diry / dl * len;
    glowPath(ctx, [[bx, by], [px, py]], hot, (0.42 + 0.3 * red) * A * (0.7 + 0.3 * Math.sin(t * 2.6 + i * 1.7)), 1.6, COL.white);
  }
  // rotating halo rings
  for (const [rr, a0, len, al, w] of [[R * 1.62, t * 0.22, 2.1, 0.52, 2.0], [R * 1.86, -t * 0.16 + 1.2, 1.3, 0.36, 1.5]]) {
    const pts = [];
    for (let i = 0; i <= 46; i++) { const th = a0 + len * i / 46; pts.push([cx + Math.cos(th) * rr, cy + Math.sin(th) * rr * 0.90]); }
    glowPath(ctx, pts, hot, al * A, w, null);
    const ex = pts[pts.length - 1];
    ctx.save(); ctx.fillStyle = rgba(COL.white, 0.9 * A); ctx.beginPath(); ctx.arc(ex[0], ex[1], 2.4 + 1.6 * kp, 0, TAU); ctx.fill(); ctx.restore();
  }
  // tick ring
  for (let i = 0; i < 36; i++) {
    const th = i / 36 * TAU + 0.13;
    const r0 = R * 1.52, r1 = r0 + (i % 4 === 0 ? R * 0.13 : R * 0.065);
    glowPath(ctx, [[cx + Math.cos(th) * r0, cy + Math.sin(th) * r0 * 0.92], [cx + Math.cos(th) * r1, cy + Math.sin(th) * r1 * 0.92]], hot, 0.34 * A, 1.2, null);
  }
  // almond: sclera
  const upper = [], lower = [];
  for (let i = 0; i <= 44; i++) { const th = i / 44 * PI; upper.push([cx + A0 * Math.cos(th), cy - B0 * Math.sin(th)]); }
  for (let i = 44; i >= 0; i--) { const th = i / 44 * PI; lower.push([cx + A0 * Math.cos(th), cy + B0 * 0.72 * Math.sin(th)]); }
  const almond = upper.concat(lower);
  ctx.save();
  ctx.beginPath(); almond.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
  const sg = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, A0 * 1.05);
  sg.addColorStop(0, rgba(mixHex('#FFFFFF', RED.hot, 0.25 + 0.4 * red), 0.34 * A));
  sg.addColorStop(0.45, rgba(mixHex(COL.amber, RED.main, 0.3 + 0.6 * red), 0.22 * A));
  sg.addColorStop(1, rgba(COL.ink, 0.72 * A));
  ctx.fillStyle = sg; ctx.fill();
  ctx.restore();
  // lids: glow + crisp
  glowPath(ctx, upper, hot, (0.82 + 0.14 * red) * A, 2.6 + 1.0 * kp, COL.white);
  glowPath(ctx, lower, hot, 0.62 * A, 1.8, COL.white);
  // iris (clipped to the almond while opening so it can never spill outside the slit)
  ctx.save();
  ctx.beginPath(); almond.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.clip();
  const Ri = R * 0.84 * (0.94 + 0.08 * Math.sin(t * 1.7)) * (0.94 + 0.10 * pup) * lerp(0.30, 1, opK);
  ctx.save();
  const ig = ctx.createRadialGradient(cx, cy, Ri * 0.06, cx, cy, Ri);
  ig.addColorStop(0, rgba(mixHex('#FFFFFF', hot, 0.55), 0.98 * A));
  ig.addColorStop(0.24, rgba(mixHex(hot, COL.white, 0.3), 0.95 * A));
  ig.addColorStop(0.55, rgba(mid, 0.88 * A));
  ig.addColorStop(0.86, rgba(deep, 0.86 * A));
  ig.addColorStop(1, rgba(RED.deep, 0.86 * A));
  ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(cx, cy, Ri, 0, TAU); ctx.fill();
  ctx.restore();
  // iris fibres
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const th = i / 42 * TAU + 0.04 * Math.sin(t * 1.3 + i);
    const wob = 0.5 + 0.5 * Math.sin(t * 3.1 + i * 2.3);
    const r0 = Ri * (0.30 + 0.14 * wob), r1 = Ri * (0.90 + 0.06 * wob);
    ctx.strokeStyle = rgba(mixHex(RED.hot, COL.white, 0.35 + 0.3 * wob), (0.20 + 0.30 * wob) * A);
    ctx.lineWidth = 1.0 + 0.8 * wob;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(th) * r0, cy + Math.sin(th) * r0); ctx.lineTo(cx + Math.cos(th) * r1, cy + Math.sin(th) * r1); ctx.stroke();
  }
  ctx.restore();
  // iris rim + limbal ring
  ctx.save();
  ctx.strokeStyle = rgba(mixHex(hot, COL.white, 0.4), 0.92 * A); ctx.lineWidth = 2.6 + 1.2 * kp;
  ctx.beginPath(); ctx.arc(cx, cy, Ri, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rgba(RED.deep, 0.7 * A); ctx.lineWidth = 5.0;
  ctx.beginPath(); ctx.arc(cx, cy, Ri * 1.045, 0, TAU); ctx.stroke();
  ctx.restore();
  // vertical slit pupil
  const prx = Ri * 0.135 * (0.85 + 0.35 * pup), pry = Ri * 0.93 * Math.min(1.12, open);
  ctx.save();
  const pg = ctx.createRadialGradient(cx, cy, 1, cx, cy, Math.max(prx, pry) * 0.95);
  pg.addColorStop(0, rgba('#FFFFFF', 0.98 * A));
  pg.addColorStop(0.42, rgba(mixHex('#FFFFFF', hot, 0.45), 0.96 * A));
  pg.addColorStop(0.85, rgba(mid, 0.92 * A));
  pg.addColorStop(1, rgba(deep, 0.85 * A));
  ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(cx, cy, prx, pry, 0, 0, TAU); ctx.fill();
  ctx.restore();
  // slit outline
  ctx.save(); ctx.strokeStyle = rgba(mixHex(hot, COL.white, 0.55), 0.9 * A); ctx.lineWidth = 2.0;
  ctx.beginPath(); ctx.ellipse(cx, cy, prx, pry, 0, 0, TAU); ctx.stroke(); ctx.restore();
  // gleam
  ctx.save(); ctx.fillStyle = rgba(COL.white, 0.7 * A); ctx.beginPath(); ctx.ellipse(cx - Ri * 0.34, cy - Ri * 0.36, R * 0.075, R * 0.052, -0.5, 0, TAU); ctx.fill(); ctx.restore();
  ctx.restore(); // clip
  ctx.restore(); // opening transform
  // GOD tag under the eye (only once open)
  if (opK > 0.72) {
    const ta = smooth(clamp((opK - 0.72) / 0.24));
    tag(ctx, 'GOD', cx, cy + B0 + 26 + 18 * (1 - opK), { size: 10.5, color: mixHex(COL.whiteDim, RED.hot, 0.5 + 0.4 * red), alpha: 0.82 * A * ta * (1 - 0.6 * smooth(clamp((t - 158.6) / 0.4))), tracking: 5.0, bed: 0.9 });
  }
  return { cx, cy, R, A0, B0, hot };
}

/* ================================================================== E. the balance + the two pans */
function drawBalance(ctx, cam, t, S) {
  const { tilt, kp, A, armed, redA } = S;
  const P0 = PIVOT, Lb = BEAM_L, hang = PAN_HANG;
  const ca = Math.cos(tilt), sa = Math.sin(tilt);
  const Le = [P0[0] - Lb * ca, P0[1] + Lb * sa, 0];
  const Re = [P0[0] + Lb * ca, P0[1] - Lb * sa, 0];
  const panL = [Le[0], Le[1] - hang, 0];
  const panR = [Re[0], Re[1] - hang, 0];
  const hitP = S.shotHit || 0, hitC = S.cntHit || 0;
  // plinth rings
  ring3(ctx, cam, { c: [0, FLOOR_Y + 0.04, 0], r: 0.86, normal: [0, 1, 0], color: RED.main, alpha: 0.62 * A, width: 1.8, seg: 48, ticks: 24, tickLen: 0.11, tickColor: RED.main });
  ring3(ctx, cam, { c: [0, FLOOR_Y + 0.04, 0], r: 1.36, normal: [0, 1, 0], color: RED.dim, alpha: 0.6 * A, width: 1.3, seg: 56, ticks: 36, tickLen: 0.09, tickColor: RED.dim });
  ring3(ctx, cam, { c: [0, FLOOR_Y + 0.04, 0], r: 1.72, normal: [0, 1, 0], color: RED.dim, alpha: 0.34 * A, width: 1.1, seg: 64, arc: TAU * 0.7, spin: 0.05 * t });
  // column
  line3(ctx, cam, [0, FLOOR_Y, 0], P0, { color: mixHex(COL.whiteDim, RED.hot, 0.45), alpha: 0.84 * A, width: 4.6, fade: false });
  line3(ctx, cam, [0.075, FLOOR_Y, 0.03], [0.075, P0[1], 0.03], { color: COL.white, alpha: 0.36 * A, width: 1.3, fade: false });
  for (const yy of [-1.30, -0.76, -0.2, 0.34]) {
    ring3(ctx, cam, { c: [0, yy, 0], r: 0.17, normal: [0, 1, 0], color: RED.hot, alpha: 0.64 * A, width: 1.5, seg: 26, ticks: 8, tickLen: 0.07 });
  }
  // pivot hub
  glowOrb(ctx, cam, P0, 0.145, { alpha: A, hot: COL.white, mid: RED.hot, edge: RED.dim, rim: COL.white });
  glow3(ctx, cam, P0, 7 + 4 * kp + 7 * S.armPulse + 6 * hitP, COL.white, 0.92 * A);
  // beam
  ribbon3(ctx, cam, [Le, P0, Re], 17, { color: mixHex(COL.whiteDim, RED.hot, 0.36), alpha: 0.88 * A, core: COL.white, coreAlpha: 0.7, fill: true, fogMin: 0.35 });
  for (let i = 1; i < 14; i++) {
    const u = i / 14;
    const bx = lerp(Le[0], Re[0], u), by = lerp(Le[1], Re[1], u) + 0.01 * Math.sin(t * 2.4 + i);
    line3(ctx, cam, [bx, by - 0.09, 0], [bx, by + 0.09, 0], { color: COL.white, alpha: 0.5 * A, width: 1.3, fade: false });
  }
  for (const e of [Le, Re]) {
    glow3(ctx, cam, e, 7.0, COL.white, 0.9 * A);
    ring3(ctx, cam, { c: e, r: 0.18, normal: [0, 0, 1], color: RED.hot, alpha: 0.74 * A, width: 1.6, seg: 24 });
  }
  // chains
  for (const [e, pc] of [[Le, panL], [Re, panR]]) {
    for (let j = 0; j < 3; j++) {
      const an = j * TAU / 3 + 0.5;
      line3(ctx, cam, e, [pc[0] + Math.cos(an) * 0.78, pc[1] + 0.03, pc[2] + Math.sin(an) * 0.78], { color: mixHex(COL.whiteDim, RED.hot, 0.42), alpha: 0.64 * A, width: 1.5 });
    }
  }
  // pans
  for (const pc of [panL, panR]) {
    ring3(ctx, cam, { c: pc, r: 0.86, normal: [0, 1, 0], color: mixHex(COL.white, RED.hot, 0.32), alpha: 0.86 * A, width: 2.3, seg: 56 });
    ring3(ctx, cam, { c: [pc[0], pc[1] - 0.14, pc[2]], r: 0.56, normal: [0, 1, 0], color: RED.main, alpha: 0.54 * A, width: 1.4, seg: 40 });
    for (let j = 0; j < 8; j++) {
      const an = j / 8 * TAU;
      line3(ctx, cam, [pc[0] + Math.cos(an) * 0.56, pc[1] - 0.14, pc[2] + Math.sin(an) * 0.56], [pc[0] + Math.cos(an) * 0.86, pc[1], pc[2] + Math.sin(an) * 0.86], { color: RED.dim, alpha: 0.56 * A, width: 1.0 });
    }
    glow3(ctx, cam, [pc[0], pc[1] + 0.24, pc[2]], 18, RED.main, 0.30 * A);
  }
  // ME (green) + YOU (blue crystal) in the left pan
  const bob = 0.025 * Math.sin(t * 2.1) + 0.06 * hitP * Math.sin(t * 26) + 0.05 * hitC * Math.sin(t * 22);
  const meC = [panL[0] - 0.24, panL[1] + 0.34 + bob, panL[2] + 0.08];
  const youC = [panL[0] + 0.30, panL[1] + 0.38 - bob * 0.6, panL[2] + 0.06];
  // from 147.62 ME & YOU are lowered from the pan to the central dock (drawDock) — the pan empties
  const panA = t >= TP4 ? 1 - smooth(clamp((t - TP4) / 0.16)) : 1;
  if (panA > 0.01) {
    glowOrb(ctx, cam, meC, 0.34, { alpha: A * panA, hot: mixHex(COL.greenHot, COL.green, 0.35), mid: COL.greenMid, edge: COL.greenDim, rim: COL.greenHot });
    sphere3(ctx, cam, meC, 0.45, { color: COL.greenHot, alpha: 0.64 * A * panA, width: 1.3, lat: 5, lon: 8, seg: 26, ry: t * 0.6, rx: 0.3 * Math.sin(t * 0.8), highlight: 0.6, highlightColor: COL.white });
    glow3(ctx, cam, meC, 8 + 4 * kp + 8 * hitP, COL.greenHot, 0.88 * A * panA);
    ring3(ctx, cam, { c: meC, r: 0.60, normal: [0.25, 0.9, 0.35], color: COL.greenHot, alpha: 0.52 * A * panA, width: 1.4, seg: 36, ticks: 14, tickLen: 0.08, spin: t * 0.5, tickColor: COL.green });
    box3(ctx, cam, youC, 0.235, t * 0.7, t * 0.9 + 0.4, 0.3 * Math.sin(t * 0.8), { color: COL.blueHot, alpha: 0.95 * A * panA, width: 2.0, fill: COL.blue, fillAlpha: 0.14 * A * panA, fogMin: 0.3 });
    glow3(ctx, cam, youC, 6.5, COL.blueHot, 0.88 * A * panA);
  }
  // GOD (white-gold sun) in the right pan
  const godC = [panR[0], panR[1] + 0.46 + 0.03 * Math.sin(t * 1.7 + 0.8), panR[2]];
  const gp = cam.project(godC);
  if (gp) softGlow(ctx, gp[0], gp[1], 170, COL.amberHot, 0.17 * A);
  glowOrb(ctx, cam, godC, 0.44, { alpha: A, hot: '#FFF6DE', mid: COL.amberHot, edge: COL.amberDim, rim: COL.white });
  glow3(ctx, cam, godC, 12 + 5 * kp + 6 * hitP, COL.white, 0.94 * A);
  ring3(ctx, cam, { c: godC, r: 0.68, normal: [0.1, 0.9, 0.4], color: COL.amberHot, alpha: 0.68 * A, width: 1.7, seg: 44, ticks: 18, tickLen: 0.09, spin: t * 0.3 });
  ring3(ctx, cam, { c: godC, r: 0.95, normal: [0.55, 0.5, 0.66], color: COL.white, alpha: 0.34 * A, width: 1.2, seg: 40, arc: TAU * 0.66, spin: -t * 0.34 });
  return { panL, panR, meC, youC, godC, Le, Re };
}

/* ================================================================== F. the 12 execution gates / towers */
function drawTower(ctx, cam, t, S, k) {
  const { A, rise, armed, redA } = S;
  if (rise <= 0.004) return;
  const a = slotAng(k);
  const px = Math.cos(a) * SLOT_R, pz = Math.sin(a) * SLOT_R;
  const tx = -Math.sin(a), tz = Math.cos(a);       // tangent unit
  const baseY = FLOOR_Y;
  const depth = cam.depth([px, 0.3, pz]);
  const nf = smooth(clamp((depth - 4.7) / 1.9));   // near gates fade (never block the court in close shots)
  const ff = smooth(clamp((depth - 1.4) / 3.2));
  const vis = nf * ff * A;
  if (vis <= 0.01) return;

  const tk = tongueAt(t, k);
  const isTongue = k >= 6 && k <= 11;
  // P7: the six front gates stay visible as the "six-tongue" legend (62%) until their cue ignites them
  const dimK = t >= T_P7 ? (isTongue ? 1 - 0.38 * smooth(clamp((t - T_P7) / 0.3)) * (1 - tk) : 1 - 0.68 * smooth(clamp((t - T_P7) / 0.3))) : 1;
  const yoff = lerp(-4.3, 0, rise);
  const hTop = TOWER_H + 0.16 * tk + 0.25 * (isTongue ? smooth(clamp((t - T_P7) / 0.3)) : 0);
  const topY = hTop + yoff, botY = baseY + yoff;
  // P4: the firing gate (and its recent afterglow) burns; the other gates recede so the strike reads
  let p4dim = 1;
  let ownP4 = 0;
  if (t >= TP4 && t < T_P7) {
    const ageO = t - ROUND_T[k];
    ownP4 = ageO >= 0 ? Math.exp(-ageO / 0.42) : 0;
    p4dim = 0.50 + 0.50 * clamp(ownP4 * 1.25 + (k === roundAt(t) ? 0.25 : 0));
  }
  const p4on = (t >= TP4 && t < T_P7) ? 1 : 0;   // v9: heavier red-steel gates + bigger blades while the rite runs
  const aRise = smooth(clamp((rise - 0.12) / 0.7)) * vis * dimK * p4dim;
  if (aRise <= 0.004) return;

  const isArmed = k < armed || t >= TP4;
  const q = isArmed ? clamp((t - ARM_T[k]) / 0.42) : 0;
  const flash = isArmed ? Math.exp(-Math.max(0, t - ARM_T[k]) / 0.30) : 0;
  const arm = isArmed ? (0.52 + 0.48 * smooth(clamp(q / 0.55))) : 0;

  // P4: this gate's shot
  let shotAge = -1, shotH = 0, slam = 0;
  if (t >= TP4) {
    shotAge = t - ROUND_T[k];
    if (shotAge >= 0) {
      shotH = (1 - Math.exp(-shotAge / 0.035)) * Math.exp(-shotAge / 0.26);
      slam = easeOutCubic(clamp(shotAge / 0.12));
    }
  }
  // P7 tongue: the gate re-lights on its word
  let wordH = 0, lit = 0;
  if (tk > 0) {
    const i = k - 6;
    const wa = t - CNT_T[i];
    if (wa >= 0) { wordH = (1 - Math.exp(-wa / 0.03)) * Math.exp(-wa / 0.22); lit = smooth(clamp(wa / 0.26)); }
  }
  const cdBase = clamp((t - T_CD) / (T_EXE - T_CD));
  const cdNow = t >= T_CD && t < TP4 ? Math.exp(-Math.max(0, t - CD_T[cdIndex(t)]) / 0.32) : 0;
  const cdPulse = cdNow * (0.55 + 0.45 * Math.cos((k - (armed - 1)) * 0.7));
  const heat = clamp(0.24 + 0.76 * arm + 0.6 * flash + 0.4 * cdPulse + 0.25 * cdBase + 0.4 * lit + 0.8 * wordH + 0.9 * shotH + 0.35 * tk, 0, 1.7);
  const col = mixHex(RED.dim, RED.hot, clamp(heat * 0.86));
  const colHot = mixHex(col, COL.white, 0.25 + 0.4 * clamp(wordH + shotH + 0.3 * lit));

  // ---- base + foot
  ring3(ctx, cam, { c: [px, FLOOR_Y + 0.035 + yoff, pz], r: 0.46, normal: [0, 1, 0], color: isArmed ? RED.main : RED.dim, alpha: (0.42 + 0.5 * arm + 0.4 * flash + 0.4 * shotH) * aRise, width: 1.9, seg: 30, ticks: 12, tickLen: 0.09 });
  // ---- two posts + pointed arch (a tall gothic gate)
  const pL = [px - tx * TOWER_HALF, botY, pz - tz * TOWER_HALF];
  const pR = [px + tx * TOWER_HALF, botY, pz + tz * TOWER_HALF];
  const tL = [pL[0], topY - 0.28, pL[2]], tR = [pR[0], topY - 0.28, pR[2]];
  const apex = [px, topY + 0.30, pz];
  // gate body (dark translucent door plane)
  const b0 = [pL[0], botY + 0.15, pL[2]], b1 = [pR[0], botY + 0.15, pR[2]], b2 = [pR[0], topY - 0.30, pR[2]], b3 = [pL[0], topY - 0.30, pL[2]];
  const bp = [b0, b1, b2, b3].map(p => cam.project(p));
  if (bp.every(Boolean)) {
    fillQuad(ctx, bp, `rgba(9,8,8,${0.72 * aRise})`);
    // red fill rising through the door (arm → armed; word → flooded)
    const fillTop = clamp((0.18 + 0.5 * arm * (0.5 + 0.5 * smooth(clamp((t - ARM_T[k]) / 0.7))) + 0.65 * lit + 0.35 * slam + 0.25 * tk + 0.30 * p4on + 0.42 * ownP4) * 0.9, 0, 0.96);
    if (fillTop > 0.02) {
      const fy = lerp(botY + 0.15, topY - 0.30, fillTop);
      const fp = [[b0[0], fy, b0[2]], [b1[0], fy, b1[2]], b2, b3].map(p => cam.project(p));
      if (fp.every(Boolean)) {
        const gg = ctx.createLinearGradient(0, fp[2][1], 0, fp[0][1]);
        gg.addColorStop(0, rgba(mixHex(RED.main, '#FFE9E2', 0.2 + 0.4 * (wordH + shotH) + 0.25 * ownP4), (0.42 + 0.26 * ownP4 + 0.10 * p4on) * aRise));
        gg.addColorStop(1, rgba(RED.deep, 0.18 * aRise));
        fillQuad(ctx, fp, gg);
      }
    }
  }
  // posts
  for (const [pB, pT, w] of [[pL, tL, 3.4], [pR, tR, 2.8]]) {
    line3(ctx, cam, pB, pT, { color: isArmed ? col : RED.dim, alpha: Math.min(1, (0.52 + 0.45 * arm + 0.3 * flash + 0.35 * shotH + 0.4 * lit + 0.22 * p4on + 0.2 * ownP4)) * aRise, width: w * (1 + 0.42 * p4on) + 0.8 * (shotH + wordH) + 1.1 * ownP4, fade: false });
    line3(ctx, cam, [pB[0] + tx * 0.035, pB[1] + 0.05, pB[2] + tz * 0.035], [pT[0] + tx * 0.035, pT[1], pT[2] + tz * 0.035], { color: COL.white, alpha: (0.14 + 0.30 * arm + 0.25 * shotH + 0.3 * lit) * aRise, width: 1.05, fade: false });
  }
  // pointed arch
  for (const [P1, P2, w, al] of [[pL, tL, 2.6, 0.72], [pR, tR, 2.2, 0.6]]) {
    line3(ctx, cam, P1, P2, { color: col, alpha: Math.min(1, al * aRise * (0.8 + 0.3 * heat)), width: w, fade: false });
  }
  const arch = [[tL[0], tL[1], tL[2]], [lerp(tL[0], apex[0], 0.55), lerp(tL[1], apex[1], 0.86), lerp(tL[2], apex[2], 0.55)], [apex[0], apex[1], apex[2]], [lerp(tR[0], apex[0], 0.55), lerp(tR[1], apex[1], 0.86), lerp(tR[2], apex[2], 0.55)], [tR[0], tR[1], tR[2]]];
  poly3(ctx, cam, arch, { color: col, alpha: Math.min(1, (0.66 + 0.3 * arm + 0.3 * shotH + 0.4 * lit + 0.22 * p4on + 0.2 * ownP4) * aRise), width: 2.6 + 0.8 * p4on + 0.8 * (shotH + wordH) + 0.8 * ownP4, fogMin: 0.35 });
  // apex jewel + spire
  glow3(ctx, cam, apex, 6.0 + 6 * flash + 8 * shotH + 8 * wordH + 2.5 * wordH + 10 * ownP4, isArmed ? mixHex(colHot, COL.white, 0.2) : RED.dim, Math.min(1, (0.36 + 0.6 * arm + 0.5 * flash + 0.5 * shotH + 0.5 * wordH + 0.3 * ownP4)) * aRise);
  // v9: the firing gate body itself burns red (reads as "this gate just fired" in the wide shot)
  if (p4on && ownP4 > 0.02) {
    const gp = cam.project([px, 1.15, pz]);
    if (gp) softGlow(ctx, gp[0], gp[1], (0.72 + 0.36 * ownP4) * cam.f / Math.max(4, gp[2]), mixHex(RED.main, '#FFD2C8', 0.4 * ownP4), (0.20 + 0.34 * ownP4) * aRise);
  }
  ring3(ctx, cam, { c: apex, r: 0.17 + 0.05 * shotH, normal: [0, 0, 1], color: isArmed ? colHot : RED.dim, alpha: Math.min(1, (0.5 + 0.45 * arm + 0.4 * shotH)) * aRise, width: 1.7, seg: 20, ticks: 8, tickLen: 0.06 });
  line3(ctx, cam, [apex[0], apex[1] + 0.05, apex[2]], [apex[0], apex[1] + 0.55 + 0.5 * tk, apex[2]], { color: colHot, alpha: 0.55 * aRise, width: 2.0, fade: false });
  line3(ctx, cam, [apex[0], apex[1] + 0.05, apex[2]], [apex[0], apex[1] + 1.8 + 0.9 * tk, apex[2]], { color: col, alpha: 0.22 * aRise, width: 1.2, fade: false });
  // side spires (buttresses) for a cathedral silhouette
  for (const s of [-1, 1]) {
    const bx = px + tx * TOWER_HALF * 1.55 * s, bz = pz + tz * TOWER_HALF * 1.55 * s;
    line3(ctx, cam, [bx, botY, bz], [bx, topY - 0.42, bz], { color: col, alpha: (0.42 + 0.22 * p4on) * aRise, width: 1.8 + 0.7 * p4on, fade: false });
    line3(ctx, cam, [bx, topY - 0.42, bz], [bx, topY + 0.28, bz], { color: col, alpha: (0.5 + 0.22 * p4on) * aRise, width: 1.5 + 0.6 * p4on, fade: false });
    glow3(ctx, cam, [bx, topY + 0.28, bz], 3.2, col, 0.42 * aRise);
  }
  // ---- blade (hanging in the gate): cocked high while arming, slams down on its EXECUTION cue
  const bH = 0.46 + 0.12 * tk;                    // half-width of the blade (in tangent dir)
  const bladeCol = isArmed ? mixHex(RED.main, COL.white, 0.25 + 0.45 * (shotH + 0.4 * lit) + 0.25 * ownP4) : RED.deep;
  const restTip = botY + 0.92 + 0.30 * tk;        // armed / cocked position
  let tipY = topY - 0.44;
  if (isArmed) tipY = lerp(topY - 0.6, restTip, easeOutCubic(clamp(q / 0.55)));
  if (shotAge >= 0) tipY = lerp(restTip, botY + 0.22, slam);
  if (ck_tongue(k)) { if (lit > 0) tipY = lerp(restTip, botY + 0.22, easeOutCubic(clamp((t - CNT_T[k - 6]) / 0.13))); }
  const bladeTop = Math.min(topY - 0.34, tipY - 0.72);
  const cw = [px, 1, pz];
  if (isArmed && tipY < topY - 0.3) {
    // blade: filled ribbon with a white-hot edge
    ribbon3(ctx, cam, [[px, bladeTop, pz], [px, tipY, pz]], 17 + 5 * p4on + 5 * ownP4, {
      color: bladeCol, alpha: Math.min(1, (0.34 + 0.58 * arm + 0.35 * shotH + 0.3 * lit + 0.18 * ownP4 + 0.10 * p4on) * aRise),
      core: COL.white, coreAlpha: 0.3 + 0.45 * arm + 0.4 * shotH + 0.3 * lit + 0.2 * ownP4, fill: true, fogMin: 0.35,
    });
    line3(ctx, cam, [px + tx * 0.11, bladeTop, pz + tz * 0.11], [px + tx * 0.11, tipY, pz + tz * 0.11], { color: mixHex(RED.hot, COL.white, 0.35 + 0.5 * (shotH + wordH)), alpha: Math.min(1, (0.42 + 0.55 * arm + 0.4 * shotH + 0.35 * wordH) * aRise), width: 2.0 + 1.0 * (shotH + wordH), fade: false });
    glow3(ctx, cam, [px, tipY, pz], 6.5 + 7 * flash + 8 * shotH + 7 * wordH, mixHex(RED.hot, COL.white, 0.3 + 0.5 * shotH), Math.min(1, (0.5 + 0.5 * arm + 0.5 * shotH + 0.5 * wordH) * aRise));
    // chain from apex down to the blade
    line3(ctx, cam, [apex[0], apex[1] - 0.05, apex[2]], [px, bladeTop, pz], { color: mixHex(col, COL.white, 0.2), alpha: 0.36 * aRise, width: 1.2, fade: false });
  }
  // ---- arming burst (P3)
  if (isArmed && q < 1 && t < TP4) {
    ring3(ctx, cam, { c: apex, r: 0.22 + 0.80 * easeOutCubic(q), normal: [0, 1, 0], color: RED.hot, alpha: 0.62 * (1 - q) * A, width: 2.4, seg: 36 });
    burst3(ctx, cam, apex, { n: 12, radius: 0.95, progress: q, color: RED.hot, alpha: 0.9 * A, size: 2.0, seed: 40 + k * 3.7, gravity: 0.14 });
    burst3(ctx, cam, apex, { n: 7, radius: 0.7, progress: q, color: COL.white, alpha: 0.82 * A, size: 1.8, seed: 60 + k * 2.9, gravity: 0.1 });
  }
  // ---- P4 shot burst on the gate
  if (shotAge >= 0 && shotAge < 1.1) {
    const qq = clamp(shotAge / 1.0);
    ring3(ctx, cam, { c: [px, 1.1, pz], r: 0.45 + 2.6 * easeOutCubic(qq), normal: [0, 1, 0], color: RED.hot, alpha: 0.62 * (1 - qq) * A, width: 3.0, seg: 44 });
    burst3(ctx, cam, apex, { n: 18, radius: 1.4, progress: qq, color: RED.hot, alpha: 0.95 * A, size: 2.1, seed: 80 + k * 4.1, gravity: 0.16 });
    burst3(ctx, cam, apex, { n: 10, radius: 1.0, progress: qq, color: COL.white, alpha: 0.86 * A, size: 1.8, seed: 100 + k * 3.3, gravity: 0.12 });
  }
  // ---- P7 tongue burst
  if (tk > 0 && lit > 0 && wordH > 0.02) {
    ring3(ctx, cam, { c: [px, 1.2, pz], r: 0.5 + 2.9 * easeOutCubic(clamp((t - CNT_T[k - 6]) / 0.8)), normal: [0, 1, 0], color: '#FFD2C8', alpha: 0.62 * wordH * A, width: 3.0, seg: 48 });
    burst3(ctx, cam, apex, { n: 20, radius: 1.5, progress: clamp((t - CNT_T[k - 6]) / 0.8), color: RED.hot, alpha: 0.95 * A, size: 2.1, seed: 140 + k * 2.3, gravity: 0.14 });
    burst3(ctx, cam, apex, { n: 10, radius: 1.1, progress: clamp((t - CNT_T[k - 6]) / 0.8), color: COL.white, alpha: 0.86 * A, size: 1.8, seed: 160 + k * 1.9, gravity: 0.1 });
  }
}
function ck_tongue(k) { return k >= 6 && k <= 11; }

function drawTowers(ctx, cam, t, S, front) {
  if (S.rise <= 0.004) return;
  const originDepth = cam.depth([0, 0.3, 0]);
  const list = [];
  for (let k = 0; k < 12; k++) {
    const a = slotAng(k);
    const d = cam.depth([Math.cos(a) * SLOT_R, 0.4, Math.sin(a) * SLOT_R]);
    list.push({ k, d });
  }
  list.sort((p, q) => q.d - p.d);
  for (const { k, d } of list) {
    if (front ? d >= originDepth : d < originDepth) continue;
    drawTower(ctx, cam, t, S, k);
  }
}

/* ================================================================== G. P3 exception / false / seal / impact FX */
function drawErrorFX(ctx, cam, t, S, bal) {
  const { A, kp } = S;
  const eye = S.eyeP;
  // --- "try { ... } catch" brackets around the ME/YOU pan
  {
    const ba = wv(t, T_SOME + 0.10, T_ILL + 0.07, 0.22, 0.14) * A;
    if (ba > 0.01 && bal) {
      const p = cam.project(bal.panL);
      if (p) {
        const pr = Math.max(56, 0.86 * cam.f / p[2]);
        const jit = 1 + 0.03 * Math.sin(t * 22);
        for (const side of [-1, 1]) {
          const pts = [];
          for (let i = 0; i <= 14; i++) {
            const th = side < 0 ? (PI * 0.72 + (PI * 0.56) * i / 14) : (-PI * 0.28 + (PI * 0.56) * i / 14);
            pts.push([p[0] + Math.cos(th) * pr * 1.42 * jit, p[1] - 4 + Math.sin(th) * pr * 1.12]);
          }
          glowPath(ctx, pts, RED.hot, 0.9 * ba, 3.0, COL.white);
        }
        tag(ctx, 'try {', p[0] - pr * 1.95, p[1] - pr * 1.18, { size: 12, color: RED.hot, alpha: 0.95 * ba, tracking: 1.8, bed: 0.8 });
        tag(ctx, '} catch', p[0] + pr * 1.62, p[1] + pr * 1.24, { size: 12, color: RED.hot, alpha: 0.95 * ba, tracking: 1.8, bed: 0.8 });
      }
    }
  }
  // --- bolts from the eye (exception) to the pan / pivot
  {
    const b1 = wv(t, W_ANY - 0.05, T_ILL + 0.55, 0.10, 0.25);
    if (b1 > 0.01 && bal) {
      const pL = cam.project(bal.panL), pP = cam.project(PIVOT);
      const sx = eye.cx - 8, sy = eye.cy + eye.B0 * 0.5;
      if (pL) bolt(ctx, sx, sy, pL[0], pL[1] - 16, t, 5.3, 36, RED.hot, 0.72 * b1 * A, 2.2);
      if (pP && t < T_ILL + 0.2) bolt(ctx, sx + 16, sy, pP[0], pP[1], t, 9.1, 30, RED.main, 0.58 * b1 * A, 1.8);
    }
    const b2 = wv(t, T_ILL + 0.02, T_ILL + 0.95, 0.06, 0.3);
    if (b2 > 0.01 && bal) {
      const pL = cam.project(bal.panL), pP = cam.project(PIVOT);
      const sx = eye.cx, sy = eye.cy + eye.B0 * 0.55;
      bolt(ctx, sx - 26, sy, pL ? pL[0] : 800, pL ? pL[1] - 10 : 520, t, 17.3, 50, COL.white, 0.8 * b2 * A, 2.5);
      if (pP) bolt(ctx, sx + 30, sy, pP[0], pP[1], t, 21.7, 42, RED.hot, 0.72 * b2 * A, 2.1);
    }
    const b3 = wv(t, T_ARGS - 0.02, T_ARGS + 0.8, 0.06, 0.3);
    if (b3 > 0.01 && bal) {
      const pR = cam.project(bal.panR), pP = cam.project(PIVOT);
      const sx = eye.cx + 20, sy = eye.cy + eye.B0 * 0.5;
      if (pP) bolt(ctx, sx, sy, pP[0], pP[1], t, 31.1, 46, COL.white, 0.8 * b3 * A, 2.3);
      if (pR) bolt(ctx, sx + 12, sy, pR[0], pR[1] - 8, t, 37.9, 38, RED.hot, 0.7 * b3 * A, 2.1);
    }
  }
  // --- FALSE shard lifting out of the ME/YOU pan at "some" (130.50)
  {
    const fa = smooth(clamp((t - (W_ANY + 0.02)) / 0.22)) * (1 - smooth(clamp((t - (T_ILL + 0.22)) / 0.34)));
    if (fa > 0.01 && bal) {
      const grow = easeOutCubic(clamp((t - (W_ANY + 0.02)) / 0.45));
      const c = [bal.panL[0] + 0.02 + 0.10 * Math.sin(t * 1.9), bal.panL[1] + 0.95 + 0.66 * grow, bal.panL[2] + 0.18];
      const rr = 0.42 * grow;
      const rot = t * 1.5;
      const V = [];
      for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const qq = rotY(rotX([x * rr, y * rr * 1.5, z * rr], 0.35), rot);
        V.push([c[0] + qq[0], c[1] + qq[1], c[2] + qq[2]]);
      }
      const E = [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]];
      for (const [i, j] of E) line3(ctx, cam, V[i], V[j], { color: RED.main, alpha: 0.86 * fa * A, width: 2.2, fogMin: 0.35 });
      glowOrb(ctx, cam, c, rr * 0.5, { alpha: fa * A, hot: RED.hot, mid: RED.main, edge: RED.dim, rim: COL.white });
      const pp = cam.project(c);
      if (pp) {
        softGlow(ctx, pp[0], pp[1], 140 * grow + 40, RED.main, 0.24 * fa * A);
        tag(ctx, 'FALSE', pp[0], Math.max(104, pp[1] - rr * 1.6 * (cam.f / pp[2]) - 14), { size: 12, color: RED.hot, alpha: 0.95 * fa * A, tracking: 3.0, bed: 1.0 });
      }
    }
  }
  // --- APPEAL: DENIED seal (3D ring + slash) slams at T_SEAL
  {
    const q = (t - T_SEAL) / 0.9;
    if (q >= 0 && q < 1.55) {
      const e = easeOutCubic(clamp(q / 0.22));
      const fa = (1 - smooth(clamp((q - 1.05) / 0.45))) * A;
      const rr = lerp(2.9, 1.35, e);
      const c = [0, 0.82, 0.06];
      ring3(ctx, cam, { c, r: rr, normal: [0.04, 0.16, 0.985], color: RED.main, alpha: 0.86 * fa, width: 7.4, seg: 90 });
      ring3(ctx, cam, { c, r: rr, normal: [0.04, 0.16, 0.985], color: RED.hot, alpha: 0.95 * fa, width: 2.8, seg: 90 });
      ring3(ctx, cam, { c, r: rr * 0.70, normal: [0.04, 0.16, 0.985], color: RED.hot, alpha: 0.72 * fa, width: 2.2, seg: 70, ticks: 24, tickLen: 0.13, tickColor: RED.hot, spin: 0.5 * t });
      const s1 = [c[0] - rr * 0.62, c[1] + rr * 0.86, 0.32], s2 = [c[0] + rr * 0.62, c[1] - rr * 0.86, 0.32];
      ribbon3(ctx, cam, [s1, s2], 24, { color: RED.main, alpha: 0.9 * fa, core: RED.hot, coreAlpha: 0.9, fill: true, fogMin: 0.4 });
      ribbon3(ctx, cam, [s1, s2], 7.5, { color: COL.white, alpha: 0.92 * fa, core: COL.white, coreAlpha: 0.9, fill: true, fogMin: 0.4 });
      if (q < 0.6) {
        const e2 = easeOutCubic(clamp(q / 0.5));
        ring3(ctx, cam, { c: [0, 0.2, 0], r: 0.8 + 3.8 * e2, normal: [0.04, 0.2, 0.98], color: RED.main, alpha: 0.55 * (1 - q / 0.6) * A, width: 3.2, seg: 84 });
        ring3(ctx, cam, { c: [0, FLOOR_Y + 0.05, 0], r: 0.9 + 4.4 * e2, normal: [0, 1, 0], color: RED.hot, alpha: 0.5 * (1 - q / 0.6) * A, width: 3.4, seg: 84 });
      }
    }
  }
}
function drawImpactFX(ctx, cam, t, S) {
  const { A, kp } = S;
  for (const [t0, str, col] of [[T_ILL, 1.0, RED.hot], [T_ARGS, 0.85, COL.white], [T_VERDICT, 0.6, COL.amberHot], [T_SEAL, 0.8, RED.hot]]) {
    const q = (t - t0) / 0.7;
    if (q < 0 || q >= 1) continue;
    const e = easeOutCubic(q);
    ring3(ctx, cam, { c: [0, FLOOR_Y + 0.06, 0], r: 0.9 + 5.2 * e, normal: [0, 1, 0], color: col, alpha: 0.62 * str * (1 - q) * A, width: 3.4, seg: 96 });
    ring3(ctx, cam, { c: [0, FLOOR_Y + 0.06, 0], r: 0.5 + 3.4 * e, normal: [0, 1, 0], color: RED.main, alpha: 0.48 * str * (1 - q) * A, width: 2.2, seg: 80 });
    burst3(ctx, cam, PIVOT, { n: 28, radius: 2.6, progress: q, color: col, alpha: 0.85 * str * A, size: 2.1, seed: 21 + t0 * 0.3, gravity: 0.2 });
    burst3(ctx, cam, PIVOT, { n: 14, radius: 1.8, progress: q, color: RED.main, alpha: 0.8 * str * A, size: 2.0, seed: 35 + t0 * 0.2, gravity: 0.16 });
    const pp = cam.project([0, FLOOR_Y + 0.1, 0]);
    if (pp) softGlow(ctx, pp[0], pp[1] - 30, 300 + 160 * e, RED.main, 0.16 * str * (1 - q) * A);
  }
  // countdown pulses: one floor shock ring + all-slot pulse per T− label
  if (t >= T_CD) {
    for (let j = 0; j < 4; j++) {
      const q = (t - CD_T[j]) / 0.55;
      if (q < 0 || q >= 1) continue;
      const e = easeOutCubic(q);
      ring3(ctx, cam, { c: [0, FLOOR_Y + 0.07, 0], r: 1.0 + 5.0 * e, normal: [0, 1, 0], color: j === 3 ? COL.white : RED.hot, alpha: 0.66 * (1 - q) * A, width: 3.6, seg: 96 });
      ring3(ctx, cam, { c: [0, 0.2, 0], r: 0.9 + 3.8 * e, normal: [0.05, 0.25, 0.97], color: RED.main, alpha: 0.44 * (1 - q) * A, width: 2.5, seg: 82 });
      const pp = cam.project([0, FLOOR_Y + 0.1, 0]);
      if (pp) softGlow(ctx, pp[0], pp[1] - 30, 280 + 180 * e, RED.main, 0.16 * (1 - q) * A);
    }
  }
  const endA = smooth(clamp((t - 146.6) / 0.9));
  if (endA > 0.01) dust3(ctx, cam, t, { n: 24, spread: [7, 4, 6], center: [0, 0.8, 0], color: RED.hot, alpha: 0.34 * endA * A, size: 1.6, drift: 1.1, seed: 147.3 });
}

/* ================================================================== G2. the execution dock — the condemned ME (+ YOU) at the centre */
const DOCK = [0, 0.10, -1.52];
function drawDock(ctx, cam, t, S) {
  if (t < TP4 - 0.01) return null;
  const { A, redA } = S;
  const kNow = roundAt(t);
  const app = smooth(clamp((t - (TP4 - 0.01)) / 0.16));
  const fin = smooth(clamp((t - FINAL_T) / 0.12));
  const hit = S.shotHit || 0, cHit = S.cntHit || 0, fHit = S.finHit || 0;
  const D = DOCK;
  // ---- stepped execution dais on the floor, in front of the scales
  ring3(ctx, cam, { c: [D[0], FLOOR_Y + 0.05, D[2]], r: 1.34, normal: [0, 1, 0], color: RED.main, alpha: 0.62 * app * A, width: 2.6, seg: 64, ticks: 36, tickLen: 0.16, tickColor: RED.main, spin: 0.02 * t });
  ring3(ctx, cam, { c: [D[0], FLOOR_Y + 0.08, D[2]], r: 1.02, normal: [0, 1, 0], color: mixHex(RED.hot, COL.white, 0.2), alpha: 0.54 * app * A, width: 2.0, seg: 56, ticks: 24, tickLen: 0.10, tickColor: RED.hot });
  ring3(ctx, cam, { c: [D[0], FLOOR_Y + 0.11, D[2]], r: 0.66, normal: [0, 1, 0], color: RED.hot, alpha: 0.62 * app * A, width: 2.0, seg: 48 });
  for (let j = 0; j < 12; j++) {
    const a = PI / 2 + j * TAU / 12;
    line3(ctx, cam, [D[0] + Math.cos(a) * 0.66, FLOOR_Y + 0.11, D[2] + Math.sin(a) * 0.66], [D[0] + Math.cos(a) * 1.02, FLOOR_Y + 0.08, D[2] + Math.sin(a) * 1.02], { color: RED.dim, alpha: 0.55 * app * A, width: 1.2, fade: false });
  }
  // ---- 12 execution marks around the dais (one per shot) + 6 tongue marks on an outer ring
  for (let k = 0; k < 12; k++) {
    const a = PI / 2 + k * TAU / 12;
    const lit = kNow >= k;
    const sh = lit ? Math.exp(-Math.max(0, t - ROUND_T[k]) / 0.35) : 0;
    const col = mixHex(RED.dim, '#FFF1EC', 0.45 + 0.5 * sh);
    const r0 = 0.72, r1 = lit ? 1.18 + 0.12 * sh : 0.9;
    line3(ctx, cam, [D[0] + Math.cos(a) * r0, FLOOR_Y + 0.13, D[2] + Math.sin(a) * r0], [D[0] + Math.cos(a) * r1, FLOOR_Y + 0.13, D[2] + Math.sin(a) * r1], { color: col, alpha: (lit ? 0.86 + 0.14 * sh : 0.30) * app * A, width: 2.4 + 1.6 * sh, fade: false });
    if (lit) glow3(ctx, cam, [D[0] + Math.cos(a) * 1.06, FLOOR_Y + 0.15, D[2] + Math.sin(a) * 1.06], 4.2 + 3.5 * sh, '#FFF1EC', (0.55 + 0.4 * sh) * app * A);
  }
  for (let i = 0; i < 6; i++) {
    const a = PI * (0.62 + i * 0.152);
    const lit = t >= CNT_T[i];
    const sh = lit ? Math.exp(-Math.max(0, t - CNT_T[i]) / 0.35) : 0;
    line3(ctx, cam, [D[0] + Math.cos(a) * 1.36, FLOOR_Y + 0.12, D[2] + Math.sin(a) * 1.36], [D[0] + Math.cos(a) * (1.62 + 0.14 * sh), FLOOR_Y + 0.12, D[2] + Math.sin(a) * (1.62 + 0.14 * sh)], { color: mixHex(RED.main, '#FFE9E2', 0.5 + 0.4 * sh), alpha: (lit ? 0.86 : 0.26) * app * A, width: 2.2 + 1.4 * sh, fade: false });
  }
  // ---- the condemned: ME's green core + YOU's blue crystal, held under a red clamp
  const dmg = clamp((kNow >= 0 ? (kNow + easeOutCubic(clamp((t - ROUND_T[kNow]) / 0.30))) / 12 : 0) + fin * 0.7, 0, 1);
  const tr = (hit + cHit * 0.75 + fHit * 0.7) * 0.035;
  const meC = [D[0] + 0.05 * tr * Math.sin(t * 61), 0.68 + 0.02 * Math.sin(t * 2.3) + 0.035 * tr * Math.sin(t * 53), D[2]];
  const youC = [D[0] + 0.52 + 0.02 * Math.sin(t * 1.7 + 1), 0.60 + 0.02 * Math.sin(t * 2.1 + 1), D[2] + 0.06];
  const pm = cam.project(meC);
  // cold halo (left green) + red judgement glow
  if (pm) {
    const rr = 0.42 * cam.f / pm[2];
    softGlow(ctx, pm[0], pm[1], rr * 4.2, mixHex(COL.green, RED.main, 0.25 + 0.6 * dmg), 0.16 * app * A + 0.12 * (hit + cHit + fHit) * A);
    softGlow(ctx, pm[0], pm[1], rr * 1.7, '#FFFFFF', 0.08 * app * A + 0.10 * hit * A);
    const pre = S.preK || 0;
    if (pre > 0.01) {
      softGlow(ctx, pm[0], pm[1], rr * 5.6, '#FFE9E2', 0.16 * pre * A);
      softGlow(ctx, pm[0], pm[1], rr * 2.8, RED.hot, 0.14 * pre * A);
    }
  }
  // clamp / cage rings
  ring3(ctx, cam, { c: [D[0], 0.52, D[2]], r: 0.96, normal: [0.12, 0.92, 0.36], color: RED.main, alpha: 0.5 * app * A, width: 1.8, seg: 44, arc: TAU * 0.82, spin: 0.35 * t });
  ring3(ctx, cam, { c: [D[0], 0.52, D[2]], r: 1.22, normal: [0.12, 0.92, 0.36], color: RED.dim, alpha: 0.36 * app * A, width: 1.3, seg: 50, ticks: 24, tickLen: 0.09, tickColor: RED.dim, spin: -0.25 * t });
  // ME core — green, wounded toward pale-red as the rounds land
  const meHot = mixHex(COL.greenHot, '#FFE9E2', 0.10 + 0.30 * dmg);
  const meMid = mixHex(COL.greenMid, RED.main, 0.12 + 0.42 * dmg);
  const meEdge = mixHex(COL.greenDim, RED.dim, 0.14 + 0.5 * dmg);
  const flick = 1 - 0.28 * hit * Math.sin(t * 70) * Math.exp(-Math.max(0, t - (kNow >= 0 ? ROUND_T[kNow] : 0)) / 0.2);
  glowOrb(ctx, cam, meC, 0.34 * flick, { alpha: A * app * (0.78 + 0.14 * flick), hot: meHot, mid: meMid, edge: meEdge, rim: '#FFF1EC' });
  sphere3(ctx, cam, meC, 0.48, { color: meHot, alpha: (0.62 + 0.18 * dmg) * A * app, width: 1.3, lat: 6, lon: 10, seg: 28, ry: t * 0.62, rx: 0.3 * Math.sin(t * 0.8), highlight: 0.62, highlightColor: '#FFFFFF' });
  glow3(ctx, cam, meC, 7 + 4 * (hit + cHit + fHit), mixHex(COL.greenHot, '#FFF1EC', 0.25 + 0.5 * dmg), (0.84 + 0.14 * dmg) * A * app);
  // red clamp arms gripping the core (4)
  for (let j = 0; j < 4; j++) {
    const a = j * PI / 2 + PI / 4 + 0.12 * Math.sin(t * 1.4 + j);
    line3(ctx, cam, [D[0] + Math.cos(a) * 0.55, 0.68 + Math.sin(a) * 0.36, D[2] + 0.08], [D[0] + Math.cos(a) * 0.98, 0.58 + Math.sin(a) * 0.72, D[2]], { color: mixHex(RED.main, '#FFE9E2', 0.2 + 0.4 * hit), alpha: (0.54 + 0.3 * hit) * app * A, width: 2.1, fade: false });
  }
  // YOU crystal (blue), smaller, beside ME — shivers at every strike
  box3(ctx, cam, youC, 0.17, t * 0.7 + 0.3, t * 0.9 + 0.4, 0.28 * Math.sin(t * 0.8), {
    color: mixHex(COL.blueHot, '#FFD8D0', 0.1 + 0.3 * dmg), alpha: 0.94 * A * app, width: 1.8, fill: COL.blue, fillAlpha: 0.14 * A * app, fogMin: 0.3,
  });
  glow3(ctx, cam, youC, 6.2, COL.blueHot, 0.86 * A * app);
  ring3(ctx, cam, { c: [youC[0], youC[1] - 0.34, youC[2]], r: 0.32, normal: [0, 1, 0], color: COL.blueHot, alpha: 0.52 * A * app, width: 1.3, seg: 28, ticks: 10, tickLen: 0.05, spin: -t * 0.4 });
  // ---- cracks across the ME core: one more with every shot (12 total)
  if (pm) {
    const rr = 0.42 * cam.f / pm[2];
    const nCr = Math.min(12, (kNow + 1) + (t >= FINAL_T ? 1 : 0));
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < nCr; i++) {
      const an = i * 2.399 + 0.5;
      const len = rr * (0.55 + 0.55 * hash1(i * 5.3 + 2.1));
      const pts = [[pm[0], pm[1]]];
      for (let j = 1; j <= 3; j++) {
        const u = j / 3;
        pts.push([pm[0] + Math.cos(an + (hash1(i * 7.1 + j * 2.3) - 0.5) * 0.8) * len * u, pm[1] + Math.sin(an + (hash1(i * 4.3 + j * 1.9) - 0.5) * 0.8) * len * u * 0.86]);
      }
      glowPath(ctx, pts, mixHex(RED.hot, '#FFF1EC', 0.35 + 0.25 * hash1(i * 3.3)), (0.62 + 0.25 * hash1(i * 2.7)) * app * A, 1.5 + 0.6 * dmg, '#FFF1EC');
    }
    // current slash: a red-white blade cut across the core
    if (hit > 0.015 || cHit > 0.015) {
      const hh = Math.max(hit, cHit);
      const an = (kNow >= 0 ? kNow * 0.83 + 0.4 : 0) + (cHit > hit ? 1.2 : 0);
      const L = rr * (1.35 + 0.25 * hh);
      const p1 = [pm[0] - Math.cos(an) * L, pm[1] - Math.sin(an) * L];
      const p2 = [pm[0] + Math.cos(an) * L, pm[1] + Math.sin(an) * L];
      glowPath(ctx, [p1, p2], '#FFE9E2', Math.min(1, 0.95 * hh), 4.4 + 3.2 * hh, '#FFFFFF');
      softGlow(ctx, pm[0], pm[1], rr * (2.4 + 1.2 * hh), '#FFF1EC', 0.32 * hh);
    }
    ctx.restore();
  }
  // final 13th strike: the dock is consumed by a red-white burst (the seal rises over it)
  if (fHit > 0.01) {
    if (pm) {
      softGlow(ctx, pm[0], pm[1], 200 + 160 * fin, '#FFF1EC', 0.36 * fHit);
      glowPath(ctx, [[pm[0] - 140, pm[1] - 84], [pm[0] + 140, pm[1] + 84]], '#FFFFFF', 0.9 * fHit, 4.0 + 2.0 * fHit, '#FFF1EC');
    }
    ring3(ctx, cam, { c: [D[0], 0.6, D[2]], r: 0.8 + 3.6 * easeOutCubic(clamp((t - FINAL_T) / 0.8)), normal: [0.05, 0.98, 0.18], color: '#FFF1EC', alpha: 0.66 * (1 - clamp((t - FINAL_T) / 0.8)) * A, width: 3.4, seg: 72 });
  }
  return { meC, youC, D, p: pm };
}

/* ================================================================== H. P4/P7/P8 — the hall becomes the execution engine */
function drawRiteFX(ctx, cam, t, S) {
  const { A, eyeP } = S;
  if (t < TP4) return;
  const tEyeX = eyeP.cx, tEyeY = eyeP.cy + eyeP.B0 * 0.42;

  // ---- 147.62–147.78: the hall draws breath before the first blade falls (pre-glow, never a black dip)
  const pre = S.preK || 0;
  if (pre > 0.01) {
    softGlow(ctx, 1110, 486, 600, mixHex(RED.main, COL.amberHot, 0.30), 0.16 * pre * A);
    softGlow(ctx, 1110, 486, 320, '#FFE9E2', 0.12 * pre * A);
    ring3(ctx, cam, { c: [0, 0.66, -1.52], r: 1.45, normal: [0.05, 0.97, 0.2], color: '#FFF1EC', alpha: 0.55 * pre * A, width: 2.4, seg: 56 });
    ring3(ctx, cam, { c: [0, 0.66, -1.52], r: 2.1, normal: [0.05, 0.97, 0.2], color: RED.hot, alpha: 0.34 * pre * A, width: 1.8, seg: 64 });
    ring3(ctx, cam, { c: [0, 0.8, 0], r: 2.4, normal: [0.05, 0.98, 0.15], color: RED.hot, alpha: 0.32 * pre * A, width: 2.0, seg: 64 });
    ring3(ctx, cam, { c: [0, FLOOR_Y + 0.06, 0], r: 6.4, normal: [0, 1, 0], color: RED.hot, alpha: 0.30 * pre * A, width: 2.6, seg: 96 });
  }

  // ---- 12 shots: gaze / pillar / beam / chains / shock
  for (let k = 0; k < 12; k++) {
    const age = t - ROUND_T[k];
    if (age < 0 || age > 1.7) continue;
    const tr = tierOf(k) + 1;                 // 1..4 escalation
    const hit = (1 - Math.exp(-age / 0.035)) * Math.exp(-age / 0.26);
    const q = clamp(age / 0.95), e = easeOutCubic(q);
    const a = slotAng(k);
    const px = Math.cos(a) * SLOT_R, pz = Math.sin(a) * SLOT_R;
    const apex = cam.project([px, TOWER_H + 0.42, pz]);
    const baseP = cam.project([px, FLOOR_Y + 0.12, pz]);
    if (!apex) continue;
    // (1) vertical red pillar of light rising out of the gate into the abyss
    ribbon3(ctx, cam, [[px, TOWER_H + 0.25, pz], [px * 0.72, 8.5, pz * 0.72], [px * 0.52, 14.0, pz * 0.52]], 16 + 8 * tr, {
      color: mixHex(RED.main, '#FFE7E1', 0.22 * hit), alpha: (0.50 + 0.14 * tr) * hit * A, core: COL.white, coreAlpha: 0.5 * hit, fill: true, fogMin: 0.55,
    });
    // (2) THE STRIKE — v9 wide-shot readable: a thick red-hot beam from the gate apex straight into ME on the dock
    const centreP = cam.project([0, 0.66, -1.52]);
    if (centreP) {
      const rrC = 0.42 * cam.f / centreP[2];
      const bw = 11 + 3.0 * tr;
      glowPath(ctx, [apex, centreP], RED.main, 0.70 * hit * A, bw * 2.2, null);
      glowPath(ctx, [apex, centreP], '#FF8775', 0.92 * hit * A, bw, '#FFF3EE');
      glowPath(ctx, [apex, centreP], '#FFF6F2', 0.92 * hit * A, Math.max(2.6, bw * 0.42), null);
      softGlow(ctx, centreP[0], centreP[1], rrC * 4.4, '#FFE9E2', 0.46 * hit * A);
      softGlow(ctx, centreP[0], centreP[1], rrC * 2.4, '#FFFFFF', 0.40 * hit * A);
      softGlow(ctx, centreP[0], centreP[1], rrC * 9.5, '#FF7F6A', 0.22 * hit * A);

      // (2a) the guillotine: a white-hot execution blade sweeping from the gate apex into ME (first 0.17 s)
      const qb = clamp(age / 0.17);
      if (qb < 1) {
        const eb = easeOutCubic(qb);
        const tipX = lerp(apex[0], centreP[0], 0.22 + 0.82 * eb), tipY = lerp(apex[1], centreP[1], 0.22 + 0.82 * eb);
        const dx = tipX - apex[0], dy = tipY - apex[1];
        const L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        const wb = 20 + 6 * tr;
        const g = ctx.createLinearGradient(apex[0], apex[1], tipX, tipY);
        g.addColorStop(0, rgba('#FFB3A4', 0)); g.addColorStop(0.28, rgba('#FFD2C8', 0.6 * hit));
        g.addColorStop(0.78, rgba('#FFF3EE', 0.92 * hit)); g.addColorStop(1, rgba('#FFFFFF', 0.98 * hit));
        ctx.save(); ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(apex[0] + nx * wb, apex[1] + ny * wb); ctx.lineTo(tipX, tipY); ctx.lineTo(apex[0] - nx * wb, apex[1] - ny * wb); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = rgba('#FFF6F2', 0.9 * hit * A); ctx.lineWidth = 3.4 + 1.2 * tr;
        ctx.beginPath(); ctx.moveTo(apex[0], apex[1]); ctx.lineTo(tipX, tipY); ctx.stroke(); ctx.restore();
      }

      // (2b) the cut: a hot red-white slash crossing ME (0 → 0.45 s)
      const qa = clamp(age / 0.45);
      if (qa < 1) {
        const fade = Math.pow(1 - qa, 1.4), len = (96 + 16 * tr) * (0.72 + 0.45 * easeOutCubic(qa)), w = 9 + 3 * tr;
        ctx.save(); ctx.translate(centreP[0], centreP[1]); ctx.rotate((k % 2 ? -1 : 1) * (0.58 + 0.10 * (k % 3)));
        const sg = ctx.createLinearGradient(-len, 0, len, 0);
        sg.addColorStop(0, rgba('#FFF3EE', 0)); sg.addColorStop(0.3, rgba('#FFE9E2', 0.9 * fade * A)); sg.addColorStop(0.5, rgba('#FFFFFF', 0.97 * fade * A)); sg.addColorStop(0.78, rgba('#FF8A78', 0.85 * fade * A)); sg.addColorStop(1, rgba(RED.main, 0));
        ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(0, -w); ctx.lineTo(len, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill(); ctx.restore();
      }

      // (2c) dock shock rings + sparks / debris thrown outward (0.02 → 0.6 s)
      const qr = clamp((age - 0.015) / 0.55);
      if (qr > 0 && qr < 1) {
        const er = easeOutCubic(qr), fade = Math.pow(1 - qr, 1.5);
        ctx.save(); ctx.strokeStyle = rgba('#FFF3EE', 0.88 * fade * A); ctx.lineWidth = 5.5 * (1 - 0.5 * qr) + 1.4;
        ctx.beginPath(); ctx.arc(centreP[0], centreP[1], rrC * (0.6 + 5.6 * er), 0, TAU); ctx.stroke(); ctx.restore();
        ctx.save(); ctx.strokeStyle = rgba(RED.hot, 0.8 * fade * A); ctx.lineWidth = 10 * (1 - 0.5 * qr) + 1.4;
        ctx.beginPath(); ctx.arc(centreP[0], centreP[1], rrC * (0.45 + 3.8 * er), 0, TAU); ctx.stroke(); ctx.restore();
      }
      const qd = clamp(age / 0.8);
      if (qd < 1) {
        burst3(ctx, cam, [0, 0.72, -1.52], { n: 22 + 6 * tr, radius: 2.3 + 0.4 * tr, progress: qd, color: RED.hot, alpha: 0.95 * A, size: 2.4, seed: 700 + k * 5.7, gravity: 0.2 });
        burst3(ctx, cam, [0, 0.72, -1.52], { n: 12 + 2 * tr, radius: 1.8, progress: qd, color: '#FFF3EE', alpha: 0.92 * A, size: 2.0, seed: 740 + k * 3.9, gravity: 0.14 });
      }
      // ground shock ring on the dais floor (big)
      ring3(ctx, cam, { c: [0, FLOOR_Y + 0.10, -1.52], r: 0.7 + 2.8 * e, normal: [0, 1, 0], color: tr >= 3 ? '#FFE3DC' : RED.hot, alpha: 0.7 * (1 - q) * A, width: 4.0 + 0.6 * tr, seg: 64 });
    }
    // (3) GOD's gaze: eye → gate apex (screen space)
    glowPath(ctx, [[tEyeX, tEyeY], [apex[0], apex[1]]], mixHex(RED.hot, COL.amberHot, 0.35), (0.42 + 0.12 * tr) * hit * A, 1.6 + 0.5 * tr, COL.white);
    if (tr >= 2) glowPath(ctx, [[tEyeX, tEyeY + 8], [apex[0] + 10, apex[1] + 4]], RED.main, 0.28 * hit * A, 2.4, null);
    // (4) chains: gate → centre pivot; higher tiers add neighbour chains
    if (tr >= 2) {
      for (let c = 0; c < (tr >= 3 ? 2 : 1); c++) {
        const p1 = [px, TOWER_H + 0.18, pz];
        const p2 = c === 0 ? [0, 0.9, -1.5] : [Math.cos(a + 0.52) * SLOT_R, TOWER_H + 0.12, Math.sin(a + 0.52) * SLOT_R];
        const pts = [];
        const n = 14;
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          const sag = Math.sin(PI * u) * (0.55 + 0.35 * tr);
          pts.push([lerp(p1[0], p2[0], u), lerp(p1[1], p2[1], u) - sag, lerp(p1[2], p2[2], u)]);
        }
        poly3(ctx, cam, pts, { color: RED.main, alpha: 0.34 * hit * A, width: 7.0, fogMin: 0.4 });
        poly3(ctx, cam, pts, { color: '#FFD8D0', alpha: 0.82 * hit * A, width: 2.0, fogMin: 0.4 });
        for (let i = 1; i < n; i += 2) { const pp = cam.project(pts[i]); if (pp) glow3(ctx, cam, pts[i], 2.6, RED.hot, 0.6 * hit * A); }
      }
    }
    // (5) ground shock rings + burst at the gate base
    if (baseP) {
      softGlow(ctx, baseP[0], baseP[1], 150 + 60 * tr, RED.main, 0.20 * hit * A);
    }
    ring3(ctx, cam, { c: [px, FLOOR_Y + 0.06, pz], r: 0.48 + 2.9 * e, normal: [0, 1, 0], color: RED.hot, alpha: 0.62 * (1 - q) * A, width: 3.0 + 0.6 * tr, seg: 48 });
    ring3(ctx, cam, { c: [0, FLOOR_Y + 0.06, 0], r: 1.3 + 5.6 * e, normal: [0, 1, 0], color: tr >= 3 ? '#FFE3DC' : RED.main, alpha: 0.45 * (1 - q) * A, width: 3.2, seg: 96 });
    burst3(ctx, cam, [px, 0.5, pz], { n: 16 + 4 * tr, radius: 1.9 + 0.25 * tr, progress: q, color: RED.hot, alpha: 0.92 * A, size: 2.1, seed: 300 + k * 5.1, gravity: 0.18 });
    burst3(ctx, cam, [px, 0.5, pz], { n: 8 + 2 * tr, radius: 1.4, progress: q, color: COL.white, alpha: 0.86 * A, size: 1.9, seed: 330 + k * 3.7, gravity: 0.14 });
    // (6) a hot arc on the big court ring, at the gate's angle
    ring3(ctx, cam, { c: [0, FLOOR_Y + 0.02, 0], r: 6.4, normal: [0, 1, 0], color: RED.hot, alpha: 0.65 * (1 - q) * A, width: 3.4, seg: 96, arc: 0.5 + 0.5 * (1 - q), start: a - 0.3, spin: 0 });
  }
  // ---- 12th shot finale surge (158.23): a final all-court burst before the count
  {
    const age = t - ROUND_T[11];
    if (age >= 0 && age < 1.3) {
      const q = clamp(age / 1.2), e = easeOutCubic(q);
      ring3(ctx, cam, { c: [0, FLOOR_Y + 0.05, 0], r: 1.2 + 9.4 * e, normal: [0, 1, 0], color: '#FFE7E0', alpha: 0.55 * (1 - q) * A, width: 4.2, seg: 112 });
      ring3(ctx, cam, { c: [0, 0.5, 0], r: 1.0 + 7.0 * e, normal: [0.04, 0.3, 0.95], color: RED.main, alpha: 0.36 * (1 - q) * A, width: 3.0, seg: 96 });
    }
  }

  // ---- P7: the six tongue gates — chains between them, arc beams, a rising red tide
  if (t >= T_P7 - 0.08) {
    const ta = smooth(clamp((t - (T_P7 - 0.06)) / 0.35));
    // chains between adjacent tongue gates (sagging from apex to apex)
    for (let i = 0; i < 5; i++) {
      const a0 = slotAng(TONGUE_K[i]), a1 = slotAng(TONGUE_K[i + 1]);
      const lit0 = smooth(clamp((t - CNT_T[i]) / 0.22));
      const lit1 = smooth(clamp((t - CNT_T[i + 1]) / 0.22));
      const la = Math.min(lit0, 0.35 + 0.65 * lit1) * ta;
      if (la <= 0.01) continue;
      const p0 = [Math.cos(a0) * SLOT_R, TOWER_H + 0.34, Math.sin(a0) * SLOT_R];
      const p1 = [Math.cos(a1) * SLOT_R, TOWER_H + 0.34, Math.sin(a1) * SLOT_R];
      const pts = [];
      for (let j = 0; j <= 16; j++) {
        const u = j / 16, sag = Math.sin(PI * u) * 0.95;
        pts.push([lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u) - sag, lerp(p0[2], p1[2], u)]);
      }
      poly3(ctx, cam, pts, { color: RED.main, alpha: 0.36 * la * A, width: 7.5, fogMin: 0.4 });
      poly3(ctx, cam, pts, { color: '#FFDAD2', alpha: 0.88 * la * A, width: 2.2, fogMin: 0.4 });
      for (let j = 1; j < 16; j += 2) glow3(ctx, cam, pts[j], 3.0, RED.hot, 0.62 * la * A);
    }
    // vertical red beams over each lit tongue gate (they rise as the word is spoken)
    for (let i = 0; i < 6; i++) {
      const k = TONGUE_K[i];
      const wa = t - CNT_T[i];
      if (wa < 0 || wa > 2.6) continue;
      const hit = (1 - Math.exp(-wa / 0.035)) * Math.exp(-wa / 0.26);
      const a = slotAng(k);
      const px = Math.cos(a) * SLOT_R, pz = Math.sin(a) * SLOT_R;
      ribbon3(ctx, cam, [[px, TOWER_H + 0.3, pz], [px * 0.72, 9.5, pz * 0.72], [px * 0.5, 15.5, pz * 0.5]], 22, { color: mixHex(RED.main, '#FFEDE7', 0.25 * hit), alpha: (0.5 + 0.14 * i) * hit * A, core: COL.white, coreAlpha: 0.55 * hit, fill: true, fogMin: 0.55 });
    }
    // a soft red tide washing up from the floor beyond the gate line
    const tide = smooth(clamp((t - (T_P7 + 0.1)) / 1.2));
    if (tide > 0.01) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, 820, 0, 260);
      g.addColorStop(0, rgba(RED.main, 0.10 * tide * (1 - smooth(clamp((t - FINAL_T) / 0.3))) * A));
      g.addColorStop(1, rgba(RED.main, 0));
      ctx.fillStyle = g; ctx.fillRect(520, 240, 1160, 620);
      ctx.restore();
    }
  }

  // ---- P8: seal bloom at the centre (2D seal is drawn by execution.js; this is the court's reaction)
  if (t >= FINAL_T - 0.01) {
    const age = Math.max(0, t - FINAL_T);
    const hit = (1 - Math.exp(-age / 0.04)) * Math.exp(-age / 0.3);
    const settle = smooth(clamp(age / 0.2));
    softGlow(ctx, 1240, 448, 430 + 260 * settle, RED.main, 0.26 * settle + 0.20 * hit);
    softGlow(ctx, 1240, 442, 220 + 80 * settle, '#FFD8D0', 0.22 * settle + 0.16 * hit);
    ring3(ctx, cam, { c: [0, FLOOR_Y + 0.05, 0], r: 1.4 + 7.6 * easeOutCubic(clamp(age / 0.9)), normal: [0, 1, 0], color: '#FFE7E0', alpha: 0.62 * (1 - clamp(age / 0.9)) * A, width: 4.2, seg: 112 });
    ring3(ctx, cam, { c: [0, 0.4, 0], r: 1.2 + 6.2 * easeOutCubic(clamp(age / 0.9)), normal: [0.04, 0.3, 0.95], color: RED.hot, alpha: 0.46 * (1 - clamp(age / 0.9)) * A, width: 3.0, seg: 96 });
    ring3(ctx, cam, { c: [0, 0.4, 0], r: 1.0 + 4.2 * easeOutCubic(clamp(age / 0.9)), normal: [0.04, 0.3, 0.95], color: '#FFD8D0', alpha: 0.44 * (1 - clamp(age / 0.9)) * A, width: 2.4, seg: 80 });
    burst3(ctx, cam, [0, 1.0, 0], { n: 46, radius: 3.8, progress: clamp(age / 0.8), color: RED.hot, alpha: 0.95 * A, size: 2.2, seed: 500.1, gravity: 0.16 });
    burst3(ctx, cam, [0, 1.0, 0], { n: 22, radius: 3.0, progress: clamp(age / 0.8), color: '#FFF2EE', alpha: 0.88 * A, size: 1.9, seed: 520.7, gravity: 0.12 });
  }
}

/* ================================================================== I. the opening: red slit + embers (matches fragments 125.86) */
function drawEntrySlit(ctx, t) {
  // cur-union-dev handoff @125.86: vertical slit at (1190,216), tilt −0.18 rad, half-len 56, half-w 8.5
  const k = clamp((t - 125.86) / 0.34);
  const fade = 1 - smooth(clamp(k / 0.62));
  if (fade <= 0.01) return;
  const cx = EX, cy = EY, tilt = -0.18, HL = 56, HW = 8.5;
  ctx.save();
  // glow stack (fragments 125.86 end state: r250 .36 / r115 .30 / r34 .42 + elliptical fog)
  softGlow(ctx, cx, cy, 250, RED.main, 0.36 * fade);
  softGlow(ctx, cx, cy, 115, RED.hot, 0.30 * fade);
  softGlow(ctx, cx, cy, 34, '#FFFFFF', 0.42 * fade);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 81 / 340); ctx.translate(-cx, -cy);
  softGlow(ctx, cx, cy, 340, RED.main, 0.46 * fade);
  softGlow(ctx, cx, cy, 210, RED.deep, 0.36 * fade);
  ctx.restore();
  // horizontal red seam at y=216 (total ≈190 px, bright core ≈120 px) → cross-star with the vertical slit
  {
    const g = ctx.createLinearGradient(cx - 95, 0, cx + 95, 0);
    g.addColorStop(0, rgba(RED.main, 0)); g.addColorStop(0.22, rgba(RED.main, 0.9 * fade));
    g.addColorStop(0.5, rgba(RED.hot, 0.96 * fade)); g.addColorStop(0.78, rgba(RED.main, 0.9 * fade)); g.addColorStop(1, rgba(RED.main, 0));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    ctx.strokeStyle = g;
    ctx.globalAlpha = 0.5; ctx.lineWidth = 7.5; ctx.beginPath(); ctx.moveTo(cx - 95, cy); ctx.lineTo(cx + 95, cy); ctx.stroke();
    ctx.globalAlpha = 1; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(cx - 95, cy); ctx.lineTo(cx + 95, cy); ctx.stroke();
    ctx.restore();
  }
  // leaf-shaped slit (two quadratic curves), rotated −0.18
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(tilt);
  const leaf = () => {
    ctx.beginPath();
    ctx.moveTo(0, -HL);
    ctx.quadraticCurveTo(HW * 1.9, -HL * 0.42, 0, HL);
    ctx.quadraticCurveTo(-HW * 1.9, -HL * 0.42, 0, -HL);
    ctx.closePath();
  };
  const g = ctx.createLinearGradient(0, -HL, 0, HL);
  g.addColorStop(0, `rgba(255,111,94,${0.9 * fade})`);
  g.addColorStop(0.4, `rgba(255,210,201,${0.95 * fade})`);
  g.addColorStop(0.5, `rgba(255,255,255,${0.98 * fade})`);
  g.addColorStop(0.65, `rgba(255,210,201,${0.95 * fade})`);
  g.addColorStop(1, `rgba(255,111,94,${0.9 * fade})`);
  leaf(); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = `rgba(255,210,201,${0.8 * fade})`; ctx.stroke();
  ctx.restore();
  // 46 spiral embers (r 6–54 px around the eye) + 8 stragglers — continues fragments' suction
  const dt = t - 125.86;
  for (let i = 0; i < 46; i++) {
    const h1 = hash1(i * 7.13 + 3.7), h2 = hash1(i * 3.71 + 11.2), h3 = hash1(i * 5.17 + 4.4);
    const r0 = 6 + h1 * 48;
    const a0 = h2 * TAU;
    const rr = r0 * (1 - 0.55 * clamp(dt / 0.5)) + 2;
    const ang = a0 + 1.3 * dt + i * 0.21;
    const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr * 0.9;
    const col = i < 23 ? '#FF6F5E' : i < 31 ? '#FFD2C9' : i < 42 ? '#C9DDFF' : i < 45 ? '#8DB6F2' : '#FFFFFF';
    const al = (0.35 + 0.55 * h3) * fade;
    const sz = 0.9 + 2.1 * h3;
    if (h3 > 0.7) softGlow(ctx, x, y, sz * 5.4, col, 0.38 * al);
    ctx.save(); ctx.fillStyle = rgba(col, Math.min(1, al * 1.1)); ctx.beginPath(); ctx.arc(x, y, sz, 0, TAU); ctx.fill(); ctx.restore();
    if (h3 > 0.52) { // short inward tails (9–29 px)
      const tl = 9 + 20 * h2;
      const ang2 = Math.atan2(cy - y, cx - x);
      line(ctx, x, y, x + Math.cos(ang2) * tl, y + Math.sin(ang2) * tl, col, 0.42 * al, 1.3);
    }
  }
  // 8 stragglers drifting toward the slit
  {
    const ST = [[958, 430], [1010, 352], [1318, 384], [1382, 452], [902, 500], [1442, 330], [1060, 560], [1270, 590]];
    for (let i = 0; i < 8; i++) {
      const x = lerp(ST[i][0], cx, 0.42 * clamp(dt / 0.22)), y = lerp(ST[i][1], cy, 0.42 * clamp(dt / 0.22));
      const col = i % 4 === 0 ? '#C9DDFF' : i % 4 === 1 ? '#FF6F5E' : i % 4 === 2 ? '#FFD2C9' : '#8DB6F2';
      softGlow(ctx, x, y, 12, col, 0.28 * fade);
      ctx.save(); ctx.fillStyle = rgba(col, 0.42 * fade); ctx.beginPath(); ctx.arc(x, y, 1.7, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
  ctx.restore();
}

/* ================================================================== J. scene labels (ME / YOU / GOD / gate numbers) */
function drawSceneLabels(ctx, t, S) {
  const cam = S.cam, A = S.A, bal = S.bal;
  if (!bal) return;
  const lblA = smooth(clamp((t - 125.96) / 0.30)) * A;
  const onDock = t >= TP4 && S.dock;
  const mePos = onDock ? S.dock.meC : bal.meC;
  const youPos = onDock ? S.dock.youC : bal.youC;
  if (mePos) {
    const p = cam.project(mePos);
    if (p) { const r = 0.45 * cam.f / p[2]; tag(ctx, 'ME', p[0] - r - 12, p[1] + 5, { size: onDock ? 11.5 : 10.5, color: onDock && t > 157.8 ? '#FFE9E2' : COL.greenHot, alpha: 0.92 * lblA, tracking: 2.6, bed: 1.0, align: 'right' }); }
  }
  if (youPos) {
    const p = cam.project(youPos);
    if (p) { const r = 0.24 * cam.f / p[2]; tag(ctx, 'YOU', p[0] + r + 13, p[1] - 2, { size: onDock ? 11.5 : 10.5, color: COL.blueHot, alpha: 0.92 * lblA, tracking: 2.6, bed: 1.0, align: 'left' }); }
  }
  if (bal.godC) {
    const p = cam.project(bal.godC);
    if (p) {
      const r = 0.55 * cam.f / p[2];
      tag(ctx, 'GOD', p[0], p[1] + r + 24, { size: 10.5, color: COL.amberHot, alpha: 0.9 * lblA, tracking: 3.2, bed: 1.0 });
      const fa = lblA * 0.9;
      ctx.save(); ctx.font = `400 28px "Instrument Serif", serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = rgba(COL.ink, 0.8 * fa); ctx.fillText('∞', p[0] + 1, p[1] - r - 17 + 1.5);
      ctx.fillStyle = rgba(COL.white, fa); ctx.fillText('∞', p[0], p[1] - r - 17);
      ctx.restore();
    }
  }
  // gate numbers — once the gates are up (P3: 01..12; P4: active one burns; P7: tongue names replace them)
  if (S.rise > 0.5) {
    const na = smooth(clamp((S.rise - 0.5) / 0.4)) * A;
    const kNow = roundAt(t);
    const cNow = countAt(t);
    for (let k = 0; k < 12; k++) {
      if (t >= T_P7 && k >= 6) continue;                    // six front gates get words instead
      const a = slotAng(k);
      const depth = cam.depth([Math.cos(a) * SLOT_R, TOWER_H + 0.55, Math.sin(a) * SLOT_R]);
      if (depth < 4.9) continue;
      const p = cam.project([Math.cos(a) * SLOT_R, TOWER_H + 0.52, Math.sin(a) * SLOT_R]);
      if (!p) continue;
      if (p[1] < 120 || p[1] > 890 || p[0] < 560 || p[0] > 1620) continue;
      if (t >= TP4 && p[0] < 900) continue;      // keep the left readout column clean during the rite
      // never let a gate number sit on GOD's eye / halo
      if (S.eyeP) {
        const edx = (p[0] - S.eyeP.cx) / (S.eyeP.R * 2.05 + 20);
        const edy = (p[1] - S.eyeP.cy) / (S.eyeP.R * 1.32 + 16);
        if (edx * edx + edy * edy < 1.22) continue;
      }
      const on = k < S.armed || t >= TP4;
      let hot = 0;
      if (t >= TP4) { const d = t - ROUND_T[k]; if (d >= 0) hot = Math.exp(-d / 0.4); }
      const active = t >= TP4 && k === kNow;
      const dimK = t >= T_P7 ? 1 - 0.55 * smooth(clamp((t - T_P7) / 0.3)) : 1;
      tag(ctx, pad2(k + 1), p[0], p[1], {
        size: active ? 14 : 10.5,
        color: active ? '#FFF8F4' : (on ? mixHex(RED.hot, COL.white, 0.25 + 0.5 * hot) : mixHex(RED.dim, RED.main, 0.55)),
        alpha: ((on ? 0.94 : 0.68) * na * dimK * (t >= TP4 && !active ? (t >= T_P7 ? 0.78 : 0.60) : 1)), tracking: 2.0, bed: 1.0,
      });
      if (active) {
        const w = 30;
        line(ctx, p[0] - w * 0.5, p[1] + 9, p[0] - w * 0.5 + w * clamp((t - ROUND_T[k]) / 0.25), p[1] + 9, '#FFF8F4', 0.85 * na, 1.4);
      }
    }
  }
}

/* ================================================================== K. per-frame state + drawArena */
export function drawArena(ctx, t) {
  const tt = clamp(t, T0, T1 - 0.0005);
  const kp = clamp(pulseAt(tt, 0.14, ['kick'], 0.9));
  const sn = clamp(pulseAt(tt, 0.12, ['snare'], 0.9));
  const armed = armedAt(tt);
  const lastArm = armed > 0 ? ARM_T[armed - 1] : -99;
  const armPulse = (armed > 0 && tt < lastArm + 1.1) ? Math.exp(-(tt - lastArm) / 0.3) : 0;
  const cdNow = (tt >= T_CD && tt < TP4) ? Math.exp(-Math.max(0, tt - CD_T[cdIndex(tt)]) / 0.32) : 0;
  let redA = clamp(0.30 + 0.62 * smooth(clamp((tt - T_SOME) / 2.2)) + 0.18 * smooth(clamp((tt - T_ILL) / 1.0)) + 0.16 * smooth(clamp((tt - T_CD) / 1.2)), 0, 1.2);
  redA = clamp(redA + 0.20 * smooth(clamp((tt - TP4) / 2.0)) + 0.22 * smooth(clamp((tt - 158.2) / 0.7)) + 0.08 * smooth(clamp((tt - FINAL_T) / 0.4)), 0, 1.75);
  // 147.62–147.66: the whole hall draws one breath before the first blade falls (pre-glow; no black dip)
  const preK = (tt >= TP4 && tt < 147.82) ? wv(tt, 147.56, 147.78, 0.10, 0.10) : 0;
  redA = clamp(redA + 0.14 * preK, 0, 1.75);
  const rise = smooth(clamp((tt - T_RISE) / 1.55));
  const worldA = smooth(clamp((tt - 125.90) / 0.44));    // the hall unfolds out of the red slit
  const A = worldA;

  // ---- hits / reaction
  const kNow = roundAt(tt);
  const shotHitV = tt >= TP4 ? shotHit(tt, ROUND_T, 0.042, 0.24) : 0;
  const cntHitV = tt >= TP4 ? shotHit(tt, CNT_T, 0.04, 0.20) : 0;
  const finHitV = tt >= FINAL_T ? (1 - Math.exp(-(tt - FINAL_T) / 0.04)) * Math.exp(-(tt - FINAL_T) / 0.32) : 0;

  // ---- camera + shake
  let cam = cameraAt(tt);
  let shakeAmp = 0.005 + 0.010 * kp + 0.035 * armPulse + 0.050 * cdNow
    + (tt >= T_ILL && tt < T_ILL + 0.5 ? 0.075 * Math.exp(-(tt - T_ILL) / 0.16) : 0)
    + (tt >= T_ARGS && tt < T_ARGS + 0.5 ? 0.060 * Math.exp(-(tt - T_ARGS) / 0.16) : 0)
    + (tt >= T_SEAL && tt < T_SEAL + 0.5 ? 0.060 * Math.exp(-(tt - T_SEAL) / 0.16) : 0);
  if (tt >= TP4) {
    if (kNow >= 0) shakeAmp += (0.022 + 0.010 * tierOf(kNow)) * shotHitV;
    shakeAmp += 0.030 * cntHitV + 0.075 * finHitV;
  }
  cam = shakeCam(cam, tt, shakeAmp, 67, 29);

  // ---- eye
  const eyeR = track(tt, EYER_K) * (1 + 0.05 * kp + 0.12 * sn * (tt > T_ILL && tt < T_EXE ? 0.9 : 0.25) + 0.03 * preK)
    * track(tt, EYESC_K) * (1 + 0.035 * shotHitV + 0.05 * cntHitV + 0.08 * finHitV);
  const redness = clamp(track(tt, EYERED_K) + 0.10 * shotHitV + 0.12 * cntHitV + 0.1 * finHitV + 0.12 * preK, 0, 1.2);
  const eyeOpen = clamp(track(tt, EYEOPEN_K) * (1 + 0.10 * kp) + 0.06 * shotHitV + 0.08 * cntHitV + 0.1 * finHitV + 0.05 * preK, 0.12, 1.5);
  const eyePup = clamp(track(tt, EYEPUP_K) + 0.12 * shotHitV + 0.10 * cntHitV + 0.15 * finHitV + 0.12 * preK, 0.3, 1.8);
  const eyeOp = smooth(clamp((tt - 125.88) / 0.40));
  const eyeCy = EY - track(tt, EYELIFT_K);

  // ---- balance tilt (reaction to the shots)
  let tilt = track(tt, TILT_K) + 0.010 * Math.sin(tt * 2.7);
  if (tt >= T_CD && tt < TP4) tilt += 0.020 * Math.sin(tt * 14.5) * (1 - clamp((tt - T_CD) / 3.4));
  if (tt < T_ILL) tilt += 0.012 * Math.sin(tt * 8.0) * wv(tt, W_ANY, T_ILL, 0.08, 0.2) * 2;
  if (tt >= TP4 && kNow >= 0) {
    const age = tt - ROUND_T[kNow], tr = tierOf(kNow);
    tilt += (0.032 + 0.010 * tr) * Math.sin(age * 26) * Math.exp(-age / 0.28);
  }
  if (tt >= TP4 && cntHitV > 0) tilt += 0.026 * Math.sin(tt * 21) * cntHitV;
  if (tt >= FINAL_T) tilt += 0.03 * Math.sin(tt * 30) * finHitV;

  const S = {
    t: tt, cam, A, kp, sn, armed, armPulse, cdNow, redA, rise, tilt, eyeR, redness, eyeOpen, eyePup, eyeOp, eyeCy,
    shotHit: tt >= TP4 ? shotHit(tt, [ROUND_T[Math.max(0, kNow)]], 0.042, 0.24) : 0,
    cntHit: cntHitV, finHit: finHitV, preK,
  };
  S.eyeA = 1; S.eyeCx = EX; S.eyeCy = eyeCy;
  const eyeMeta = { cx: EX, cy: eyeCy, R: eyeR, B0: eyeR * 0.88 * eyeOpen };
  S.eyeP = eyeMeta;

  // ---- back to front
  drawSky(ctx, cam, tt, S);
  drawFloor(ctx, cam, tt, S);
  drawColonnade(ctx, cam, tt, S);
  drawGiant(ctx, tt, S);
  drawTowers(ctx, cam, tt, S, false);
  const p7fade = smooth(clamp((tt - 158.45) / 0.5));
  ctx.save(); ctx.globalAlpha = 1 - 0.58 * p7fade;
  const bal = drawBalance(ctx, cam, tt, S);
  ctx.restore();
  S.bal = bal;
  // 147.62 → ME & YOU are lowered from the pan onto the central execution dock
  ctx.save(); ctx.globalAlpha = 1 - 0.32 * p7fade;
  const dock = drawDock(ctx, cam, tt, S);
  ctx.restore();
  S.dock = dock;
  drawTowers(ctx, cam, tt, S, true);
  // the eye always watches (screen anchored, above the hall)
  const eyeInfo = drawEye(ctx, tt, S);
  S.eyeP = eyeInfo;
  // P3 exception FX / impacts
  if (tt < TP4) {
    if (tt >= T_SOME - 0.1) drawErrorFX(ctx, cam, tt, S, bal);
    if (tt >= T_ILL - 0.02) drawImpactFX(ctx, cam, tt, S);
  }
  // shafts from the eye toward the balance
  {
    const shaft = wv(tt, T_CH, T_SOME + 0.1, 0.25, 0.5) + 0.9 * wv(tt, T_VERDICT, T_SEAL + 0.6, 0.25, 0.5) + 0.5 * wv(tt, T_CD, TP4 + 0.3, 0.2, 0.1);
    if (shaft > 0.02 && tt < TP4) {
      const pc = cam.project(PIVOT);
      if (pc) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(eyeInfo.cx, eyeInfo.cy + eyeInfo.B0 * 0.4, pc[0], pc[1]);
        const col = mixHex(COL.amberHot, RED.hot, 0.4 + 0.5 * S.redness);
        g.addColorStop(0, rgba(col, 0.20 * shaft * A)); g.addColorStop(0.6, rgba(col, 0.07 * shaft * A)); g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g; ctx.beginPath();
        ctx.moveTo(eyeInfo.cx - 0.46 * eyeInfo.R, eyeInfo.cy + eyeInfo.B0 * 0.3);
        ctx.lineTo(eyeInfo.cx + 0.46 * eyeInfo.R, eyeInfo.cy + eyeInfo.B0 * 0.3);
        ctx.lineTo(pc[0] + 52, pc[1]); ctx.lineTo(pc[0] - 52, pc[1]); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }
  // P4/P7/P8 hall reactions
  if (tt >= TP4) drawRiteFX(ctx, cam, tt, S);
  // opening slit + embers (exactly the fragments end state at 125.86 → 0 by ~126.1)
  if (tt < 126.30) drawEntrySlit(ctx, tt);
  // labels
  drawSceneLabels(ctx, tt, S);
  return S;
}

/* approximate tower screen anchors for 2D layers (tongue words etc.) */
export function towerAnchors(t) {
  if (t < T_RISE) return null;
  const cam = cameraAt(t);
  const out = [];
  for (let k = 0; k < 12; k++) {
    const a = slotAng(k), px = Math.cos(a) * SLOT_R, pz = Math.sin(a) * SLOT_R;
    const top = cam.project([px, TOWER_H + 0.62, pz]);
    const mid = cam.project([px, TOWER_H * 0.52, pz]);
    const base = cam.project([px, FLOOR_Y + 0.15, pz]);
    out.push({ k, top, mid, base, depth: cam.depth([px, 1, pz]) });
  }
  return out;
}

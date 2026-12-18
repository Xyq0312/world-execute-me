// v8 — STATE 16 · EXECUTION / ONLY EXECUTION (162.76 – 177.46 s) — the second climax, re-staged.
//
// A legible, colossal execution pageant (no abstract ouroboros / floating tokens):
//
//   1. THE SUBSTITUTES (162.76 – 165.61)
//      The red seal from STATE 15 bursts open into a blood-red sky: a huge blood moon hangs
//      behind a colossal red execution machine — a giant crown ring chained to the heavens
//      with 12 red guillotine blades hanging from it, two back pillars framing the arena, and
//      a circular black-red dais. On the dais stand TWELVE BLUE "OTHER YOU" substitutes (blue
//      cubes on pads, labelled YOU-01..YOU-12). At the heart of the ring sits ME — a green core
//      on the operator's altar. "If I can give them all the execution": the machine arms, red
//      reticles + laser threads lock onto each clone, the blades prime and begin to drop.
//   2. EXECUTION ×12 (165.61 – 166.20)
//      A 12-strike volley: the 12 blades slam down one after another (clockwise, 46 ms apart),
//      each smashing its blue YOU-copy into blue shards with a red beam column, floor scorch
//      ring and shock; the counter counts OTHER YOU 12 → 00; the whole camera kicks on every hit.
//   3. ONLY YOU (166.20 – 169.32)
//      The substitutes are gone. The red crown sweeps down and contracts around the centre; a
//      single blue cube — the real YOU — descends into the ring: ONLY YOU 01 / 01. "Then I can
//      be your only": the blade-crown slowly tightens around ME + YOU. At EXECUTION 169.32 the
//      crown clamps shut (red seal rings on the floor, shockwave, white-hot flash).
//   4. YOU BACK (170.25 – 172.03)
//      "If I can have you back": the only YOU lifts off, dissolves into a blue-white stream and
//      pours into ME's green core; ME flares green-white-blue; the crown opens and rises.
//   5. I WILL RUN THE (172.03 – 173.00)
//      ME — now holding YOU — rises at the centre and takes the controls: the crown spins up,
//      all 12 blades lift and fire, the giant central blade descends, the charge hits 100 %.
//      At EXECUTION 173.00 the blade strikes the floor: giant shock rings, cracked dais,
//      white-red flash, heavy camera kick. ME runs the execution.
//   6. TRAPPED (173.89 – 177.46)
//      The machine closes on its operator: the crown contracts around ME + YOU, the 12 blades
//      fold into a red cage, red bars / hoops / chains rise and wrap; "Though we are trapped /
//      We are trapped ah" — tighter, redder, hotter; the camera pushes in with a roll; the last
//      frames are a red-white-hot sealed core (green ME + blue YOU inside) → hard cut to LOVE.
//
// All lyric / keyword / word times come from after/cues.js (LINES is the timing authority).
// Deterministic: no random, no clocks, no timers. Only the scene + typography; chrome/story are
// drawn afterwards by main.js. Hand-off: STATE 15's 13/13 red seal at ≈(1250,446) → the blood
// moon opens from it; STATE 17 (loveA) begins at 177.46 on a warm gold bloom.
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, rgba, mixHex, hash1,
  easeInCubic, easeOutCubic, easeInOutCubic, easeInQuad, easeOutQuart, easeInOutQuint,
  line, dot, mono, text, FONT, measureText, fitSize, displayWord, displayWordWidth,
  setFont, setTracking,
} from '../lib.js';
import {
  orbitCam, shakeCam, V3, rotX, rotY, rotZ,
  line3, glow3, dust3, burst3,
} from './engine3d.js';
import { base, overline, drawLyric, softGlow, RED } from '../after/common.js';
import { pulseAt, lineOf } from '../after/cues.js';

/* ================================================================== timing (LINES) */
const T0 = 162.76, T1 = 177.46;
const ws = (id, i) => lineOf(id).words[i].start;
const W0 = id => lineOf(id).words[0].start;
const T = {
  ifCan: W0('L99'),            // 162.80
  give: W0('L100'),            // 163.78
  giveW: ws('L100', 3),        // 164.62
  them: ws('L100', 4),         // 164.82
  all: ws('L100', 5),          // 165.16
  the0: ws('L100', 6),         // 165.30
  exe1: W0('L101'),            // 165.61
  thenCan: W0('L102'),         // 166.20
  thenOnly: W0('L103'),        // 167.40
  be: ws('L103', 3),           // 168.04
  your: ws('L103', 4),         // 168.30
  only: ws('L103', 5),         // 168.88
  exe2: W0('L104'),            // 169.32
  haveBack: W0('L105'),        // 170.25
  have: ws('L105', 3),         // 171.08
  you: ws('L105', 4),          // 171.54
  back: ws('L105', 5),         // 171.77
  runThe: W0('L106'),          // 172.03
  run: ws('L106', 2),          // 172.49
  exe3: W0('L107'),            // 173.00
  though: W0('L108'),          // 173.89
  trapped1: ws('L108', 3),     // 174.75
  trappedAh: W0('L109'),       // 175.28
  trapped2: ws('L109', 2),     // 175.68
  ah: ws('L109', 3),           // 176.75
};

// the 12-strike volley: first blade drops at 165.61, first impact 165.64, every 46 ms (last 166.146)
// strike order starts front-right, sweeps round the ring and finishes on the FRONT row
// (YOU-02 / YOU-03 / YOU-04) — the last three strikes are the most visible, clear of the
// left lyric column and the left scrim.
const STRIKE_STEP = 0.046;
const STRIKE_ORDER = [4, 5, 6, 7, 8, 9, 10, 11, 0, 1, 2, 3];
const STRIKE_T = new Array(12).fill(0);
const LOCK_T = new Array(12).fill(0);
const STRIKE_IDX = new Array(12).fill(0);
STRIKE_ORDER.forEach((j, m) => { STRIKE_T[j] = T.exe1 + 0.03 + m * STRIKE_STEP; LOCK_T[j] = 163.86 + m * 0.105; STRIKE_IDX[j] = m; });

/* ================================================================== world constants */
const FLOOR_Y = -2.6;
const CL_R = 3.2;            // clone ring radius
const CL_Y = -1.62;          // clone centre height
const CL_H = 0.40;           // clone cube half-size
const CROWN_R0 = 3.55;       // high crown ring radius
const CROWN_Y0 = 3.15;       // high crown ring height
const ME_Y = 0.45;           // ME core height
const YOU_Y = -0.95;         // only-YOU hover height
const CLONE_A = j => 0.55 + j * TAU / 12;   // 0 = front-left, then clockwise round the ring
const SEAL_X = 1240, SEAL_Y = 442;          // v6-max P4 end / STATE 15 red seal position (hand-off)
const HOTW = '#FFF6F2';
const BLUEHOT = '#D6E7FF';

/* ================================================================== small helpers */
const pad2 = n => String(Math.max(0, Math.round(n))).padStart(2, '0');
const pad3 = n => String(Math.max(0, Math.round(n))).padStart(3, '0');
const frac = x => x - Math.floor(x);
function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  const n = keys.length;
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (i < n - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  return lerp(a[1], b[1], easeInOutCubic(clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0]))));
}
function trackN(t, keys) {
  if (t <= keys[0][0]) return keys[0].slice(1);
  const n = keys.length;
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0;
  while (i < n - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  const u = easeInOutCubic(clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0])));
  const out = [];
  for (let j = 1; j < a.length; j++) out.push(lerp(a[j], b[j], u));
  return out;
}
// cage closing progress in % — single source for the ledger + the cluster readout (0 at 173.89, 100 at 177.29)
function cagePct(t) { return clamp((t - T.though) / 3.4 * 100, 0, 100); }
function hitAt(t, times, decay) {
  let p = 0;
  for (let i = 0; i < times.length; i++) {
    const dt = t - times[i];
    if (dt < 0 || dt > 1.5) continue;
    const v = Math.exp(-dt / decay);
    if (v > p) p = v;
  }
  return p;
}
function struckCount(t) {
  let n = 0;
  for (let j = 0; j < 12; j++) if (t >= STRIKE_T[j]) n++;
  return n;
}

/* ================================================================== typography helpers */
function tag(ctx, str, x, y, o = {}) {
  const { color = COL.white, alpha = 0.86, size = 10.5, weight = 500, tracking = 2.0, align = 'center', bed = 0 } = o;
  if (alpha <= 0.004) return;
  if (bed > 0) {
    const w = measureText(ctx, str, { family: FONT.mono, size, weight, tracking }).width;
    const dx = align === 'left' ? w * 0.5 : align === 'right' ? -w * 0.5 : 0;
    softGlow(ctx, x + dx, y - 4, w * 0.5 + 48, COL.ink, 0.82 * alpha * bed);
  }
  mono(ctx, str, x + 1, y + 1.5, { size, weight, tracking, align, color: COL.ink, alpha: alpha * 0.85 });
  mono(ctx, str, x, y, { size, weight, tracking, align, color, alpha });
}
function shadowText(ctx, str, x, y, o = {}) {
  const { color = COL.white, shadow = RED.mid, shadowAlpha = 0.72, dx = 4, dy = 3, alpha = 1, ...rest } = o;
  if (alpha <= 0.002) return;
  text(ctx, str, x + dx, y + dy, { ...rest, color: shadow, alpha: alpha * shadowAlpha });
  text(ctx, str, x, y, { ...rest, color, alpha });
}
function fillP(ctx, P, style) {
  if (!P) return;
  ctx.save(); ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
  for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]);
  ctx.closePath(); ctx.fillStyle = style; ctx.fill(); ctx.restore();
}
function proj(ctx, cam, pts) {
  const P = pts.map(p => cam.project(p));
  return P.some(p => !p) ? null : P;
}
function fillPoly3(ctx, cam, pts, color, alpha) {
  if (alpha <= 0.002) return;
  fillP(ctx, proj(ctx, cam, pts), rgba(color, alpha));
}
function fillGrad3(ctx, cam, pts, A, B, stops) {
  const P = proj(ctx, cam, pts); if (!P) return;
  const a = cam.project(A), b = cam.project(B);
  if (!a || !b) return;
  const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
  for (const [u, col, al] of stops) g.addColorStop(u, rgba(col, al));
  fillP(ctx, P, g);
}
// globalAlpha-aware 3D strokes (engine3d poly3 overwrites globalAlpha, which breaks fades)
function polyF(ctx, cam, pts, o = {}) {
  const { color = COL.green, alpha = 0.7, width = 1.2, fade = true, fogMin = 0.14 } = o;
  if (!pts || pts.length < 2) return;
  const ga = ctx.globalAlpha;
  ctx.save();
  ctx.strokeStyle = rgba(color, 1);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  let prev = null;
  for (let i = 0; i < pts.length; i++) {
    const p = cam.project(pts[i]);
    if (!p) { prev = null; continue; }
    if (prev) {
      let al = alpha * ga;
      if (fade) al *= 1 - (1 - fogMin) * clamp(((prev[2] + p[2]) * 0.5 - cam.near) / Math.max(1e-6, cam.far - cam.near));
      if (al > 0.002) {
        const w = width * clamp(7.5 / ((prev[2] + p[2]) * 0.5), 0.55, 1.9);
        ctx.globalAlpha = Math.min(1, al);
        ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      }
    }
    prev = p;
  }
  ctx.restore();
}
function glowPolyF(ctx, cam, pts, o = {}) {
  const { color = COL.green, alpha = 0.8, width = 1.6, under = 0.16, fogMin = 0.16 } = o;
  if (under > 0) polyF(ctx, cam, pts, { color, alpha: alpha * under, width: width * 4.4, fogMin });
  polyF(ctx, cam, pts, { color: o.core || color, alpha, width, fogMin });
}
function ringF(ctx, cam, o = {}) {
  const { c = [0, 0, 0], r = 3, normal = [0, 1, 0], spin = 0, arc = TAU, color = COL.green, alpha = 0.6, width = 1.2, seg = 80, ticks = 0, tickLen = 0.12, start = 0, tickColor = color } = o;
  const n = V3.norm(normal);
  const helper = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = V3.norm(V3.cross(n, helper));
  const v = V3.norm(V3.cross(n, u));
  const pt = (a) => [
    c[0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * r,
    c[1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * r,
    c[2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * r,
  ];
  const pts = [];
  for (let i = 0; i <= seg; i++) pts.push(pt(start + spin + arc * i / seg));
  polyF(ctx, cam, pts, { color, alpha, width, fogMin: 0.16 });
  if (ticks > 0) {
    for (let k = 0; k < ticks; k++) {
      const a = start + spin + (k / ticks) * TAU;
      const P0 = pt(a);
      const P1 = [P0[0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * tickLen, P0[1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * tickLen, P0[2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * tickLen];
      line3(ctx, cam, P0, P1, { color: tickColor, alpha: alpha * 0.9, width: width * 0.8, fogMin: 0.16 });
    }
  }
}

// 3D wire cube (YOU symbol)
function cubeWire(ctx, cam, c, half, rx, ry, rz, o = {}) {
  const { color = COL.blueHot, alpha = 0.9, width = 1.6, fill = null, fillAlpha = 0.10, fogMin = 0.25 } = o;
  const V = [];
  for (let i = 0; i < 8; i++) {
    let p = [(i & 1 ? 1 : -1) * half, (i & 2 ? 1 : -1) * half, (i & 4 ? 1 : -1) * half];
    p = rotZ(rotY(rotX(p, rx), ry), rz);
    V.push([c[0] + p[0], c[1] + p[1], c[2] + p[2]]);
  }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  if (fill) {
    for (const f of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) {
      const P = proj(ctx, cam, f.map(i => V[i]));
      if (P) fillP(ctx, P, rgba(fill, fillAlpha));
    }
  }
  for (const [a, b] of E) line3(ctx, cam, V[a], V[b], { color, alpha, width, fogMin });
  return V;
}
function wireSphere(ctx, cam, c, r, o = {}) {
  const { color = COL.greenHot, alpha = 0.5, width = 1.1, lat = 5, lon = 8, seg = 26, ry = 0, rx = 0.2 } = o;
  const tr = (p) => { const q = rotX(rotY(p, ry), rx); return [c[0] + q[0] * r, c[1] + q[1] * r, c[2] + q[2] * r]; };
  for (let i = 0; i <= lat; i++) {
    const ph = lerp(-PI / 2, PI / 2, i / lat); const yy = Math.sin(ph), rr = Math.cos(ph); const pts = [];
    for (let j = 0; j <= seg; j++) { const a = j / seg * TAU; pts.push(tr([Math.cos(a) * rr, yy, Math.sin(a) * rr])); }
    polyF(ctx, cam, pts, { color, alpha: alpha * (i === 0 || i === lat ? 1.25 : 0.8), width, fogMin: 0.2 });
  }
  for (let j = 0; j < lon; j++) {
    const a = j / lon * TAU; const pts = [];
    for (let i = 0; i <= seg; i++) { const ph = lerp(-PI / 2, PI / 2, i / seg); pts.push(tr([Math.cos(ph) * Math.cos(a), Math.sin(ph), Math.cos(ph) * Math.sin(a)])); }
    polyF(ctx, cam, pts, { color, alpha: alpha * 0.7, width: width * 0.85, fogMin: 0.2 });
  }
}
function circleXZ(r, y, seg = 64, cx = 0, cz = 0, a0 = 0, a1 = TAU) {
  const pts = [];
  for (let j = 0; j <= seg; j++) { const a = lerp(a0, a1, j / seg); pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]); }
  return pts;
}
function bandKeyword(ctx, t, o) {
  const {
    str, start, out = null, outDur = 0.10, maxSize = 246, label = '', index = '', color = COL.white,
    maxW = 1640, tracking = 7, y = 956, accent = RED.main, labelColor = null, indexColor = null,
  } = o;
  if (t < start) return;
  const outA = out != null ? 1 - easeInCubic(clamp((t - out) / outDur)) : 1;
  if (outA <= 0.001) return;
  const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking }, maxW, maxSize);
  const a = easeOutCubic(clamp((t - start) / 0.30));
  ctx.save(); ctx.globalAlpha = outA;
  line(ctx, 92, 748, 92 + (1828 - 92) * a, 748, COL.greenDim, 0.58, 1);
  line(ctx, 92, 748, 92 + 64 * a, 748, accent, 0.95, 1.8);
  mono(ctx, label, 150, 731, { size: 11.5, color: labelColor || accent, alpha: 0.92, tracking: 2.2, weight: 500 });
  mono(ctx, index, 1828, 731, { size: 10.5, color: indexColor || COL.whiteDim, alpha: 0.62, align: 'right', tracking: 1.9 });
  ctx.restore();
  displayWord(ctx, str, 148, y, t, start, { family: FONT.display, size, tracking, color, weight: 500, align: 'left', tOut: out, outDur, stagger: 0.004, dur: 0.205, rise: 30, scale: 0.955 });
}

// diamond shards (deterministic); used for the shattered blue YOU-copies
function drawShards(ctx, cam, t, hitT, c0, seed, n = 14, col = '#CFE4FF', colW = '#FFFFFF', life = 0.85) {
  const age = t - hitT;
  if (age < 0 || age > life * 1.05) return;
  const p = age / life;
  for (let i = 0; i < n; i++) {
    const a = hash1(i * 5.3 + seed * 2.1) * TAU;
    const up = 1.3 + 3.4 * hash1(i * 3.7 + seed);
    const rr = 1.9 + 3.6 * hash1(i * 7.1 + seed * 3.3);
    const x = c0[0] + Math.cos(a) * rr * age * 1.6 + (hash1(i * 1.3 + seed) - 0.5) * 0.7;
    const y = c0[1] + up * age - 3.8 * age * age + 0.15;
    const z = c0[2] + Math.sin(a) * rr * age * 1.6;
    const P = cam.project([x, y, z]); if (!P) continue;
    const kz = cam.f / P[2];
    const size = (0.07 + 0.11 * hash1(i * 2.9 + seed)) * kz * (1 - 0.35 * p);
    const rot = a + age * 4.5 + i;
    ctx.save(); ctx.translate(P[0], P[1]); ctx.rotate(rot);
    ctx.fillStyle = rgba(i % 4 === 0 ? colW : col, (1 - p) * 0.95);
    ctx.beginPath(); ctx.moveTo(-size, 0); ctx.lineTo(0, -size * 0.52); ctx.lineTo(size, 0); ctx.lineTo(0, size * 0.52); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

/* ================================================================== state */
function crownAt(t) {
  // returns { cr, cy, spin, heat, clamp } — the giant red crown / blade ring
  // NB: in the low ("only you" / trap) state the crown hovers just above ME + YOU (cy ≥ 1.3) so
  // the cores stay readable under it; the hanging blades shorten to crown teeth there and keep
  // their real depth (front teeth naturally pass in front of the orb, back teeth are covered by it).
  let cr = CROWN_R0, cy = CROWN_Y0;
  if (t < 166.2) { cr = CROWN_R0; cy = CROWN_Y0; }
  else if (t < 167.25) { const u = easeInOutCubic(clamp((t - 166.2) / 1.05)); cr = lerp(CROWN_R0, 1.95, u); cy = lerp(CROWN_Y0, 1.95, u); }
  else if (t < 169.32) { const u = clamp((t - 167.25) / 2.07); cr = lerp(1.95, 1.82, u); cy = lerp(1.95, 1.72, u); }
  else if (t < 169.62) { const u = easeOutCubic(clamp((t - 169.32) / 0.16)); cr = lerp(1.82, 1.62, u); cy = lerp(1.72, 1.3, u); }
  else if (t < 170.25) { cr = 1.62; cy = 1.3; }
  else if (t < 172.03) { const u = easeInOutCubic(clamp((t - 170.25) / 1.1)); cr = lerp(1.62, 2.55, u); cy = lerp(1.3, 2.55, u); }
  else if (t < 172.9) { const u = easeInOutCubic(clamp((t - 172.03) / 0.78)); cr = lerp(2.55, CROWN_R0, u); cy = lerp(2.55, CROWN_Y0, u); }
  else if (t < 173.0) { cr = CROWN_R0; cy = CROWN_Y0; }
  else if (t < 173.22) { const u = easeInCubic(clamp((t - 173.0) / 0.12)); cr = lerp(CROWN_R0, 3.15, u); cy = lerp(CROWN_Y0, 2.35, u); }
  else if (t < 173.89) { const u = easeInOutCubic(clamp((t - 173.22) / 0.55)); cr = lerp(3.15, 3.3, u); cy = lerp(2.35, 3.0, u); }
  else if (t < 175.28) { const u = easeInOutCubic(clamp((t - 173.89) / 1.2)); cr = lerp(3.3, 1.98, u); cy = lerp(3.0, 1.5, u); }
  else if (t < 177.0) { const u = easeInCubic(clamp((t - 175.28) / 1.5)); cr = lerp(1.98, 1.46, u); cy = lerp(1.5, 0.92, u); }
  else { const u = easeInCubic(clamp((t - 177.0) / 0.46)); cr = lerp(1.46, 1.3, u); cy = lerp(0.92, 0.8, u); }
  const spin = 0.36 * clamp(t - 166.35, 0, 5.68) + 1.55 * clamp(t - 172.03, 0, 0.95) + 0.18 * clamp(t - 173.6, 0, 3.9);
  // the three trap beats slam the crown down/in a little more (174.75 / 175.68 / 176.75)
  const beat = 0.11 * (t >= T.trapped1 ? Math.exp(-(t - T.trapped1) / 0.17) : 0) + 0.11 * (t >= T.trapped2 ? Math.exp(-(t - T.trapped2) / 0.17) : 0) + 0.16 * (t >= T.ah ? Math.exp(-(t - T.ah) / 0.19) : 0);
  return { cr: cr - 0.08 * beat, cy: cy - 0.11 * beat, spin };
}
function bladeDrop(t, j) {
  const h = STRIKE_T[j];
  if (t >= h - 0.08 && t < h + 0.12) return easeInCubic(clamp((t - (h - 0.08)) / 0.08));
  if (t >= h + 0.12) {
    const up = smooth(clamp((t - (h + 0.12)) / 0.30));
    if (t < 166.2) return 1 - up;
  }
  if (t >= 172.93 && t < 173.55) {
    const dn = easeInCubic(clamp((t - 172.93) / 0.07));
    const up = smooth(clamp((t - 173.2) / 0.28));
    return dn * (1 - up);
  }
  return 0;
}

// camera keys: [t, r, azim, elev, roll, cy, ty] — f 1200, cx 1150
const CAMK = [
  [162.76, 15.9, -0.44, 0.345, 0.000, 470, 0.42],
  [163.40, 15.1, -0.32, 0.315, 0.004, 472, 0.38],
  [164.10, 14.4, -0.20, 0.285, 0.006, 474, 0.32],
  [164.80, 13.6, -0.08, 0.262, 0.008, 476, 0.24],
  [165.40, 12.9, 0.02, 0.245, 0.010, 478, 0.14],
  [165.64, 12.4, 0.08, 0.255, 0.012, 480, 0.08],
  [166.10, 12.2, 0.16, 0.245, 0.010, 480, 0.08],
  [166.80, 11.4, 0.18, 0.220, 0.008, 480, 0.12],
  [167.60, 10.9, 0.12, 0.200, 0.008, 482, 0.16],
  [168.40, 10.5, 0.06, 0.172, 0.008, 482, 0.14],
  [169.00, 10.1, 0.02, 0.150, 0.008, 482, 0.10],
  [169.34, 9.7, 0.02, 0.140, 0.012, 482, 0.06],
  [170.20, 10.2, -0.04, 0.160, 0.006, 480, 0.12],
  [171.00, 10.7, -0.12, 0.180, 0.008, 478, 0.22],
  [171.80, 11.2, -0.18, 0.200, 0.010, 476, 0.36],
  [172.06, 12.4, -0.24, 0.240, 0.012, 474, 0.44],
  [172.60, 14.0, -0.28, 0.280, 0.014, 472, 0.55],
  [172.92, 14.6, -0.24, 0.250, 0.016, 472, 0.50],
  [173.02, 13.0, -0.16, 0.250, 0.034, 476, 0.26],
  [173.40, 12.9, -0.10, 0.260, 0.018, 478, 0.22],
  [173.90, 12.5, -0.02, 0.250, 0.012, 478, 0.24],
  [174.35, 12.0, 0.05, 0.232, 0.024, 478, 0.21],
  // TRAPPED: three tightening beats — 174.75 (trapped) / 175.68 (trapped ah) / 176.75 (ah),
  // each with a cam lunge + extra roll + shake, pushing in to r≈7.3 / roll .13 by the cut
  [174.75, 10.9, 0.13, 0.198, 0.062, 478, 0.13],
  [175.10, 10.4, 0.16, 0.190, 0.060, 478, 0.11],
  [175.45, 9.9, 0.20, 0.180, 0.074, 478, 0.09],
  [175.68, 9.3, 0.23, 0.172, 0.098, 478, 0.075],
  [176.05, 8.9, 0.26, 0.160, 0.092, 478, 0.065],
  [176.40, 8.4, 0.30, 0.150, 0.100, 478, 0.055],
  [176.75, 7.7, 0.34, 0.140, 0.128, 478, 0.040],
  [177.05, 7.5, 0.36, 0.134, 0.120, 478, 0.038],
  [177.46, 7.2, 0.39, 0.130, 0.132, 478, 0.034],
];
function stateAt(t) {
  const k = struckCount(t);
  const remain = 12 - k;
  const hit1 = t >= T.exe1 ? Math.exp(-(t - T.exe1) / 0.14) : 0;
  const hit2 = t >= T.exe2 ? Math.exp(-(t - T.exe2) / 0.18) : 0;
  const hit3 = t >= T.exe3 ? Math.exp(-(t - T.exe3) / 0.32) : 0;
  const hitStrike = hitAt(t, STRIKE_T, 0.075);
  const hitBack = t >= T.back ? Math.exp(-(t - T.back) / 0.28) : 0;
  const hitAh = t >= T.ah ? Math.exp(-(t - T.ah) / 0.24) : 0;
  // the three trap beats: 174.75 "trapped", 175.68 "trapped", 176.75 "ah"
  const hitTr1 = t >= T.trapped1 ? Math.exp(-(t - T.trapped1) / 0.2) : 0;
  const hitTr2 = t >= T.trapped2 ? Math.exp(-(t - T.trapped2) / 0.2) : 0;
  const trap = smooth(clamp((t - T.though) / 1.4));
  const tight = smooth(clamp((t - T.trappedAh) / 1.6));
  const flare = t >= T.back ? Math.exp(-(t - T.back) / 0.42) : 0;
  const run = smooth(clamp((t - T.runThe) / 0.85));
  const charge = clamp((t - 172.0) / 0.95);
  return { k, remain, hit1, hit2, hit3, hitStrike, hitBack, hitAh, hitTr1, hitTr2, trap, tight, flare, run, charge, crown: crownAt(t) };
}
function camAt(t, S) {
  const [r0, az, el, ro, cy, ty] = trackN(t, CAMK);
  // cam lunges: volley ticks, seal 169.32, strike 173.0, back 171.77, and the three trap beats
  const lunge = S.hitStrike * 0.35 + S.hit2 * 1.1 + S.hit3 * 0.9 + S.hitBack * 0.35 + S.hitTr1 * 1.0 + S.hitTr2 * 1.0 + S.hitAh * 1.6;
  const cam = orbitCam({ target: [0.02, ty, 0.25], r: r0 - lunge, azim: az, elev: el, f: 1200, cx: 1150, cy, roll: ro + 0.06 * S.hit3 + 0.05 * S.hit2 + 0.03 * S.hitTr1 + 0.03 * S.hitTr2 + 0.055 * S.hitAh + 0.02 * S.hitStrike, near: 0.8, far: 46 });
  return shakeCam(cam, t, 0.006 + 0.035 * S.hitStrike + 0.065 * S.hit2 + 0.085 * S.hit3 + 0.02 * S.hitBack + 0.075 * S.hitTr1 + 0.075 * S.hitTr2 + 0.12 * S.hitAh + 0.012 * S.tight + 0.01 * S.hit1, 31, 38);
}

/* ================================================================== SKY: blood moon + red heavens */
function drawSky(ctx, cam, t, S) {
  // red sky / horizon wash
  let g = ctx.createLinearGradient(0, 88, 0, 780);
  g.addColorStop(0, rgba('#7A1F18', 0.24 + 0.10 * S.trap + 0.10 * S.hit3));
  g.addColorStop(0.42, rgba('#A02A20', 0.16 + 0.08 * S.trap + 0.10 * S.hit3));
  g.addColorStop(0.78, rgba('#3A0E0B', 0.06));
  g.addColorStop(1, rgba('#3A0E0B', 0));
  ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 88, W, 700); ctx.restore();

  // the blood moon (world), which opens out of STATE 15's 13/13 seal at T0
  const pm = cam.project([0, 2.9, -12]);
  if (!pm) return;
  let mx = pm[0], my = pm[1], mr = 4.4 * cam.f / pm[2];
  if (t < 163.14) {
    const u = easeOutCubic(clamp((t - T0) / 0.34));
    mx = lerp(SEAL_X, mx, u); my = lerp(SEAL_Y, my, u); mr = lerp(150, mr, u);
  }
  const hot = clamp(0.25 + 0.35 * S.run + 0.45 * S.hit3 + 0.45 * S.trap + 0.25 * S.hitAh);

  softGlow(ctx, mx, my, mr * (2.2 + 0.45 * S.trap), RED.main, 0.16 + 0.10 * S.trap + 0.10 * S.hit3);
  softGlow(ctx, mx, my, mr * 1.32, '#FF9C8B', 0.11 + 0.08 * S.trap + 0.08 * S.hit3);
  // halo orbit rings (far, behind the moon)
  const rings = [[4.9, 0.32, 1.3], [5.55, 0.20, 1.1], [6.35, 0.13, 1.0]];
  for (const [rr, al, w] of rings) {
    const pts = [];
    for (let j = 0; j <= 72; j++) { const a = j / 72 * TAU + t * 0.04; pts.push([Math.cos(a) * rr, 2.9 + Math.sin(a) * rr, -12]); }
    polyF(ctx, cam, pts, { color: '#FF8E7C', alpha: al * (0.8 + 0.3 * S.trap + 0.2 * S.hit3), width: w + (S.hit3 > 0.1 ? 0.6 : 0), fade: false });
  }
  // moon disc
  const rg = ctx.createRadialGradient(mx, my, mr * 0.06, mx, my, mr);
  rg.addColorStop(0, rgba('#210706', 0.97));
  rg.addColorStop(0.55, rgba('#430F0C', 0.96));
  rg.addColorStop(0.82, rgba('#8A241D', 0.95));
  rg.addColorStop(0.935, rgba('#EC5E4B', 0.93));
  rg.addColorStop(0.985, rgba('#FFC0B4', 0.86));
  rg.addColorStop(1, rgba(RED.main, 0));
  ctx.save(); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.fill(); ctx.restore();
  // rim + inner eclipse ring
  ctx.save();
  ctx.strokeStyle = rgba('#FFD9D0', 0.40 + 0.35 * hot); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(mx, my, mr * 0.962, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rgba('#FFB7AA', 0.22 + 0.20 * hot); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(mx, my, mr * 0.86, 0, TAU); ctx.stroke();
  ctx.restore();
  // short corona rays (skip anything that would climb into the story)
  for (let j = 0; j < 28; j++) {
    const a = j * TAU / 28 + t * 0.05;
    const r0 = mr * 1.04, r1 = mr * (1.16 + 0.14 * hash1(j * 3.7));
    const x0 = mx + Math.cos(a) * r0, y0 = my + Math.sin(a) * r0;
    const x1 = mx + Math.cos(a) * r1, y1 = my + Math.sin(a) * r1;
    if (y1 < 104 || y1 > 960 || x1 < 700 || x1 > 1620) continue;
    line(ctx, x0, y0, x1, y1, '#FFB4A6', (0.12 + 0.14 * hot) * (0.7 + 0.6 * hash1(j * 1.9)), 1.5);
  }
  // far embers
  dust3(ctx, cam, t, { n: 44, spread: [16, 9, 10], center: [0, 2.4, -6], color: RED.main, alpha: 0.26 + 0.14 * S.trap, size: 1.5, drift: 0.22, seed: 41.3 });
  // 176.4 → 177.46: the blood moon dims behind the closing cage; the red frame closes in on ME+YOU
  if (t > 176.25) {
    const da = smooth(clamp((t - 176.25) / 0.85));
    const dg = ctx.createRadialGradient(mx, my, mr * 0.15, mx, my, mr * 1.75);
    dg.addColorStop(0, rgba('#0B0504', 0.66 * da));
    dg.addColorStop(0.72, rgba('#0B0504', 0.52 * da));
    dg.addColorStop(1, rgba('#0B0504', 0));
    ctx.save(); ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(mx, my, mr * 1.75, 0, TAU); ctx.fill(); ctx.restore();
  }
}

/* ================================================================== back pillars (colossal gate) */
function drawPillars(ctx, cam, t, S) {
  const px = 4.15, pz = -2.9, y0 = FLOOR_Y, y1 = 4.35;
  for (const sx of [-1, 1]) {
    const x = sx * px;
    const b = 0.38, tp = 0.25;
    const V = [
      [x - b, y0, pz - b], [x + b, y0, pz - b], [x + b, y0, pz + b], [x - b, y0, pz + b],
      [x - tp, y1, pz - tp], [x + tp, y1, pz - tp], [x + tp, y1, pz + tp], [x - tp, y1, pz + tp],
    ];
    // front face fill
    fillPoly3(ctx, cam, [V[3], V[2], V[6], V[7]], '#120807', 0.86);
    fillPoly3(ctx, cam, [V[0], V[3], V[7], V[4]], '#0C0605', 0.8);
    const col = mixHex('#8A3A31', '#FF8C7B', 0.25 + 0.5 * S.trap + 0.4 * S.hit3);
    const al = 0.50 + 0.28 * S.trap + 0.25 * S.hit3;
    for (let i = 0; i < 4; i++) {
      line3(ctx, cam, V[i], V[i + 4], { color: col, alpha: al, width: 1.7 + 0.5 * S.trap, fogMin: 0.25 });
    }
    for (const [a, b2] of [[4, 5], [5, 6], [6, 7], [7, 4], [0, 1], [1, 2], [2, 3], [3, 0]]) line3(ctx, cam, V[a], V[b2], { color: col, alpha: al * 0.85, width: 1.3, fogMin: 0.25 });
    // glowing seam + bands on the front face
    const fz = pz + b + 0.02;
    glowPolyF(ctx, cam, [[x, y0, fz], [x, y1, fz]], { color: mixHex('#FF8A78', '#FFE4DD', 0.3 + 0.5 * S.trap + 0.4 * S.hit3), alpha: 0.38 + 0.3 * S.trap + 0.3 * S.hit3, width: 2.0, under: 0.4, fogMin: 0.3 });
    for (const yy of [-1.6, -0.2, 1.2, 2.6]) {
      line3(ctx, cam, [x - 0.28, yy, fz], [x + 0.28, yy, fz], { color: '#FFD0C6', alpha: 0.4 + 0.25 * S.trap, width: 1.4, fogMin: 0.3 });
    }
    // capital diamond
    const cap = cam.project([x, y1 + 0.18, pz + 0.1]);
    if (cap) { softGlow(ctx, cap[0], cap[1], 26 + 16 * S.trap + 24 * S.hit3, RED.hot, 0.4 + 0.3 * S.trap + 0.3 * S.hit3); }
  }
  // dark horizon platform behind the dais (grounds the pillars)
  fillPoly3(ctx, cam, [[-6.2, FLOOR_Y, -6.5], [6.2, FLOOR_Y, -6.5], [6.2, FLOOR_Y, -2.0], [-6.2, FLOOR_Y, -2.0]], '#0A0605', 0.8);
  line3(ctx, cam, [-6.0, FLOOR_Y + 0.01, -6.45], [6.0, FLOOR_Y + 0.01, -6.45], { color: '#B4483C', alpha: 0.35 + 0.25 * S.trap, width: 1.6, fade: false });
}

/* ================================================================== FLOOR: the circular dais */
function drawFloor(ctx, cam, t, S) {
  const Y = FLOOR_Y;
  const pc = cam.project([0, Y, 0]);
  if (!pc) return;
  const kz = cam.f / pc[2];
  // dais fill
  const P = proj(ctx, cam, circleXZ(5.0, Y, 64));
  if (P) {
    const g = ctx.createRadialGradient(pc[0], pc[1], 8, pc[0], pc[1], 5.0 * kz * 1.04);
    g.addColorStop(0, rgba('#4C130F', 0.97));
    g.addColorStop(0.46, rgba('#2C0D0A', 0.95));
    g.addColorStop(0.82, rgba('#190908', 0.92));
    g.addColorStop(1, rgba('#0A0504', 0.62));
    fillP(ctx, P, g);
  }
  // rings
  const rl = [[5.0, 0.92, 2.6], [4.28, 0.56, 1.3], [3.72, 0.50, 1.3], [2.55, 0.56, 1.4], [1.72, 0.62, 1.3], [1.06, 0.68, 1.5], [0.72, 0.56, 1.2]];
  for (const [r, al, w] of rl) {
    polyF(ctx, cam, circleXZ(r, Y + 0.012, 80), { color: mixHex('#C45143', '#FFC0B4', 0.2 + 0.4 * S.trap + 0.3 * S.hit3), alpha: al * (0.85 + 0.25 * S.trap), width: w, fade: false });
  }
  // radial ticks (outer dial) + 12 station lines from the centre to the clone ring
  for (let j = 0; j < 72; j++) {
    const a = j / 72 * TAU;
    const r0 = 4.28, r1 = j % 6 === 0 ? 5.0 : 4.68;
    line3(ctx, cam, [Math.cos(a) * r0, Y + 0.02, Math.sin(a) * r0], [Math.cos(a) * r1, Y + 0.02, Math.sin(a) * r1], { color: '#E06A57', alpha: 0.50 + 0.2 * S.trap, width: j % 6 === 0 ? 1.9 : 1.1, fade: false });
  }
  for (let j = 0; j < 12; j++) {
    const a = CLONE_A(j);
    line3(ctx, cam, [Math.cos(a) * 1.15, Y + 0.018, Math.sin(a) * 1.15], [Math.cos(a) * 4.28, Y + 0.018, Math.sin(a) * 4.28], { color: '#C2574A', alpha: 0.42 + 0.18 * S.trap, width: 1.2, fade: false });
  }
  // clone pads: blue while the copy is alive → red scorch after the strike
  for (let j = 0; j < 12; j++) {
    const a = CLONE_A(j);
    const px = Math.cos(a) * CL_R, pz = Math.sin(a) * CL_R;
    const hitAge = t - STRIKE_T[j];
    const dead = hitAge >= 0;
    const padP = cam.project([px, Y + 0.03, pz]);
    if (!padP) continue;
    const pr = 0.66 * cam.f / padP[2];
    if (!dead) {
      const lockP = clamp((t - LOCK_T[j]) / 0.25);
      softGlow(ctx, padP[0], padP[1], pr * (2.0 + 0.6 * lockP), COL.blue, 0.20 + 0.22 * lockP);
      polyF(ctx, cam, circleXZ(0.62, Y + 0.03, 28, px, pz), { color: mixHex('#8DB6F2', '#FF8A78', 0.0), alpha: 0.7, width: 1.7, fade: false });
      polyF(ctx, cam, circleXZ(0.42, Y + 0.03, 24, px, pz), { color: COL.blueHot, alpha: 0.5 + 0.3 * lockP, width: 1.1, fade: false });
      if (lockP > 0.02) {
        // red target ring on the pad
        polyF(ctx, cam, circleXZ(0.84 + 0.06 * Math.sin(t * 7 + j), Y + 0.035, 28, px, pz), { color: RED.main, alpha: 0.62 * lockP, width: 1.8, fade: false });
        for (let q = 0; q < 4; q++) {
          const an = q * PI / 2 + PI / 4;
          line3(ctx, cam, [px + Math.cos(an) * 0.84, Y + 0.04, pz + Math.sin(an) * 0.84], [px + Math.cos(an) * 1.02, Y + 0.04, pz + Math.sin(an) * 1.02], { color: RED.hot, alpha: 0.7 * lockP, width: 1.8, fade: false });
        }
      }
    } else {
      // scorch: red hot at the hit, fading to a dark burnt ring
      const k = Math.exp(-hitAge / 0.5);
      softGlow(ctx, padP[0], padP[1], pr * (1.6 + 2.6 * k), RED.main, 0.30 * k + 0.10);
      polyF(ctx, cam, circleXZ(0.62, Y + 0.03, 28, px, pz), { color: mixHex('#8A3A31', '#FFD0C6', 0.25 + 0.6 * k), alpha: 0.55 + 0.35 * k, width: 1.8 + 1.6 * k, fade: false });
      polyF(ctx, cam, circleXZ(0.36, Y + 0.03, 22, px, pz), { color: '#3A0F0B', alpha: 0.8, width: 1.2, fade: false });
      const pk = clamp(hitAge / 0.5);
      if (pk < 1) {
        polyF(ctx, cam, circleXZ(0.7 + 1.5 * easeOutCubic(pk), Y + 0.035, 32, px, pz), { color: '#FFF0EA', alpha: 0.7 * (1 - pk), width: 2.4, fade: false });
        polyF(ctx, cam, circleXZ(0.6 + 2.2 * easeOutCubic(pk), Y + 0.035, 32, px, pz), { color: RED.main, alpha: 0.55 * (1 - pk), width: 3.4, fade: false });
      }
    }
  }
  // centre altar pad: red ring + green halo (ME sits here)
  {
    const c = cam.project([0, Y + 0.03, 0]);
    if (c) softGlow(ctx, c[0], c[1], 120, COL.green, 0.10 + 0.10 * S.flare + 0.08 * S.trap);
    polyF(ctx, cam, circleXZ(1.02, Y + 0.03, 40), { color: '#FFE1DA', alpha: 0.45 + 0.3 * S.hit2, width: 2.0, fade: false });
    polyF(ctx, cam, circleXZ(0.72, Y + 0.03, 36), { color: mixHex('#8BF0AE', '#FFD6CC', 0.2 + 0.5 * S.trap), alpha: 0.55, width: 1.6, fade: false });
  }
  // floor cracks from the 173.00 strike (persist, glow with the beat)
  if (t >= T.exe3) {
    const age = t - T.exe3;
    const a = (Math.exp(-age / 0.55) * 0.95 + 0.26 * clamp(age / 0.5)) * (0.75 + 0.25 * Math.sin(t * 8.5));
    for (let j = 0; j < 16; j++) {
      const a0 = j / 16 * TAU + 0.18;
      const pts = [[Math.cos(a0) * 0.55, Y + 0.035, Math.sin(a0) * 0.55]];
      for (let q = 1; q <= 5; q++) {
        const rr = 0.55 + q * (0.62 + 0.26 * hash1(j * 3.1 + q * 1.7));
        const aa = a0 + (hash1(j * 5.7 + q * 2.3) - 0.5) * 0.26;
        pts.push([Math.cos(aa) * rr, Y + 0.035, Math.sin(aa) * rr]);
      }
      const gcol = mixHex(RED.main, '#FFF2EE', 0.25 + 0.4 * Math.exp(-age / 0.35));
      glowPolyF(ctx, cam, pts, { color: gcol, alpha: Math.min(0.95, a * 0.8), width: 2.0, under: 0.35, fogMin: 0.5 });
    }
  }
  // central shock rings on the floor at 169.32 (seal) and 173.00 (strike)
  for (const [t0, rmax, n, w, base] of [[T.exe2, 4.2, 3, 3.4, 0.9], [T.exe3, 6.6, 3, 4.2, 0.9]]) {
    const age = t - t0;
    if (age < 0 || age > 0.95) continue;
    for (let q = 0; q < n; q++) {
      const u = clamp((age - q * 0.06) / 0.82);
      if (u <= 0 || u >= 1) continue;
      const e = easeOutCubic(u);
      const fade = Math.pow(1 - u, 1.5);
      polyF(ctx, cam, circleXZ(0.45 + rmax * e, Y + 0.045, 84), { color: q === 0 ? '#FFF3EF' : RED.main, alpha: base * (q === 0 ? 0.9 : 1) * fade, width: w * (q === 0 ? 0.8 : 1.1), fade: false });
    }
  }
}

/* ================================================================== CROWN: ring + sockets + chains + blades */
function crownPoint(cr, cy, a) { return [Math.cos(a) * cr, cy, Math.sin(a) * cr]; }

function drawCrownRing(ctx, cam, t, S) {
  const { cr, cy, spin } = S.crown;
  const hot = clamp(0.30 + 0.12 * S.run + 0.26 * S.hit3 + 0.10 * S.trap + 0.28 * S.hit2 + 0.22 * S.hitStrike + 0.08 * S.hitAh);
  const col = mixHex('#C2402F', '#FF9C8C', 0.20 + 0.55 * hot);
  const glowCol = mixHex('#C2402F', '#FF9C8C', 0.25 + 0.50 * hot);
  // halo glow behind the crown
  {
    const c = cam.project([0, cy, 0]);
    if (c) softGlow(ctx, c[0], c[1], 280 + 80 * S.trap + 90 * S.hit3, RED.main, 0.11 + 0.08 * S.trap + 0.10 * S.hit3 + 0.08 * S.hit2);
  }
  // main ring (wide soft + crisp core) — hotter/whiter than the moon so the machine reads in front
  glowPolyF(ctx, cam, circleXZ(cr, cy, 84), { color: glowCol, alpha: 0.94, width: 4.0 + 0.8 * S.trap + 1.2 * S.hit3, under: 0.22, fogMin: 0.4 });
  glowPolyF(ctx, cam, circleXZ(cr, cy, 84), { color: '#FFF6F2', alpha: 0.24 + 0.26 * hot, width: 1.4, under: 0.16, fogMin: 0.4 });
  polyF(ctx, cam, circleXZ(cr * 0.94, cy + 0.08, 84), { color: '#FFD2C8', alpha: 0.36 + 0.16 * S.trap, width: 1.2, fade: false });
  polyF(ctx, cam, circleXZ(cr * 1.06, cy - 0.06, 84), { color: mixHex('#C24A3E', RED.main, 0.3 + 0.5 * hot), alpha: 0.42, width: 1.3, fade: false });
  // 12 crown teeth (spikes up & out) + sockets
  for (let j = 0; j < 12; j++) {
    const a = spin + CLONE_A(j);
    const base = crownPoint(cr, cy, a);
    const tip = crownPoint(cr + 0.34, cy + 0.52, a);
    glowPolyF(ctx, cam, [base, tip], { color: mixHex('#FF8E7C', '#FFF2EE', 0.25 + 0.4 * hot), alpha: 0.74 + 0.2 * hot, width: 2.2 + 0.5 * S.trap, under: 0.24, fogMin: 0.4 });
    // socket block (small diamond) at the ring
    const sb = cam.project(base);
    if (sb) {
      softGlow(ctx, sb[0], sb[1], 15 + 10 * hot + 10 * S.hitStrike, RED.hot, 0.42 + 0.3 * hot);
      ctx.save(); ctx.fillStyle = rgba('#FFF0EB', 0.82); ctx.beginPath(); ctx.arc(sb[0], sb[1], 2.2 + 1.0 * hot, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
  // 172.03–173.4: ME takes the controls — 12 green control lines run from ME's core to every
  // crown socket with travelling green pulses; sockets glow green ("ME runs the execution")
  if (t >= T.runThe - 0.02 && t < 173.7) {
    const ga = smooth(clamp((t - T.runThe) / 0.3)) * (1 - smooth(clamp((t - 173.15) / 0.35)));
    if (ga > 0.01) {
      const meP = [0, 0.62, 0];
      for (let j = 0; j < 12; j++) {
        const a = spin + CLONE_A(j);
        const base = crownPoint(cr, cy, a);
        glowPolyF(ctx, cam, [meP, base], { color: '#8BF0AE', alpha: 0.46 * ga, width: 1.9, under: 0.36, fogMin: 0.4 });
        const u = frac(t * 2.4 + j * 0.083);
        const P = cam.project([lerp(meP[0], base[0], u), lerp(meP[1], base[1], u) + 0.25 * Math.sin(PI * u), lerp(meP[2], base[2], u)]);
        if (P) softGlow(ctx, P[0], P[1], 11, '#E6FFF0', 0.9 * ga);
        const sb = cam.project(base);
        if (sb) softGlow(ctx, sb[0], sb[1], 18, '#8BF0AE', 0.8 * ga);
      }
    }
  }
  // four giant chains up to the sky (the machine is hung from the heavens)
  const chainIdx = [0, 5, 6, 11];
  const chainTop = [[4.9, 10.4, 1.8], [-5.2, 10.4, 0.2], [-4.9, 10.4, -2.2], [5.3, 10.4, -0.8]];
  for (let q = 0; q < 4; q++) {
    const a = spin + CLONE_A(chainIdx[q]);
    const P0 = crownPoint(cr, cy, a);
    const P1 = chainTop[q];
    const n = 12;
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n;
      const A = [lerp(P0[0], P1[0], u0), lerp(P0[1], P1[1], u0), lerp(P0[2], P1[2], u0)];
      const B = [lerp(P0[0], P1[0], u1), lerp(P0[1], P1[1], u1), lerp(P0[2], P1[2], u1)];
      const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
      const nx = Math.cos(a) * 0.10, nz = Math.sin(a) * 0.10;
      line3(ctx, cam, [mid[0] - nx, mid[1], mid[2] - nz], [mid[0] + nx, mid[1], mid[2] + nz], { color: '#FFC7BD', alpha: 0.4 + 0.2 * hot, width: 2.6, fogMin: 0.3 });
    }
    polyF(ctx, cam, [P0, P1], { color: '#B54A3E', alpha: 0.55 + 0.2 * hot, width: 2.0, fade: false });
    polyF(ctx, cam, [P0, P1], { color: '#FFC7BD', alpha: 0.34 + 0.2 * hot, width: 1.0, fade: false });
  }
}

// Depth-layered blades. v9: NO blade is ever skipped. The 12 blades are split around the centre
// cores (ME — and YOU while it is on the dais):
//   layer 'back'  → blades FARTHER than the cores, drawn BEFORE drawME/drawOnlyYou (cores cover them)
//   layer 'front' → blades NEARER than the cores, drawn AFTER drawME/drawOnlyYou (they cover the orb)
// Classification compares cam.depth at the same height as ME's orb (so only the XZ position vs the
// camera matters: front ⇔ sin(a+azim) > 0). The order flips exactly when a blade passes the tangent
// point at the far left/right of the ring — i.e. far from the orb on screen — so there is no pop:
// a blade slides in front of the sphere / behind it continuously as the crown spins or the camera moves.
// Within each layer the blades keep far→near order.
function drawBlades(ctx, cam, t, S, layer) {
  const { cr, cy, spin } = S.crown;
  const hot = clamp(0.35 + 0.3 * S.run + 0.5 * S.hit3 + 0.45 * S.trap + 0.4 * S.hit2 + 0.3 * S.hitStrike + 0.2 * S.hitAh);
  // ME orb height at this t (same rise as drawME); depth of the cores at the orb's height
  const meRise = 0.34 * smooth(clamp((t - T.runThe) / 0.8)) - 0.26 * smooth(clamp((t - 173.4) / 0.8));
  const meY = ME_Y + meRise;
  const dCore = cam.depth([0, meY, 0]);
  const order = [];
  for (let j = 0; j < 12; j++) {
    const a = spin + CLONE_A(j);
    const bx = Math.cos(a) * cr, bz = Math.sin(a) * cr;
    // depth at the orb's height: nearer than the core ⇔ in front of ME/YOU
    order.push({ j, d: cam.depth([bx, meY, bz]), a, bx, bz });
  }
  order.sort((p, q) => q.d - p.d);   // far → near
  for (const { j, a, bx, bz, d: bd } of order) {
    const inFront = bd < dCore;
    if (layer === 'back' && inFront) continue;
    if (layer === 'front' && !inFront) continue;
    const d = bladeDrop(t, j);
    const h = STRIKE_T[j];
    const hit = t >= h ? Math.exp(-(t - h) / 0.12) : 0;
    // when the crown has come down around ME + YOU the long hanging blades shorten to crown teeth
    // (they keep their real depth: a front tooth naturally passes in front of the orb)
    const low = smooth(clamp((CROWN_Y0 - cy) / 1.7));
    const L = lerp(2.5, 0.86, low);
    const bright = clamp(0.24 + 0.12 * S.run + 0.08 * S.trap + 0.20 * S.hit2 * (1 - 0.5 * S.trap) + 0.5 * hit + 0.08 * S.hit3 + 0.20 * (t >= 163.9 && t < 166.2 ? 1 : 0));
    const topY = cy - 0.24;
    const tipY = cy - L - d * 2.6 * (1 - low);
    const wT = 0.30, wM = 0.25;
    // shadow / glow underlay
    const halo = [[bx - wT * 1.8, topY, bz], [bx + wT * 1.8, topY, bz], [bx + wM * 1.6, tipY + 0.9, bz], [bx, tipY, bz], [bx - wM * 1.6, tipY + 0.9, bz]];
    fillPoly3(ctx, cam, halo, RED.main, 0.08 + 0.08 * hot + 0.12 * hit);
    // main blade shape (deep red steel body; heat only near the tip / on impact)
    const poly = [
      [bx - wT, topY, bz], [bx + wT, topY, bz], [bx + wM, tipY + 0.95, bz],
      [bx + 0.055, tipY + 0.22, bz], [bx, tipY, bz], [bx - 0.055, tipY + 0.22, bz], [bx - wM, tipY + 0.95, bz],
    ];
    fillGrad3(ctx, cam, poly, [bx, topY, bz], [bx, tipY, bz], [
      [0, mixHex('#5C1A15', '#D0685A', 0.15 + 0.45 * bright), 0.96],
      [0.5, mixHex('#8E2A22', '#F08070', 0.15 + 0.45 * bright), 0.97],
      [0.84, mixHex('#C63F31', '#FFB5A7', 0.15 + 0.5 * bright), 0.97],
      [1, mixHex('#FF8C7A', '#FFF6F2', 0.15 + 0.7 * clamp(hit * 1.6 + 0.3 * bright)), 0.98],
    ]);
    // edges + fuller
    const ec = mixHex('#FFA090', '#FFF6F2', 0.2 + 0.55 * clamp(hit * 1.4 + 0.4 * bright));
    polyF(ctx, cam, [poly[0], poly[6], poly[4]], { color: ec, alpha: 0.82, width: 2.0 + 0.6 * hit, fade: false });
    polyF(ctx, cam, [poly[1], poly[2], poly[4]], { color: ec, alpha: 0.82, width: 2.0 + 0.6 * hit, fade: false });
    line3(ctx, cam, [bx - 0.06, topY - 0.25, bz], [bx - 0.02, tipY + 0.45, bz], { color: '#FFE1DA', alpha: 0.3 + 0.28 * bright, width: 1.3, fade: false });
    // crossguard + hilt / cable to the socket
    line3(ctx, cam, [bx - 0.44, topY + 0.02, bz], [bx + 0.44, topY + 0.02, bz], { color: mixHex('#FFB7AA', '#FFF2EE', 0.4 + 0.4 * bright), alpha: 0.8, width: 3.0, fogMin: 0.4 });
    line3(ctx, cam, [bx, cy + 0.06, bz], [bx, topY + 0.02, bz], { color: '#FFC7BD', alpha: 0.6 + 0.25 * bright, width: 2.2, fade: false });
    // tip glow when falling / after impact + a 1-frame white flash on the impact frame
    const flash = t >= h && t < h + 0.075 ? 1 - (t - h) / 0.075 : 0;
    if (d > 0.05 || hit > 0.02 || flash > 0.01) {
      const pt = cam.project([bx, tipY + 0.1, bz]);
      if (pt) {
        softGlow(ctx, pt[0], pt[1], 22 + 36 * Math.max(hit, d * 0.5), '#FFF6F2', 0.30 + 0.4 * hit + 0.14 * d);
        softGlow(ctx, pt[0], pt[1], 46 + 46 * hit, RED.main, 0.24 + 0.24 * hit);
        if (flash > 0.01) {
          softGlow(ctx, pt[0], pt[1], 92, '#FFFFFF', 0.92 * flash);
          softGlow(ctx, pt[0], pt[1], 130, RED.main, 0.55 * flash);
        }
      }
    }
    // charge glint on the edge while armed / run
    if (t >= 164.3 && t < 166.2 && d === 0 && low < 0.4) {
      const gq = frac(t * 1.6 + j * 0.21);
      const pt = cam.project([bx, lerp(topY, tipY, gq), bz]);
      if (pt) glow3(ctx, cam, [bx, lerp(topY, tipY, gq), bz], 3.2, '#FFF4F0', 0.8);
    }
  }
}

/* ================================================================== CLONES: 12 blue OTHER YOU */
function drawClones(ctx, cam, t, S) {
  const appear = smooth(clamp((t - 162.9) / 0.5));
  if (appear <= 0.003) return;
  // lock-on beams from the crown sockets to each clone (thin red target threads)
  for (let j = 0; j < 12; j++) {
    const lockP = smooth(clamp((t - LOCK_T[j]) / 0.28));
    if (lockP <= 0.01 || t >= STRIKE_T[j] + 0.2) continue;
    const a = CLONE_A(j);
    const px = Math.cos(a) * CL_R, pz = Math.sin(a) * CL_R;
    const sock = crownPoint(S.crown.cr, S.crown.cy, S.crown.spin + a);
    const alive = t < STRIKE_T[j];
    const al = (alive ? 0.42 * lockP : 0.0) * appear;
    if (al > 0.01) {
      glowPolyF(ctx, cam, [sock, [px, CL_Y + 0.55, pz]], { color: '#FF8E7C', alpha: al, width: 1.3, under: 0.3, fogMin: 0.4 });
      const rd = frac(t * 1.5 + j * 0.17);
      glow3(ctx, cam, [lerp(sock[0], px, rd), lerp(sock[1], CL_Y + 0.55, rd), lerp(sock[2], pz, rd)], 3.0, '#FFF2EE', 0.85 * lockP);
    }
  }
  // clones (far → near)
  const list = [];
  for (let j = 0; j < 12; j++) {
    const a = CLONE_A(j);
    list.push({ j, a, x: Math.cos(a) * CL_R, z: Math.sin(a) * CL_R, d: cam.depth([Math.cos(a) * CL_R, CL_Y, Math.sin(a) * CL_R]) });
  }
  list.sort((p, q) => q.d - p.d);
  for (const { j, a, x, z } of list) {
    const h = STRIKE_T[j];
    const age = t - h;
    const dead = age >= 0;
    const lockP = smooth(clamp((t - LOCK_T[j]) / 0.28));
    const bob = 0.06 * Math.sin(t * 2.2 + j * 1.3);
    const jit = lockP * (1 - smooth(clamp(age / 0.2))) * 0.028 * Math.sin(t * 23 + j * 2.1);
    // the near arc of copies is drawn a touch larger / brighter, the far arc smaller — depth cue
    const front = clamp((z + CL_R) / (2 * CL_R), 0, 1);
    const sc = 0.82 + 0.40 * front;
    const c = [x + jit, CL_Y + bob + 0.08 * (sc - 1), z];
    // per-copy label (below the cube): YOU-01 … YOU-12
    const lp = cam.project([c[0], CL_Y - 0.86 - 0.16 * sc, c[2]]);
    if (lp) {
      const la = appear * (dead ? Math.max(0.26, 0.72 * Math.exp(-age / 0.7)) : (0.80 + 0.16 * front));
      shadowText(ctx, `YOU-${pad2(j + 1)}`, lp[0], lp[1], { family: FONT.mono, size: 9.5 + 1.2 * front, weight: dead ? 500 : 600, tracking: 1.7, color: dead ? '#FFB9AD' : (front > 0.5 ? '#EAF3FF' : COL.blueHot), align: 'center', alpha: la, shadow: '#120807', shadowAlpha: 0.9, dx: 1.5, dy: 1.5 });
      if (dead) {
        const w = 30 + 6 * front;
        line(ctx, lp[0] - w, lp[1] - 4, lp[0] - w + 2 * w * clamp(age / 0.12), lp[1] + 4, '#FF8C7B', 0.85 * appear * Math.max(0.3, Math.exp(-age / 1.4)), 1.6);
      }
    }
    if (dead) {
      // ghost after-image: the blue wire silhouette flashes and lifts for ~0.3 s
      if (age < 0.42) {
        const q = age / 0.42;
        cubeWire(ctx, cam, [c[0], c[1] + 0.7 * q, c[2]], CL_H * sc * (1 + 0.5 * q), 0.3 + q, 0.5 + q, 0.2, { color: '#BFD8FF', alpha: 0.55 * (1 - q) * appear, width: 1.4, fogMin: 0.3 });
      }
      continue;
    }
    // alive blue YOU-copy
    const a2 = appear;
    const p = cam.project(c);
    if (!p) continue;
    const kz = cam.f / p[2];
    const rot = t * 0.7 + j * 0.8;
    softGlow(ctx, p[0], p[1], (66 + 30 * lockP) * (kz / 95) * (0.78 + 0.42 * front), COL.blue, (0.26 + 0.12 * lockP + 0.08 * front) * a2);
    cubeWire(ctx, cam, c, CL_H * sc, rot * 0.9, rot * 1.3 + 0.4, 0.24 * Math.sin(t * 0.9 + j), { color: front > 0.55 ? '#F2F8FF' : COL.blueHot, alpha: 0.94 * a2, width: 1.8 + 0.5 * front, fill: COL.blue, fillAlpha: (0.12 + 0.06 * lockP + 0.05 * front) * a2, fogMin: 0.28 });
    cubeWire(ctx, cam, c, CL_H * 0.56 * sc, -rot * 1.4, rot * 0.7, 0.2, { color: '#EAF3FF', alpha: 0.64 * a2, width: 1.1, fogMin: 0.28 });
    // inner core
    softGlow(ctx, p[0], p[1], (20 + 10 * lockP) * sc, '#FFFFFF', (0.75 + 0.2 * lockP) * a2);
    // orbit ring
    ringF(ctx, cam, { c, r: 0.78 * sc, normal: [0.2, 0.9, 0.32], color: COL.blueHot, alpha: 0.58 * a2, width: 1.3, seg: 36, ticks: 12, tickLen: 0.1, spin: t * 0.8 + j });
    // blue light thread rising from the pad
    glowPolyF(ctx, cam, [[x, FLOOR_Y + 0.05, z], [c[0], c[1] - 0.45, c[2]]], { color: COL.blueHot, alpha: 0.34 * a2, width: 1.4, under: 0.3, fogMin: 0.35 });
  }
  // shards + red hit flashes for the struck copies
  for (let j = 0; j < 12; j++) {
    const age = t - STRIKE_T[j];
    if (age < 0 || age > 0.95) continue;
    const a = CLONE_A(j);
    const c0 = [Math.cos(a) * CL_R, CL_Y, Math.sin(a) * CL_R];
    drawShards(ctx, cam, t, STRIKE_T[j], c0, 13.1 + j * 4.7, 16, '#BFD8FF', '#FFFFFF', 0.85);
    drawShards(ctx, cam, t, STRIKE_T[j], c0, 27.3 + j * 2.9, 8, '#FF9C8C', '#FFE9E3', 0.6);
    const q = age / 0.55;
    const e = easeOutCubic(clamp(q)), fade = Math.pow(1 - clamp(q), 1.6);
    const sp = cam.project([c0[0], c0[1] + 0.1, c0[2]]);
    if (sp) {
      softGlow(ctx, sp[0], sp[1], 90 + 150 * e, RED.main, 0.46 * fade);
      softGlow(ctx, sp[0], sp[1], 42 + 60 * e, '#FFF2EE', 0.42 * fade);
    }
    // vertical red strike column: socket → clone → pad
    const sock = crownPoint(S.crown.cr, S.crown.cy, S.crown.spin + a);
    const al = 0.9 * Math.exp(-age / 0.11) + 0.34 * fade;
    glowPolyF(ctx, cam, [sock, [c0[0], c0[1], c0[2]], [c0[0], FLOOR_Y + 0.05, c0[2]]], { color: '#FFE4DE', alpha: Math.min(0.98, al), width: 3.0 + 1.0 * fade, under: 0.4, fogMin: 0.5 });
    burst3(ctx, cam, c0, { n: 16, radius: 2.0, progress: clamp(q / 0.9), color: RED.main, alpha: 0.95, size: 2.4, seed: 120 + j * 3.3, gravity: 0.18 });
    burst3(ctx, cam, c0, { n: 18, radius: 1.9, progress: clamp(q / 0.9), color: '#BFD8FF', alpha: 0.9, size: 2.3, seed: 160 + j * 2.1, gravity: 0.22 });
  }
}

/* ================================================================== ME (green core, centre) */
function drawME(ctx, cam, t, S) {
  const rise = 0.34 * smooth(clamp((t - T.runThe) / 0.8)) - 0.26 * smooth(clamp((t - 173.4) / 0.8));
  const c = [0, ME_Y + rise + 0.04 * Math.sin(t * 2.3), 0];
  const p = cam.project(c); if (!p) return;
  const kz = cam.f / p[2];
  const kk = kz / 95;
  const back = S.flare;                       // YOU merged into ME
  const trapped = S.trap;
  const pulse = clamp(pulseAt(t, 0.16, ['kick'], 0.8));
  const power = clamp(0.42 + 0.24 * S.run + 0.40 * back + 0.22 * S.hit2 + 0.26 * S.hit3 + 0.18 * trapped + 0.14 * pulse * (0.5 + trapped));
  const white = clamp(back * 0.45 + S.hit2 * 0.12 + S.hit3 * 0.28 + trapped * 0.02);
  // big glow (kept lower / greener in the trap so the core does not bloom to yellow-white;
  // the red around is pulled back so ME stays green / YOU stays blue)
  softGlow(ctx, p[0], p[1], (108 + 34 * power + 28 * back + 24 * S.hit3) * kk, mixHex('#4FD980', '#C8FFDE', 0.20 + 0.35 * white), 0.085 + 0.05 * power + 0.06 * back);
  softGlow(ctx, p[0], p[1], (54 + 20 * power) * kk, '#A6FBC6', 0.09 + 0.14 * back + 0.05 * S.hit3 + 0.04 * trapped);
  if (trapped > 0.02) softGlow(ctx, p[0], p[1], (150 + 40 * S.tight) * kk, RED.main, 0.04 * trapped + 0.025 * S.tight);
  // green sphere core
  const rr = (0.52 + 0.07 * power + 0.04 * S.hit3) * kz;
  {
    const g = ctx.createRadialGradient(p[0] - rr * 0.24, p[1] - rr * 0.28, rr * 0.04, p[0], p[1], rr * 1.14);
    g.addColorStop(0, rgba('#FFFFFF', 0.46 + 0.22 * back));
    g.addColorStop(0.13, rgba(mixHex('#8CFFB4', '#FFFFFF', 0.15 * white + 0.32 * back), 0.90));
    g.addColorStop(0.38, rgba(mixHex('#3FD67C', '#A8FFC6', 0.26 + 0.5 * white + 0.2 * back), 0.95));
    g.addColorStop(0.78, rgba('#2BB964', 0.86));
    g.addColorStop(1, rgba(COL.greenDim, 0));
    ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], rr * 1.14, 0, TAU); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = rgba('#F2FFF7', 0.7 + 0.25 * back); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, TAU); ctx.stroke(); ctx.restore();
  }
  // green wire shell
  wireSphere(ctx, cam, c, 0.98 + 0.08 * back + 0.10 * S.hit3 + 0.06 * S.tight, { color: mixHex(COL.greenHot, '#FFFFFF', 0.25 + 0.5 * white), alpha: 0.5 + 0.22 * power, width: 1.3, lat: 5, lon: 8, seg: 26, ry: t * 0.45, rx: 0.28 * Math.sin(t * 0.7) });
  // crown rings around ME (armillary): grow with "run", clamp with trap
  ringF(ctx, cam, { c, r: 1.26 + 0.18 * S.run - 0.2 * trapped, normal: [0.24, 0.88, 0.4], color: mixHex(COL.greenHot, '#FFFFFF', 0.3 + 0.3 * back), alpha: 0.68, width: 1.8, seg: 54, ticks: 24, tickLen: 0.11, spin: t * 0.55 + S.crown.spin * 0.5, tickColor: COL.green });
  ringF(ctx, cam, { c, r: 1.52 + 0.12 * S.run - 0.25 * trapped, normal: [0.62, 0.32, 0.72], color: mixHex(RED.main, COL.greenHot, 0.45 - 0.25 * trapped), alpha: 0.45 + 0.2 * trapped, width: 1.4, seg: 48, arc: TAU * 0.72, spin: -t * 0.62 });
  // 169.32 second EXECUTION: a white-hot seal pulse ring snaps around ME
  if (S.hit2 > 0.02) {
    ringF(ctx, cam, { c, r: 0.8 + 2.2 * (1 - S.hit2), normal: [0.2, 0.9, 0.35], color: '#FFF6F2', alpha: 0.9 * S.hit2, width: 3.4, seg: 56 });
    ringF(ctx, cam, { c, r: 0.6 + 1.5 * (1 - S.hit2), normal: [0.62, 0.3, 0.72], color: '#FFD2C8', alpha: 0.7 * S.hit2, width: 2.2, seg: 48 });
  }
  // YOU lives inside ME after "back": YOU's blue wire cube wraps the green orb (blue stays readable
  // in the trap: edges, blue fill, blue sparks, blue orbit rings, blue glow through the cage)
  if (t >= T.back - 0.02) {
    const bwrap = smooth(clamp((t - T.back + 0.02) / 0.4));
    const wrot = 0.5 + (t - T.back) * 0.85;
    softGlow(ctx, p[0], p[1], (74 + 22 * trapped) * kk, '#6FA8FF', 0.18 * bwrap);
    cubeWire(ctx, cam, c, 0.68 + 0.04 * Math.sin(t * 3.2), wrot * 0.8, wrot * 1.12, 0.22 * Math.sin(t * 0.8), { color: '#DCEBFF', alpha: 0.78 * bwrap, width: 2.1, fill: '#5E9BFF', fillAlpha: 0.07 * bwrap, fogMin: 0.35 });
    cubeWire(ctx, cam, c, 0.38, -wrot * 1.2, wrot * 0.7, 0.2, { color: '#FFFFFF', alpha: 0.52 * bwrap, width: 1.2, fogMin: 0.35 });
  }
  // YOU's blue-white sparks + orbit inside ME's green orb
  if (t >= T.back - 0.02) {
    const bi = smooth(clamp((t - T.back + 0.02) / 0.2));
    softGlow(ctx, p[0], p[1], (32 + 10 * Math.sin(t * 5)) * kk, '#A8C8FF', 0.26 * bi + 0.10 * trapped);
    // YOU's blue-white sparks orbit inside ME's green orb (kept outside the white centre so they read)
    for (const [ph, rr2, sp] of [[0.4, 0.17, 1.0], [2.5, 0.12, -0.8]]) {
      const ang = t * 1.7 * sp + ph;
      ctx.save(); ctx.fillStyle = rgba('#DCEBFF', 0.97 * bi); ctx.beginPath(); ctx.arc(p[0] + rr * 0.60 * Math.cos(ang), p[1] + rr * 0.52 * Math.sin(ang), Math.max(3.0, rr * rr2), 0, TAU); ctx.fill(); ctx.restore();
      softGlow(ctx, p[0] + rr * 0.60 * Math.cos(ang), p[1] + rr * 0.52 * Math.sin(ang), 16, '#9FC4FF', 0.6 * bi + 0.2 * trapped);
    }
    ringF(ctx, cam, { c, r: 0.66, normal: [0.5, 0.45, 0.74], color: '#D6E7FF', alpha: 0.72 * bi, width: 1.5, seg: 40, arc: TAU * 0.78, spin: t * 0.9 });
    // blue halo ring around the green at 172.9+ / trap (brighter in the cage so YOU stays readable)
    if (S.run > 0.02) ringF(ctx, cam, { c, r: 1.9 - 0.5 * trapped, normal: [0.1, 0.96, 0.24], color: '#D6E7FF', alpha: 0.30 * S.run + 0.26 * trapped, width: 1.5 + 0.5 * trapped, seg: 54, ticks: 18, tickLen: 0.1, spin: -t * 0.5 });
  }
}

/* ================================================================== ONLY YOU (the one true smile) */
function drawOnlyYou(ctx, cam, t, S) {
  if (t < T.thenCan - 0.02 || t > 172.3) return;
  // descent 166.20 → 167.2 ; hover ; ascent into ME 170.25 → 171.7
  let y = YOU_Y;
  let scale = 1;
  let alpha = 1;
  if (t < 167.25) {
    const u = easeOutCubic(clamp((t - T.thenCan) / 0.95));
    y = lerp(4.8, YOU_Y, u);
    alpha = smooth(clamp((t - T.thenCan) / 0.18));
  } else if (t >= T.haveBack) {
    const u = easeInOutCubic(clamp((t - T.haveBack) / 1.58));
    y = lerp(YOU_Y, ME_Y - 0.1, u);
    scale = lerp(1, 0.55, u);
    alpha = 1 - smooth(clamp((t - 171.68) / 0.22));
  }
  if (alpha <= 0.003) return;
  const bob = 0.05 * Math.sin(t * 2.6);
  const c = [0, y + (t > 167.25 && t < T.haveBack ? bob : 0), 0];
  const p = cam.project(c); if (!p) return;
  const kz = cam.f / p[2];
  const kk = kz / 95;
  const lock = smooth(clamp((t - T.only) / 0.3));
  const back = smooth(clamp((t - T.haveBack) / 0.4));
  // blue glow
  softGlow(ctx, p[0], p[1], (86 + 40 * lock + 36 * back) * kk, COL.blue, 0.32 * alpha + 0.16 * lock * alpha);
  softGlow(ctx, p[0], p[1], 34 * kk, '#EAF3FF', 0.50 * alpha);
  const rot = t * 0.8 + 0.4;
  const half = 0.47 * scale * (1 + 0.05 * Math.sin(t * 3.2));
  cubeWire(ctx, cam, c, half, rot * 0.8, rot * 1.15, 0.2 * Math.sin(t * 0.8), { color: '#EAF3FF', alpha: 0.96 * alpha, width: 2.3, fill: COL.blue, fillAlpha: 0.15 * alpha, fogMin: 0.3 });
  cubeWire(ctx, cam, c, half * 0.56, -rot * 1.3, rot * 0.7, 0.18, { color: '#FFFFFF', alpha: 0.78 * alpha, width: 1.3, fogMin: 0.3 });
  softGlow(ctx, p[0], p[1], 22 * kk, '#FFFFFF', 0.85 * alpha);
  // orbit rings
  ringF(ctx, cam, { c, r: 0.86, normal: [0.22, 0.9, 0.34], color: COL.blueHot, alpha: 0.72 * alpha, width: 1.6, seg: 44, ticks: 14, tickLen: 0.1, spin: t * 0.9 });
  ringF(ctx, cam, { c, r: 1.12, normal: [0.66, 0.3, 0.68], color: '#EAF3FF', alpha: 0.36 * alpha, width: 1.2, seg: 40, arc: TAU * 0.7, spin: -t * 0.7 });
  // red seal / lock rings on the only YOU (from "only" 168.88; white-hot at EXECUTION 169.32)
  {
    const lockA = smooth(clamp((t - T.only + 0.04) / 0.22)) * (1 - smooth(clamp((t - T.haveBack - 0.05) / 0.32)));
    if (lockA > 0.01) {
      const h2 = clamp(0.35 + 0.65 * (t >= T.exe2 ? Math.exp(-(t - T.exe2) / 0.32) : 0));
      softGlow(ctx, p[0], p[1], 96 * kk, RED.main, 0.20 * lockA);
      for (const [rr, w, al] of [[1.04, 2.6, 0.88], [1.32, 1.6, 0.5]]) {
        ringF(ctx, cam, { c: [0, y - 0.36, 0], r: rr + 0.03 * Math.sin(t * 6 + rr), normal: [0, 1, 0], color: mixHex(RED.main, '#FFF6F2', 0.25 + 0.6 * h2), alpha: al * lockA, width: w + 0.9 * h2, seg: 56, ticks: rr < 1.1 ? 16 : 0, tickLen: 0.12, spin: t * 0.35 });
      }
    }
  }
  // landing / return ripples
  if (t >= 167.05 && t < 167.8) {
    const q = (t - 167.05) / 0.75;
    polyF(ctx, cam, circleXZ(0.5 + 1.5 * easeOutCubic(q), 0.03, 36), { color: COL.blueHot, alpha: 0.6 * (1 - q), width: 2.2, fade: false });
  }
  // descent trail
  if (t < 167.25) {
    for (let i = 0; i < 10; i++) {
      const q = frac((t - T.thenCan) * 2.2 + i * 0.11);
      const yy = y + 0.4 + q * 2.6;
      const pt = cam.project([0, yy, 0]);
      if (pt) softGlow(ctx, pt[0], pt[1], 10 + 12 * (1 - q), '#CFE4FF', 0.5 * (1 - q) * alpha);
    }
    glowPolyF(ctx, cam, [[0, y + 0.5, 0], [0, 6.2, 0]], { color: '#D6E7FF', alpha: 0.32 * alpha, width: 2.6, under: 0.4, fogMin: 0.4 });
  }
  // return: a bright blue-white beam + spiralling particles carry YOU up into ME (170.25 → 171.86)
  if (t >= T.haveBack - 0.02 && t < T.haveBack + 1.62) {
    const q = clamp((t - T.haveBack) / 1.58);
    const me = cam.project([0, ME_Y, 0]);
    if (me) {
      const bx = 1 - 0.35 * q;
      glowPolyF(ctx, cam, [c, [0, ME_Y, 0]], { color: '#7FAEFF', alpha: 0.55 * bx * alpha, width: 10.0 * bx, under: 0.42, fogMin: 0.5 });
      glowPolyF(ctx, cam, [c, [0, ME_Y, 0]], { color: '#EAF3FF', alpha: 0.95 * bx * alpha, width: 4.4 * bx, under: 0.5, fogMin: 0.5 });
      glowPolyF(ctx, cam, [c, [0, ME_Y, 0]], { color: '#FFFFFF', alpha: 0.9 * bx * alpha, width: 1.7, under: 0.2, fogMin: 0.5 });
      for (let i = 0; i < 20; i++) {
        const u = frac(t * 2.6 + i * 0.05);
        const ang = i * 1.3 + t * 5.0;
        const rr2 = 0.28 * Math.sin(PI * u) + 0.05;
        const P = cam.project([Math.cos(ang) * rr2, lerp(y, ME_Y, u), Math.sin(ang) * rr2]);
        if (P) {
          softGlow(ctx, P[0], P[1], 10 + 9 * (1 - u), '#EAF3FF', 0.7 * (1 - 0.35 * u) * alpha);
          ctx.save(); ctx.fillStyle = rgba('#FFFFFF', 0.85 * alpha); ctx.beginPath(); ctx.arc(P[0], P[1], 1.6 + 1.5 * (1 - u), 0, TAU); ctx.fill(); ctx.restore();
        }
      }
      // anchored label beside the beam
      const tp = cam.project([-0.98, lerp(y, ME_Y, 0.52), 0.15]);
      const ta = alpha * smooth(clamp((t - T.haveBack) / 0.25));
      if (tp && ta > 0.01) tag(ctx, 'YOU \u2192 ME', tp[0], tp[1], { size: 12, color: '#EAF3FF', alpha: 0.96 * ta, tracking: 2.6, bed: 1.0 });
    }
  }
}

/* ================================================================== GHOSTS: the other 11 subs go out */
// 166.35–168.6: eleven blue ghosts rise from the empty pads and are snuffed out one by one (0.062 s
// apart, last at 168.47) — "only you" becomes literal before the ONLY YOU band at 168.88.
function drawGhosts(ctx, cam, t, S) {
  if (t < 166.32 || t > 169.3) return;
  for (let j = 1; j < 12; j++) {
    const k = j - 1;
    const a = CLONE_A(j);
    const px = Math.cos(a) * CL_R, pz = Math.sin(a) * CL_R;
    const outT = 167.85 + k * 0.062;
    const age = t - outT;
    const rise = 0.18 + 0.66 * clamp((t - 166.35) / 1.0);
    const fadeIn = smooth(clamp((t - 166.4) / 0.45));
    const al = fadeIn * (age < 0 ? 0.50 + 0.10 * Math.sin(t * 5.5 + j * 1.3) : Math.max(0, 1 - age / 0.28) * 0.85);
    if (al > 0.01) {
      const c = [px, CL_Y + rise + 0.07 * Math.sin(t * 2.1 + j * 1.7), pz];
      const p = cam.project(c);
      const rot = t * 1.1 + j * 0.9;
      if (p) softGlow(ctx, p[0], p[1], 54, COL.blue, 0.25 * al);
      cubeWire(ctx, cam, c, 0.30 + 0.05 * Math.sin(t * 3 + j), rot * 0.8, rot * 1.1, 0.2 * Math.sin(t + j), { color: '#BFD8FF', alpha: 0.78 * al, width: 1.6, fill: COL.blue, fillAlpha: 0.10 * al, fogMin: 0.3 });
      ringF(ctx, cam, { c, r: 0.5, normal: [0.2, 0.9, 0.32], color: COL.blueHot, alpha: 0.5 * al, width: 1.2, seg: 28, ticks: 8, tickLen: 0.08, spin: t * 0.8 + j });
      glowPolyF(ctx, cam, [[px, FLOOR_Y + 0.05, pz], [c[0], c[1] - 0.35, c[2]]], { color: COL.blueHot, alpha: 0.28 * al, width: 1.3, under: 0.28, fogMin: 0.35 });
      const lp = cam.project([px, FLOOR_Y + 0.32, pz]);
      if (lp) tag(ctx, `YOU-${pad2(j + 1)}`, lp[0], lp[1], { size: 9.5, color: '#BFD8FF', alpha: 0.62 * al, tracking: 1.6, bed: 0.7 });
    }
    // snuffed out: small blue pop + floor ring at its pad
    if (age >= 0 && age < 0.42) {
      const q = age / 0.42, e = easeOutCubic(q), fade = Math.pow(1 - q, 1.6);
      const pp = cam.project([px, FLOOR_Y + 0.06, pz]);
      if (pp) {
        softGlow(ctx, pp[0], pp[1], 40 + 50 * e, COL.blue, 0.55 * fade);
        polyF(ctx, cam, circleXZ(0.3 + 1.0 * e, FLOOR_Y + 0.065, 28, px, pz), { color: '#CFE4FF', alpha: 0.85 * fade, width: 2.2, fade: false });
      }
      burst3(ctx, cam, [px, CL_Y + 0.6, pz], { n: 9, radius: 1.0, progress: clamp(q / 0.9), color: '#CFE4FF', alpha: 0.9, size: 1.9, seed: 300 + j * 3.1, gravity: 0.12 });
    }
  }
}

/* ================================================================== GIANT CENTRAL BLADE (173.00 strike) */
function drawGiantBlade(ctx, cam, t, S) {
  if (t < 172.7 || t > 174.1) return;
  // tip descends from y=1.9 to the floor, then retracts (173.3→173.9) & fades
  let tipY;
  if (t < 172.93) { tipY = lerp(2.6, 1.6, smooth(clamp((t - 172.7) / 0.23))); }
  else if (t < 173.0) { tipY = lerp(1.6, FLOOR_Y, easeInCubic(clamp((t - 172.93) / 0.07))); }
  else if (t < 173.28) { tipY = FLOOR_Y; }
  else { tipY = lerp(FLOOR_Y, 1.4, easeInCubic(clamp((t - 173.28) / 0.42))); }
  const a = t < 173.0 ? smooth(clamp((t - 172.7) / 0.1)) : 1 - smooth(clamp((t - 173.55) / 0.36));
  if (a <= 0.003) return;
  const z = 0.35;
  const topY = 7.6;
  const hit = t >= T.exe3 ? Math.exp(-(t - T.exe3) / 0.16) : 0;
  const wT = 0.46, wM = 0.40;
  const poly = [[-wT, topY, z], [wT, topY, z], [wM, tipY + 1.15, z], [0.07, tipY + 0.24, z], [0, tipY, z], [-0.07, tipY + 0.24, z], [-wM, tipY + 1.15, z]];
  // halo
  fillPoly3(ctx, cam, [[-1.0, topY, z - 0.1], [1.0, topY, z - 0.1], [0.8, tipY + 1.2, z - 0.1], [0, tipY - 0.1, z - 0.1], [-0.8, tipY + 1.2, z - 0.1]], RED.main, (0.08 + 0.10 * hit) * a);
  fillGrad3(ctx, cam, poly, [0, topY, z], [0, tipY, z], [
    [0, mixHex('#6A1D18', '#D9A197', 0.10 + 0.26 * hit), 0.96 * a],
    [0.5, mixHex('#9E2D24', '#FFD6CD', 0.10 + 0.26 * hit), 0.97 * a],
    [0.86, mixHex('#D9483A', '#FFD2C8', 0.14 + 0.38 * hit), 0.97 * a],
    [1, mixHex('#FF8C7A', '#FFF6F2', 0.15 + 0.38 * hit), 0.98 * a],
  ]);
  const ec = mixHex('#FFB4A6', '#FFF6F2', 0.25 + 0.5 * hit);
  polyF(ctx, cam, [poly[0], poly[6], poly[4]], { color: ec, alpha: 0.9 * a, width: 2.6 + 1.3 * hit, fade: false });
  polyF(ctx, cam, [poly[1], poly[2], poly[4]], { color: ec, alpha: 0.9 * a, width: 2.6 + 1.3 * hit, fade: false });
  glowPolyF(ctx, cam, [[0, topY, z], [0, tipY + 0.35, z]], { color: '#FFF4F0', alpha: 0.34 * a + 0.14 * hit, width: 2.2, under: 0.28, fogMin: 0.6 });
  // crossguard
  glowPolyF(ctx, cam, [[-1.6, topY - 0.5, z], [1.6, topY - 0.5, z]], { color: '#FFE4DE', alpha: 0.76 * a, width: 4.4, under: 0.28, fogMin: 0.5 });
  // halo behind the whole blade
  const pc = cam.project([0, 2.2, z]);
  if (pc) softGlow(ctx, pc[0], pc[1], 210, RED.main, (0.10 + 0.10 * hit) * a);
  // tip glow + impact flash
  const pt = cam.project([0, tipY + 0.15, z]);
  if (pt) {
    softGlow(ctx, pt[0], pt[1], 20 + 30 * hit, '#FFF6F2', (0.35 + 0.25 * hit) * a);
    softGlow(ctx, pt[0], pt[1], 50 + 70 * hit, RED.main, (0.18 + 0.16 * hit) * a);
  }
}

/* ================================================================== TRAP CAGE (bars + hoops + wrapping chains) */
function drawCage(ctx, cam, t, S) {
  const grow = smooth(clamp((t - 173.95) / 1.15));
  if (grow <= 0.004) return;
  const tight = S.tight;
  const close = smooth(clamp((t - T.trappedAh) / 1.5));
  // each trap beat (174.75 / 175.68 / 176.75) snaps the whole cage inward
  const snap = 0.16 * S.hitTr1 + 0.16 * S.hitTr2 + 0.26 * S.hitAh;
  const R = lerp(2.25, 1.58, close) - 0.25 * tight - snap;
  const topY = (2.5 + 0.9 * grow - 1.7 * close);
  const hotc = clamp(0.30 + 0.28 * close + 0.22 * S.hitAh + 0.14 * S.hitTr1 + 0.14 * S.hitTr2 + 0.12 * S.hit3);
  const col = mixHex('#C63C2E', '#FF9A88', 0.20 + 0.55 * hotc);
  // floor ring the bars grow from
  glowPolyF(ctx, cam, circleXZ(R + 0.2, FLOOR_Y + 0.05, 72), { color: '#FF8E7C', alpha: 0.72 * grow, width: 4.2, under: 0.34, fogMin: 0.5 });
  // 12 rising cage bars: floor ring → converging toward the crown, growing with `grow`
  for (let j = 0; j < 12; j++) {
    const a = 0.26 + j * TAU / 12 + S.crown.spin * 0.25;
    const r0 = R + 0.22, r1 = R - 0.34;
    const y0 = FLOOR_Y + 0.02;
    const y1 = lerp(y0, topY, grow);
    const A = [Math.cos(a) * r0, y0, Math.sin(a) * r0];
    const B = [Math.cos(a) * r1, y1, Math.sin(a) * r1];
    glowPolyF(ctx, cam, [A, B], { color: col, alpha: (0.80 + 0.18 * S.hitAh) * grow, width: 4.6 + 1.2 * close, under: 0.42, fogMin: 0.5 });
    polyF(ctx, cam, [A, B], { color: '#FFE1DA', alpha: 0.40 + 0.32 * S.hitAh, width: 1.7, fade: false });
    // inward thorns at 34 % and 62 % of the bar height (fang spikes pointing at ME+YOU)
    for (const u of [0.34, 0.62]) {
      const P = [lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(A[2], B[2], u)];
      const inw = [P[0] * 0.62, P[1] + 0.10, P[2] * 0.62];
      glowPolyF(ctx, cam, [P, inw], { color: '#FFC0B4', alpha: (0.72 + 0.2 * S.hitAh) * grow * close, width: 2.8, under: 0.34, fogMin: 0.5 });
    }
    // bar lock node
    const bp = cam.project([lerp(A[0], B[0], 0.5), lerp(A[1], B[1], 0.5), lerp(A[2], B[2], 0.5)]);
    if (bp) softGlow(ctx, bp[0], bp[1], 13 + 9 * close, '#FFE9E3', 0.56 * grow);
  }
  // top lid ring (closes the cage over ME + YOU)
  if (grow > 0.5) {
    glowPolyF(ctx, cam, circleXZ(R - 0.34, topY, 72), { color: '#FF9C8C', alpha: 0.72 * smooth(clamp((grow - 0.5) / 0.35)), width: 4.2, under: 0.34, fogMin: 0.5 });
  }
  // 3 red hoops around ME/YOU (slightly tilted), tightening
  const hoopY = [-1.55, -0.35, 0.95];
  for (let q = 0; q < 3; q++) {
    const y = lerp(FLOOR_Y, hoopY[q] + 0.1 * Math.sin(t * 2 + q), grow);
    const r = R * (1 - 0.10 * q) + 0.16 * Math.sin(t * 1.6 + q * 2.1) * 0.4;
    glowPolyF(ctx, cam, circleXZ(r, y, 72), { color: q === 1 ? '#FF9C8C' : col, alpha: (0.78 + 0.16 * S.hitAh) * grow, width: 4.6 + 1.0 * q, under: 0.36, fogMin: 0.5 });
    polyF(ctx, cam, circleXZ(r, y, 72), { color: '#FFE1DA', alpha: 0.28 + 0.26 * S.hitAh, width: 1.5, fade: false });
  }
  // 6 wrapping chains from the crown sockets down to the floor ring (spiral)
  for (let q = 0; q < 6; q++) {
    const j0 = q * 2;
    const a = S.crown.spin + CLONE_A(j0);
    const P0 = crownPoint(S.crown.cr, S.crown.cy, a);
    const a1 = a + 1.05;
    const rA = R + 0.3;
    const P1 = [Math.cos(a1) * rA, FLOOR_Y + 0.05, Math.sin(a1) * rA];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n;
      // sagging curve
      const A = [lerp(P0[0], P1[0], u0), lerp(P0[1], P1[1], u0) - 0.55 * Math.sin(PI * u0), lerp(P0[2], P1[2], u0)];
      const B = [lerp(P0[0], P1[0], u1), lerp(P0[1], P1[1], u1) - 0.55 * Math.sin(PI * u1), lerp(P0[2], P1[2], u1)];
      const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
      const dx = B[0] - A[0], dz = B[2] - A[2]; const dl = Math.hypot(dx, dz) || 1;
      line3(ctx, cam, [mid[0] - dz / dl * 0.14, mid[1], mid[2] + dx / dl * 0.14], [mid[0] + dz / dl * 0.14, mid[1], mid[2] - dx / dl * 0.14], { color: '#FFF3EF', alpha: (0.74 + 0.22 * hotc) * grow, width: 4.8, fogMin: 0.35 });
    }
    glowPolyF(ctx, cam, [P0, P1], { color: '#E8604F', alpha: 0.86 * grow, width: 4.0, under: 0.38, fogMin: 0.35 });
    polyF(ctx, cam, [P0, P1], { color: '#FFF3EF', alpha: 0.54 * grow, width: 1.6, fade: false });
  }
}

/* ================================================================== FX: flashes, bursts, embers, opening */
function drawFX(ctx, cam, t, S) {
  // generic embers (always) + more during trap
  dust3(ctx, cam, t, { n: 46, spread: [12, 8, 9], center: [0, 0.6, 0], color: RED.main, alpha: 0.26 + 0.20 * S.trap + 0.2 * S.hit3, size: 1.6, drift: 0.35, seed: 63.1 });
  dust3(ctx, cam, t, { n: 16, spread: [14, 8, 9], center: [0.6, 0.8, 1.6], color: '#FFC7BC', alpha: 0.34, size: 2.2, drift: 0.55, seed: 71.7 });
  if (t >= T.exe1 && t < T.exe1 + 1.1) {
    // red shockwave from the whole ring after the volley's last hit
    const q = clamp((t - T.exe1) / 1.1);
    const e = easeOutCubic(q);
    polyF(ctx, cam, circleXZ(0.6 + 5.0 * e, FLOOR_Y + 0.06, 84), { color: '#FFF0EA', alpha: 0.55 * Math.pow(1 - q, 1.6), width: 3.0, fade: false });
  }
  // 169.32 seal clamp: white-hot seal shock — vertical ring + column + burst + bloom
  if (S.hit2 > 0.01) {
    const age2 = t - T.exe2;
    const c = [0, 0.1, 0];
    for (let k = 0; k < 2; k++) {
      const u = clamp((age2 - k * 0.06) / 0.72); if (u <= 0 || u >= 1) continue;
      const ee = easeOutCubic(u), ff = Math.pow(1 - u, 1.6);
      const pts = []; const rr2 = 0.5 + (2.1 + k * 0.7) * ee;
      for (let j = 0; j <= 56; j++) { const a = j / 56 * TAU; pts.push([Math.cos(a) * rr2, 0.35 + Math.sin(a) * rr2, 0.25]); }
      polyF(ctx, cam, pts, { color: k === 0 ? '#FFF6F2' : RED.main, alpha: (k === 0 ? 0.85 : 0.7) * ff, width: k === 0 ? 3.4 : 4.6, fade: false });
    }
    glowPolyF(ctx, cam, [[0, 3.4, 0.1], [0, FLOOR_Y, 0.1]], { color: '#FFF6F2', alpha: 0.7 * Math.pow(1 - clamp(age2 / 0.5), 1.5), width: 5.0 + 4.0 * (1 - clamp(age2 / 0.5)), under: 0.45, fogMin: 0.6 });
    burst3(ctx, cam, c, { n: 46, radius: 2.6, progress: clamp(age2 / 0.8), color: RED.main, alpha: 0.95, size: 2.4, seed: 501.1, gravity: 0.18 });
    burst3(ctx, cam, c, { n: 20, radius: 2.0, progress: clamp(age2 / 0.8), color: '#FFF2EE', alpha: 0.92, size: 2.1, seed: 511.3, gravity: 0.12 });
    const pc = cam.project(c);
    if (pc) { softGlow(ctx, pc[0], pc[1], 180 + 200 * (1 - S.hit2), RED.main, 0.32 * S.hit2); softGlow(ctx, pc[0], pc[1], 90 + 110 * (1 - S.hit2), '#FFF2EE', 0.28 * S.hit2); }
  }
  // 173.00 giant strike: vertical ring + bursts + red bloom
  if (t >= T.exe3 && t < T.exe3 + 1.25) {
    const age = t - T.exe3;
    const q = age / 1.25;
    const e = easeOutCubic(q), fade = Math.pow(1 - q, 1.5);
    // vertical shock rings in the XY plane, expanding from the impact
    for (let k = 0; k < 3; k++) {
      const u = clamp((age - k * 0.07) / 1.0); if (u <= 0 || u >= 1) continue;
      const ee = easeOutCubic(u), ff = Math.pow(1 - u, 1.6);
      const pts = []; const rr2 = 0.6 + (3.0 + k * 1.1) * ee;
      for (let j = 0; j <= 64; j++) { const a = j / 64 * TAU; pts.push([Math.cos(a) * rr2, 0.4 + Math.sin(a) * rr2, 0.25]); }
      polyF(ctx, cam, pts, { color: k === 0 ? '#FFF4F0' : RED.main, alpha: (k === 0 ? 0.7 : 0.6) * ff, width: k === 0 ? 3.0 : 4.4, fade: false });
    }
    const c = [0, 0.2, 0.2];
    burst3(ctx, cam, c, { n: 38, radius: 4.5, progress: clamp(age / 1.0), color: RED.main, alpha: 0.96, size: 2.0, seed: 711.1, gravity: 0.14 });
    burst3(ctx, cam, c, { n: 16, radius: 3.6, progress: clamp(age / 1.0), color: '#FFF2EE', alpha: 0.92, size: 1.9, seed: 733.7, gravity: 0.10 });
    burst3(ctx, cam, [0, FLOOR_Y + 0.2, 0], { n: 20, radius: 4.8, progress: clamp(age / 1.1), color: '#FFD2C8', alpha: 0.9, size: 2.0, seed: 751.3, gravity: 0.22 });
    const pc = cam.project([0, 0.4, 0]);
    if (pc) {
      softGlow(ctx, pc[0], pc[1], 280 + 140 * e, RED.main, 0.22 * fade + 0.07 * S.hit3);
      softGlow(ctx, pc[0], pc[1], 150 + 90 * e, '#FFF2EE', 0.11 * fade);
    }
  }
  // 171.77 "back": green-blue burst at ME
  if (t >= T.back && t < T.back + 0.9) {
    const q = (t - T.back) / 0.9;
    const e = easeOutCubic(q), fade = Math.pow(1 - q, 1.6);
    const c = [0, ME_Y, 0];
    burst3(ctx, cam, c, { n: 26, radius: 2.2, progress: q, color: '#D6E7FF', alpha: 0.95, size: 2.2, seed: 411.3, gravity: 0.1 });
    burst3(ctx, cam, c, { n: 22, radius: 2.0, progress: q, color: COL.greenHot, alpha: 0.9, size: 2.2, seed: 431.7, gravity: 0.08 });
    const pc = cam.project(c);
    if (pc) {
      softGlow(ctx, pc[0], pc[1], 150 + 160 * e, COL.greenHot, 0.27 * fade);
      softGlow(ctx, pc[0], pc[1], 100 + 100 * e, '#D6E7FF', 0.26 * fade);
    }
    for (let k = 0; k < 2; k++) {
      const u = clamp((q - k * 0.12) / 0.88); if (u <= 0 || u >= 1) continue;
      polyF(ctx, cam, circleXZ(0.5 + 2.8 * easeOutCubic(u), FLOOR_Y + 0.07, 64), { color: k ? '#D6E7FF' : COL.greenHot, alpha: 0.6 * Math.pow(1 - u, 1.6), width: 2.8, fade: false });
      // vertical blue/green rings snapping around ME as YOU arrives
      const v = clamp((q - 0.04 - k * 0.12) / 0.82); if (v <= 0 || v >= 1) continue;
      const vp = []; const rr4 = 0.45 + (1.5 + k * 0.8) * easeOutCubic(v);
      for (let j = 0; j <= 48; j++) { const a = j / 48 * TAU; vp.push([Math.cos(a) * rr4, ME_Y + Math.sin(a) * rr4, 0.1]); }
      polyF(ctx, cam, vp, { color: k ? '#D6E7FF' : '#DFFFEC', alpha: 0.8 * Math.pow(1 - v, 1.6), width: 3.0, fade: false });
    }
  }
  // heavy red bloom / kick during the trap (peaks on "ah")
  if (S.trap > 0.01) {
    const pc = cam.project([0, 0.35, 0.2]);
    if (pc) {
      softGlow(ctx, pc[0], pc[1], 240 + 100 * S.tight, RED.main, 0.032 * S.trap + 0.07 * S.hitAh);
      softGlow(ctx, pc[0], pc[1], 100 + 40 * S.tight, '#FFE4DD', 0.02 * S.trap + 0.035 * S.hitAh);
    }
    if (S.hitAh > 0.02) {
      burst3(ctx, cam, [0, 0.3, 0.2], { n: 28, radius: 3.2, progress: clamp((t - T.ah) / 0.8), color: RED.main, alpha: 0.92, size: 2.2, seed: 811.3, gravity: 0.14 });
      burst3(ctx, cam, [0, 0.3, 0.2], { n: 12, radius: 2.6, progress: clamp((t - T.ah) / 0.8), color: '#FFF2EE', alpha: 0.9, size: 1.9, seed: 831.7, gravity: 0.1 });
    }
  }
  // trap beats 174.75 "trapped" / 175.68 "trapped" / 176.75 "ah": floor shock + sparks + red bloom
  for (const [tb, amp] of [[T.trapped1, 0.65], [T.trapped2, 0.78], [T.ah, 1.2]]) {
    const age = t - tb;
    if (age < 0 || age > 0.85) continue;
    const q = age / 0.85, e = easeOutCubic(q), fade = Math.pow(1 - q, 1.6);
    for (let k = 0; k < 2; k++) {
      const u = clamp((age - k * 0.05) / 0.74); if (u <= 0 || u >= 1) continue;
      polyF(ctx, cam, circleXZ(0.7 + (2.3 + 0.9 * amp) * easeOutCubic(u), FLOOR_Y + 0.07, 68), { color: k === 0 ? '#FFF3EF' : RED.main, alpha: (k === 0 ? 0.62 : 0.72) * amp * Math.pow(1 - u, 1.6), width: k === 0 ? 3.4 : 4.8, fade: false });
    }
    burst3(ctx, cam, [0, -0.9, 0], { n: 12 + Math.round(10 * amp), radius: 2.4 + 1.2 * amp, progress: clamp(q / 0.95), color: RED.main, alpha: 0.94, size: 2.2, seed: 900 + tb * 4.1, gravity: 0.15 });
    burst3(ctx, cam, [0, -0.5, 0], { n: 6 + Math.round(5 * amp), radius: 2.0 + 0.8 * amp, progress: clamp(q / 0.95), color: '#FFF3EF', alpha: 0.9, size: 2.0, seed: 930 + tb * 2.7, gravity: 0.1 });
    const pcb = cam.project([0, 0.3, 0.2]);
    if (pcb) softGlow(ctx, pcb[0], pcb[1], 180 + 150 * e, RED.main, 0.18 * amp * fade + 0.08 * S.hitAh);
  }
}

function drawOpening(ctx, t) {
  if (t > 163.35) return;
  const p = clamp((t - T0) / 0.55);
  const e = easeOutCubic(p);
  const fade = 1 - p;
  softGlow(ctx, SEAL_X, SEAL_Y, 360 + 540 * e, RED.main, 0.48 * fade + 0.07);
  softGlow(ctx, SEAL_X, SEAL_Y, 190 + 300 * e, '#FFE9E3', 0.34 * fade);
  ctx.save();
  ctx.globalAlpha = 1;
  // the P4 final seal (r≈210 ring + 12 white blade tokens + 13 / 13) continues here, then bursts
  const to = clamp((t - T0) / 0.17);
  for (const [rr, w, al] of [[205 + 400 * e, 5.8, 0.86], [176 + 320 * e, 3.0, 0.55], [138 + 230 * e, 1.9, 0.4]]) {
    ctx.strokeStyle = rgba('#FFEDE8', al * fade); ctx.lineWidth = w;
    ctx.beginPath(); ctx.arc(SEAL_X, SEAL_Y, rr, 0, TAU); ctx.stroke();
  }
  for (let j = 0; j < 18; j++) {
    const a = j / 18 * TAU + 0.2;
    const r0 = 110 + 100 * e, r1 = 118 + (190 + 250 * hash1(j * 3.3)) * e;
    line(ctx, SEAL_X + Math.cos(a) * r0, SEAL_Y + Math.sin(a) * r0, SEAL_X + Math.cos(a) * r1, SEAL_Y + Math.sin(a) * r1, '#FFD2C8', 0.58 * fade, 2.0);
  }
  // 162.76–162.92: 13/13 + the 12 white blade-tokens fly outward and fade (P4's seal bursting)
  if (to < 1) {
    const ta = (1 - to) * (1 - to);
    const tr = 285 + 120 * easeOutCubic(to);
    for (let j = 0; j < 12; j++) {
      const a = -PI / 2 + j * TAU / 12;
      const x = SEAL_X + Math.cos(a) * tr, y = SEAL_Y + Math.sin(a) * tr;
      if (y < 110) continue;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + 0.35 + to * 0.9);
      ctx.fillStyle = rgba('#FFFFFF', 0.95 * ta);
      ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(9, 0); ctx.lineTo(0, 15); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.save(); ctx.globalAlpha = ta;
    text(ctx, 'FINAL EXECUTION', SEAL_X - 6, 366, { family: FONT.mono, size: 10, weight: 500, color: '#FFE1DA', align: 'center', tracking: 3 });
    text(ctx, '13 / 13', SEAL_X - 6, 470, { family: FONT.display, size: 84, weight: 500, color: '#FFF3EE', align: 'center', tracking: 2 });
    ctx.restore();
  }
  ctx.restore();
  ctx.save(); ctx.fillStyle = rgba(RED.main, 0.09 * fade); ctx.fillRect(0, 0, W, H); ctx.restore();
}

/* ================================================================== scrims */
function drawScrims(ctx, t, S) {
  // left ink backing behind the lyric / readout column
  {
    const g = ctx.createLinearGradient(0, 0, 890, 0);
    g.addColorStop(0, 'rgba(5,9,8,0.94)');
    g.addColorStop(0.56, 'rgba(5,9,8,0.90)');
    g.addColorStop(0.80, 'rgba(5,9,8,0.56)');
    g.addColorStop(0.93, 'rgba(5,9,8,0.18)');
    g.addColorStop(1, 'rgba(5,9,8,0)');
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 246, 890, 496); ctx.restore();
  }
  // bottom band scrim
  {
    const g = ctx.createLinearGradient(0, 716, 0, 1012);
    g.addColorStop(0, 'rgba(4,8,7,0)');
    g.addColorStop(0.16, 'rgba(4,8,7,0.56)');
    g.addColorStop(0.30, 'rgba(4,8,7,0.86)');
    g.addColorStop(0.52, 'rgba(4,8,7,0.95)');
    g.addColorStop(1, 'rgba(4,8,7,0.97)');
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 716, W, 300); ctx.restore();
  }
  // right cluster ink bed
  softGlow(ctx, 1706, 390, 205, COL.ink, 0.84);
  softGlow(ctx, 1716, 390, 130, COL.ink, 0.68);
  // trap: reds close in from the edges (never a black-out; keeps text legible)
  if (S.trap > 0.01) {
    const a = S.trap * 0.9;
    const g = ctx.createRadialGradient(1150, 470, 250, 1150, 470, 880);
    g.addColorStop(0, rgba('#3A0C09', 0));
    g.addColorStop(0.62, rgba('#3A0C09', 0.14 * a));
    g.addColorStop(0.86, rgba('#1E0706', 0.52 * a));
    g.addColorStop(1, rgba('#120504', 0.78 * a));
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 90, W, 700); ctx.restore();
  }
}

/* ================================================================== typography: lyrics */
function drawLyrics(ctx, t) {
  const hi = '#FFF3EE';
  // If I can / If I can give them all the  (until EXECUTION 165.61)
  if (t >= T.ifCan - 0.02 && t < T.exe1 + 0.06) {
    drawLyric(ctx, t, 'L99', { x: 148, y: 322, size: 86, maxW: 690, out: 163.86, outDur: 0.12, hi, rest: COL.white, keywordColor: RED.hot, wordDur: 0.22, rise: 14 });
    drawLyric(ctx, t, 'L100', { x: 148, y: 406, size: 66, maxW: 700, out: T.exe1 + 0.02, outDur: 0.08, hi, rest: COL.white, keywordColor: RED.hot, wordDur: 0.22, rise: 14, colors: { give: RED.hot, them: '#FFD6CC', all: RED.hot, the: '#FFD6CC' } });
  }
  // Then I can / Then I can be your only  (until EXECUTION 169.32)
  if (t >= T.thenCan - 0.02 && t < T.exe2 + 0.02) {
    // the two lyric lines fade out just BEFORE EXECUTION 169.32 so they never collide with the
    // big EXECUTION word (which is set at baseline 452, top ≈ 355 — same band as line 2 at 406)
    const out = T.exe2 - 0.075, outDur = 0.07;
    drawLyric(ctx, t, 'L102', { x: 148, y: 322, size: 86, maxW: 690, out, outDur, hi, rest: COL.white, keywordColor: RED.hot, wordDur: 0.22, rise: 14 });
    drawLyric(ctx, t, 'L103', { x: 148, y: 406, size: 64, maxW: 700, out, outDur, hi, rest: COL.white, keywordColor: RED.hot, wordDur: 0.22, rise: 14, colors: { be: '#FFD6CC', your: '#FFD6CC', only: RED.hot } });
  }
  // If I can have you back / I will run the  (until EXECUTION 173.00)
  if (t >= T.haveBack - 0.02 && t < T.exe3 + 0.02) {
    const out = T.exe3 - 0.075, outDur = 0.07;
    drawLyric(ctx, t, 'L105', { x: 148, y: 322, size: 78, maxW: 700, out, outDur, hi, rest: COL.white, keywordColor: COL.blueHot, wordDur: 0.22, rise: 14, colors: { If: '#FFF3EE', I: '#FFF3EE', can: '#FFD6CC', have: COL.blueHot, you: COL.blueHot, back: COL.blueHot } });
    drawLyric(ctx, t, 'L106', { x: 148, y: 404, size: 84, maxW: 700, out, outDur, hi, rest: COL.white, keywordColor: RED.hot, wordDur: 0.22, rise: 14, colors: { will: '#FFD6CC', run: RED.hot, the: '#FFD6CC' } });
  }
  // Though we are trapped / We are trapped ah  (to the end)
  if (t >= T.though - 0.02) {
    drawLyric(ctx, t, 'L108', { x: 148, y: 322, size: 82, maxW: 700, hi, rest: COL.white, keywordColor: RED.hot, wordDur: 0.22, rise: 14, colors: { Though: '#FFD6CC', trapped: RED.hot } });
    drawLyric(ctx, t, 'L109', { x: 148, y: 404, size: 82, maxW: 700, hi, rest: COL.white, keywordColor: RED.hot, wordDur: 0.22, rise: 14, colors: { We: '#FFD6CC', trapped: RED.hot, ah: '#FFF3EE' } });
  }
}

// big lyric EXECUTION (Bodoni, red shadow) — L101 / L104 / L107
function drawExeLyric(ctx, t, ln, start, out, outDur) {
  if (t < start) return;
  const outA = 1 - easeInCubic(clamp((t - out) / outDur));
  if (outA <= 0.002) return;
  const dt = Math.max(0, t - start);
  const hit = Math.exp(-dt / 0.16);
  const sh = 3.0 * Math.exp(-dt / 0.09) * Math.sin(dt * 88);
  const size = fitSize(ctx, 'EXECUTION', { family: FONT.display, weight: 500, style: 'normal', tracking: 4 }, 690, 142);
  ctx.save();
  ctx.translate(148 + sh, 452);
  const sc = 1 + 0.045 * hit; ctx.scale(sc, sc);
  displayWord(ctx, 'EXECUTION', 5, 4, t, start, { family: FONT.display, size, tracking: 4, color: RED.mid, weight: 500, stagger: 0.006, dur: 0.15, rise: 9, scale: 0.97, alpha: 0.76 * outA });
  displayWord(ctx, 'EXECUTION', 0, 0, t, start, { family: FONT.display, size, tracking: 4, color: '#FFF7F3', weight: 500, stagger: 0.006, dur: 0.15, rise: 9, scale: 0.97, alpha: outA });
  ctx.restore();
  line(ctx, 150, 478, 838, 478, RED.dim, 0.44 * outA, 1);
  const ul = easeOutCubic(clamp(dt / 0.22));
  line(ctx, 150, 478, 150 + 120 * ul, 478, RED.main, 0.95 * outA, 1.9);
  dot(ctx, 150 + 120 * ul, 478, 2.8, RED.hot, 0.95 * outA);
}
function drawExeLyrics(ctx, t) {
  if (t >= T.exe1 && t < T.thenCan + 0.04) drawExeLyric(ctx, t, 'L101', T.exe1, T.thenCan - 0.13, 0.10);
  if (t >= T.exe2 && t < T.haveBack + 0.04) drawExeLyric(ctx, t, 'L104', T.exe2, T.haveBack - 0.13, 0.10);
  if (t >= T.exe3 && t < T.though + 0.04) drawExeLyric(ctx, t, 'L107', T.exe3, T.though - 0.13, 0.10);
}

/* ================================================================== typography: bottom bands */
function drawBands(ctx, t) {
  // carry-over of STATE 15's final EXECUTION band (fades in the first 0.35 s)
  bandKeyword(ctx, t, {
    str: 'EXECUTION', start: 161.82, out: T0 + 0.02, outDur: 0.32, maxSize: 246, tracking: 7,
    label: 'OUTPUT 13 / FINAL', index: 'OUTPUT 13 \u00b7 SEALED', color: '#FFF9F6', accent: RED.main, labelColor: RED.hot, indexColor: RED.hot,
  });
  // 1st EXECUTION — the 12 substitutes
  bandKeyword(ctx, t, {
    str: 'EXECUTION', start: T.exe1, out: T.thenCan - 0.10, outDur: 0.09, maxSize: 244, tracking: 8,
    label: 'OUTPUT 16 / EXECUTION', index: 'EXEC 01 / 03 \u00b7 OTHER YOU 12 \u2192 00', color: '#FFF3EE', accent: RED.main, labelColor: RED.main, indexColor: RED.hot,
  });
  // ONLY YOU (on "only" 168.88)
  bandKeyword(ctx, t, {
    str: 'ONLY YOU', start: T.only, out: T.exe2 - 0.10, outDur: 0.085, maxSize: 226, tracking: 9,
    label: 'OUTPUT 16 / ONLY YOU', index: 'SURVIVORS 01 / 12 \u00b7 11 DOWN', color: '#EAF3FF', accent: COL.blue, labelColor: COL.blueHot, indexColor: COL.blueHot,
  });
  // 2nd EXECUTION — only YOU sealed
  bandKeyword(ctx, t, {
    str: 'EXECUTION', start: T.exe2, out: T.haveBack - 0.10, outDur: 0.085, maxSize: 244, tracking: 8,
    label: 'OUTPUT 16 / EXECUTION', index: 'EXEC 02 / 03 \u00b7 ONLY YOU SEALED', color: '#FFF3EE', accent: RED.main, labelColor: RED.main, indexColor: RED.hot,
  });
  // YOU BACK
  bandKeyword(ctx, t, {
    str: 'YOU BACK', start: T.you, out: T.runThe - 0.10, outDur: 0.085, maxSize: 246, tracking: 10,
    label: 'OUTPUT 16 / YOU BACK', index: 'YOU \u2192 ME \u00b7 RETURN 01 / 01', color: '#EAF3FF', accent: COL.blue, labelColor: COL.blueHot, indexColor: COL.blueHot,
  });
  // RUNNING (on "run" 172.49)
  bandKeyword(ctx, t, {
    str: 'RUNNING', start: T.run, out: T.exe3 - 0.10, outDur: 0.085, maxSize: 236, tracking: 10,
    label: 'OUTPUT 16 / RUNNING', index: 'ENGINE: ME \u00b7 CHARGE 100% \u00b7 BLADES 12 / 12', color: '#FFF3EE', accent: RED.main, labelColor: RED.main, indexColor: RED.hot,
  });
  // 3rd EXECUTION — ME runs the strike
  bandKeyword(ctx, t, {
    str: 'EXECUTION', start: T.exe3, out: T.though - 0.10, outDur: 0.085, maxSize: 244, tracking: 8,
    label: 'OUTPUT 16 / EXECUTION', index: 'EXEC 03 / 03 \u00b7 ME DRIVES THE STRIKE', color: '#FFF3EE', accent: RED.main, labelColor: RED.main, indexColor: RED.hot,
  });
  // TRAPPED (on "trapped" 174.75) → TRAPPED AH (on "trapped" 175.68) → end
  bandKeyword(ctx, t, {
    str: 'TRAPPED', start: T.trapped1, out: T.trapped2 - 0.10, outDur: 0.085, maxSize: 244, tracking: 10,
    label: 'OUTPUT 16 / TRAPPED', index: 'CAGE CLOSING \u00b7 EXITS OPEN 01 / 01', color: '#FFEFEA', accent: RED.main, labelColor: RED.main, indexColor: RED.hot,
  });
  bandKeyword(ctx, t, {
    str: 'TRAPPED AH', start: T.trapped2, out: null, maxSize: 238, tracking: 8,
    label: 'OUTPUT 16 / TRAPPED AH', index: 'EXITS OPEN 00 / 01 \u00b7 NO RELEASE', color: '#FFF6F2', accent: RED.main, labelColor: RED.main, indexColor: RED.hot,
  });
  // "ah" (176.75): hot underline sweep under the band word
  if (t >= T.ah && t < T.ah + 0.85) {
    const q = clamp((t - T.ah) / 0.85);
    const w = displayWordWidth(ctx, 'TRAPPED AH', { family: FONT.display, weight: 500, size: fitSize(ctx, 'TRAPPED AH', { family: FONT.display, weight: 500, style: 'normal', tracking: 8 }, 1640, 238), tracking: 8 });
    ctx.save();
    line(ctx, 148, 979, 148 + w * (0.35 + 0.65 * q), 979, '#FFF6F2', 0.85 * (1 - q), 2.6);
    softGlow(ctx, 760, 870, 520, RED.main, 0.14 * (1 - q));
    ctx.restore();
  }
}

/* ================================================================== typography: cluster + lower ledger + caption + overline */
function clusterRow(ctx, label, value, y, color, a, valCol) {
  tag(ctx, label, 1774, y, { size: 9, color: RED.main, alpha: 0.82 * a, align: 'right', tracking: 2.4 });
  mono(ctx, value, 1774, y + 25, { size: 15.5, color: valCol || '#FFF6F2', alpha: 0.95 * a, align: 'right', weight: 500, tracking: 1.9 });
}
function drawCluster(ctx, t, S) {
  const X = 1774;
  const a = 1;
  ctx.save(); ctx.globalAlpha = a;
  softGlow(ctx, 1706, 390, 205, COL.ink, 0.84);
  softGlow(ctx, 1716, 390, 130, COL.ink, 0.68);
  let head, lab, val, valCol, rows;
  if (t < T.exe1) {
    head = 'EXECUTION MACHINE  //  12';
    lab = 'OTHER YOU';
    val = pad2(S.remain);
    valCol = S.remain > 0 ? COL.blueHot : RED.hot;
    const locked = LOCK_T.filter(x => t >= x).length;
    const mstate = t < T.give ? 'ARMING' : (locked < 12 ? 'LOCKING' : 'EXECUTOR');
    rows = [['TARGETS', locked >= 12 ? '12 / 12  LOCKED' : `${pad2(locked)} / 12`], ['MACHINE', mstate], ['ME', 'OPERATOR'], ['YOU', 'ABSENT']];
  } else if (t < T.thenCan + 0.06) {
    head = 'EXECUTION MACHINE  //  12';
    lab = 'OTHER YOU';
    val = pad2(S.remain);
    valCol = S.remain > 0 ? COL.hot : '#FFF6F2';
    rows = [['TARGETS', '12 / 12  LOCKED'], ['MACHINE', S.remain > 0 ? 'EXECUTING' : 'CLEARED'], ['ME', 'OPERATOR'], ['YOU', 'ABSENT']];
  } else if (t < T.haveBack) {
    head = 'SURVIVOR  //  ONLY';
    lab = 'ONLY YOU';
    val = '01 / 01';
    valCol = COL.blueHot;
    rows = [['OTHER YOU', '00 / 12'], ['MACHINE', t >= T.exe2 ? 'SEALED' : 'LOCKED'], ['ME', 'OPERATOR'], ['YOU', 'ONLY']];
  } else if (t < T.runThe) {
    head = 'RETURN  //  YOU \u2192 ME';
    lab = 'TETHER';
    val = t < T.back ? 'INBOUND' : 'CLOSED';
    valCol = t < T.back ? COL.blueHot : '#EAF3FF';
    rows = [['YOU', t < T.back ? 'INBOUND' : 'DELIVERED'], ['ME', t < T.back ? 'WAITING' : 'RECEIVED'], ['ONLY YOU', '01 / 01'], ['MACHINE', 'HOLDING']];
  } else if (t < T.exe3) {
    head = 'ENGINE  //  ME';
    lab = 'CHARGE';
    val = pad3(S.charge * 100) + '%';
    valCol = S.charge > 0.95 ? '#FFF6F2' : RED.hot;
    rows = [['OPERATOR', 'ME'], ['BLADES', '12 / 12'], ['YOU', 'INSIDE ME'], ['TARGET', 'FLOOR 00']];
  } else if (t < T.though) {
    head = 'STRIKE  //  01';
    lab = 'EXECUTION';
    val = 'FIRED';
    valCol = '#FFF6F2';
    rows = [['SHOCKWAVE', 'EXPANDING'], ['OPERATOR', 'ME'], ['TARGET', 'CLEARED'], ['ME + YOU', 'TOGETHER']];
  } else {
    const sealed = t >= 176.9;
    head = sealed ? 'CAGE  //  SEALED' : 'CAGE  //  CLOSING';
    lab = 'EXITS OPEN';
    val = sealed ? '00 / 01' : '01 / 01';
    valCol = sealed ? '#FFF6F2' : RED.hot;
    rows = [['CAGE', sealed ? 'SEALED' : 'CLOSING'], ['CAPTIVE', 'ME + YOU'], ['TRAPPED', sealed ? '100%' : pad3(cagePct(t)) + '%'], ['RELEASE', sealed ? 'DENIED' : 'BLOCKED']];
  }
  tag(ctx, head, X, 294, { size: 9.5, color: RED.main, alpha: 0.9, align: 'right', tracking: 2.3 });
  line(ctx, 1638, 305, X, 305, RED.dim, 0.56, 1);
  tag(ctx, lab, X, 330, { size: 9.5, color: lab === 'OTHER YOU' || lab === 'ONLY YOU' ? COL.blue : RED.main, alpha: 0.9, align: 'right', tracking: 2.6 });
  softGlow(ctx, 1718, 372, 84 + 30 * (S.hitStrike + S.hit3 + S.hitAh), RED.main, 0.10 + 0.22 * (S.hitStrike + S.hit3 + S.hitAh));
  // big value — wide mono for "12", Bodoni-ish for text values
  if (/^[0-9/ ]+$/.test(val)) {
    mono(ctx, val, X, 380, { size: 46, color: valCol, alpha: 0.97, align: 'right', weight: 500, tracking: 2.0 });
  } else {
    mono(ctx, val, X, 376, { size: 30, color: valCol, alpha: 0.97, align: 'right', weight: 500, tracking: 2.6 });
  }
  line(ctx, 1638, 398, X, 398, RED.dim, 0.44, 1);
  rows.forEach((r, i) => clusterRow(ctx, r[0], r[1], 422 + i * 46, r[2] || '#FFF6F2', 1, r[2]));
  ctx.restore();
}

function drawLower(ctx, t, S) {
  const x0 = 150, x1 = 790;
  const age1 = t - T.exe1;
  // ledger by phase
  let lab, val, valCol, fracV;
  if (t < T.thenCan) {
    lab = 'OTHER YOU  /  SUBSTITUTES'; val = `${pad2(S.remain)} / 12`; valCol = S.remain > 0 ? COL.blueHot : RED.hot; fracV = S.remain / 12;
  } else if (t < T.haveBack) {
    lab = 'ONLY YOU  /  SURVIVOR'; val = '01 / 01'; valCol = COL.blueHot; fracV = 1;
  } else if (t < T.runThe) {
    lab = 'TETHER  /  YOU \u2192 ME'; val = t < T.back ? 'INBOUND' : 'CLOSED'; valCol = COL.blueHot; fracV = clamp((t - T.haveBack) / 1.5);
  } else if (t < T.exe3) {
    lab = 'CHARGE  /  ENGINE: ME'; val = pad3(S.charge * 100) + '%'; valCol = RED.hot; fracV = S.charge;
  } else if (t < T.though) {
    lab = 'STRIKE  /  SHOCKWAVE'; val = 'EXPANDING'; valCol = '#FFF6F2'; fracV = clamp((t - T.exe3) / 1.1);
  } else {
    const sealed = t >= 176.9;
    lab = sealed ? 'CAGE  /  SEALED' : 'CAGE  /  CLOSING'; val = sealed ? '100%' : pad3(cagePct(t)) + '%'; valCol = sealed ? '#FFF6F2' : RED.hot; fracV = clamp((S.trap * 0.45 + S.tight * 0.55), 0, 1);
  }
  line(ctx, x0, 512, x1, 512, RED.dim, 0.5, 1);
  dot(ctx, x0, 535, 2.4, RED.main, 0.92);
  mono(ctx, lab, x0 + 12, 539, { size: 10, color: RED.main, alpha: 0.92, tracking: 2.3, weight: 500 });
  mono(ctx, val, x1, 539, { size: 12.5, color: valCol, alpha: 0.95, align: 'right', weight: 500, tracking: 1.8 });

  if (t < T.exe1 + 0.02) {
    // 12-pip substitute ledger: blue alive → red struck
    const gap = 6, sw = (x1 - x0 - gap * 11) / 12;
    for (let j = 0; j < 12; j++) {
      const px = x0 + j * (sw + gap);
      const dead = t >= STRIKE_T[j];
      const hit = t >= STRIKE_T[j] ? Math.exp(-(t - STRIKE_T[j]) / 0.14) : 0;
      const lockP = clamp((t - LOCK_T[j]) / 0.25);
      ctx.save();
      if (dead) {
        ctx.fillStyle = rgba(mixHex('#8A3A31', '#FFF4F0', 0.7 * hit), 0.92); ctx.fillRect(px, 554, sw, 5);
        ctx.fillStyle = rgba('#FFF6F2', 0.6 * hit + 0.2); ctx.fillRect(px, 554, sw, 1.5);
      } else {
        ctx.fillStyle = rgba(mixHex('#3F6FA8', '#C9DDFF', 0.3 + 0.5 * lockP + 0.2 * Math.sin(t * 5 + j * 0.7)), 0.46 + 0.46 * lockP);
        ctx.fillRect(px, 554, sw, 5);
        if (lockP > 0.05) { ctx.fillStyle = rgba(RED.hot, 0.9 * lockP); ctx.fillRect(px, 550, sw, 1.6); }
      }
      ctx.restore();
      mono(ctx, pad2(j + 1), px, 574, { size: 8, color: dead ? '#FFC0B4' : (lockP > 0.4 ? COL.blueHot : '#7E93B5'), alpha: dead ? 0.88 : 0.74, tracking: 1.0, weight: dead ? 600 : 500 });
      if (dead) {
        // red cross over the struck slot: the 12-slot ledger reads blue → red ×
        line(ctx, px, 556.5, px + sw, 556.5, '#FFF6F2', 0.45 + 0.45 * hit, 1.4);
        mono(ctx, '\u00d7', px + sw * 0.5, 551, { size: 11, color: '#FFF6F2', alpha: 0.72 + 0.25 * hit, align: 'center', weight: 600 });
      }
    }
  } else if (t < T.haveBack + 0.02) {
    // survivors: 1 blue pip + 11 red dots; only-you highlight
    const gap = 6, sw = (x1 - x0 - gap * 11) / 12;
    for (let j = 0; j < 12; j++) {
      const px = x0 + j * (sw + gap);
      ctx.save();
      ctx.fillStyle = rgba(j === 0 ? COL.blueHot : '#6C2A24', j === 0 ? 0.95 : 0.7); ctx.fillRect(px, 554, sw, 5);
      if (j === 0) { softGlow(ctx, px + sw / 2, 556, 22, COL.blue, 0.5); }
      ctx.restore();
    }
    mono(ctx, 'ONLY YOU', x0, 574, { size: 8, color: COL.blueHot, alpha: 0.9, tracking: 1.2 });
  } else {
    // progress bar (tether / charge / shockwave / cage)
    const c = fracV;
    ctx.save();
    ctx.fillStyle = rgba('#5C2A24', 0.6); ctx.fillRect(x0, 554, x1 - x0, 5);
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    if (t >= T.haveBack && t < T.runThe) { g.addColorStop(0, COL.blueMid); g.addColorStop(1, COL.blueHot); }
    else { g.addColorStop(0, RED.mid); g.addColorStop(0.7, RED.main); g.addColorStop(1, '#FFF1EC'); }
    ctx.fillStyle = g; ctx.fillRect(x0, 554, (x1 - x0) * clamp(c), 5);
    ctx.restore();
    softGlow(ctx, x0 + (x1 - x0) * clamp(c), 556, 22, t >= T.haveBack && t < T.runThe ? COL.blueHot : RED.hot, 0.42);
    // ticks
    for (let j = 1; j < 10; j++) line(ctx, x0 + (x1 - x0) * j / 10, 562, x0 + (x1 - x0) * j / 10, 566, RED.dim, 0.5, 1);
  }

  // 3 mini readouts
  const yR = 604;
  let v1, v2, v3;
  if (t < T.exe1) { v1 = t < T.give ? 'ARMING' : 'LOCKED'; v2 = 'OPERATOR'; v3 = 'ABSENT'; }
  else if (t < T.thenCan) { v1 = S.remain > 0 ? 'FIRING' : 'CLEARED'; v2 = 'OPERATOR'; v3 = 'ABSENT'; }
  else if (t < T.haveBack) { v1 = t >= T.exe2 ? 'SEALED' : 'LOCKED'; v2 = 'OPERATOR'; v3 = 'ONLY'; }
  else if (t < T.runThe) { v1 = 'HOLDING'; v2 = t < T.back ? 'WAITING' : 'RECEIVED'; v3 = t < T.back ? 'INBOUND' : 'HOME'; }
  else if (t < T.exe3) { v1 = 'RUNNING'; v2 = 'OPERATOR'; v3 = 'INSIDE ME'; }
  else if (t < T.though) { v1 = 'FIRED'; v2 = 'OPERATOR'; v3 = 'TOGETHER'; }
  else { v1 = t >= 176.9 ? 'SEALED' : 'CLOSING'; v2 = 'CAPTIVE'; v3 = 'CAPTIVE'; }
  const rItems = [['MACHINE', v1], ['ME', v2], ['YOU', v3]];
  rItems.forEach((r, i) => {
    const x = x0 + i * 232;
    mono(ctx, r[0], x, yR, { size: 8.5, color: RED.main, alpha: 0.82, tracking: 2.2, weight: 500 });
    mono(ctx, r[1], x + 62, yR, { size: 10.5, color: '#FFF6F2', alpha: 0.94, tracking: 1.7, weight: 500 });
  });
  // narrative rail: OTHER YOU · EXECUTION · ONLY YOU · YOU BACK · RUN · TRAPPED
  const stages = ['OTHER YOU', 'EXECUTION', 'ONLY YOU', 'YOU BACK', 'RUN', 'TRAPPED'];
  const act = t < T.exe1 ? 0 : t < T.thenCan ? 1 : t < T.haveBack ? 2 : t < T.runThe ? 3 : t < T.exe3 ? 4 : 5;
  const gapR = 8, sw2 = (x1 - x0 - gapR * 5) / 6;
  for (let i = 0; i < 6; i++) {
    const px = x0 + i * (sw2 + gapR);
    const on = i === act, past = i < act;
    line(ctx, px, 639, px + sw2, 639, on ? '#FFE9E3' : (past ? RED.main : '#5C2A24'), on ? 1 : (past ? 0.6 : 0.42), on ? 2.0 : 1.2);
    if (on) { softGlow(ctx, px + sw2 / 2, 639, 30, RED.main, 0.34); }
    mono(ctx, stages[i], px, 656, { size: 8, color: on ? '#FFF6F2' : (past ? '#FFB4A6' : '#8A6661'), alpha: on ? 1 : (past ? 0.72 : 0.5), tracking: 1.5, weight: on ? 500 : 400 });
  }
}

function drawStageCaption(ctx, t, S) {
  let str, col;
  if (t < T.exe1) { str = `OTHER YOU  \u00d7 12   \u2014   SUBSTITUTES  /  PENDING EXECUTION`; col = COL.blueHot; }
  else if (t < T.thenCan) { str = `EXECUTING SUBSTITUTES   \u2014   ${pad2(S.remain)} REMAIN`; col = '#FFF3EE'; }
  else if (t < T.exe2) { str = (t < T.only ? `ONLY YOU  01 / 01   \u2014   SURVIVOR  \u00b7  11 OTHER YOU DOWN` : `ONLY YOU  01 / 01   \u2014   SURVIVOR  \u00b7  LOCKING ON`); col = COL.blueHot; }
  else if (t < T.haveBack) { str = `ONLY YOU  01 / 01   \u2014   SEALED`; col = '#FFF3EE'; }
  else if (t < T.runThe) { str = `YOU  \u2192  ME   \u2014   RETURN  /  YOU BACK`; col = '#EAF3FF'; }
  else if (t < T.exe3) { str = `EXECUTION ENGINE   \u2014   OPERATOR: ME`; col = '#FFF3EE'; }
  else if (t < T.though) { str = `STRIKE RELEASED   \u2014   ME RUNS THE EXECUTION`; col = '#FFF3EE'; }
  else { str = (t < 176.9 ? `CAGE CLOSING   \u2014   ME + YOU   /   EXITS OPEN 01 / 01` : `CAGE SEALED   \u2014   ME + YOU   /   EXITS OPEN 00 / 01`); col = '#FFF3EE'; }
  // narrative caption sits under the overline in the left column (never over the arena)
  dot(ctx, 150, 237, 2.6, col, 0.95);
  mono(ctx, str, 162, 242, { size: 12.5, color: col, alpha: 0.97, tracking: 2.3, weight: 600 });
}

function overlineState(t) {
  if (t < T.give) return ['16.0', 'ONLY EXECUTION \u2014 THE SUBSTITUTES', 'OTHER YOU  12'];
  if (t < T.exe1) return ['16.0', 'IF I CAN GIVE THEM ALL THE \u2014 TARGETS LOCKED', 'OTHER YOU 12 / 12'];
  if (t < T.thenCan) return ['16.0', 'EXECUTION \u2014 THE TWELVE SUBSTITUTES', 'FIRING 12 / 12'];
  if (t < T.haveBack) return ['16.0', 'THEN I CAN BE YOUR ONLY', 'ONLY YOU  01 / 01'];
  if (t < T.runThe) return ['16.0', 'IF I CAN HAVE YOU BACK \u2014 RETURN', 'YOU \u2192 ME'];
  if (t < T.exe3) return ['16.0', 'I WILL RUN THE \u2014 ENGINE: ME', 'CHARGE 100%'];
  if (t < T.though) return ['16.0', 'EXECUTION \u2014 THE MACHINE FIRES', 'STRIKE 01 / 01'];
  { const sealed = t >= 176.9; return ['16.0', sealed ? 'THOUGH WE ARE TRAPPED \u2014 CAGE SEALED' : 'THOUGH WE ARE TRAPPED \u2014 CAGE CLOSING', sealed ? 'EXITS OPEN 00 / 01' : 'EXITS OPEN 01 / 01']; }
}

/* ================================================================== 3D-anchored tags: ME / YOU + hit stamps */
function drawAnchors(ctx, cam, t, S) {
  const openA = smooth(clamp((t - 162.98) / 0.45));
  // ME tag: below the green core while ME is alone (163–166.3); once YOU sits at the centre it
  // moves to the LEFT of the orb (so it never covers YOU), YOU's tag moves to the RIGHT.
  if (t < 172.15 && openA > 0.01) {
    const al = openA * (1 - smooth(clamp((t - 171.85) / 0.3)));
    const cy = ME_Y + 0.34 * smooth(clamp((t - T.runThe) / 0.8)) - 0.26 * smooth(clamp((t - 173.4) / 0.8));
    if (t < T.thenCan + 0.15) {
      const tp = cam.project([0, cy - 1.18, 0]);
      if (tp && al > 0.01) {
        line(ctx, tp[0], tp[1] - 6, tp[0], tp[1] - 34, '#DFFFEC', 0.42 * al, 1);
        dot(ctx, tp[0], tp[1] - 34, 2.0, '#DFFFEC', 0.85 * al);
        tag(ctx, 'ME', tp[0], tp[1] + 8, { size: 12.5, color: '#E6FFF0', alpha: 0.96 * al, tracking: 3.0, bed: 1.0 });
        if (t > T.give - 0.1) tag(ctx, 'OPERATOR', tp[0], tp[1] + 26, { size: 8, color: COL.green, alpha: 0.78 * al, tracking: 2.6, bed: 0.7 });
      }
    } else {
      const tp = cam.project([1.16, cy + 0.62, 0]);
      const orb = cam.project([0.60, cy + 0.34, 0]);
      if (tp && orb && al > 0.01) {
        line(ctx, tp[0] + 6, tp[1] + 4, orb[0], orb[1], '#DFFFEC', 0.4 * al, 1);
        dot(ctx, orb[0], orb[1], 2.0, '#DFFFEC', 0.85 * al);
        tag(ctx, 'ME', tp[0], tp[1], { size: 12.5, color: '#E6FFF0', alpha: 0.96 * al, tracking: 3.0, bed: 1.0, align: 'right' });
        if (t < T.haveBack) tag(ctx, 'OPERATOR', tp[0], tp[1] + 17, { size: 8, color: COL.green, alpha: 0.78 * al, tracking: 2.6, bed: 0.7, align: 'right' });
      }
    }
  }
  // YOU tag: above the descending / landing cube, then to the RIGHT of the cube on the dais
  if (t >= T.thenCan + 0.3 && t < T.haveBack + 0.12) {
    const y = t < 167.25 ? lerp(4.8, YOU_Y, easeOutCubic(clamp((t - T.thenCan) / 0.95))) : YOU_Y;
    const al = smooth(clamp((t - T.thenCan - 0.3) / 0.35)) * (1 - smooth(clamp((t - T.haveBack) / 0.32)));
    if (al > 0.01) {
      if (t < 167.35) {
        const up = cam.project([0, y + 1.02, 0]);
        if (up) {
          line(ctx, up[0], up[1] + 5, up[0], up[1] + 34, COL.blueHot, 0.42 * al, 1);
          dot(ctx, up[0], up[1] + 34, 2.0, COL.blueHot, 0.85 * al);
          tag(ctx, 'YOU', up[0], up[1], { size: 12.5, color: '#EAF3FF', alpha: 0.96 * al, tracking: 3.0, bed: 1.0 });
        }
      } else {
        const tp = cam.project([-1.12, YOU_Y - 0.02, 0]);
        const cb = cam.project([-0.62, YOU_Y + 0.12, 0]);
        if (tp && cb) {
          line(ctx, tp[0] - 6, tp[1] + 2, cb[0], cb[1], COL.blueHot, 0.42 * al, 1);
          dot(ctx, cb[0], cb[1], 2.0, COL.blueHot, 0.85 * al);
          tag(ctx, 'YOU', tp[0], tp[1], { size: 12.5, color: '#EAF3FF', alpha: 0.96 * al, tracking: 3.0, bed: 1.0, align: 'left' });
        }
      }
    }
  }
  // hit stamps (drawn on TOP of blades & glow): "YOU-0n ×" + "DOWN" jump once and fade (0.47 s)
  for (let j = 0; j < 12; j++) {
    const age = t - STRIKE_T[j];
    if (age < 0 || age >= 0.40) continue;
    const a = CLONE_A(j);
    const x = Math.cos(a) * CL_R, z = Math.sin(a) * CL_R;
    const ma = 1 - smooth(clamp((age - 0.20) / 0.20));
    // 3 vertical lanes (by strike index) so stamps of near neighbours never pile up on each other
    const lane = STRIKE_IDX[j] % 3;
    const jy = CL_Y + 0.92 + 0.72 * smooth(clamp(age / 0.13)) + lane * 0.42;
    const mp = cam.project([x, jy, z]);
    if (mp) {
      softGlow(ctx, mp[0], mp[1] + 3, 62, RED.main, 0.36 * ma);
      tag(ctx, `YOU-${pad2(j + 1)}  \u00d7`, mp[0], mp[1], { size: 13.5, color: '#FFF6F2', alpha: Math.min(1, ma * 1.2), tracking: 2.2, bed: 1.0 });
      const da = 1 - smooth(clamp(age / 0.24));
      if (da > 0.02) tag(ctx, 'DOWN', mp[0], mp[1] + 16, { size: 8.5, color: RED.hot, alpha: 0.92 * da, tracking: 2.6, bed: 0.7 });
    }
  }
}

/* ================================================================== MAIN */
export function drawOnlyExec(ctx, t) {
  const tt = clamp(t, T0, T1 - 0.0006);
  ctx.save();
  const S = stateAt(tt);
  const cam = camAt(tt, S);
  const openA = smooth(clamp((tt - T0 - 0.04) / 0.40));

  // atmosphere
  let danger = 0.60 + 0.10 * S.run + 0.20 * S.trap + 0.10 * S.tight + 0.16 * S.hit3 + 0.10 * S.hit2 + 0.06 * S.hitStrike + 0.10 * S.hitAh;
  base(ctx, tt, { grid: 0.36, danger: clamp(danger, 0.5, 1.12) });

  // ---------------- 3D scene (fades in from the seal burst at T0)
  ctx.save(); ctx.globalAlpha = openA;
  drawSky(ctx, cam, tt, S);
  drawPillars(ctx, cam, tt, S);
  drawFloor(ctx, cam, tt, S);
  drawCrownRing(ctx, cam, tt, S);
  drawClones(ctx, cam, tt, S);
  // blades split by real depth around ME (and YOU): farther ones first (covered by the cores),
  // nearer ones after the cores (they pass in front of the orb) — no blade is ever skipped
  drawBlades(ctx, cam, tt, S, 'back');
  drawME(ctx, cam, tt, S);
  drawOnlyYou(ctx, cam, tt, S);
  drawGhosts(ctx, cam, tt, S);
  drawBlades(ctx, cam, tt, S, 'front');
  drawGiantBlade(ctx, cam, tt, S);
  drawCage(ctx, cam, tt, S);
  drawFX(ctx, cam, tt, S);
  drawAnchors(ctx, cam, tt, S);
  ctx.restore();

  // opening red-seal burst (on top of the scene, below typography)
  drawOpening(ctx, tt);

  // whole-frame heat on the biggest hits (small, never a strobe/white-out)
  if (S.hitStrike > 0.02) { ctx.save(); ctx.fillStyle = rgba(RED.main, 0.035 * S.hitStrike); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (S.hit2 > 0.02) { ctx.save(); ctx.fillStyle = rgba(RED.main, 0.05 * S.hit2); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (S.hit3 > 0.02) { ctx.save(); ctx.fillStyle = rgba('#FFE4DD', 0.032 * S.hit3); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (S.hitBack > 0.02) { ctx.save(); ctx.fillStyle = rgba('#CFE4FF', 0.04 * S.hitBack); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (S.hitAh > 0.02) { ctx.save(); ctx.fillStyle = rgba(RED.main, 0.05 * S.hitAh); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  {
    const end = smooth(clamp((tt - 177.08) / 0.38));
    if (end > 0.002) { ctx.save(); ctx.fillStyle = rgba('#FF6F5E', 0.04 * end); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  }

  // ---------------- scrims
  drawScrims(ctx, tt, S);

  // ---------------- typography
  drawStageCaption(ctx, tt, S);
  drawCluster(ctx, tt, S);
  drawLower(ctx, tt, S);
  drawLyrics(ctx, tt);
  drawExeLyrics(ctx, tt);
  drawBands(ctx, tt);

  const [code, label, right] = overlineState(tt);
  const ac = tt >= T.haveBack && tt < T.runThe ? COL.blue : RED.main;
  overline(ctx, code, label, 1, ac, right);

  ctx.restore();
}

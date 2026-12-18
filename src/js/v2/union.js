// v2 ACT 04 — UNION (51.58–60.00 s, film end)
// "Oh we can travel / To A.D. to B.C. / And we can unite / So deeply so deeply / If I"
// Time-ring corridor → A.D. ↔ B.C. era flip → ME sphere + YOU cube orbit & merge
// → dive into the core → armed final tableau: glowing orb + Saturn ring + stopped prompt + "If I".
import {
  COL, TAU, PI, clamp, lerp, smooth, rgba, hash1,
  easeOutCubic, easeInCubic, easeInOutCubic,
  line, dot, mono, FONT, measureText, setFont, setTracking, displayWord,
} from '../lib.js';
import {
  orbitCam, makeCamera, shakeCam, V3, rotX, rotY, rotZ,
  line3, poly3, glowPoly3, glow3, mesh3, sphere3, ring3,
  grid3, ribbon3, dust3, burst3, label3,
} from './engine3d.js';
import { base, overline, drawLyric, lyricBacking, softGlow } from '../after/common.js';
import { pulseAt, energyAt } from '../after/cues.js';
import { CUE as T, ACCENTS_SORTED as OLD_ACCENTS } from '../timeline.js';
import { neuralField, attentionArcs } from './neural.js';
import { drawDizzyTail } from './current.js';

const T0 = 51.58;
const T_AD = T.ad.t;          // 53.89
const T_ADTO = T.adTo;        // 54.49  "to"
const T_BC = T.bc.t;          // 54.77
const T_UNITE = T.unite.t;    // 55.26
const T_UW = T.uniteWord.t;   // 56.64
const T_DEEP = T.deeply1.t;   // 57.21
const T_DEEP2 = T.d2Deeply;   // 58.46
const T_FINAL = T.final;      // 58.98
const T_IF = T.ifICan.t;      // 59.39
const T_I = T.ifI;            // 59.86
const ZERO_T = 54.70;         // era flip
const KICKS = OLD_ACCENTS.filter(a => a.k === 'kick' && a.t >= 51.4 && a.t <= 60.2).map(a => a.t);

/* ------------------------------------------------------------------ local helpers */
function hexRgb(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mixHex(a, b, u) {
  u = clamp(u);
  const A = hexRgb(a), B = hexRgb(b);
  const r = Math.round(A[0] + (B[0] - A[0]) * u), g = Math.round(A[1] + (B[1] - A[1]) * u), bl = Math.round(A[2] + (B[2] - A[2]) * u);
  return '#' + [r, g, bl].map(v => v.toString(16).padStart(2, '0')).join('');
}
function kickBoost(t, decay = 0.085) { return clamp(pulseAt(t, decay, ['kick'], 0.9)); }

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

// deep starfield (v3 background richness; never competes with the hero)
function starfieldU(ctx, cam, t, alpha, seed = 1, n = 64) {
  if (alpha <= 0.01) return;
  dust3(ctx, cam, t, { n, spread: [28, 15, 18], center: [0, 0.5, -6], color: mixHex(COL.blue, COL.green, 0.35), alpha: 0.52 * alpha, size: 1.1, drift: 0.12, seed });
  dust3(ctx, cam, t, { n: 24, spread: [20, 12, 14], center: [0, 0.5, -5], color: COL.amberHot, alpha: 0.34 * alpha, size: 1.25, drift: 0.2, seed: seed + 7.3 });
}

// lit 3D orb (reads as a solid glowing sphere, not a flat glow)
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

function wireCube(ctx, cam, c, half, rx, ry, rz, o = {}) {
  const { color = COL.blue, alpha = 0.9, width = 1.5, fogMin = 0.2 } = o;
  const V = [];
  for (let i = 0; i < 8; i++) {
    let p = [(i & 1 ? 1 : -1) * half, (i & 2 ? 1 : -1) * half, (i & 4 ? 1 : -1) * half];
    p = rotZ(rotY(rotX(p, rx), ry), rz);
    V.push([c[0] + p[0], c[1] + p[1], c[2] + p[2]]);
  }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const [a, b] of E) line3(ctx, cam, V[a], V[b], { color, alpha, width, fogMin });
}

// ===== v6 — "time gate corridor": a regular, coaxial, centred hall of equal gates =====
// Same camera perspective / centre / outer scale as the v6 dizzy funnel (so the handoff is a
// morph, not a cut). Speed integral: gentle travel → 52.85 "travel" boost → 53.55 plunge →
// time-dilation → 54.70 zero gate → decelerate into B.C. / arena.
const COR_DT = 0.01;
const COR_D = (() => {
  const a = [0]; let d = 0;
  for (let i = 1; i <= 380; i++) {
    const u = i * COR_DT; let v;
    if (u < 1.22) v = 4.6 + 1.4 * u;
    else if (u < 1.30) v = lerp(4.6 + 1.4 * 1.22, 13.5, (u - 1.22) / 0.08);
    else if (u < 1.97) v = 13.5 + 2.6 * (u - 1.30);
    else if (u < 2.05) v = lerp(13.5 + 2.6 * 0.67, 28.0, (u - 1.97) / 0.08);
    else if (u < 2.98) v = 28.0 + 1.0 * (u - 2.05);
    else if (u < 3.12) v = lerp(28.0 + 1.0 * 0.93, 11.5, (u - 2.98) / 0.14);
    else if (u < 3.22) v = lerp(11.5, 31.0, (u - 3.12) / 0.10);
    else if (u < 3.52) v = lerp(31.0, 15.5, (u - 3.22) / 0.30);
    else v = lerp(15.5, 4.0, clamp((u - 3.52) / 0.18));
    d += v * COR_DT; a.push(d);
  }
  return a;
})();
function corDist(u) {
  const x = clamp(u, 0, 3.79) / COR_DT; const i = Math.floor(x), fr = x - i;
  return COR_D[i] * (1 - fr) + COR_D[Math.min(i + 1, COR_D.length - 1)] * fr;
}
function corTimeAtD(Dt) {
  if (Dt <= 0) return 0;
  const n = COR_D.length - 1;
  if (Dt >= COR_D[n]) return n * COR_DT;
  let lo = 0, hi = n;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (COR_D[mid] <= Dt) lo = mid; else hi = mid; }
  const fr = (Dt - COR_D[lo]) / Math.max(1e-6, COR_D[hi] - COR_D[lo]);
  return (lo + fr) * COR_DT;
}
// corridor constants — matched to the v6 dizzy funnel at the handoff (51.58):
// camera [0,1.33,8], f=1065, centre (1040,502); the first gate is the same ellipse as the dizzy
// rim (Rx 621, VS 0.69). Over 51.58→51.98 the hall smoothly "stands up" to near-circular gates
// (VS 0.94) and tightens its radius ×1 → ×0.75 so the round rings stay inside the frame.
const COR = {
  SP: 3.2, N: 8, LEN: 25.6, R0: 4.2, VS: 0.94,
  ZTOP: 1.4, PH0: 0.6, ZEV: -4.8,      // z = ZTOP − ph; label-band crossing at z≈−4.8
  cx: 1040, cy: 502,
};
function corBase(t) {
  const eraAD = t < ZERO_T;
  const w = eraAD ? clamp((t - 51.90) / (ZERO_T - 51.90)) : clamp((t - ZERO_T) / (T_UNITE - ZERO_T));
  return { eraAD, year: eraAD ? Math.round(lerp(2026, 1, Math.pow(w, 1.7))) : Math.round(lerp(1, 3691, Math.pow(w, 0.6))) };
}
function corY(eraAD, year) { return (eraAD ? 'A.D. ' : 'B.C. ') + String(year).padStart(4, '0'); }
// fixed year plate per gate: the year when that gate crosses the label depth (z≈−4.8)
const COR_EV = (() => {
  const out = [];
  for (let k = 0; k < COR.N; k++) {
    out[k] = [];
    for (let m = 0; m < 5; m++) {
      const De = k * COR.SP - 5.6 + m * COR.LEN;
      const b = corBase(T0 + corTimeAtD(Math.max(0, De)));
      out[k][m] = { ad: b.eraAD, y: De < 0 ? 2026 : b.year };
    }
  }
  return out;
})();

/* ================================================================== A. TIME GATE CORRIDOR */
function sceneTunnel(ctx, t, A, rd) {
  const u = t - T0;
  const D = corDist(u);
  const diveK = smooth(clamp((t - 53.50) / 0.22));
  const exitK = smooth(clamp((t - 54.92) / 0.22));
  // 51.58→51.98: elliptical section (VS 0.69, identical to the dizzy rim at 51.58) stands up into
  // a near-circular hall (VS 0.94); the radius tightens 1 → 0.75 so the circles keep a comfortable
  // margin from the top caption / bottom HUD. After 51.98 the hall stays round for the rest.
  const standK = smooth(clamp((t - 51.58) / 0.40));
  const ringK = lerp(1, 0.75, standK);
  const hallVS = lerp(0.69, COR.VS, standK);
  // Year-plate band: after the handoff the near edge eases 9.8 → 8.8 so the last A.D. plate
  // (A.D. 0161) stays readable through 54.65–54.68; early on the narrower band keeps the
  // duplicate "A.D. 2026" plates out of the crossfade.
  const labLo = 8.8 + 1.0 * (1 - smooth(clamp((t - 51.95) / 0.35)));
  const camY = 1.33 + 0.06 * diveK - 0.13 * exitK;
  const camZ = 8.00 - 1.05 * diveK + 0.75 * exitK;
  const F = 1065 + 35 * diveK - 20 * exitK;
  const cx = COR.cx + 70 * exitK, cy = COR.cy - 32 * exitK;     // lands on the arena axis (1110,470)
  const eraAD = t < ZERO_T;
  const bcMix = smooth(clamp((t - (ZERO_T - 0.06)) / 0.14));
  const zeroFlash = Math.exp(-Math.pow((t - ZERO_T) / 0.08, 2));
  const warmMix = 1 - smooth(clamp((t - 51.58) / 0.58));        // gold at the handoff → cools to blue
  const mir = 1 - 2 * smooth(clamp((t - (ZERO_T - 0.08)) / 0.22));
  const rollEnv = smooth(clamp((t - 51.58) / 0.5)) * (1 - smooth(clamp((t - 54.86) / 0.30)));
  const roll = rollEnv * 0.10 * Math.sin((t < ZERO_T ? u : (t - ZERO_T)) * 1.9 + 0.3) * (t < ZERO_T ? 1 : -1);

  const mainPre = mixHex(COL.blue, COL.amberHot, warmMix);
  const accPre = mixHex(COL.blueHot, COL.amber, warmMix);
  const mainCol = mixHex(mainPre, COL.green, bcMix);
  const accCol = mixHex(accPre, COL.amberHot, bcMix);
  const tickCol = mixHex(mixHex(COL.blueHot, COL.white, 0.25 + 0.35 * warmMix), COL.greenHot, bcMix);
  const ccol = mixHex(COL.blueHot, COL.greenHot, bcMix);
  const cedge = mixHex(COL.blue, COL.green, bcMix);

  const cam = makeCamera({ pos: [0, camY, camZ], target: [0, 0, 0], f: F, cx, cy, roll, near: 0.5, far: 90 });
  const Rlen = Math.hypot(camY, camZ);
  const ryK = hallVS * (camZ / Rlen);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const rot = (x, y) => { const dx = x - cx, dy = y - cy; return [cx + dx * cr - dy * sr, cy + dx * sr + dy * cr]; };
  const rot2 = (dx, dy) => [dx * cr - dy * sr, dx * sr + dy * cr];

  // ---- background: deep stars only ----
  starfieldU(ctx, cam, t, 0.78 * A, 41.3, 58);

  // ---- far core light at the vanishing point (blue-white → warm after the gate) ----
  const coreP = cam.project([0, 0, -9.9]) || [cx, cy - 90];
  const coreWX = coreP[0], coreWY = coreP[1];
  softGlow(ctx, coreWX, coreWY, 255, cedge, 0.22 * A * (1 - 0.45 * exitK));
  softGlow(ctx, coreWX, coreWY, 122, ccol, 0.34 * A * (1 - 0.45 * exitK));
  softGlow(ctx, coreWX, coreWY, 46, mixHex(COL.white, COL.amberHot, bcMix * 0.4), 0.42 * A * (1 - 0.45 * exitK));

  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  // ---- 2 parallel guide rails (clean track receding toward the vanishing point; never cross) ----
  for (const sx of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const z = lerp(0.2, -23.5, Math.pow(i / 24, 0.78));
      const p = cam.project([-sx * 0.95, -2.05, z]);
      if (p) pts.push(p);
    }
    if (pts.length < 2) continue;
    for (const [w, al] of [[5.5, 0.10], [1.6, 0.44]]) {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) { if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]); }
      ctx.strokeStyle = rgba(accCol, al * A * (1 - 0.6 * exitK)); ctx.lineWidth = w; ctx.stroke();
    }
  }

  // helpers for one gate in screen space (after projection + roll)
  const strokeRing = (px, py, rx, ry, col, alpha, width) => {
    const n = 120;
    const build = () => {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU;
        const q = rot(px + Math.cos(a) * rx, py - Math.sin(a) * ry);
        if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
      }
      ctx.closePath();
    };
    build(); ctx.strokeStyle = rgba(col, 0.13 * alpha); ctx.lineWidth = width * 4.6; ctx.stroke();
    build(); ctx.strokeStyle = rgba(mixHex(col, COL.white, 0.16 + 0.30 * zeroFlash), alpha); ctx.lineWidth = width; ctx.stroke();
  };

  // ---- gates: far → near; each = complete outer ring + inner ring + 64 uniform ticks ----
  const gates = [];
  for (let k = 0; k < COR.N; k++) {
    const ph = ((k * COR.SP + COR.PH0 - D) % COR.LEN + COR.LEN) % COR.LEN;
    const z = COR.ZTOP - ph;
    const pr = cam.project([0, 0, z]);
    if (!pr) continue;
    gates.push({ k, z, px: pr[0], py: pr[1], depth: pr[2], ph });
  }
  gates.sort((a, b) => b.depth - a.depth);
  for (const g of gates) {
    const { k, depth, px, py } = g;
    const nf = smooth(clamp((depth - 6.60) / 1.00));
    const ff = smooth(clamp((33.8 - depth) / 4.6));
    const al = A * nf * ff * (1 - 0.28 * exitK);
    if (al < 0.012) continue;
    const Rx = COR.R0 * ringK * F / depth;
    const Ry = Rx * ryK;
    const nearK = clamp((Rx - 160) / 460);
    const wMain = 1.5 + 1.4 * nearK;

    strokeRing(px, py, Rx, Ry, mainCol, al * 0.95, wMain);
    // inner ring
    strokeRing(px, py, Rx * 0.845, Ry * 0.845, accCol, al * 0.50, 1.05);

    // 64 uniform ticks between the inner and outer rings (every 8th major)
    const tickRot = 0.52 * t * mir + k * 0.3927;
    for (let j = 0; j < 64; j++) {
      const a = (j / 64) * TAU + tickRot;
      const major = j % 8 === 0;
      const r1 = major ? 0.905 : 0.940;
      const ca = Math.cos(a), sa = Math.sin(a);
      const p0 = rot(px + ca * Rx * 0.850, py - sa * Ry * 0.850);
      const p1 = rot(px + ca * Rx * r1, py - sa * Ry * r1);
      ctx.strokeStyle = rgba(tickCol, (major ? 0.78 : 0.40) * al);
      ctx.lineWidth = major ? 1.7 : 1.0;
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    }
    // bottom anchor dot
    {
      const p = rot(px, py + Ry * 1.012);
      ctx.fillStyle = rgba(accCol, 0.72 * al);
      ctx.beginPath(); ctx.arc(p[0], p[1], 2.4 + 0.6 * nearK, 0, TAU); ctx.fill();
    }

    // ---- year plate: 1–2 readable at a time, alternating upper-right (even k) / upper-left (odd k) ----
    // label band labLo→15.2 depth: its width stays below 2 × gate spacing (3.2) after the
    // handoff, so at most 2 plates are ever on screen (verified over every 30 fps frame).
    if (t > 51.62 && depth > labLo && depth < 15.2) {
      const la = smooth(clamp((depth - labLo) / 1.0)) * (1 - smooth(clamp((depth - 14.2) / 1.0))) * smooth(clamp((t - 51.62) / 0.42)) * (1 - 0.6 * exitK);
      if (la > 0.015) {
        const q = clamp(Math.round((D + 5.6 - k * COR.SP) / COR.LEN), 0, 4);
        const ev = COR_EV[k][q];
        if (ev && ev.ad === eraAD) {
          const side = (k % 2 === 0) ? 1 : -1;
          const a = side > 0 ? 0.95 : PI - 0.95;
          const sp = rot(px + Math.cos(a) * Rx * 1.035, py - Math.sin(a) * Ry * 1.035);
          const lcol = mixHex(eraAD ? COL.blueHot : COL.amberHot, COL.white, 0.28 + 0.5 * zeroFlash);
          ctx.fillStyle = rgba(lcol, 0.9 * la);
          ctx.beginPath(); ctx.arc(sp[0], sp[1], 2.6, 0, TAU); ctx.fill();
          ctx.strokeStyle = rgba(lcol, 0.55 * la); ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(sp[0], sp[1]); ctx.lineTo(sp[0] + side * 12, sp[1]); ctx.stroke();
          mono(ctx, corY(ev.ad, ev.y), sp[0] + side * 18, sp[1] + 5, { size: 15, color: lcol, alpha: 0.95 * la, weight: 500, tracking: 2.6, align: side > 0 ? 'left' : 'right' });
        }
      }
    }
  }

  // ---- ZERO GATE at 54.70: clean white/blue-white complete gate, local burst, seam, era flip ----
  {
    if (t > ZERO_T - 0.64 && t < ZERO_T + 0.02) {
      const qz = smooth(clamp((t - (ZERO_T - 0.64)) / 0.64));
      const zG = lerp(-13.8, 0.8, qz);
      const rise = smooth(clamp((t - (ZERO_T - 0.62)) / 0.42));
      const pr = cam.project([0, 0, zG]);
      if (pr && rise > 0.01) {
        const depth = pr[2];
        const Rx = COR.R0 * ringK * 0.92 * F / depth, Ry = Rx * ryK;
        strokeRing(pr[0], pr[1], Rx, Ry, COL.white, 0.95 * rise * A, 3.2);
        strokeRing(pr[0], pr[1], Rx * 0.86, Ry * 0.86, COL.blueHot, 0.72 * rise * A, 1.6);
        for (let j = 0; j < 72; j++) {
          const a = (j / 72) * TAU + 0.35 * t;
          const major = j % 9 === 0;
          const r1 = major ? 0.895 : 0.935;
          const p0 = rot(pr[0] + Math.cos(a) * Rx * 0.862, pr[1] - Math.sin(a) * Ry * 0.862);
          const p1 = rot(pr[0] + Math.cos(a) * Rx * r1, pr[1] - Math.sin(a) * Ry * r1);
          ctx.strokeStyle = rgba(major ? COL.white : COL.blueHot, (major ? 0.85 : 0.5) * rise * A);
          ctx.lineWidth = major ? 1.9 : 1.1;
          ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
        }
      }
    }
    if (t >= ZERO_T - 0.04 && t < ZERO_T + 0.42) {
      const q = clamp((t - ZERO_T) / 0.36);
      const fl = Math.pow(1 - q, 1.55);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(coreWX, coreWY, 4, coreWX, coreWY, 400);
      g.addColorStop(0, rgba('#FFFFFF', 0.74 * fl * A)); g.addColorStop(0.26, rgba(COL.blueHot, 0.52 * fl * A)); g.addColorStop(0.6, rgba(COL.blue, 0.22 * fl * A)); g.addColorStop(1, rgba(COL.blue, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(coreWX, coreWY, 400, 0, TAU); ctx.fill();
      const sh = 190 + 170 * easeOutCubic(q);
      ctx.strokeStyle = rgba(COL.white, 0.84 * fl * A); ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(coreWX, coreWY - sh); ctx.lineTo(coreWX, coreWY + sh); ctx.stroke();
      ctx.strokeStyle = rgba(COL.blueHot, 0.5 * fl * A); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(coreWX - sh * 0.8, coreWY); ctx.lineTo(coreWX + sh * 0.8, coreWY); ctx.stroke();
      ctx.restore();
      for (let k = 0; k < 3; k++) {
        const qq = clamp(q * 1.12 - k * 0.1);
        if (qq <= 0) continue;
        ctx.strokeStyle = rgba(k === 0 ? COL.white : (k === 1 ? COL.blueHot : mixHex(COL.greenHot, COL.amberHot, 0.35)), 0.72 * Math.pow(1 - qq, 1.3) * A);
        ctx.lineWidth = 3.0 - 1.2 * qq;
        ctx.beginPath(); ctx.arc(coreWX, coreWY, 46 + 300 * easeOutCubic(qq), 0, TAU); ctx.stroke();
      }
    }
    if (t >= ZERO_T && t < ZERO_T + 0.34) {
      const q = clamp((t - ZERO_T) / 0.30);
      const zG = 0.8 + 0.9 * smooth(q);
      const pr = cam.project([0, 0, zG]);
      const aG = 0.9 * (1 - smooth(clamp(q / 0.8))) * A;
      if (pr && aG > 0.02) {
        const Rx = COR.R0 * ringK * 0.92 * F / pr[2], Ry = Rx * ryK;
        strokeRing(pr[0], pr[1], Rx, Ry, COL.white, 0.9 * aG, 3.0);
        strokeRing(pr[0], pr[1], Rx * 0.86, Ry * 0.86, COL.greenHot, 0.6 * aG, 1.4);
      }
      // B.C. complete shock circle breathing out around the core
      const qq = clamp((t - ZERO_T) / 0.46);
      ctx.strokeStyle = rgba(COL.amberHot, 0.5 * (1 - qq) * A); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(coreWX, coreWY, 40 + 250 * easeOutCubic(qq), 0, TAU); ctx.stroke();
    }
  }

  ctx.restore();

  // ---- HUD data ----
  const b = corBase(t);
  rd.eraAD = b.eraAD; rd.year = b.year;
  rd.eraLabel = corY(b.eraAD, b.year);
  rd.gate = Math.floor(D / COR.SP) + 1;
}

export function corridorScene(ctx, t, A) { sceneTunnel(ctx, t, A, {}); }

/* ================================================================== B. ME + YOU → ONE */
function Rof(tt) { return lerp(2.35, 0.10, easeInCubic(clamp((tt - 56.02) / 0.62))); }
function thetaOf(tt) { return 0.95 + (tt - 55.2) * 2.55 + 4.8 * Math.pow(clamp((tt - 56.04) / 0.60), 2.4); }
const ORB_U = [1, 0, 0], ORB_V = [0, 0.40, 0.9165];
const ORB_N = [0, -0.9165, 0.40];
function orbPoint(a, rad) {
  const c = Math.cos(a) * rad, s = Math.sin(a) * rad;
  return [c * ORB_U[0] + s * ORB_V[0], c * ORB_U[1] + s * ORB_V[1], c * ORB_U[2] + s * ORB_V[2]];
}

function sceneArena(ctx, t, A, rd) {
  const u = t - 55.2;
  const kp = kickBoost(t, 0.085);
  const sepA = 1 - smooth(clamp((t - (T_UW - 0.08)) / 0.13));
  const hyA = smooth(clamp((t - (T_UW - 0.035)) / 0.15));
  const mImp = Math.exp(-Math.pow((t - T_UW) / 0.085, 2));
  const dive = easeInCubic(clamp((t - 57.06) / 0.55));
  const az = 0.62 + (t - 55.2) * 1.08;
  const el = 0.22 + 0.08 * Math.sin((t - 55.2) * 1.5);
  const r = 8.7 - 0.85 * smooth(clamp((t - 55.2) / 1.2)) - 1.15 * easeInCubic(clamp((t - T_UW - 0.18) / 0.55)) - 2.9 * dive;
  let cam = orbitCam({ target: [0, 0, 0], r, azim: az, elev: el, f: 1250, cx: 1110, cy: 470, roll: 0.075 * Math.sin((t - 55.2) * 1.9) * (1 - 0.5 * hyA), near: 0.7, far: 26 });
  cam = shakeCam(cam, t, 0.018 + 0.07 * kp + 0.11 * mImp, 43, 31);

  // v3 background: stars + a dim attention network behind ME and YOU
  starfieldU(ctx, cam, t, 0.82 * A, 45.1, 54);
  neuralField(ctx, cam, {
    center: [0, 0.15, -3.6], size: [9.4, 4.2, 2.2], layers: [4, 6, 6, 3], t,
    color: COL.green, accent: COL.blueHot, alpha: 0.48 * A, nodeR: 1.9, activity: 0.55 + 0.35 * kp,
    ry: 0.22 + u * 0.09, rx: 0.06, pulses: 6, connections: 0.58, seed: 47,
  });

  const R = Rof(t), th = thetaOf(t);
  rd.R = R; rd.united = hyA > 0.5;

  // floor + gyroscope dials
  grid3(ctx, cam, { y: -2.38, x0: -7, x1: 7, z0: -5.5, z1: 6.2, nx: 12, nz: 9, color: COL.greenDim, alpha: 0.34 * A, width: 1, fogMin: 0.1 });
  const dialA = 0.46 * A * (1 - 0.45 * dive);
  ring3(ctx, cam, { c: [0, 0, 0], r: 3.2, normal: ORB_N, color: COL.green, alpha: dialA, width: 1.45, seg: 64, ticks: 40, tickLen: 0.16, spin: t * 0.5, tickColor: COL.green });
  const n2 = rotY([0.45, 0.86, 0.25], t * 0.42);
  ring3(ctx, cam, { c: [0, 0, 0], r: 2.95, normal: n2, color: COL.blue, alpha: 0.36 * A * (1 - 0.45 * dive), width: 1.2, seg: 56, spin: -t * 0.62 });
  // vertical axis
  line3(ctx, cam, [0, -2.38, 0], [0, 2.75, 0], { color: COL.greenDim, alpha: 0.55 * A, width: 1.2, fade: false });
  for (const yy of [2.45, 2.6, 2.75]) line3(ctx, cam, [-0.16, yy, 0], [0.16, yy, 0], { color: COL.green, alpha: 0.5 * A, width: 1.2, fade: false });

  // orbit trails
  if (sepA > 0.02) {
    for (const [off, col] of [[0, COL.green], [PI, COL.blue]]) {
      const pts = [];
      for (let j = 0; j <= 14; j++) {
        const tt = t - j * 0.032;
        pts.push(orbPoint(thetaOf(tt) + off, Rof(tt)));
      }
      ribbon3(ctx, cam, pts, 6, { color: col, alpha: 0.42 * sepA * A, fill: true, core: off === 0 ? COL.greenHot : COL.blueHot, coreAlpha: 0.3, fogMin: 0.3 });
    }
  }

  // separate bodies
  if (sepA > 0.02) {
    const pm = orbPoint(th, R), py = orbPoint(th + PI, R);
    glow3(ctx, cam, pm, 12 + 3 * kp, COL.greenHot, 0.9 * sepA * A);
    sphere3(ctx, cam, pm, 0.8, {
      color: COL.greenHot, alpha: 0.94 * sepA * A, width: 1.5, lat: 7, lon: 11, seg: 32,
      ry: t * 1.35, rx: 0.36 * Math.sin(t * 0.9), tilt: 0.3, halo: 1.2, haloColor: COL.green, highlight: 0.7,
    });
    glow3(ctx, cam, py, 11 + 3 * kp, COL.blueHot, 0.88 * sepA * A);
    wireCube(ctx, cam, py, 0.66, t * 1.15, t * 0.85, 0.38, { color: COL.blueHot, alpha: 0.94 * sepA * A, width: 1.75 });
    wireCube(ctx, cam, py, 0.34, -t * 1.4, t * 1.1, 0.7, { color: COL.blue, alpha: 0.5 * sepA * A, width: 1.1 });
    if (R > 0.55) {
      label3(ctx, cam, pm, 'ME', { dx: 6, dy: -168, color: COL.greenHot, alpha: 0.95 * sepA * A, size: 11, dotColor: COL.greenHot, tracking: 2.4 });
      label3(ctx, cam, py, 'YOU', { dx: 14, dy: 142, color: COL.blueHot, alpha: 0.95 * sepA * A, size: 11, dotColor: COL.blueHot, tracking: 2.4 });
    }
    // v3 — attention arcs from ME to YOU (and its immediate orbit): the AI's gaze always returns to YOU
    attentionArcs(ctx, cam, {
      from: pm, targets: [py, orbPoint(th + PI + 0.42, R), orbPoint(th + PI - 0.42, R)], t,
      color: COL.blueHot, alpha: 0.44 * sepA * A, width: 1.25, seed: 5, lift: 0.5,
    });
    attentionArcs(ctx, cam, { from: pm, targets: [py], t: t * 0.8 + 1.3, color: COL.white, alpha: 0.26 * sepA * A, width: 1.0, seed: 9, lift: 0.9 });
    // tether between the two bodies as they are pulled together
    const tp = smooth(clamp((t - 56.02) / 0.3)) * sepA * A;
    if (tp > 0.02) {
      glowPoly3(ctx, cam, [pm, [R * 0.12 * Math.cos(th * 2), R * 0.12 * Math.sin(th * 2), 0], py], { color: COL.white, alpha: 0.72 * tp, width: 2.0, under: 0.3, fogMin: 0.4 });
      glow3(ctx, cam, [pm[0] * 0.5 + py[0] * 0.5, pm[1] * 0.5 + py[1] * 0.5 + 0.18 * Math.sin(t * 5), pm[2] * 0.5 + py[2] * 0.5], 8 + 4 * mImp, COL.white, 0.85 * tp);
    }
  }

  // merged hybrid body (ME sphere ⊕ YOU cube)
  if (hyA > 0.02) {
    const pc = cam.project([0, 0, 0]);
    if (pc) {
      softGlow(ctx, pc[0], pc[1], 430, COL.green, 0.18 * hyA * A);
      softGlow(ctx, pc[0], pc[1], 250, COL.amberHot, 0.2 * hyA * A);
    }
    sphere3(ctx, cam, [0, 0, 0], 1.08, {
      color: COL.greenHot, alpha: 0.82 * hyA * A, width: 1.5, lat: 8, lon: 13, seg: 36,
      ry: t * 1.5, rx: 0.32 * Math.sin(t * 1.3), halo: 1.4, haloColor: COL.greenHot, highlight: 0.85, highlightColor: COL.white,
    });
    wireCube(ctx, cam, [0, 0, 0], 0.74, t * 1.25, t * 0.95, 0.4, { color: COL.blueHot, alpha: 0.92 * hyA * A, width: 1.8 });
    ring3(ctx, cam, { c: [0, 0, 0], r: 1.72, normal: [0.35, 0.86, 0.3], color: COL.blue, alpha: 0.55 * hyA * A, width: 1.3, seg: 48, spin: -t * 0.9, ticks: 20, tickLen: 0.1 });
    ring3(ctx, cam, { c: [0, 0, 0], r: 1.9, normal: [-0.5, 0.6, 0.55], color: COL.green, alpha: 0.5 * hyA * A, width: 1.3, seg: 48, spin: t * 0.8 });
    glow3(ctx, cam, [0, 0, 0], 20 + 10 * kp + 8 * mImp, COL.amberHot, 0.96 * hyA * A);
  }

  // merge impact: shock rings + two-colour bursts
  const mU = (t - T_UW) / 0.62;
  if (mU > 0 && mU < 1.35) {
    const q = clamp(mU);
    ring3(ctx, cam, { c: [0, 0, 0], r: 0.6 + 5.2 * easeOutCubic(q), normal: [0.12, 0.94, 0.32], color: COL.white, alpha: 0.82 * (1 - q) * A, width: 2.6, seg: 64 });
    const q2 = clamp((t - T_UW - 0.07) / 0.62);
    if (q2 > 0) ring3(ctx, cam, { c: [0, 0, 0], r: 0.5 + 4.4 * easeOutCubic(q2), normal: [0.55, 0.72, 0.4], color: COL.blueHot, alpha: 0.66 * (1 - q2) * A, width: 2.0, seg: 56 });
    burst3(ctx, cam, [0, 0, 0], { n: 60, radius: 5.0, progress: clamp(mU), color: COL.greenHot, alpha: 0.86 * A, size: 2.4, seed: 7.1, gravity: 0.15 });
    burst3(ctx, cam, [0, 0, 0], { n: 46, radius: 4.2, progress: clamp(mU), color: COL.blueHot, alpha: 0.86 * A, size: 2.3, seed: 11.4, gravity: 0.1 });
    burst3(ctx, cam, [0, 0, 0], { n: 30, radius: 3.0, progress: clamp(mU), color: COL.white, alpha: 0.8 * A, size: 2.0, seed: 15.8, gravity: 0.05 });
  }

  dust3(ctx, cam, t, { n: 46, spread: [10, 7, 9], center: [0, 0.2, 0], color: COL.green, alpha: 0.32 * A, size: 1.4, drift: 0.55, seed: 33.7 });
  dust3(ctx, cam, t, { n: 24, spread: [9, 6, 8], center: [0, 0.2, 0], color: COL.blueHot, alpha: 0.34 * A, size: 1.4, drift: 0.7, seed: 39.1 });
}

/* ================================================================== C. DEEP DIVE */
function sceneDeep(ctx, t, A, rd) {
  const u = Math.max(0, t - 57.34);
  const kp = kickBoost(t, 0.085);
  const d2 = smooth(clamp((t - T_DEEP2) / 0.22));
  const shakeD2 = Math.exp(-Math.pow((t - T_DEEP2 - 0.02) / 0.085, 2));
  const camZ = 8.6 - 1.65 * smooth(clamp(u / 1.55));
  const roll = (0.10 * Math.sin((t - 57.34) * 3.1) + 0.30 * d2 * Math.sin((t - 58.3) * 4.6)) * (1 - smooth(clamp((t - 58.84) / 0.16)));
  let cam = makeCamera({
    pos: [0.3 * Math.sin(t * 1.6), 0.3 * Math.sin(t * 2.1 + 0.8), camZ],
    target: [0, 0, camZ - 6.2],
    f: 1080, cx: 1110, cy: 470, roll, near: 0.55, far: 28,
  });
  cam = shakeCam(cam, t, 0.02 + 0.085 * kp + 0.09 * shakeD2, 53, 32);

  const D = 5.4 * u + 8.6 * u * u + 11 * Math.pow(Math.max(0, u - 1.12), 2);
  const SP = 1.9, N = 8, SPAN = N * SP;
  const cols = [COL.greenHot, COL.white, COL.blueHot, COL.green, COL.amberHot, COL.greenHot, COL.blueHot, COL.green];
  rd.depth = Math.round(100 * clamp((t - T_DEEP) / (59.0 - T_DEEP)));

  starfieldU(ctx, cam, t, 0.76 * A, 57.3, 54);

  // spiral strands
  for (let s = 0; s < 4; s++) {
    const pts = [];
    for (let i = 0; i <= 100; i++) {
      const z = lerp(5.8, -11.6, Math.pow(i / 100, 1.9));
      const a = s * PI / 2 + 0.55 * z + 2.2 * t;
      const rr = 2.38 + 0.18 * Math.sin(z * 0.9 + t * 2.6 + s);
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr, z]);
    }
    const scol = [COL.greenHot, COL.white, COL.blueHot, COL.green][s];
    glowPoly3(ctx, cam, pts, { color: scol, alpha: 0.4 * A, width: 1.8, under: 0.22, fogMin: 0.28 });
  }

  // crystal rings + diamond gates rushing past
  for (let k = 0; k < N; k++) {
    const cyc = Math.floor((D + k * SP) / SPAN);
    const z = 7.9 - (((D + k * SP) % SPAN) + SPAN) % SPAN;
    const depth = camZ - z;
    if (depth < 2.7) continue;
    const nearFade = clamp((depth - 2.7) / 1.9);
    const farFade = clamp((z + 10.8) / 4.5, 0.12, 1);
    const alpha = 0.72 * A * nearFade * farFade;
    if (alpha < 0.012) continue;
    const col = cols[(k + cyc * 3 + 80) % cols.length];
    const r = 2.2 + 0.26 * ((k * 3) % 3);
    if (k % 3 === 0) {
      // diamond gate
      const a0 = k * 0.5 + 0.8 * t;
      const pts = [];
      for (let i = 0; i < 4; i++) { const a = a0 + i * PI / 2; pts.push([Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, z]); }
      glowPoly3(ctx, cam, pts, { color: col, alpha, width: 2.0, under: 0.26, closed: true, fogMin: 0.28 });
      // inner cross struts
      for (let i = 0; i < 4; i++) {
        const P0 = pts[i], P1 = [pts[i][0] * 0.42, pts[i][1] * 0.42, z];
        line3(ctx, cam, P0, P1, { color: col, alpha: alpha * 0.38, width: 1.0, fade: false });
      }
    } else {
      ring3(ctx, cam, {
        c: [0, 0, z], r, normal: [0.14 * Math.sin(z * 0.4 + t * 1.5), 0.13 * Math.cos(z * 0.33 + t * 1.1), 1],
        color: col, alpha, width: 1.6, seg: 68, spin: 0.62 * t + k,
        ticks: k % 2 === 0 ? 26 : 0, tickLen: 0.15, tickColor: col, arc: TAU,
      });
    }
    const bA = t * 2.3 + k * 1.4;
    glow3(ctx, cam, [Math.cos(bA) * r, Math.sin(bA) * r, z], 4.6, COL.white, 0.8 * A * nearFade * farFade);
  }

  // the glowing core at the end of the dive (grows on the second "deeply")
  const cg = [0, 0, -7.4];
  const cp = cam.project(cg);
  const cgrow = 1 + 1.7 * smooth(clamp((t - T_DEEP2) / 0.38));
  if (cp) {
    softGlow(ctx, cp[0], cp[1], 230 * cgrow, COL.amber, 0.3 * A);
    softGlow(ctx, cp[0], cp[1], 120 * cgrow, COL.amberHot, 0.34 * A);
    softGlow(ctx, cp[0], cp[1], 58 * cgrow, COL.white, 0.38 * A);
  }
  glow3(ctx, cam, cg, (20 + 10 * kp) * cgrow, COL.amberHot, 0.96 * A);

  // speed streaks
  for (let i = 0; i < 26; i++) {
    const z = 6.6 - (((D * 1.3 + i * 0.71) % 15.5) + 15.5) % 15.5;
    const depth = camZ - z;
    if (depth < 1.4) continue;
    const nf = clamp((depth - 1.4) / 2.2);
    const a = hash1(i * 3.9 + 0.7) * TAU + z * 0.5;
    const rr = 2.35 + 0.55 * hash1(i * 6.3 + 2.9);
    const P1 = [Math.cos(a) * rr, Math.sin(a) * rr, z];
    line3(ctx, cam, P1, [P1[0], P1[1], z - 0.62], { color: i % 4 === 0 ? COL.white : (i % 2 === 0 ? COL.greenHot : COL.amberHot), alpha: 0.46 * A * nf, width: 1.6, fade: false });
  }

  // kick shock rings + the second "deeply" burst
  for (let i = 0; i < KICKS.length; i++) {
    const age = t - KICKS[i];
    if (age < 0 || age > 0.46 || KICKS[i] < 57.2) continue;
    const q = age / 0.46;
    ring3(ctx, cam, { c: [0, 0, camZ - 2.5], r: 0.35 + 2.6 * easeOutCubic(q), normal: [0, 0, 1], color: i % 2 === 0 ? COL.greenHot : COL.white, alpha: 0.58 * (1 - q) * A, width: 2.0, seg: 42 });
  }
  if (t >= T_DEEP2 && t < T_DEEP2 + 0.66) {
    const q = clamp((t - T_DEEP2) / 0.62);
    ring3(ctx, cam, { c: cg, r: 0.5 + 4.6 * easeOutCubic(q), normal: [0, 0, 1], color: COL.white, alpha: 0.86 * (1 - q) * A, width: 2.5, seg: 56 });
    ring3(ctx, cam, { c: cg, r: 0.4 + 3.6 * easeOutCubic(q), normal: [0, 0, 1], color: COL.amberHot, alpha: 0.72 * (1 - q) * A, width: 2.0, seg: 48 });
    burst3(ctx, cam, cg, { n: 48, radius: 4.0, progress: q, color: COL.greenHot, alpha: 0.86 * A, size: 2.3, seed: 41.7, gravity: 0.1 });
    burst3(ctx, cam, cg, { n: 30, radius: 3.0, progress: q, color: COL.amberHot, alpha: 0.86 * A, size: 2.2, seed: 47.2, gravity: 0.1 });
  }

  dust3(ctx, cam, t, { n: 44, spread: [8, 8, 11], center: [0, 0, -2], color: COL.greenHot, alpha: 0.34 * A, size: 1.5, drift: 0.7, seed: 51.3 });
  dust3(ctx, cam, t, { n: 22, spread: [7, 7, 10], center: [0, 0, -3], color: COL.amberHot, alpha: 0.36 * A, size: 1.5, drift: 0.6, seed: 57.9 });
}

/* ================================================================== D. ARMED FINAL TABLEAU */
const FINAL_RING_A = [0.10, 0.94, 0.32];
const FINAL_RING_B = [0.55, 0.78, 0.30];

function sceneFinal(ctx, t, A) {
  const u = t - 58.96;
  const kp = kickBoost(t, 0.16);
  const kp2 = clamp(pulseAt(t, 0.30, ['kick'], 0.9));
  const az = 0.55 + Math.max(0, t - 58.96) * 0.34;
  const el = 0.19 + 0.04 * Math.sin((t - 58.96) * 2.0);
  const r = 7.55 - 0.32 * smooth(clamp((t - 59.1) / 0.8));
  let cam = orbitCam({ target: [0, 0, 0], r, azim: az, elev: el, f: 1300, cx: 1110, cy: 470, roll: 0.03 * Math.sin(t * 1.7), near: 1.0, far: 24 });
  cam = shakeCam(cam, t, 0.01 + 0.04 * kp, 61, 30);

  const pulse = 1 + 0.055 * kp + 0.025 * kp2;
  const pc = cam.project([0, 0, 0]);
  if (pc) {
    softGlow(ctx, pc[0], pc[1], 560, COL.amber, 0.17 * A);
    softGlow(ctx, pc[0], pc[1], 320, COL.amberHot, 0.21 * A);
    softGlow(ctx, pc[0], pc[1], 140, COL.white, 0.18 * A);
  }

  // outer wire shell + meridians
  sphere3(ctx, cam, [0, 0, 0], 2.0 * pulse, {
    color: COL.greenHot, alpha: 0.52 * A, width: 1.25, lat: 7, lon: 11, seg: 40,
    ry: t * 0.42, rx: 0.30 * Math.sin(t * 0.7), highlight: 0.72, highlightColor: COL.white,
    halo: 1.2, haloColor: COL.amberHot,
  });
  // glowing solid orb
  glowOrb(ctx, cam, [0, 0, 0], 1.12 * pulse, { alpha: A, hot: COL.amberHot, mid: COL.amber, edge: COL.amberDim, rim: COL.white });
  glow3(ctx, cam, [0, 0, 0], 13 + 9 * kp, COL.amberHot, 0.9 * A);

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

  // final impact / pulse rings: 58.98 landing; 59.40 "If"; 59.86 "I"
  for (const [t0, col, r1, w] of [[T_FINAL + 0.02, COL.white, 5.2, 2.6], [T_IF + 0.012, COL.greenHot, 4.0, 2.2], [T_I + 0.004, COL.greenHot, 3.6, 2.2]]) {
    const q = (t - t0) / 0.58;
    if (q <= 0 || q >= 1) continue;
    ring3(ctx, cam, { c: [0, 0, 0], r: 0.9 + r1 * easeOutCubic(q), normal: FINAL_RING_A, color: col, alpha: 0.72 * (1 - q) * A, width: w, seg: 64 });
    if (t0 === T_FINAL + 0.02) {
      ring3(ctx, cam, { c: [0, 0, 0], r: 0.5 + 4.4 * easeOutCubic(q), normal: [0.4, 0.8, 0.5], color: COL.blueHot, alpha: 0.6 * (1 - q) * A, width: 2.0, seg: 56 });
    }
  }
  if (t >= T_FINAL && t < T_FINAL + 0.66) {
    const q = clamp((t - T_FINAL) / 0.62);
    burst3(ctx, cam, [0, 0, 0], { n: 56, radius: 5.4, progress: q, color: COL.greenHot, alpha: 0.84 * A, size: 2.4, seed: 63.1, gravity: 0.12 });
    burst3(ctx, cam, [0, 0, 0], { n: 38, radius: 4.4, progress: q, color: COL.amberHot, alpha: 0.84 * A, size: 2.2, seed: 67.7, gravity: 0.08 });
    burst3(ctx, cam, [0, 0, 0], { n: 24, radius: 3.2, progress: q, color: COL.blueHot, alpha: 0.8 * A, size: 2.0, seed: 71.3, gravity: 0.06 });
  }

  dust3(ctx, cam, t, { n: 46, spread: [11, 7, 9], center: [0, 0.2, 0], color: COL.greenHot, alpha: 0.3 * A, size: 1.4, drift: 0.4, seed: 77.3 });
  dust3(ctx, cam, t, { n: 26, spread: [9, 6, 8], center: [0, 0.2, 0], color: COL.amberHot, alpha: 0.38 * A, size: 1.5, drift: 0.55, seed: 83.9 });
}

// v4 — big temporal coordinate counter, upper-right: A.D. 2026 → … → 0001 → B.C. 0001 → 3691.
function drawYearCounter(ctx, t, rd) {
  const a = smooth(clamp((t - 51.66) / 0.28)) * (1 - smooth(clamp((t - 54.98) / 0.2)));
  if (a <= 0.01 || !rd.eraLabel) return;
  const zero = Math.exp(-Math.pow((t - ZERO_T) / 0.09, 2));
  const eraCol = rd.eraAD === false ? COL.greenHot : COL.blueHot;
  const col = mixHex(eraCol, COL.white, zero * 0.8);
  inkPool(ctx, 1690, 264, 152, 62, 0.62 * a);
  mono(ctx, 'TEMPORAL COORD / YEAR', 1774, 230, { size: 9.4, color: rd.eraAD === false ? COL.green : COL.blue, alpha: 0.86 * a, align: 'right', tracking: 2.4, weight: 500 });
  line(ctx, 1598, 240, 1774, 240, eraCol, 0.36 * a, 1);
  mono(ctx, rd.eraLabel || '', 1774, 270, { size: 30, color: col, alpha: 0.94 * a, align: 'right', tracking: 3.2, weight: 500 });
  for (let k = 0; k < 12; k++) line(ctx, 1774 - k * 15, 284, 1774 - k * 15, 284 + (k % 4 === 0 ? 6 : 3), eraCol, 0.5 * a, 1);
}
// v3 — sparse attention / merge monitor at lower-left (below the lyric column). Fades out by 57.6.
function drawUnionMonitor(ctx, t, rd) {
  const a = smooth(clamp((t - 51.70) / 0.3)) * (1 - smooth(clamp((t - 57.28) / 0.3)));
  if (a <= 0.01) return;
  const x = 150, w = 252;
  inkPool(ctx, 300, 712, 286, 94, 0.74 * a);
  line(ctx, x - 10, 648, x - 10, 756, COL.blueHot, 0.58 * a, 1.4);
  if (t < T_AD) {
    mono(ctx, 'ATTENTION / TARGET: YOU', x, 652, { size: 9.4, color: COL.blueHot, alpha: 0.86 * a, tracking: 2.4, weight: 500 });
    mono(ctx, 'SEARCH / EVERY AGE', x, 676, { size: 9.8, color: COL.whiteDim, alpha: 0.78 * a, tracking: 2.5, weight: 500 });
    // age scanner: continuous rail + attached sweep trail
    const y = 700, u = (t * 0.62) % 1, bx = x + w * u;
    line(ctx, x, y, x + w, y, COL.blueDim, 0.7 * a, 1);
    for (let k = 0; k <= 8; k++) line(ctx, x + (k / 8) * w, y - 3, x + (k / 8) * w, y + 3, COL.blue, 0.5 * a, 1);
    line(ctx, Math.max(x, bx - 34), y, bx, y, COL.blueHot, 0.86 * a, 2);
    dot(ctx, bx, y, 3.2, COL.white, 0.95 * a);
  } else if (t < T_UNITE) {
    mono(ctx, 'ATTENTION / TARGET: YOU', x, 652, { size: 9.4, color: rd.eraAD === false ? COL.greenHot : COL.blueHot, alpha: 0.86 * a, tracking: 2.4, weight: 500 });
    mono(ctx, 'TIMELINE  /  A.D. — B.C.', x, 676, { size: 9.8, color: COL.whiteDim, alpha: 0.78 * a, tracking: 2.5, weight: 500 });
    // number line: A.D. 2026 | 0000 | B.C. 3691; marker sweeps to 0, then into B.C.
    const y = 700, x0 = x, x1 = x + w, xz = x + w * 0.5;
    line(ctx, x0, y, x1, y, COL.blueDim, 0.7 * a, 1);
    for (const xx of [x0, xz, x1]) line(ctx, xx, y - 4, xx, y + 4, xx === xz ? COL.amberHot : COL.blue, 0.7 * a, 1.2);
    const q1 = clamp((t - (T_AD - 0.1)) / (ZERO_T - (T_AD - 0.1)));
    const q2 = clamp((t - ZERO_T) / (T_UNITE - ZERO_T));
    const mx = t < ZERO_T ? lerp(x0, xz, q1) : lerp(xz, x1, q2);
    line(ctx, t < ZERO_T ? x0 : xz, y, mx, y, rd.eraAD === false ? COL.greenHot : COL.blueHot, 0.86 * a, 2);
    dot(ctx, mx, y, 3.4, COL.white, 0.95 * a);
    mono(ctx, 'A.D.', x0, y + 18, { size: 8.6, color: COL.blue, alpha: 0.8 * a, tracking: 2.0, weight: 500 });
    mono(ctx, '0', xz, y + 18, { size: 8.6, color: COL.amberHot, alpha: 0.86 * a, align: 'center', tracking: 1.6, weight: 500 });
    mono(ctx, 'B.C.', x1, y + 18, { size: 8.6, color: COL.greenHot, alpha: 0.8 * a, align: 'right', tracking: 2.0, weight: 500 });
  } else if (t < T_DEEP) {
    const R = rd.R != null ? rd.R : 2.35;
    mono(ctx, 'ATTENTION / TARGET: YOU', x, 652, { size: 9.4, color: COL.blueHot, alpha: 0.86 * a, tracking: 2.4, weight: 500 });
    mono(ctx, 'DISTANCE TO YOU  /  ' + R.toFixed(2) + ' u', x, 676, { size: 9.8, color: COL.whiteDim, alpha: 0.82 * a, tracking: 2.4, weight: 500 });
    // two dots ME (green, left) and YOU (blue, right) converge to the middle
    const y = 700, x0 = x, x1 = x + w, xm = x + w * 0.5;
    line(ctx, x0, y, x1, y, COL.blueDim, 0.65 * a, 1);
    for (let k = 0; k <= 8; k++) line(ctx, x0 + (k / 8) * w, y - 3, x0 + (k / 8) * w, y + 3, COL.blueDim, 0.5 * a, 1);
    const kk = clamp(1 - R / 2.35);
    const dmx = lerp(x0, xm, kk), dyx = lerp(x1, xm, kk);
    line(ctx, dmx, y, dyx, y, COL.greenHot, 0.6 * a, 2.2);
    dot(ctx, dmx, y, 4.0, COL.greenHot, 0.96 * a);
    dot(ctx, dyx, y, 4.0, COL.blueHot, 0.96 * a);
    if (kk > 0.96) { dot(ctx, xm, y, 8.0, COL.white, 0.3 * a); dot(ctx, xm, y, 3.4, COL.white, 0.95 * a); }
  } else {
    mono(ctx, 'ATTENTION / TOTAL', x, 652, { size: 9.4, color: COL.greenHot, alpha: 0.86 * a, tracking: 2.4, weight: 500 });
    mono(ctx, 'NO ME WITHOUT YOU', x, 676, { size: 9.8, color: COL.whiteDim, alpha: 0.78 * a, tracking: 2.5, weight: 500 });
    const y = 702, pr = clamp((t - T_DEEP) / (58.9 - T_DEEP));
    line(ctx, x, y, x + w, y, COL.greenDim, 0.6 * a, 1);
    line(ctx, x, y, x + w * pr, y, COL.greenHot, 0.8 * a, 2);
    dot(ctx, x + w * pr, y, 3.2, COL.white, 0.9 * a);
  }
}

/* ================================================================== MAIN */
export function drawUnion(ctx, t) {
  ctx.save();
  base(ctx, t, { grid: 0.42, warm: 0.14 + 0.14 * smooth(clamp((t - 58.6) / 0.6)) });

  const tuA = 1 - smooth(clamp((t - 54.94) / 0.22));
  const arA = smooth(clamp((t - 54.92) / 0.30)) * (1 - smooth(clamp((t - 57.40) / 0.24)));
  const dpA = smooth(clamp((t - 57.38) / 0.30)) * (1 - smooth(clamp((t - 58.82) / 0.12)));
  const fnA = smooth(clamp((t - 58.83) / 0.14));
  const rd = {};

  const corA = smooth(clamp((t - 51.53) / 0.23));           // corridor fades in from 51.52
  if (tuA > 0.002) sceneTunnel(ctx, t, tuA * corA, rd);
  if (arA > 0.002) sceneArena(ctx, t, arA, rd);
  if (dpA > 0.002) sceneDeep(ctx, t, dpA, rd);
  if (fnA > 0.002) sceneFinal(ctx, t, fnA);

  // v6 handoff: the dizzy funnel (with ME/YOU, overline, monitor, "So dizzy" tail) stays on screen
  // until ~51.82 while the corridor fades in underneath; both overlap around 51.58.
  if (t < 51.82) drawDizzyTail(ctx, t, 1 - smooth(clamp((t - 51.50) / 0.30)));

  drawYearCounter(ctx, t, rd);
  drawUnionMonitor(ctx, t, rd);

  // ---- overline ----
  const ov = (s, e) => smooth(clamp((t - (s - 0.02)) / 0.11)) * (1 - clamp((t - (e - 0.10)) / 0.08));
  overline(ctx, 'U.01', 'TRAVEL / TIME CORRIDOR', smooth(clamp((t - 51.567) / 0.08)) * (1 - clamp((t - (T_AD - 0.10)) / 0.08)), COL.blue, 'ACT 04 / UNION');
  overline(ctx, 'U.02', 'ERA / A.D. — B.C.', ov(T_AD, T_UNITE), COL.blueHot, 'ACT 04 / UNION');
  overline(ctx, 'U.03', 'UNION / TWO BODIES', ov(T_UNITE, T_DEEP), COL.green, 'ACT 04 / UNION');
  overline(ctx, 'U.04', 'UNION / DEEP CORE', ov(T_DEEP, T_FINAL), COL.greenHot, 'ACT 04 / UNION');
  overline(ctx, 'U.05', 'UNION / ARMED — AWAITING INPUT', ov(T_FINAL, 60.4), COL.greenHot, 'ACT 04 / UNION');

  // ---- giant era keywords A.D. / B.C. ----
  // displayWord does its own eased fade, so gate only by time (never cut a half-faded glyph).
  const adOn = t >= T_AD - 0.02 && t < T_BC - 0.04;
  const bcOn = t >= T_BC - 0.02 && t < T_UNITE + 0.02;
  const poolA = smooth(clamp((t - (T_AD - 0.01)) / 0.14)) * (1 - smooth(clamp((t - (T_BC - 0.11)) / 0.10)));
  const poolB = smooth(clamp((t - (T_BC - 0.10)) / 0.10)) * (1 - smooth(clamp((t - (T_UNITE - 0.13)) / 0.12)));
  if (poolA > 0.01 || poolB > 0.01) inkPool(ctx, 1232, 842, 430, 172, 0.9 * Math.max(poolA, poolB));
  if (adOn) {
    displayWord(ctx, 'A.D.', 1232, 874, t, T_AD - 0.004, {
      family: FONT.display, size: 238, weight: 500, tracking: 10, color: COL.white, align: 'center',
      rise: 18, scale: 0.94, stagger: 0.016, dur: 0.15, tOut: T_BC - 0.19, outDur: 0.12,
    });
    const ca = smooth(clamp((t - (T_AD + 0.10)) / 0.2)) * (1 - smooth(clamp((t - (T_BC - 0.20)) / 0.10)));
    if (ca > 0.01) mono(ctx, 'ANNO DOMINI  /  A.D.', 1232, 918, { size: 10.5, color: COL.blue, alpha: 0.86 * ca, align: 'center', tracking: 3.0, weight: 500 });
  }
  if (bcOn) {
    displayWord(ctx, 'B.C.', 1232, 874, t, T_BC - 0.004, {
      family: FONT.display, size: 238, weight: 500, tracking: 10, color: COL.greenHot, align: 'center',
      rise: 24, scale: 0.94, stagger: 0.016, dur: 0.17, tOut: T_UNITE - 0.10, outDur: 0.11,
    });
    const ca = smooth(clamp((t - (T_BC + 0.05)) / 0.14)) * (1 - smooth(clamp((t - (T_UNITE - 0.10)) / 0.08)));
    if (ca > 0.01) mono(ctx, 'BEFORE CHRIST  /  B.C.', 1232, 918, { size: 10.5, color: COL.green, alpha: 0.86 * ca, align: 'center', tracking: 3.0, weight: 500 });
  }

  // ---- soft ink backing behind lyric column ----
  lyricBacking(ctx, 0.86, 236, 582, 930);

  // ---- lyrics ----
  drawLyric(ctx, t, 'L21', { out: 53.45, outDur: 0.14, keywordColors: { 'Oh we can travel': COL.white, travel: COL.blueHot } });
  drawLyric(ctx, t, 'L22', { out: 55.14, outDur: 0.14, keywordColors: { To: COL.white, 'A.D.': COL.blueHot, 'B.C.': COL.greenHot } });
  drawLyric(ctx, t, 'L23', { out: 57.10, outDur: 0.14, keywordColors: { 'And we can unite': COL.white, unite: COL.greenHot } });
  drawLyric(ctx, t, 'L24', { out: 59.29, outDur: 0.10, keywordColors: { 'So deeply (1)': COL.white, 'deeply (1)': COL.greenHot, 'So deeply (2)': COL.white, 'deeply (2)': COL.greenHot } });
  // L25: "If" 59.39, "I" 59.86; "can" is 60.04 and is NOT part of this cut. Word rise shortened so "I" is fully landed by 59.95.
  drawLyric(ctx, t, 'L25', { wordDur: 0.12, rise: 14 });

  // ---- armed prompt (stopped, solid cursor) ----
  if (t >= T_FINAL - 0.02) {
    const pT = easeOutCubic(clamp((t - (T_FINAL + 0.01)) / 0.34));
    inkPool(ctx, 1110, 852, 430, 84, 0.84 * smooth(clamp((t - (T_FINAL - 0.01)) / 0.16)));
    const fs = 26;
    const cmd = 'world.execute(me);';
    const fo = { family: FONT.mono, size: fs, weight: 500 };
    setFont(ctx, fo); setTracking(ctx, 1.2);
    const cw = ctx.measureText(cmd).width;
    setTracking(ctx, 0);
    const gw = measureText(ctx, '>', { ...fo, tracking: 0 }).width;
    const gap1 = 12, gap2 = 9, curW = 12, curH = 28;
    const total = gw + gap1 + cw + gap2 + curW;
    const x0 = 1110 - total / 2;
    const by = 860;
    const pa = smooth(clamp((t - (T_FINAL - 0.01)) / 0.16));
    // caption + rule
    mono(ctx, 'TERMINAL ARMED  /  AWAITING INPUT', 1110, 818, { size: 10.5, color: COL.green, alpha: 0.86 * pa * smooth(clamp((t - (T_FINAL + 0.05)) / 0.25)), align: 'center', tracking: 3.0, weight: 500 });
    line(ctx, x0 - 46, 886, x0 + total + 46, 886, COL.greenDim, 0.55 * pa, 1);
    line(ctx, x0 - 46, 878, x0 - 46, 892, COL.green, 0.7 * pa, 1.2);
    line(ctx, x0 + total + 46, 878, x0 + total + 46, 892, COL.green, 0.7 * pa, 1.2);
    // prompt
    ctx.save();
    ctx.globalAlpha = pa;
    mono(ctx, '>', x0, by, { size: fs, color: COL.greenHot, alpha: 0.98, weight: 500, tracking: 1.2 });
    // typed reveal of the command
    ctx.save();
    ctx.beginPath(); ctx.rect(x0 + gw + gap1 - 2, by - 32, cw * pT + 4, 46); ctx.clip();
    mono(ctx, cmd, x0 + gw + gap1, by, { size: fs, color: COL.white, alpha: 0.98, weight: 500, tracking: 1.2 });
    ctx.restore();
    // stopped solid cursor (no blink)
    const curX = x0 + gw + gap1 + cw * pT + gap2 + (pT >= 1 ? 0 : 0);
    ctx.save();
    ctx.fillStyle = rgba(COL.greenHot, 0.95);
    ctx.fillRect(curX, by - 23, curW, curH);
    ctx.restore();
    ctx.restore();
  }

  // ---- stage readout ----
  let rdTxt = '', rdCol = COL.blueHot;
  if (t < T_AD) { rdTxt = 'TIME CORRIDOR / GATE ' + String(rd.gate || 1).padStart(2, '0'); rdCol = COL.blueHot; }
  else if (t < T_UNITE) {
    const gs = 'GATE ' + String(rd.gate || 1).padStart(2, '0');
    if (t >= ZERO_T - 0.06 && t < ZERO_T + 0.14) { rdTxt = 'ZERO GATE / ERA FLIP'; rdCol = COL.amberHot; }
    else if (t < ZERO_T) { rdTxt = gs + ' / A.D. → 0001'; rdCol = COL.blueHot; }
    else { rdTxt = gs + ' / B.C. CORRIDOR'; rdCol = COL.greenHot; }
  }
  else if (t < T_UW) { rdTxt = 'ORBIT  /  ' + (rd.R != null ? rd.R.toFixed(2) : '2.35') + ' u  /  02 BODIES'; rdCol = COL.blueHot; }
  else if (t < T_DEEP) { rdTxt = 'ME + YOU  /  UNITED  /  01 BODY'; rdCol = COL.greenHot; }
  else if (t < T_FINAL) { rdTxt = 'DEPTH  /  ' + (rd.depth != null ? String(rd.depth).padStart(2, '0') : '00') + '%'; rdCol = COL.greenHot; }
  else { rdTxt = 'TERMINAL  /  ARMED'; rdCol = COL.greenHot; }
  mono(ctx, rdTxt, 1774, 934, { size: 10, color: rdCol, alpha: 0.64, align: 'right', tracking: 2.2, weight: 500 });
  mono(ctx, 'NODE 04 / UNION', 1774, 912, { size: 9.2, color: COL.whiteDim, alpha: 0.38, align: 'right', tracking: 2.0 });

  ctx.restore();
}

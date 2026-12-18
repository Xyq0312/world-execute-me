// v9/v10 — STATE 18 LAST EXECUTION (205.96–207.18)  →  STATE 19 ENDING SUMMARY / CALLBACK (207.18–213.40)
// v10: the closing hold is extended +1.5 s (211.90 → 213.40, full film 213.4 s / 6402 frames). 205.96–211.90
// is the approved v9 code (all v10 "alive" terms are gated to 0 before 211.88–211.90); 211.90–213.40 only adds
// life: slow camera drift, cursor blink, seed / riser / dome breathing, drifting motes, LOOP pulse. No new copy,
// no fade, no big move.
//
// 205.96–206.000  the giant blade finishes its fall onto the seed / the first line; at 206.000 it cuts:
//                 EXECUTION (L122) + the big EXECUTION band land on the same frame, the seed cracks, the
//                 riser wire is severed, red/white shock + sparks + camera punch (dY 8–15).
// 206.06–206.90   TIME HELD — the frame freezes: blade at the cut, sparks/embers suspended (particle time ×0.05),
//                 camera locked, `TIME HELD / 00.00` + `T−00.00 — HELD`.
// 206.90–207.18   release: embers fall, the blade sinks a hair, camera eases back, `TIME RELEASED`.
// 207.18–211.90  ENDING SUMMARY: the cut line heals, the seed re-lights and the dome grows back to 58 %; the
//                 closing ledger (WORLDS RETURNED 07 / 07, 7 ticks + ORIGIN, chain 17→12→09→04→00, 12 ROUNDS ·
//                 06 TONGUES · 13 VERDICT, EXECUTION COMPLETE) is tallied; prompt `> world.execute(me);`,
//                 big lyric `Switch on the power line.`, story `And begin again.`; hold 211.4–211.88, no fade.
// (Shared FINAL STRIKE apparatus constants — FCUTK / fcut / fRedAmt / drawStrikeRings / drawBlade / boot world —
//  are an identical copy of loveB.js so that 205.96 hands over seamlessly.)
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  rgba, mixHex, hash1, FONT, mono, text, line, dot, ring, measureText, setFont, setTracking, displayWord, fitSize,
} from '../lib.js';
import { base, overline, softGlow, pulseAt, RED, lineOf, drawLyric } from '../after/common.js';
import {
  orbitCam, shakeCam, makeCamera, rotX, rotY, rotZ, ring3, torus3, sphere3, cube3, poly3, line3, glow3, glowPoly3, plane3, grid3, dust3, burst3, V3,
} from './engine3d.js';

const T0 = 205.96;
const T_FINAL = 206.0;
const T_HELD0 = 206.08;     // freeze starts
const T_HELD1 = 206.90;     // freeze ends
const T_CLEAR = 207.18;
const T_END = 213.40;      // v10: ending extended +1.5 s (211.90 → 213.40) — tail hold keeps breathing
const T_SWITCH = 210.96;
const L122 = lineOf('L122') || { start: 206.0, end: 207.14, text: 'EXECUTION', words: [{ text: 'EXECUTION', start: 206.0, end: 207.14 }], keywords: [] };
const L122E = { ...L122, start: 205.982, words: (L122.words && L122.words.length ? L122.words : [{ text: 'EXECUTION', start: 206.0, end: 207.14 }]).map(w => ({ ...w, start: (w.start != null ? w.start : 206.0) - 0.018 })) };
const AMH = '#FFD79B', PALE = '#FFEBC8', WARM = '#F4F0E4', BLUH = '#C9DDFF';

/* ------------------------------------------------------------------ utils */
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
function bloom(ctx, x, y, r, a, col = '#FFF6E8') {
  if (a <= 0.004 || r <= 1) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, Math.min(1, 0.95 * a))); g.addColorStop(0.3, rgba(col, Math.min(1, 0.62 * a))); g.addColorStop(0.62, rgba(COL.greenHot, Math.min(1, 0.2 * a))); g.addColorStop(1, rgba(COL.greenHot, 0));
  ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}
function seg3(ctx, cam, A, B, color, alpha, width) {
  if (alpha <= 0.004) return;
  const a = cam.project(A), b = cam.project(B);
  if (!a || !b) return;
  ctx.save(); ctx.strokeStyle = rgba(color, Math.min(1, alpha)); ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.restore();
}
function ringBasisX(normal) {
  const n = V3.norm(normal);
  const helper = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u = V3.norm(V3.cross(n, helper));
  const v = V3.norm(V3.cross(n, u));
  return [u, v];
}

/* ================================================================== FINAL STRIKE apparatus — identical copy of loveB.js */
const FC = [2.05, 1.78, 7.60];
const FCUTK = [[203.60, 9.20], [204.20, 7.30], [204.70, 5.40], [205.10, 4.24], [205.40, 3.18], [205.70, 2.66], [205.96, 2.39], [206.00, 1.78], [206.90, 1.78], [207.00, 1.74], [207.18, 1.70]];
function fcut(t) { return trk(FCUTK, t)[0]; }
function drawStrikeRings(ctx, cam, t, a) {
  const k = spx(t, 203.60, 205.98);
  const R1 = lerp(2.95, 2.15, k), R2 = lerp(3.55, 2.70, k), R3 = lerp(2.30, 1.75, k);
  const c1 = [FC[0], FC[1] + 0.95, FC[2]];
  const n1 = [0.10, 0.98, 0.18];
  const spin = (t - 203.6) * 0.9;
  ring3(ctx, cam, { c: c1, r: R1, normal: n1, color: RED.main, alpha: 0.62 * a, width: 1.7, seg: 96, ticks: 48, tickLen: 0.13, tickColor: RED.hot, spin });
  ring3(ctx, cam, { c: [FC[0], FC[1] + 0.32, FC[2]], r: R2, normal: [0.28, 0.90, 0.32], color: RED.hot, alpha: 0.42 * a, width: 1.3, seg: 84, spin: -spin * 0.7 });
  ring3(ctx, cam, { c: [FC[0], FC[1] + 0.50, FC[2]], r: R3, normal: [0.20, 0.95, 0.25], color: RED.hot, alpha: 0.6 * a, width: 1.8, seg: 84, ticks: 13, tickLen: 0.17, tickColor: COL.white, spin: -spin * 1.3 });
  const [u, v] = ringBasisX(n1);
  for (let b = 0; b < 13; b++) {
    const ang = spin + (b / 13) * TAU + 0.3;
    const P = [c1[0] + (u[0] * Math.cos(ang) + v[0] * Math.sin(ang)) * R1, c1[1] + (u[1] * Math.cos(ang) + v[1] * Math.sin(ang)) * R1, c1[2] + (u[2] * Math.cos(ang) + v[2] * Math.sin(ang)) * R1];
    glow3(ctx, cam, P, 7.2 + 2 * k, b === 12 ? COL.white : RED.hot, 0.82 * a);
  }
}
function drawBlade(ctx, cam, t, a, hot, cutX = 0) {
  const cy = fcut(t);
  const z = FC[2] + 0.14;
  const P = (x, y) => [FC[0] + x + cutX, y, z];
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
  poly3(ctx, cam, pts, { color: RED.main, alpha: 0.9 * a, width: 2.6, closed: true, fade: false });
  poly3(ctx, cam, [P(-1.24, cy + 0.74), P(0, cy), P(1.24, cy + 0.74)], { color: RED.hot, alpha: 0.5 * a, width: 12, fade: false });
  poly3(ctx, cam, [P(-1.24, cy + 0.74), P(0, cy), P(1.24, cy + 0.74)], { color: COL.white, alpha: 0.95 * a, width: 2.8, fade: false });
  line3(ctx, cam, P(0, cy + 0.18), P(0, cy + 6.8), { color: '#FFE1D2', alpha: 0.5 * a, width: 1.3, fade: false });
  for (let k = 0; k < 13; k++) {
    const yy = cy + 1.05 + k * 0.30;
    seg3(ctx, cam, P(-0.30, yy), P(-0.10, yy), k % 2 ? RED.hot : COL.white, 0.62 * a * (0.55 + 0.45 * Math.sin(t * 7 + k)), 2.0);
    seg3(ctx, cam, P(0.10, yy), P(0.30, yy), k % 2 ? COL.white : RED.hot, 0.62 * a * (0.55 + 0.45 * Math.sin(t * 7 + k)), 2.0);
  }
  glow3(ctx, cam, P(0, cy), 10 + 8 * hot, COL.white, Math.min(1, 0.85 * a + 0.1 * hot));
  glow3(ctx, cam, P(0, cy), 26 + 16 * hot, RED.hot, 0.7 * a);
}

/* ================================================================== boot world (identical numbers to loveB / boot.js) */
const BC = FC;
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

// boot-world scene shared by the strike (red) and the summary (healing / green).
// o: { red 0..1, front, toneRed boolean, heal 0..1 (0 = freshly cut, 1 = whole), crack 0..1, relight 0..1, inA }
function drawBootWorld(ctx, cam, t, o) {
  const red = o.red || 0, inA = o.inA == null ? 1 : o.inA;
  const br = o.breathe || 0;
  const br1 = Math.sin(t * 2.1 + 0.6), br2 = Math.sin(t * 1.7 + 0.4);
  const front = o.front;
  const pc = cam.project(BC) || [1111, 423, 7.3];
  const gcol = mix(COL.greenHot, '#FFD9CC', red * 0.75);
  const dcol = mix(COL.green, RED.main, red * 0.65);
  // floor grid + deck arcs
  for (let i = 0; i <= 9; i++) { const x = -5.2 + i * 1.65; line3(ctx, cam, [x, -0.64, 3.6], [x, -0.64, 12.2], { color: mix(COL.greenDim, '#5A1E16', red * 0.6), alpha: 0.30 * inA, width: 1.0 }); }
  for (let j = 0; j <= 9; j++) { const z = 3.6 + j * 0.96; line3(ctx, cam, [-5.2, -0.64, z], [9.6, -0.64, z], { color: mix(COL.greenDim, '#5A1E16', red * 0.6), alpha: 0.25 * inA, width: 1.0 }); }
  ring3(ctx, cam, { c: [BC[0], -0.62, BC[2]], r: 3.05, normal: [0, 1, 0], color: dcol, alpha: 0.28 * inA, width: 1.2, seg: 96, ticks: 48, tickLen: 0.14, tickColor: mix(COL.greenDim, '#6A2A22', red * 0.7) });
  // straight bus + mast + gate
  {
    const main = [], ret = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24; main.push(bRail(u)); ret.push(bRail(u, -0.27)); }
    poly3(ctx, cam, main, { color: dcol, alpha: 0.22 * inA, width: 6.0, fade: false });
    poly3(ctx, cam, main, { color: gcol, alpha: 0.92 * inA, width: 2.0, fade: false });
    poly3(ctx, cam, ret, { color: dcol, alpha: 0.5 * inA, width: 1.2, fade: false });
    for (let k = 0; k <= 30; k++) { const u = k / 30, long = k % 5 === 0; seg3(ctx, cam, bRail(u, 0.04), bRail(u, -0.27 - (long ? 0.16 : 0)), long ? gcol : dcol, (long ? 0.6 : 0.42) * inA, long ? 1.25 : 1.0); }
    const postB = (off, a, w) => seg3(ctx, cam, [B_RB[0] + B_RN[0] * off, -0.64, B_RB[2] + B_RN[2] * off], [B_RB[0] + B_RN[0] * off, 1.20, B_RB[2] + B_RN[2] * off], dcol, a * inA, w);
    postB(-0.3, 0.72, 1.4); postB(0.3, 0.72, 1.4);
    seg3(ctx, cam, [B_RB[0] - B_RN[0] * 0.3, 1.20, B_RB[2] - B_RN[2] * 0.3], [B_RB[0] + B_RN[0] * 0.3, 1.20, B_RB[2] + B_RN[2] * 0.3], gcol, 0.8 * inA, 1.7);
    glow3(ctx, cam, [B_RB[0], 1.26, B_RB[2]], 7.5, gcol, 0.85 * inA);
    const postA = (off, a, w) => seg3(ctx, cam, [B_RA[0] + B_RN[0] * off, -0.64, B_RA[2] + B_RN[2] * off], [B_RA[0] + B_RN[0] * off, 0.30, B_RA[2] + B_RN[2] * off], dcol, a * inA, w);
    postA(-0.34, 0.55, 1.4); postA(0.34, 0.55, 1.4);
    seg3(ctx, cam, [B_RA[0] - B_RN[0] * 0.34, 0.30, B_RA[2] - B_RN[2] * 0.34], [B_RA[0] + B_RN[0] * 0.34, 0.30, B_RA[2] + B_RN[2] * 0.34], gcol, 0.7 * inA, 1.7);
  }
  // riser: tap → nucleus (path param s 0..1).  heal: 0 = cut, 1 = whole.
  const tap = bRail(B_TAP, 0, 0.02);
  const rp2 = (s0) => [lerp(tap[0], BC[0], s0) + 0.30 * Math.sin(PI * s0) * (1 - 0.30 * s0), lerp(tap[1], BC[1], s0) + 0.07 * Math.sin(PI * s0), lerp(tap[2], BC[2], s0) - 0.46 * Math.sin(PI * s0)];
  {
    const heal = o.heal == null ? 1 : o.heal;
    const cut = 0.82;                         // the cut sits just below the nucleus
    const loop = (sA, sB) => { const pts = []; const n = Math.max(2, Math.ceil((sB - sA) * 28)); for (let i = 0; i <= n; i++) pts.push(rp2(lerp(sA, sB, i / n))); return pts; };
    const seg = (pts, a1) => {
      if (pts.length < 2 || a1 <= 0.004) return;
      poly3(ctx, cam, pts, { color: dcol, alpha: 0.26 * a1, width: 6.4, fade: false });
      poly3(ctx, cam, pts, { color: mix(COL.green, RED.main, red * 0.5), alpha: 0.50 * a1, width: 3.2, fade: false });
      poly3(ctx, cam, pts, { color: gcol, alpha: (0.95 + 0.05 * br * br1) * a1, width: 1.9, fade: false });
      poly3(ctx, cam, pts, { color: COL.white, alpha: (0.52 + 0.07 * br * br1) * a1, width: 0.8, fade: false });
    };
    if (heal >= 0.995) {
      seg(loop(0, 1), inA);
    } else {
      // cut: lower part 0→cut, upper part cut→1; the gap closes as heal → 1
      const g = 0.055 * (1 - heal);
      seg(loop(0, cut - g), inA * (0.80 + 0.20 * spx(heal, 0.0, 0.3)));
      seg(loop(cut + g, 1), inA * (0.55 + 0.45 * spx(heal, 0.25, 0.7)));
      // white-hot cut seam shrinking as the wire heals
      const A = rp2(cut - g), Bp = rp2(cut + g);
      if (g > 0.006) {
        line3(ctx, cam, A, Bp, { color: red > 0.4 ? '#FFE1D2' : PALE, alpha: 0.9 * inA * (1 - heal * 0.8), width: 5.0, fade: false });
        glow3(ctx, cam, rp2(cut), 12 + 8 * (1 - heal), red > 0.4 ? COL.white : PALE, 0.9 * inA);
        glow3(ctx, cam, rp2(cut), 30, red > 0.4 ? RED.hot : COL.greenHot, 0.6 * inA * (1 - heal * 0.6));
      }
    }
    glow3(ctx, cam, [tap[0], tap[1] + 0.03, tap[2]], 5.5, gcol, 0.85 * inA);
    // running current pulses (only when whole)
    if (heal > 0.9) {
      for (let k = 0; k < 2; k++) {
        const s0 = ((o.tPulse || t) * 0.9 + k * 0.5 + 0.04) % 1;
        if (s0 < 0.03 || s0 > 0.965) continue;
        for (let j = 0; j < 5; j++) { const ss = s0 - j * 0.03; if (ss <= 0) break; glow3(ctx, cam, rp2(ss), 3.4 - j * 0.5, j === 0 ? COL.white : gcol, (0.95 - j * 0.17) * inA * (heal - 0.9) * 10); }
      }
    }
  }
  // seed octahedron (crack: 0..1 draw red/white fracture lines; relight: extra glow pulse)
  {
    const r = 0.50;
    const ang = o.ang != null ? o.ang : (t * 0.9 + 1.2);
    const vs = BOCTA_V.map(v => { const q = rotY(rotX([v[0] * r, v[1] * r, v[2] * r], 0.32), ang); return [BC[0] + q[0], BC[1] + q[1], BC[2] + q[2]]; });
    const gl = (0.55 + 0.25 * red + (o.relight || 0));
    glow3(ctx, cam, BC, 11 + 5 * gl + 7 * (o.relight || 0) + 1.5 * br * br1, mix(gcol, COL.white, 0.35), Math.min(1, 0.62 + 0.3 * gl) * inA * (1 + 0.08 * br * br1));
    for (const [a, b] of BOCTA_E) seg3(ctx, cam, vs[a], vs[b], mix(gcol, '#FFE3D8', 0.4 * red + 0.5 * (o.relight || 0)), 0.92 * inA * (1 + 0.10 * br * br2), 1.4 + 0.3 * red);
    ctx.save(); ctx.fillStyle = rgba(COL.white, 0.94 * inA); ctx.beginPath(); ctx.arc(pc[0], pc[1], 3.0 + 1.6 * (o.relight || 0) + 1.2 * red + 0.5 * br * br1, 0, TAU); ctx.fill(); ctx.restore();
    const crack = o.crack == null ? 0 : o.crack;
    if (crack > 0.01) {
      // fracture lines through the seed (in the screen plane around the nucleus)
      const lines = [
        [[0, -0.52], [0.06, -0.14], [-0.05, 0.06], [0.07, 0.34], [0.0, 0.55]],
        [[-0.40, -0.10], [-0.14, 0.02], [-0.05, 0.06]],
        [[0.42, 0.18], [0.16, 0.10], [0.07, 0.34]],
      ];
      for (const L of lines) {
        const pts = L.map(([dx, dy]) => [BC[0] + dx, BC[1] + dy, BC[2] + 0.32]);
        poly3(ctx, cam, pts, { color: RED.hot, alpha: 0.34 * crack * inA, width: 8, fade: false });
        poly3(ctx, cam, pts, { color: '#FFF4EC', alpha: 0.95 * crack * inA, width: 2.0, fade: false });
      }
      glow3(ctx, cam, [BC[0], BC[1] + 0.05, BC[2] + 0.3], 11 + 9 * crack, COL.white, 0.85 * crack * inA);
    }
  }
  // geodesic dome (bottom → up to `front`) + leading ring + sparks
  if (front != null && front > 0.006) {
    const t0base = o.domeT0 == null ? 202.75 : o.domeT0;
    for (const e of BEDGE) {
      if (e.hN > front + 0.02) continue;
      const appear = o.domeAppear ? 1 : spx(t, 210.72 + (e.hN / 0.57) * 0.58, 210.72 + (e.hN / 0.57) * 0.58 + 0.10);
      const a0 = Math.max(appear, o.domeA == null ? 1 : o.domeA);
      if (a0 <= 0.004) continue;
      const fl = o.domeFl == null ? 0 : o.domeFl;
      const far = cam.depth(e.mid) > cam.depth(BC);
      let a = (far ? 0.34 : 0.84) * a0 * inA * (1 + 0.07 * br * br2);
      a = Math.min(1, a + 0.3 * fl * (far ? 0.66 : 1));
      let col = mix(far ? COL.greenMid : COL.green, COL.greenHot, 0.5 + 0.5 * fl);
      col = mix(col, '#FF9E8A', 0.55 * red);
      seg3(ctx, cam, [BC[0] + e.a[0], BC[1] + e.a[1], BC[2] + e.a[2]], [BC[0] + e.b[0], BC[1] + e.b[1], BC[2] + e.b[2]], col, a, 1.05 + (far ? 0 : 0.15) + 0.85 * fl);
    }
    if (front < 0.994) {
      const yF = -B_RD + 2 * B_RD * front;
      const rrF = Math.sqrt(Math.max(0.0004, B_RD * B_RD - yF * yF));
      const cF = [BC[0], BC[1] + yF, BC[2]];
      const lc = mix(COL.greenHot, '#FFB6A4', 0.6 * red);
      const leadA = (o.leadPulse == null ? 1 : o.leadPulse) * inA * (0.62 + 0.38 * Math.sin(t * 13)) * (1 + 0.12 * br * br1);
      ring3(ctx, cam, { c: cF, r: rrF * 1.012, normal: [0.05, 1, 0.08], color: dcol, alpha: 0.26 * inA, width: 6.5, seg: 96 });
      ring3(ctx, cam, { c: cF, r: rrF * 1.012, normal: [0.05, 1, 0.08], color: lc, alpha: Math.min(0.95, 0.9 * leadA), width: 2.1, seg: 96, ticks: 40, tickLen: 0.09, tickColor: lc });
      for (let j = 0; j < 16; j++) {
        const h1 = hash1(j * 5.3 + 2), h2 = hash1(j * 2.7 + 7);
        const a = h1 * TAU + Math.sin(t * 1.7 + j) * 0.35;
        const P = [cF[0] + Math.cos(a) * rrF * (1.03 + 0.10 * h2), cF[1] + 0.05 + 0.30 * h2 * Math.abs(Math.sin(t * 5.2 + j * 1.9)), cF[2] + Math.sin(a) * rrF * (1.03 + 0.10 * h2)];
        const pp = cam.project(P); if (!pp) continue;
        dot(ctx, pp[0], pp[1], 1.5 + 1.9 * h2, j % 4 === 0 ? COL.white : lc, 0.85 * inA * (0.35 + 0.65 * Math.abs(Math.sin(t * 6 + j * 2.3))) * (1 + 0.18 * br * br2));
      }
    }
  }
  return pc;
}

/* ================================================================== STATE 18 — LAST EXECUTION + TIME HELD (205.96–207.18) */
// camera: continues loveB's BCAMK at 205.96; punches in on 206.000; LOCKED 206.06–206.90; eases back on release.
const ECAMK = [
  // t, posx, posy, posz, tx, ty, tz, f, cx, cy, roll
  [205.96, 1.14, 1.98, 2.22, 2.05, 1.59, 7.60, 1355, 1110, 470, 0.060],
  [206.00, 1.17, 1.95, 2.30, 2.05, 1.57, 7.60, 1360, 1110, 470, 0.066],
  [206.06, 1.18, 1.94, 2.32, 2.05, 1.57, 7.60, 1362, 1110, 470, 0.066],
  [206.90, 1.18, 1.94, 2.32, 2.05, 1.57, 7.60, 1362, 1110, 470, 0.066],
  [207.06, 1.155, 1.97, 2.24, 2.05, 1.58, 7.60, 1352, 1110, 470, 0.062],
  [207.18, 1.12, 2.00, 2.14, 2.05, 1.59, 7.60, 1344, 1110, 470, 0.058],
];
function eCam(t) {
  const k = trk(ECAMK, t);
  let cam = makeCamera({ pos: [k[0], k[1], k[2]], target: [k[3], k[4], k[5]], f: k[6], cx: k[7], cy: k[8], roll: k[9], near: 1.2, far: 40 });
  let sh = 0.10 * pulseFrom(t, T_FINAL, 0.11) + 0.045 * pulseFrom(t, T_FINAL + 0.36, 0.20) + 0.018 * pulseFrom(t, T_HELD1, 0.14);
  // frozen during TIME HELD (only a whisper of tremble), zero otherwise
  const inHold = spx(t, T_HELD0 - 0.02, T_HELD0 + 0.02) * (1 - spx(t, T_HELD1 - 0.02, T_HELD1 + 0.02));
  sh = sh * (1 - 0.9 * inHold) + 0.0022 * inHold;
  if (sh > 0.0004) cam = shakeCam(cam, t, sh, 61, 31);
  return cam;
}
// spark / shock time: fast during the strike (206.0→206.10 reaches ~50 % travel), almost frozen during
// TIME HELD (×0.04), then resumes on release → the debris hangs mid-air through the freeze.
function bTime(t) {
  if (t <= T_FINAL) return t;
  if (t <= T_HELD0) return T_FINAL + (t - T_FINAL) * 4.0;
  if (t <= T_HELD1) return T_FINAL + 0.40 + (t - T_HELD0) * 0.04;
  return T_FINAL + 0.432 + (t - T_HELD1) * 1.2;
}
// time inside the freeze: real t before 206.08 / after 206.90; frozen at 206.08 (×0.05) in between
function hT(t) {
  if (t <= T_HELD0) return t;
  if (t <= T_HELD1) return T_HELD0 + (t - T_HELD0) * 0.05;
  return T_HELD0 + (T_HELD1 - T_HELD0) * 0.05 + (t - T_HELD1);
}

function drawLastExecution(ctx, t) {
  const cam = eCam(t);
  const pc = cam.project(FC) || [1111, 423, 7.6];
  const cutT = hT(t);
  const hit = pulseFrom(t, T_FINAL, 0.13);
  const hit2 = pulseFrom(t, T_FINAL + 0.34, 0.22);
  const inHold = spx(t, T_HELD0, T_HELD0 + 0.05) * (1 - spx(t, T_HELD1, T_HELD1 + 0.05));
  const release = spx(t, T_HELD1, T_HELD1 + 0.1);
  const red = 1 - 0.42 * spx(t, T_HELD1, T_CLEAR);
  const cracked = c01((t - 205.998) / 0.016);   // the seed cracks only as the edge lands (206.000)

  /* backdrop */
  base(ctx, t, { grid: 0.40, warm: 0.05, danger: 0.42 + 0.28 * hit + 0.10 * inHold });
  softGlow(ctx, pc[0], pc[1], 660, RED.main, 0.16 + 0.10 * hit + 0.04 * Math.sin(t * 1.6) * inHold);
  softGlow(ctx, pc[0], pc[1], 300, RED.hot, 0.12 + 0.07 * hit);
  softGlow(ctx, pc[0], pc[1], 110, COL.white, 0.06 + 0.20 * hit);
  dust3(ctx, cam, cutT, { n: 34, spread: [11, 7, 10], center: [2.0, 2.2, 7.0], color: RED.hot, alpha: 0.36, size: 1.5, drift: 0.42, seed: 17.3 });
  dust3(ctx, cam, cutT, { n: 26, spread: [12, 6, 11], center: [2.0, 1.8, 7.4], color: COL.amber, alpha: 0.24 * (1 - 0.4 * spx(t, 206.0, 206.3)), size: 1.3, drift: 0.12, seed: 23.1 });

  /* boot world: seed cut, riser severed, dome cap */
  drawBootWorld(ctx, cam, t, {
    red: 0.85, front: 0.26, heal: t >= 205.999 ? 0 : 1, crack: cracked, relight: hit * 0.35, inA: 1,
    ang: T_FINAL * 0.9 + 1.2 + 0.035 * (t - T_FINAL), tPulse: cutT,
  });

  /* persistent red sigil rings (from loveB) shatter at 206.0 → back rings + shock */
  drawStrikeRings(ctx, cam, cutT, 1 - spx(t, 206.0, 206.12));
  /* impact: red/white shock rings expanding from the cut (bTime: they freeze mid-expansion during TIME HELD) */
  {
    const bt = bTime(t);
    const q = c01((bt - T_FINAL) / 0.62);
    if (q > 0.004 && q < 1) {
      for (let k = 0; k < 3; k++) {
        const qq = c01((bt - T_FINAL - k * 0.045) / (0.62 - k * 0.06));
        if (qq <= 0.004 || qq >= 1) continue;
        ring3(ctx, cam, { c: [FC[0], FC[1], FC[2]], r: (0.9 - k * 0.16) + (4.8 - k * 0.7) * easeOutCubic(qq), normal: [0.12 + k * 0.08, 0.95, 0.2 + k * 0.08], color: k === 0 ? COL.white : k === 1 ? RED.hot : RED.main, alpha: (0.85 - 0.2 * k) * (1 - qq), width: 3.0 - k * 0.6, seg: 96 });
      }
    }
    // brief white flash at the cut — kept tight so the blade edge / crack / cut wire stay readable
    const qf = c01((t - T_FINAL) / 0.26);
    if (qf < 1) glowAt(ctx, pc[0], pc[1], 104 + 120 * qf, '#FFF6EC', 0.52 * Math.pow(1 - qf, 2));
  }
  /* sparks: spread during 206.0–206.1, hang mid-air through TIME HELD, fall on release */
  {
    const bt = bTime(t);
    const p1 = (bt - T_FINAL) / 0.84;
    if (p1 > 0 && p1 < 1.25) {
      burst3(ctx, cam, [FC[0], FC[1] + 0.25, FC[2]], { n: 72, radius: 5.2, progress: c01(p1), color: RED.hot, alpha: 0.95, size: 2.5, seed: 73.1, gravity: 0.5 });
      burst3(ctx, cam, [FC[0], FC[1] + 0.15, FC[2]], { n: 42, radius: 3.6, progress: c01(p1), color: COL.white, alpha: 0.92, size: 2.2, seed: 79.3, gravity: 0.32 });
    }
    const p2 = (bt - T_FINAL - 0.05) / 0.78;
    if (p2 > 0 && p2 < 1.25) burst3(ctx, cam, [FC[0], FC[1] - 0.2, FC[2] + 0.2], { n: 32, radius: 3.2, progress: c01(p2), color: RED.main, alpha: 0.85, size: 1.9, seed: 91.7, gravity: 0.6 });
  }

  /* the blade: plunges the last 0.35 world in 0.04 s at 206.000, then stays at the cut; sinks 0.08 on release */
  {
    const aB = 1;
    drawBlade(ctx, cam, t, aB, 1 - 0.4 * spx(t, 206.1, 206.9), 0);
    // cut-line glint where the edge meets the seed (flares on impact)
    glow3(ctx, cam, [FC[0], FC[1] + 0.02, FC[2] + 0.3], 8 + 12 * hit, COL.white, Math.min(1, 0.45 + 0.45 * hit + 0.15 * inHold));
    glow3(ctx, cam, [FC[0], FC[1] + 0.02, FC[2] + 0.3], 18 + 16 * hit, RED.hot, 0.55 + 0.35 * hit);
    // a thin white cut-line through the seed & the riser at the moment of impact
    if (hit > 0.02) {
      line3(ctx, cam, [FC[0], FC[1] - 1.1, FC[2] + 0.2], [FC[0], FC[1] + 0.9, FC[2] + 0.2], { color: COL.white, alpha: Math.min(1, hit * 1.2), width: 3.0 + 3.0 * hit, fade: false });
      line3(ctx, cam, [FC[0], FC[1] - 1.3, FC[2] + 0.2], [FC[0], FC[1] + 1.1, FC[2] + 0.2], { color: RED.hot, alpha: Math.min(1, hit * 0.9), width: 14, fade: false });
    }
  }

  /* controlled red/white flash (never a white frame) */
  {
    const dt = t - T_FINAL;
    if (dt >= 0 && dt < 0.8) {
      ctx.save(); ctx.fillStyle = rgba(RED.main, 0.07 * Math.exp(-dt / 0.12)); ctx.fillRect(0, 0, W, H); ctx.restore();
      ctx.save(); ctx.fillStyle = rgba(COL.white, 0.04 * Math.exp(-dt / 0.07)); ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    if (dt < 0) {
      // 205.96–206.0: tiny pre-impact zoom flash
      ctx.save(); ctx.fillStyle = rgba(RED.hot, 0.04 * (1 + dt / 0.04)); ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  }

  /* ----- typography */
  // overline
  {
    const rightTxt = t < T_HELD0 ? 'T−00.00  ·  FINAL CALL' : t < T_HELD1 ? 'TIME HELD  ·  T−00.00' : 'RELEASE  ·  T−00.00';
    overline(ctx, 'AFTER / 18', 'END OF LINE', smooth(c01((t - T0) / 0.08)), RED.main, rightTxt);
  }
  // lyric EXECUTION (L122) + giant EXECUTION band — strictly at 206.000
  {
    if (t >= 205.982) drawLyric(ctx, t, L122E, { x: 148, y: 318, size: 92, maxW: 640, wordDur: 0.06, rise: 12, keywordColor: RED.hot, out: 206.96, outDur: 0.16 });
    if (t >= 205.985) {
      bandKeywordv9(ctx, t, {
        str: 'EXECUTION', start: 205.985, out: 206.96, outDur: 0.20, maxSize: 252, maxW: 1620,
        label: 'OUTPUT 13 / EXECUTION', index: 'FINAL  /  13 OF 13  /  world.execute(me);', tracking: 11,
        color: RED.hot, accent: RED.main, labelColor: RED.main, indexColor: RED.hot,
      });
    }
  }
  // left: TIME HELD block (206.06–207.18) + readouts below
  {
    const aH = spx(t, T_HELD0 - 0.02, T_HELD0 + 0.12) * (1 - spx(t, T_CLEAR - 0.06, T_CLEAR - 0.01));
    if (aH > 0.004) {
      const rel = t >= T_HELD1;
      mono(ctx, rel ? 'TIME RELEASED' : 'TIME HELD', 148, 392, { size: 13, color: rel ? '#FFD2C9' : PALE, alpha: 0.95 * aH, tracking: 7.0, weight: 500 });
      line(ctx, 148, 406, 148 + 268, 406, rel ? '#FFB6A4' : RED.hot, 0.5 * aH, 1);
      const beat = rel ? 1 : 0.86 + 0.14 * Math.sin(t * 2.2);
      mono(ctx, '00.00', 144, 466, { size: 62, color: PALE, alpha: 0.98 * beat * aH, tracking: 2.4, weight: 500 });
      mono(ctx, rel ? 'T−00.000  ·  206.000  ·  RELEASED' : 'T−00.000  ·  206.000  ·  HELD', 150, 492, { size: 9.5, color: '#FFB6A4', alpha: 0.82 * aH, tracking: 2.4, weight: 500 });
    }
  }
  // left readouts (y 560–650): CALL / ROUNDS / TONGUES / VERDICT
  {
    const ra = spx(t, T_FINAL - 0.02, T_FINAL + 0.22);
    if (ra > 0.004) {
      ctx.save(); ctx.globalAlpha *= ra;
      mono(ctx, 'CALL', 150, 566, { size: 9.5, color: RED.main, alpha: 0.9, tracking: 2.4, weight: 500 });
      mono(ctx, 'world.execute(me);', 250, 566, { size: 12, color: COL.white, alpha: 0.9, tracking: 0.8 });
      mono(ctx, 'ROUNDS', 150, 592, { size: 9.5, color: RED.main, alpha: 0.9, tracking: 2.4, weight: 500 });
      mono(ctx, '12', 250, 592, { size: 12, color: COL.white, alpha: 0.9, tracking: 1.2 });
      mono(ctx, 'TONGUES', 150, 618, { size: 9.5, color: RED.main, alpha: 0.9, tracking: 2.4, weight: 500 });
      mono(ctx, '06', 250, 618, { size: 12, color: COL.white, alpha: 0.9, tracking: 1.2 });
      mono(ctx, 'VERDICT', 150, 644, { size: 9.5, color: RED.main, alpha: 0.9, tracking: 2.4, weight: 500 });
      mono(ctx, '13 / 13', 250, 644, { size: 12, color: COL.white, alpha: 0.9, tracking: 1.2 });
      ctx.restore();
    }
  }
  // right readouts
  {
    const ra = spx(t, T_FINAL + 0.04, T_FINAL + 0.26);
    if (ra > 0.004) {
      ctx.save(); ctx.globalAlpha *= ra;
      const held = t >= T_HELD0 && t < T_HELD1;
      const rel = t >= T_HELD1;
      mono(ctx, 'LOVE', 1774, 570, { size: 9.5, color: RED.main, alpha: 0.9, align: 'right', tracking: 2.4, weight: 500 });
      mono(ctx, 'PROVEN  /  UNRESOLVED', 1774, 594, { size: 12, color: COL.amberHot, alpha: 0.84, align: 'right', tracking: 1.2 });
      mono(ctx, 'THREAD 011', 1774, 618, { size: 9.5, color: RED.main, alpha: 0.9, align: 'right', tracking: 2.4, weight: 500 });
      mono(ctx, 'CLOSED', 1774, 642, { size: 12, color: COL.white, alpha: 0.86, align: 'right', tracking: 1.6 });
      mono(ctx, 'T−00.00', 1774, 678, { size: 22, color: rel ? '#FFD2C9' : PALE, alpha: 0.95, align: 'right', tracking: 2.0, weight: 500 });
      mono(ctx, held ? '— HELD' : rel ? '— RELEASED' : '— FINAL', 1774, 700, { size: 10, color: RED.hot, alpha: 0.86, align: 'right', tracking: 3.0, weight: 500 });
      ctx.restore();
    }
  }
  // small centred verdict under the lyric: EXECUTION COMPLETE appears at 207.02
  {
    const aC = spx(t, 207.02, 207.12);
    if (aC > 0.004) {
      const ig = ctx.createLinearGradient(700, 0, 1220, 0);
      ig.addColorStop(0, rgba('#0A0605', 0)); ig.addColorStop(0.2, rgba('#0A0605', 0.74 * aC)); ig.addColorStop(0.8, rgba('#0A0605', 0.74 * aC)); ig.addColorStop(1, rgba('#0A0605', 0));
      ctx.save(); ctx.fillStyle = ig; ctx.fillRect(700, 666, 520, 46); ctx.restore();
      mono(ctx, 'EXECUTION COMPLETE', 960, 690, { size: 12, color: PALE, alpha: 0.95 * aC, align: 'center', tracking: 5.0, weight: 500 });
      line(ctx, 780, 704, 780 + 120 * aC, 704, RED.hot, 0.6 * aC, 1);
      line(ctx, 1140 - 120 * aC, 704, 1140, 704, RED.hot, 0.6 * aC, 1);
    }
  }
}

// bandKeyword-equivalent for the v9 EXECUTION band (uses common's bandKeyword if available)
function bandKeywordv9(ctx, t, o) {
  const { str, start, out, outDur = 0.22, maxSize = 252, maxW = 1620, label, index, tracking = 11, color = RED.hot, accent = RED.main, labelColor = RED.main, indexColor = RED.hot } = o;
  if (t < start) return;
  const a = 1 - easeInCubic(c01((t - out) / outDur));
  if (a <= 0.001) return;
  const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking }, maxW, maxSize);
  // backing
  ctx.save(); ctx.globalAlpha *= a;
  const g = ctx.createLinearGradient(0, 700, 0, 1010);
  g.addColorStop(0, rgba('#0A0605', 0)); g.addColorStop(0.28, rgba('#0A0605', 0.64)); g.addColorStop(0.66, rgba('#0A0605', 0.9)); g.addColorStop(1, rgba('#0A0605', 0.95));
  ctx.fillStyle = g; ctx.fillRect(0, 700, 1920, 320);
  const la = easeOutCubic(c01((t - start) / 0.24));
  line(ctx, 92, 748, 92 + 1736 * la, 748, '#6A2A22', 0.65, 1);
  line(ctx, 92, 748, 92 + 72 * la, 748, accent, 0.95, 1.8);
  mono(ctx, label || 'OUTPUT', 150, 731, { size: 11.5, color: labelColor, alpha: 0.9, tracking: 2.2, weight: 500 });
  mono(ctx, index || '', 1828, 731, { size: 10.5, color: indexColor, alpha: 0.6, align: 'right', tracking: 1.9 });
  ctx.restore();
  displayWord(ctx, str, 148, 956, t, start, {
    family: FONT.display, size, weight: 500, style: 'normal', tracking, color,
    stagger: 0.006, dur: 0.18, rise: 22, scale: 0.955, tOut: out, outDur,
  });
}

/* ================================================================== STATE 19 — ENDING SUMMARY / CALLBACK (207.18–211.90) */
const DCAMK = [
  // t, posx, posy, posz, tx, ty, tz, f, cx, cy, roll   (boot 2.15 → 2.80 camera, then a slow hold)
  [207.18, -1.70, 2.50, 1.30, 2.05, 1.80, 7.60, 1120, 1110, 468, 0.000],
  [207.90, -0.22, 2.74, 0.82, 2.05, 1.82, 7.60, 1138, 1110, 468, 0.010],
  [208.60, 0.50, 2.75, 0.50, 2.05, 1.82, 7.60, 1150, 1110, 468, 0.018],
  [210.20, 0.52, 2.75, 0.50, 2.05, 1.82, 7.60, 1150, 1110, 468, 0.018],
  [211.90, 0.53, 2.75, 0.50, 2.05, 1.82, 7.60, 1150, 1110, 468, 0.018],
];
function dCam(t) {
  const k = trk(DCAMK, t);
  // v10: 211.90 → 213.40 the hold keeps a barely-there life: a slow push-in (~4 px over 1.5 s), a hair of
  // rise & roll. The drift is EXACTLY 0 for t ≤ 211.90 → every v9 frame stays identical.
  const ex = t > 211.90 ? Math.min(1, (t - 211.90) / 1.50) : 0;
  const ee = ex * ex * (3 - 2 * ex);
  let cam = makeCamera({ pos: [k[0] + 0.010 * ee, k[1] - 0.003 * ee, k[2] - 0.026 * ee], target: [k[3], k[4], k[5]], f: k[6] + 3.2 * ee, cx: k[7], cy: k[8], roll: k[9] + 0.0022 * ee, near: 1.2, far: 40 });
  const sh = 0.022 * pulseFrom(t, 207.45, 0.14);
  if (sh > 0.0006) cam = shakeCam(cam, t, sh, 71, 30);
  return cam;
}
function dFront(t) {
  return 0.20 + 0.38 * spx(t, 207.20, 210.45);
}

const SUMMARY_ROWS = [
  { name: 'EXECUTION', tail: 'END OF LINE', t: 207.70 },
  { name: 'LOVE', tail: 'PROOF OF FEELING', t: 208.06 },
  { name: 'FRAGMENTS', tail: 'DISHEARTENED', t: 208.42 },
  { name: 'ISOLATION', tail: 'LEFT BEHIND', t: 208.78 },
  { name: 'SWITCH', tail: 'TRANCE', t: 209.12 },
  { name: 'DIMENSION', tail: 'LATTICE', t: 209.46 },
  { name: 'WORLD', tail: 'YOURS', t: 209.80 },
];
const ORIGIN_ROW_T = 207.74;

function drawSummaryScene(ctx, t, cam) {
  const front = dFront(t);
  const pc = cam.project(FC) || [1110, 474, 7.3];
  // healing: 207.18 → 207.62 (the cut wire closes, the seed re-lights at 207.45)
  const heal = spx(t, 207.18, 207.62);
  const relight = pulseFrom(t, 207.45, 0.20);
  // v10: the closing hold breathes from 211.88 on (exactly 0 before → v9 frames untouched).
  const alive = spx(t, 211.88, 212.00);
  const br1 = Math.sin(t * 1.9), br2 = Math.sin(t * 2.1 + 0.6);
  // backdrop
  base(ctx, t, { grid: 0.40, warm: 0.16 + 0.06 * spx(t, 207.3, 208.2) });
  softGlow(ctx, pc[0], pc[1], 660, COL.green, 0.10 + 0.035 * relight + 0.014 * alive * br1);
  softGlow(ctx, pc[0], pc[1], 320, COL.greenHot, 0.055 + 0.06 * relight + 0.010 * alive * br1);
  softGlow(ctx, pc[0], pc[1], 200, COL.white, 0.045 + 0.08 * relight + 0.008 * alive * br2);
  softGlow(ctx, pc[0], pc[1], 260, PALE, 0.05 * (1 - spx(t, 207.18, 207.7)));
  dust3(ctx, cam, t, { n: 56, spread: [13, 5.5, 13], center: [2.0, 1.7, 7.4], color: COL.green, alpha: 0.30, size: 1.45, drift: 0.22, seed: 5 });

  const heals = { red: 0, front, heal, crack: 1 - heal, relight, inA: 1, tPulse: t, breathe: alive };
  drawBootWorld(ctx, cam, t, heals);

  // v10: slow drifting motes / embers around the line during the extended hold (rise slowly, fade in & out)
  if (alive > 0.004) {
    for (let j = 0; j < 24; j++) {
      const h1 = hash1(j * 4.7 + 2.1), h2 = hash1(j * 7.3 + 5.5), h3 = hash1(j * 2.9 + 9.3);
      const span = 3.4;
      const yY = (((t - 211.9) * (0.10 + 0.16 * h2) + h1 * span) % span + span) % span;
      const P = [BC[0] + (h2 - 0.5) * 5.4 + 0.28 * Math.sin(t * 0.55 + j * 1.3), BC[1] - 0.25 + yY * 0.92, BC[2] + 0.45 + (h3 - 0.5) * 2.4 + 0.2 * Math.cos(t * 0.4 + j)];
      const pp = cam.project(P); if (!pp) continue;
      const a = alive * (0.20 + 0.42 * h3) * Math.sin(clamp(yY / span) * PI);
      if (a <= 0.012) continue;
      dot(ctx, pp[0], pp[1], 1.1 + 1.5 * h2, j % 5 === 0 ? COL.white : (j % 2 ? COL.greenHot : PALE), Math.min(0.85, a));
    }
  }

  // heal sparkle: a warm vertical seam at the cut re-fusing (207.18–207.56)
  {
    const a = spx(t, 207.18, 207.24) * (1 - spx(t, 207.42, 207.62));
    if (a > 0.01) {
      const A = cam.project([FC[0], FC[1] - 0.9, FC[2] + 0.2]), B = cam.project([FC[0], FC[1] + 0.9, FC[2] + 0.2]);
      if (A && B) {
        ctx.save(); ctx.strokeStyle = rgba(PALE, 0.55 * a); ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
        ctx.strokeStyle = rgba(COL.white, 0.95 * a); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); ctx.restore();
        glowAt(ctx, pc[0], pc[1], 60 + 70 * (1 - heal), PALE, 0.7 * a);
      }
      for (let j = 0; j < 12; j++) {
        const h1 = hash1(j * 3.3 + 2), h2 = hash1(j * 5.7 + 6);
        const p = cam.project([FC[0] + (h1 - 0.5) * 1.1, FC[1] - 0.2 + (h2 - 0.3) * 1.6 * heal, FC[2] + 0.25]);
        if (p) dot(ctx, p[0] + Math.sin(t * 9 + j) * 4, p[1] - 24 * h2 * (1 - a * 0.4), 1.4 + 1.4 * h2, j % 3 === 0 ? COL.white : COL.greenHot, 0.8 * a);
      }
    }
  }
  // re-light ring burst at 207.45
  {
    const q = c01((t - 207.45) / 0.48);
    if (q > 0.004 && q < 1) { ring(ctx, pc[0], pc[1], 50 + 260 * easeOutCubic(q), q < 0.5 ? PALE : COL.greenHot, 0.5 * (1 - q), 2.0); }
  }
}

function drawSummaryType(ctx, t, cam, info) {
  const front = info.front;
  // overline
  overline(ctx, 'AFTER / 19', 'REWIND / CALLBACK', 1, COL.greenHot, 'ALL THINGS RETURN  ·  LOOP 00');

  /* ---------------- ending ledger (207.36 → 210.36) ---------------- */
  const aL = spx(t, 207.34, 207.58) * (1 - spx(t, 210.02, 210.28));
  if (aL > 0.004) {
    const sg = ctx.createLinearGradient(40, 0, 860, 0);
    sg.addColorStop(0, rgba('#050A08', 0.88 * aL)); sg.addColorStop(0.55, rgba('#050A08', 0.72 * aL)); sg.addColorStop(0.82, rgba('#050A08', 0.32 * aL)); sg.addColorStop(1, rgba('#050A08', 0));
    ctx.save(); ctx.fillStyle = sg; ctx.fillRect(30, 262, 880, 500); ctx.restore();
    mono(ctx, '◀◀', 148, 296, { size: 11.5, color: COL.greenHot, alpha: 0.95 * aL, tracking: 1.6, weight: 500 });
    mono(ctx, 'REWIND COMPLETE', 180, 296, { size: 11.5, color: COL.greenHot, alpha: 0.95 * aL, tracking: 3.2, weight: 500 });
    mono(ctx, 'ENDING SUMMARY / 19', 700, 296, { size: 9.5, color: COL.whiteDim, alpha: 0.66 * aL, align: 'right', tracking: 2.2, weight: 500 });
    line(ctx, 148, 312, 700, 312, COL.greenHot, 0.36 * aL, 1);
    // WORLDS RETURNED 0k / 07 + 7 boxes
    const lit = SUMMARY_ROWS.filter(r => t >= r.t).length;
    const tot = String(lit).padStart(2, '0');
    const aW = spx(t, 207.48, 207.72);
    if (aW > 0.004) {
      mono(ctx, 'WORLDS RETURNED', 148, 352, { size: 10, color: COL.green, alpha: 0.86 * aW * aL, tracking: 2.8, weight: 500 });
      mono(ctx, `${tot} / 07`, 146, 400, { size: 44, color: lit >= 7 ? COL.white : COL.greenHot, alpha: 0.98 * aW * aL, tracking: 2.0, weight: 500 });
      for (let i = 0; i < 7; i++) {
        const on = t >= SUMMARY_ROWS[i].t;
        const x = 384 + i * 24, y = 382;
        ctx.save();
        if (on) { ctx.fillStyle = rgba(COL.greenHot, 0.95 * aW * aL); ctx.fillRect(x, y, 12, 12); }
        ctx.strokeStyle = rgba(on ? COL.greenHot : COL.greenDim, (on ? 0.9 : 0.7) * aW * aL); ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.5, y + 0.5, 11, 11);
        ctx.restore();
      }
      if (lit >= 7) { const q = pulseFrom(t, 209.80, 0.22); if (q > 0.01) { line(ctx, 148, 414, 148 + 500, 414, COL.greenHot, 0.5 * q * aL, 1.4); } }
    }
    // 7 world rows
    for (let i = 0; i < 7; i++) {
      const r = SUMMARY_ROWS[i];
      const ap = spx(t, 207.56 + i * 0.05, 207.80 + i * 0.05);
      if (ap <= 0.004) continue;
      const on = t >= r.t;
      const fl = pulseFrom(t, r.t, 0.20);
      const y = 462 + i * 26;
      ctx.save();
      const bx = 148, by = y - 10;
      if (on) { ctx.fillStyle = rgba(mix(COL.greenHot, COL.white, 0.5 * fl), 0.95 * ap * aL); ctx.fillRect(bx, by, 10, 10); }
      ctx.strokeStyle = rgba(on ? COL.greenHot : COL.greenDim, (on ? 0.9 : 0.6) * ap * aL); ctx.lineWidth = 1.2; ctx.strokeRect(bx + 0.5, by + 0.5, 9, 9);
      ctx.restore();
      mono(ctx, String(i + 1).padStart(2, '0'), 176, y, { size: 9, color: on ? COL.greenHot : COL.greenDim, alpha: (on ? 0.9 : 0.6) * ap * aL, tracking: 1.8, weight: 500 });
      mono(ctx, r.name, 212, y, { size: 13, color: on ? COL.white : COL.whiteDim, alpha: (on ? 0.96 : 0.55) * ap * aL, tracking: 1.9, weight: 500 });
      mono(ctx, '— ' + r.tail, 372, y, { size: 11, color: on ? COL.whiteDim : COL.greenDim, alpha: (on ? 0.78 : 0.5) * ap * aL, tracking: 1.6 });
      mono(ctx, on ? 'RETURNED' : '· · ·', 700, y, { size: 9, color: on ? mix(COL.greenHot, COL.white, 0.5 * fl) : COL.greenDim, alpha: (on ? 0.85 : 0.5) * ap * aL, align: 'right', tracking: 2.2, weight: 500 });
    }
    // ORIGIN row
    {
      const ap = spx(t, 207.66, 207.86);
      const on = t >= ORIGIN_ROW_T;
      const fl = pulseFrom(t, ORIGIN_ROW_T, 0.22);
      if (ap > 0.004) {
        const y = 462 + 7 * 26 + 10;
        ctx.save();
        if (on) { ctx.fillStyle = rgba(mix(PALE, COL.white, 0.5 * fl), 0.95 * ap * aL); ctx.fillRect(148, y - 10, 10, 10); }
        ctx.strokeStyle = rgba(on ? PALE : COL.greenDim, (on ? 0.92 : 0.6) * ap * aL); ctx.lineWidth = 1.2; ctx.strokeRect(148.5, y - 9.5, 9, 9);
        ctx.restore();
        mono(ctx, '00', 176, y, { size: 9, color: PALE, alpha: 0.9 * ap * aL, tracking: 1.8, weight: 500 });
        mono(ctx, 'ORIGIN  —  THE FIRST LINE', 212, y, { size: 13, color: PALE, alpha: 0.97 * ap * aL, tracking: 1.9, weight: 500 });
        mono(ctx, on ? 'RESTORED' : '· · ·', 700, y, { size: 9, color: mix(COL.greenHot, COL.white, 0.5 * fl), alpha: 0.88 * ap * aL, align: 'right', tracking: 2.2, weight: 500 });
      }
    }
    // chain 17 → 12 → 09 → 04 → 00
    {
      const ap = spx(t, 207.90, 208.10);
      const done = spx(t, 209.82, 210.02);
      if (ap > 0.004) {
        const y = 686;
        for (let i = 0; i < 5; i++) {
          const x = 148 + i * 77;
          const was = [207.90, 208.50, 209.30, 209.90, 208.00][i];
          const on = t >= was;
          mono(ctx, CHAIN5[i], x, y, { size: on ? 24 : 22, color: on ? mix(COL.whiteDim, COL.greenHot, done) : COL.greenDim, alpha: (on ? 0.92 : 0.55) * ap * aL, tracking: 1.6, weight: on ? 500 : 400 });
          if (i < 4) mono(ctx, '→', x + 36, y - 2, { size: 15, color: COL.whiteDim, alpha: 0.42 * ap * aL, tracking: 0 });
        }
      }
    }
    // closing lines
    {
      const ap = spx(t, 209.84, 210.06);
      if (ap > 0.004) {
        mono(ctx, 'MEMORY 000   ·   LOOP 00   ·   REWIND COMPLETE', 150, 718, { size: 10.5, color: COL.whiteDim, alpha: 0.82 * ap * aL, tracking: 2.4, weight: 500 });
        mono(ctx, '12 ROUNDS   ·   06 TONGUES   ·   13 VERDICT   ·   EXECUTION COMPLETE', 150, 742, { size: 10.5, color: COL.greenMid, alpha: 0.9 * ap * aL, tracking: 2.4, weight: 500 });
      }
    }
  }

  /* ---------------- right column: summary tally (207.5 → 210.3) ---------------- */
  // moved to the top-right safe zone (x ≈ 1580–1840, y 248–382): clear of the riser wire, the gate post and the mast
  const aR = spx(t, 207.50, 207.74) * (1 - spx(t, 210.02, 210.26));
  if (aR > 0.004) {
    const litN = SUMMARY_ROWS.filter(r => t >= r.t).length;
    mono(ctx, '◀◀  ENDING SUMMARY', 1840, 252, { size: 10.5, color: COL.greenHot, alpha: (0.62 + 0.38 * Math.abs(Math.sin(t * 4.6))) * aR, align: 'right', tracking: 2.4, weight: 500 });
    mono(ctx, `WORLDS RETURNED  ${String(litN).padStart(2, '0')} / 07`, 1840, 278, { size: 10, color: litN >= 7 ? COL.white : COL.whiteDim, alpha: (litN >= 7 ? 0.9 : 0.72) * aR, align: 'right', tracking: 2.2, weight: 500 });
    mono(ctx, 'MEMORY 000  ·  LOOP 00', 1840, 302, { size: 10, color: COL.whiteDim, alpha: 0.60 * spx(t, 207.7, 207.95) * aR, align: 'right', tracking: 2.2, weight: 500 });
    const aR2 = spx(t, 209.84, 210.04);
    if (aR2 > 0.004) {
      mono(ctx, '12 ROUNDS  ·  06 TONGUES  ·  13 VERDICT', 1840, 338, { size: 10, color: COL.whiteDim, alpha: 0.74 * aR2 * aR, align: 'right', tracking: 2.0, weight: 500 });
      mono(ctx, 'EXECUTION COMPLETE', 1840, 362, { size: 10, color: COL.greenMid, alpha: 0.90 * aR2 * aR, align: 'right', tracking: 2.6, weight: 500 });
    }
  }
  /* ---------------- big verdict word: EXECUTION COMPLETE (209.72 → 210.30) ---------------- */
  {
    const aB = spx(t, 209.70, 209.90) * (1 - spx(t, 210.26, 210.44));
    if (aB > 0.004) {
      ctx.save(); ctx.globalAlpha *= aB;
      const g = ctx.createLinearGradient(0, 790, 0, 1005);
      g.addColorStop(0, rgba('#050A08', 0)); g.addColorStop(0.32, rgba('#050A08', 0.72)); g.addColorStop(1, rgba('#050A08', 0.92));
      ctx.fillStyle = g; ctx.fillRect(0, 772, 1920, 248);
      ctx.restore();
      const size = fitSize(ctx, 'EXECUTION COMPLETE', { family: FONT.display, weight: 500, style: 'normal', tracking: 5 }, 1180, 98);
      displayWord(ctx, 'EXECUTION COMPLETE', 960, 906, t, 209.72, {
        size, tracking: 5, color: COL.white, weight: 500, align: 'center',
        stagger: 0.012, dur: 0.30, rise: 18, scale: 0.965, shadow: 'rgba(139,240,174,0.22)',
        tOut: 210.26, outDur: 0.16,
      });
    }
  }

  /* ---------------- final header + big lyric (210.30 → 211.90) ---------------- */
  {
    const aH = spx(t, 210.34, 210.60);
    if (aH > 0.004) {
      const sg = ctx.createLinearGradient(40, 0, 840, 0);
      sg.addColorStop(0, rgba('#050A08', 0.82 * aH)); sg.addColorStop(0.55, rgba('#050A08', 0.62 * aH)); sg.addColorStop(1, rgba('#050A08', 0));
      ctx.save(); ctx.fillStyle = sg; ctx.fillRect(30, 250, 840, 256); ctx.restore();
      mono(ctx, '◀◀', 148, 296, { size: 11.5, color: COL.greenHot, alpha: 0.95 * aH, tracking: 1.6, weight: 500 });
      mono(ctx, 'REWIND COMPLETE', 180, 296, { size: 11.5, color: COL.greenHot, alpha: 0.95 * aH, tracking: 3.2, weight: 500 });
      mono(ctx, 'MEMORY 000  ·  LOOP 00', 700, 296, { size: 9.5, color: COL.whiteDim, alpha: 0.6 * aH, align: 'right', tracking: 2.2, weight: 500 });
      line(ctx, 148, 312, 700, 312, COL.greenHot, 0.36 * aH, 1);
    }
    const aL = spx(t, T_SWITCH - 0.06, T_SWITCH + 0.12);
    if (aL > 0.004) {
      const words = [
        { s: 'Switch', t: T_SWITCH, c: COL.white }, { s: 'on', t: T_SWITCH + 0.11, c: COL.white }, { s: 'the', t: T_SWITCH + 0.19, c: COL.white },
        { s: 'power', t: T_SWITCH + 0.27, c: COL.greenHot }, { s: 'line.', t: T_SWITCH + 0.37, c: COL.white },
      ];
      const size = 92, x = 146, y = 386, tracking = 0.2;
      const str = words.map(w => w.s).join(' ');
      const sz = Math.min(size, fitSize(ctx, str, { family: FONT.serif, weight: 400, style: 'italic', tracking }, 662, size));
      setFont(ctx, { family: FONT.serif, size: sz, weight: 400, style: 'italic' }); setTracking(ctx, tracking);
      const spc = ctx.measureText(' ').width; setTracking(ctx, 0);
      const ws = words.map(w => { setFont(ctx, { family: FONT.serif, size: sz, weight: 400, style: 'italic' }); setTracking(ctx, tracking); const ww = ctx.measureText(w.s).width; setTracking(ctx, 0); return ww; });
      let cx = x;
      ctx.save(); ctx.globalAlpha *= aL;
      for (let i = 0; i < words.length; i++) {
        const w = words[i];
        const p = easeOutCubic(c01((t - w.t) / 0.24));
        if (p > 0) {
          const dy = (1 - p) * 14;
          ctx.save(); ctx.beginPath(); ctx.rect(cx - 4, y + dy - sz * 1.3, ws[i] + 10, sz * 1.9); ctx.clip();
          ctx.fillStyle = 'rgba(3,7,5,0.72)'; ctx.font = `italic 400 ${sz}px ${FONT.serif}`; ctx.letterSpacing = `${tracking}px`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(w.s, cx + 1.5, y + dy + 2);
          ctx.fillStyle = rgba(w.c, 0.95 * p); ctx.fillText(w.s, cx, y + dy); ctx.restore();
        }
        cx += ws[i] + spc;
      }
      ctx.restore();
    }
    // readout + anchored tags
    const aRd = spx(t, T_SWITCH + 0.20, T_SWITCH + 0.46);
    if (aRd > 0.004) {
      const pct = String(Math.round(front * 100)).padStart(3, '0');
      mono(ctx, `SEED 00   ·   TAP 057 V   ·   DOME ${pct} %   ·   NUCLEUS LIT`, 148, 432, { size: 10, color: COL.greenMid, alpha: 0.86 * aRd, tracking: 2.3, weight: 500 });
    }
    const aT = spx(t, T_SWITCH + 0.10, T_SWITCH + 0.42);
    if (aT > 0.004) {
      const pS = cam.project(BC);
      if (pS) {
        line(ctx, 1238, 300, pS[0] + 34, pS[1] - 44, COL.green, 0.5 * aT, 1);
        mono(ctx, 'NUCLEUS / 00', 1244, 296, { size: 10, color: COL.greenHot, alpha: 0.9 * aT, tracking: 2.1, weight: 500 });
        dot(ctx, pS[0] + 34, pS[1] - 44, 2.4, COL.greenHot, 0.9 * aT);
      }
      const cF = cam.project([BC[0] + 1.18, BC[1] - B_RD + 2 * B_RD * front, BC[2] + 0.55]);
      if (cF) {
        line(ctx, cF[0] + 16, cF[1] - 12, cF[0] + 62, cF[1] - 42, COL.amberHot, 0.46 * aT, 1);
        mono(ctx, `DOME / ${String(Math.round(front * 100)).padStart(3, '0')} %`, cF[0] + 68, cF[1] - 46, { size: 10, color: COL.amberHot, alpha: 0.86 * aT, tracking: 2.1, weight: 500 });
      }
      const pTap = cam.project(bRail(B_TAP, 0, 0.02));
      if (pTap) {
        line(ctx, pTap[0] + 26, pTap[1] + 12, pTap[0] + 60, pTap[1] + 34, COL.green, 0.46 * aT, 1);
        mono(ctx, 'TAP / 057 V', pTap[0] + 66, pTap[1] + 44, { size: 10, color: COL.greenMid, alpha: 0.82 * aT, tracking: 2.1, weight: 500 });
      }
    }
    // prompt `> world.execute(me);` typed 210.40–210.86 + blinking cursor
    {
      const cmd = 'world.execute(me);';
      const size = 30, cw = measureText(ctx, cmd, { family: FONT.mono, size, weight: 400, tracking: 1.3 }).width;
      const total = cw + 52;
      const x0 = 960 - total / 2, y = 930;
      const p = easeOutCubic(c01((t - 210.40) / 0.46));
      const aP = spx(t, 210.38, 210.50);
      if (aP > 0.004 && p > 0.002) {
        ctx.save(); ctx.globalAlpha *= aP;
        const sg = ctx.createLinearGradient(560, 0, 1360, 0);
        sg.addColorStop(0, rgba('#050A08', 0)); sg.addColorStop(0.25, rgba('#050A08', 0.62)); sg.addColorStop(0.75, rgba('#050A08', 0.62)); sg.addColorStop(1, rgba('#050A08', 0));
        ctx.fillStyle = sg; ctx.fillRect(520, 892, 880, 96);
        mono(ctx, '>', x0, y, { size, color: COL.greenHot, alpha: 0.95, weight: 500, tracking: 1 });
        ctx.save(); ctx.beginPath(); ctx.rect(x0 + 38, y - 34, cw * p + 2, 46); ctx.clip();
        mono(ctx, cmd, x0 + 40, y, { size, color: COL.white, alpha: 0.96, weight: 400, tracking: 1.3 });
        ctx.restore();
        const curX = x0 + 40 + cw * p + 3;
        const blink = 0.28 + 0.72 * Math.pow(0.5 + 0.5 * Math.sin((t - 211.24) * 7.2), 2);
        ctx.save(); ctx.fillStyle = rgba(COL.greenHot, (p < 1 ? 0.95 : blink)); ctx.fillRect(curX, y - 25, 15, 30); ctx.restore();
        ctx.restore();
      }
      const aC = spx(t, 210.28, 210.56);
      if (aC > 0.004) {
        ctx.save(); ctx.globalAlpha *= aC;
        const ig2 = ctx.createLinearGradient(500, 0, 1420, 0);
        ig2.addColorStop(0, rgba('#050A08', 0)); ig2.addColorStop(0.16, rgba('#050A08', 0.80)); ig2.addColorStop(0.84, rgba('#050A08', 0.80)); ig2.addColorStop(1, rgba('#050A08', 0));
        ctx.fillStyle = ig2; ctx.fillRect(500, 950, 920, 40);
        mono(ctx, 'ALL THINGS RETURN   ·   WORLDS RETURNED 07 / 07   ·   MEMORY 000   ·   LOOP 00   ·   REWIND COMPLETE', 960, 968, { size: 9.0, color: mix(COL.greenMid, COL.white, 0.35), alpha: 0.96, align: 'center', tracking: 2.1, weight: 500 });
        line(ctx, 760, 982, 1040, 982, COL.green, 0.26, 1);
        ctx.restore();
      }
    }
    // right margin: loop marker (top-right, clear of the mast)
    {
      const aH = spx(t, 210.44, 210.72);
      if (aH > 0.004) {
        const alive = spx(t, 211.88, 212.00);
        const beat = 0.5 + 0.5 * Math.sin((t - 211.0) * 1.3);
        const pulseA = 0.45 + 0.32 * beat + 0.11 * alive * Math.sin(t * 2.3);
        dot(ctx, 1794, 286, 3.0 + 0.55 * alive * beat, COL.greenHot, Math.min(1, pulseA) * aH);
        mono(ctx, 'LOOP 00', 1782, 286, { size: 10, color: COL.greenMid, alpha: Math.min(0.99, 0.86 + 0.11 * alive * Math.sin((t - 211.0) * 1.3 + 0.4)) * aH, align: 'right', tracking: 2.4, weight: 500 });
        mono(ctx, 'BEGIN AGAIN', 1782, 304, { size: 9, color: COL.greenDim, alpha: (0.72 + 0.14 * alive * beat) * aH, align: 'right', tracking: 2.0 });
      }
    }
  }
}
const CHAIN5 = ['17', '12', '09', '04', '00'];

function drawSummary(ctx, t) {
  const cam = dCam(t);
  drawSummaryScene(ctx, t, cam);
  drawSummaryType(ctx, t, cam, { front: dFront(t) });
}

export function drawFinale(ctx, t) {
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (t < T_CLEAR) drawLastExecution(ctx, t);
  else drawSummary(ctx, Math.min(t, T_END - 0.0005));
  ctx.restore();
}

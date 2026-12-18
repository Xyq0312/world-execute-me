// ACT II — SIMULATION / WORLD ONLINE / WORLD ENGINE (14.62 – 29.52 s, instrumental)
import {
  W, H, COL, TAU, PI, clamp, lerp, remap, smooth, easeInCubic, easeOutCubic, easeOutQuart, easeOutQuint,
  easeInOutCubic, easeInOutQuint, easeOutExpo, win, fadeIn, fadeOut, rgba, mixHex,
  FONT, text, mono, sans, displayWord, fitSize, line, polyline, dot, ring, cross, cornerBrackets,
  arrowHead, readout, ruler, measureText, setFont, setTracking, hash1, hash2, noise1, makeDotGrid,
} from './lib.js';
import { CUE, SECTION, pulseAt, energyAt, ACCENTS_SORTED, BEATS } from './timeline.js';

let VIG = null, DOTS = null;
export function initWorld(vignette, dots) { VIG = vignette; DOTS = dots; }

const C2 = (x, y) => [x, y];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

function makeCam(pos, target, f) {
  const forward = norm3(sub(target, pos));
  const right = norm3(cross3([0, 1, 0], forward));
  const up = cross3(forward, right);
  const depth = (P) => dot3(sub(P, pos), forward);
  const project = (P) => {
    const d = sub(P, pos);
    const zc = dot3(d, forward);
    if (zc < 0.25) return null;
    const xc = dot3(d, right), yc = dot3(d, up);
    return [960 + (xc / zc) * f, 540 - (yc / zc) * f, zc];
  };
  return { pos, forward, right, up, f, depth, project };
}

function overline(ctx, code, label, t, a, b, color = COL.green) {
  const alpha = win(t, a, b, 0.3, 0.25);
  if (alpha <= 0) return;
  const x = 150, y = 202;
  ctx.save(); ctx.globalAlpha = alpha;
  dot(ctx, x + 4, y - 4, 3, color, 0.95);
  ctx.save(); ctx.strokeStyle = rgba(color, 0.32); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + 4, y - 4, 7.5, 0, TAU); ctx.stroke(); ctx.restore();
  mono(ctx, code, x + 20, y, { size: 12, color, weight: 500, tracking: 2.6 });
  const cw = measureText(ctx, code, { family: FONT.mono, size: 12, weight: 500, tracking: 2.6 }).width;
  line(ctx, x + 20 + cw + 14, y - 4, x + 20 + cw + 44, y - 4, color, 0.6, 1);
  mono(ctx, label, x + 20 + cw + 58, y, { size: 11.5, color: COL.whiteDim, alpha: 0.78, tracking: 2.2 });
  ctx.restore();
}

// typed line helper: draws `str` revealed to proportion p, with a block cursor when active
function typedLine(ctx, str, x, y, p, o = {}) {
  const { size = 23, color = COL.white, dim = COL.greenMid, alpha = 1, cursor = false, weight = 400, tracking = 0.4 } = o;
  if (p <= 0 || alpha <= 0) return 0;
  setFont(ctx, { family: FONT.mono, size, weight, style: 'normal' }); setTracking(ctx, tracking);
  const fullW = ctx.measureText(str).width;
  const targetW = fullW * clamp(p);
  ctx.save();
  ctx.beginPath(); ctx.rect(x - 4, y - size * 1.15, targetW + 8, size * 1.7); ctx.clip();
  ctx.fillStyle = rgba(color, alpha); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.restore();
  if (p < 1 && cursor) {
    const cw = ctx.measureText(str.slice(0, Math.ceil(str.length * p))).width;
    const blink = Math.floor(performance.now() / 400) % 2; // not used in render; deterministic below
    ctx.fillStyle = rgba(COL.greenHot, alpha * 0.9);
    ctx.fillRect(x + targetW + 2, y - size * 0.86, size * 0.56, size * 1.02);
  }
  setTracking(ctx, 0);
  return fullW;
}

// typed deterministic cursor (no clock): on while expected work is happening
function typed(ctx, str, x, y, p, o = {}) {
  const { size = 23, color = COL.white, accent = COL.green, dim = COL.greenMid, alpha = 1, weight = 400, tracking = 0.3, cursorOn = null } = o;
  if (p <= 0 || alpha <= 0) return 0;
  setFont(ctx, { family: FONT.mono, size, weight, style: 'normal' }); setTracking(ctx, tracking);
  const fullW = ctx.measureText(str).width;
  const visW = fullW * clamp(p);
  ctx.save();
  ctx.beginPath(); ctx.rect(x - 4, y - size * 1.18, visW + 8, size * 1.8); ctx.clip();
  ctx.fillStyle = rgba(color, alpha); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.restore();
  if (p < 1 || cursorOn) {
    if (p < 1 || cursorOn) {
      ctx.save(); ctx.fillStyle = rgba(accent, alpha * 0.92);
      ctx.fillRect(x + visW + 2, y - size * 0.85, size * 0.56, size * 1.03); ctx.restore();
    }
  }
  setTracking(ctx, 0);
  return fullW;
}

/* ============================================================
   PHASE 1 — the world field (14.62 → 22.8)
   ============================================================ */
function terrainH(x, z, t, energy) {
  const d = Math.hypot(x - 2.0, z - 7.6);
  let h = 0.24 * Math.sin(0.62 * x + 0.82 * z - t * 1.18);
  h += 0.18 * Math.sin(1.02 * z + 0.32 * x - t * 0.86 + 1.3);
  h += 0.15 * Math.sin(0.46 * x - 0.62 * z + t * 0.72 + 0.4);
  h += 0.30 * Math.exp(-((x - 2.0) ** 2) / 22 - ((z - 9.4) ** 2) / 34) * (0.72 + 0.28 * Math.sin(t * 1.45 + 0.3));
  h += 0.10 * Math.sin(d * 1.55 - t * 2.4) * Math.exp(-d * 0.24);
  return -0.64 + h * (0.78 + 0.38 * energy);
}

function ringBasis(n) {
  const a = Math.abs(n[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0];
  const u = norm3(cross3(n, a));
  const v = norm3(cross3(n, u));
  return [u, v];
}

function ring3DPoint(C, r, u, v, ang) {
  return [C[0] + (u[0] * Math.cos(ang) + v[0] * Math.sin(ang)) * r,
          C[1] + (u[1] * Math.cos(ang) + v[1] * Math.sin(ang)) * r,
          C[2] + (u[2] * Math.cos(ang) + v[2] * Math.sin(ang)) * r];
}

// Draw a 3D ring in two passes (behind / in front of the central sphere).
function ringPass(ctx, cam, C, r, normal, spin, pass, o = {}) {
  const { color = COL.green, alpha = 0.5, width = 1.2, segs = 150, tickEvery = 0, tickLen = 0.055, dash = null, fixedAlpha = null } = o;
  const n = norm3(normal);
  const [u, v] = ringBasis(n);
  const zcC = cam.depth(C);
  const toDraw = [];
  for (let i = 0; i < segs; i++) {
    const a0 = spin + (i / segs) * TAU, a1 = spin + ((i + 1) / segs) * TAU;
    const A = ring3DPoint(C, r, u, v, a0), B = ring3DPoint(C, r, u, v, a1);
    const za = cam.depth(A), zb = cam.depth(B);
    const zmid = (za + zb) / 2;
    if (pass === 'back' && zmid < zcC) continue;
    if (pass === 'front' && zmid >= zcC) continue;
    const pa = cam.project(A), pb = cam.project(B);
    if (!pa || !pb) continue;
    const near = pass === 'front';
    let a = fixedAlpha != null ? fixedAlpha : alpha * (near ? 1.0 : 0.42);
    // fade lines near the horizon / far depth
    toDraw.push({ x1: pa[0], y1: pa[1], x2: pb[0], y2: pb[1], a });
  }
  // drawing batches with similar alpha could be optimised; per-segment is fine for our count
  ctx.save(); ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  for (const s of toDraw) {
    ctx.strokeStyle = rgba(color, s.a); ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
  }
  ctx.restore();
  if (tickEvery > 0) {
    const step = TAU / tickEvery;
    for (let i = 0; i < tickEvery; i++) {
      const a = spin + i * step;
      const A = ring3DPoint(C, r, u, v, a), B = ring3DPoint(C, r * (1 + tickLen), u, v, a);
      const zmid = (cam.depth(A) + cam.depth(B)) / 2;
      if (pass === 'back' && zmid < zcC) continue;
      if (pass === 'front' && zmid >= zcC) continue;
      const pa = cam.project(A), pb = cam.project(B);
      if (!pa || !pb) continue;
      const big = i % 5 === 0;
      line(ctx, pa[0], pa[1], pb[0], pb[1], color, (pass === 'front' ? 0.75 : 0.35) * (big ? 1 : 0.55), big ? 1.4 : 1);
    }
  }
}

function drawWorldSphere(ctx, cam, C, R, t, beat, markerPhase) {
  const pC = cam.project(C);
  if (!pC) return null;
  const rS = (R / pC[2]) * cam.f;
  const cx = pC[0], cy = pC[1];
  // --- back rings ---
  const rings = [
    { r: R * 1.62, n: [0.42, 1.0, 0.16], spin: t * 0.09 + 0.5, o: { color: COL.green, alpha: 0.6, width: 1.5, tickEvery: 60, tickLen: 0.042 } },
    { r: R * 1.86, n: [0.42, 1.0, 0.16], spin: -t * 0.045 + 1.7, o: { color: COL.greenMid, alpha: 0.4, width: 1, dash: [5, 12] } },
    { r: R * 1.38, n: [-0.65, 0.65, 0.38], spin: t * 0.13, o: { color: COL.blue, alpha: 0.52, width: 1.2, tickEvery: 36, tickLen: 0.035 } },
    { r: R * 1.28, n: [0.15, 1.0, -0.2], spin: -t * 0.06, o: { color: COL.green, alpha: 0.42, width: 1 } },
  ];
  for (const rg of rings) ringPass(ctx, cam, C, rg.r, rg.n, rg.spin, 'back', rg.o);

  // --- dark world silhouette ---
  ctx.save();
  const rg = ctx.createRadialGradient(cx - rS * 0.38, cy - rS * 0.42, rS * 0.05, cx + rS * 0.1, cy + rS * 0.14, rS * 1.2);
  rg.addColorStop(0, '#10291F'); rg.addColorStop(0.42, '#091914'); rg.addColorStop(0.8, '#04100C'); rg.addColorStop(1, '#020705');
  ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, rS * 0.995, 0, TAU); ctx.fill();
  ctx.restore();
  // halo
  ctx.save();
  const halo = ctx.createRadialGradient(cx, cy, rS * 0.9, cx, cy, rS * 1.55);
  halo.addColorStop(0, rgba(COL.green, 0.16 + 0.08 * beat)); halo.addColorStop(0.45, rgba(COL.green, 0.055)); halo.addColorStop(1, rgba(COL.green, 0));
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, rS * 1.55, 0, TAU); ctx.fill();
  ctx.restore();

  // --- globe wireframe ---
  const zcC = cam.depth(C);
  const segs = 110;
  function drawGlobeCircle(pts3, col, baseA, width) {
    let prev = null;
    for (let i = 0; i < pts3.length; i++) {
      const P = pts3[i]; const pp = cam.project(P);
      if (pp) {
        const far = cam.depth(P) > zcC;
        const a = baseA * (far ? 0.3 : 1.0);
        if (prev) {
          ctx.strokeStyle = rgba(col, a); ctx.lineWidth = width;
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pp[0], pp[1]); ctx.stroke();
        }
        prev = pp;
      } else prev = null;
    }
  }
  ctx.save(); ctx.lineCap = 'round';
  // latitudes
  for (let k = 1; k <= 7; k++) {
    const lat = -PI / 2 + k * PI / 8;
    const rr = R * Math.cos(lat), yy = R * Math.sin(lat);
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const a = i / segs * TAU;
      pts.push([C[0] + Math.cos(a) * rr, C[1] + yy, C[2] + Math.sin(a) * rr]);
    }
    drawGlobeCircle(pts, COL.green, k === 4 ? 0.85 : 0.52, k === 4 ? 1.6 : 1.05);
  }
  // longitudes
  for (let k = 0; k < 8; k++) {
    const phi = k * PI / 8;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const a = i / segs * TAU;
      pts.push([C[0] + Math.cos(a) * R * Math.cos(phi), C[1] + Math.sin(a) * R, C[2] + Math.cos(a) * R * Math.sin(phi)]);
    }
    drawGlobeCircle(pts, k === 0 ? COL.blue : COL.green, k === 0 ? 0.62 : 0.42, k === 0 ? 1.5 : 1);
  }
  // subtle axis sweep
  const sweep = (t * 0.5) % TAU;
  const sweepPts = [];
  for (let i = 0; i <= 55; i++) {
    const a = sweep + (i / 55) * 1.25;
    sweepPts.push([C[0] + Math.cos(a) * R * 0.42, C[1] + Math.sin(a) * R, C[2] + Math.sin(a) * R * 0.96]);
  }
  drawGlobeCircle(sweepPts, COL.greenHot, 0.52, 2.0);
  // meridian glow arc
  const gl = [];
  for (let i = 0; i <= 60; i++) {
    const a = -PI * 0.86 + (i / 60) * 1.25;
    gl.push([C[0] + Math.cos(a) * R, C[1] + Math.sin(a) * R * 0.98, C[2] + 0.25 * Math.cos(a)]);
  }
  drawGlobeCircle(gl, COL.greenHot, 0.85, 2.2);
  ctx.restore();

  // rim rings
  ring(ctx, cx, cy, rS, COL.green, 0.82, 1.9);
  ring(ctx, cx, cy, rS + 7, COL.green, 0.18 + 0.12 * beat, 1.2);
  ring(ctx, cx, cy, rS + 18 + 8 * beat, COL.green, 0.12 + 0.10 * beat, 1, 0, TAU, [2, 9]);
  // terminator arcs
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(COL.greenHot, 0.92); ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.arc(cx, cy, rS, -PI * 0.94, -PI * 0.56); ctx.stroke();
  ctx.strokeStyle = rgba(COL.blue, 0.7); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, rS, PI * 0.16, PI * 0.52); ctx.stroke();
  ctx.restore();

  // --- front rings ---
  for (const rg of rings) ringPass(ctx, cam, C, rg.r, rg.n, rg.spin, 'front', rg.o);

  // --- orbiting entities ---
  // elliptical orbit around the sphere, tilted like its main ring
  const orbitN = norm3([0.42, 1.0, 0.16]);
  const [ou, ov] = ringBasis(orbitN);
  const orbitR = R * 1.62;
  const mk = (ang, col, square) => {
    const O = ring3DPoint(C, orbitR, ou, ov, ang);
    const pp = cam.project(O);
    if (!pp) return;
    // short trail
    for (let k = 1; k <= 22; k++) {
      const a0 = ang - k * 0.034, a1 = ang - (k - 1) * 0.034;
      const P0 = cam.project(ring3DPoint(C, orbitR, ou, ov, a0)), P1 = cam.project(ring3DPoint(C, orbitR, ou, ov, a1));
      if (P0 && P1) line(ctx, P0[0], P0[1], P1[0], P1[1], col, 0.55 * (1 - k / 23) ** 1.6, 2.2);
    }
    const far = cam.depth(O) > zcC;
    dot(ctx, pp[0], pp[1], 14, col, 0.16);
    if (square) {
      ctx.save(); ctx.translate(pp[0], pp[1]); ctx.rotate(PI / 4 + t * 0.3); ctx.strokeStyle = rgba(COL.blueHot, 0.98); ctx.lineWidth = 2; ctx.fillStyle = rgba(COL.blue, 0.9); ctx.fillRect(-5.5, -5.5, 11, 11); ctx.strokeRect(-5.5, -5.5, 11, 11); ctx.restore();
    } else {
      dot(ctx, pp[0], pp[1], 6, COL.greenHot, 0.98);
      ring(ctx, pp[0], pp[1], 12 + 2 * beat, COL.green, 0.7, 1.4);
    }
    return pp;
  };
  const a0 = markerPhase;
  const pm = mk(a0, COL.green, false);
  const py = mk(a0 + 2.45, COL.blue, true);
  // chord + labels
  if (pm && py) {
    ctx.save(); ctx.setLineDash([3, 8]); ctx.strokeStyle = rgba(COL.whiteDim, 0.42); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pm[0], pm[1]); ctx.lineTo(py[0], py[1]); ctx.stroke(); ctx.restore();
    // label ME
    const lx = pm[0] + 30, ly = pm[1] - 22;
    line(ctx, pm[0] + 9, pm[1] - 8, lx - 5, ly + 5, COL.green, 0.5, 1);
    mono(ctx, 'ME', lx, ly, { size: 13, color: COL.greenHot, alpha: 0.96, weight: 500, tracking: 2.4 });
    mono(ctx, '01', lx + 38, ly, { size: 10.5, color: COL.greenMid, alpha: 0.8, tracking: 1.6 });
    // label YOU
    const ux = py[0] - 42, uy = py[1] + 30;
    line(ctx, py[0] - 8, py[1] + 8, ux + 26, uy - 6, COL.blue, 0.5, 1);
    mono(ctx, 'YOU', ux - 12, uy, { size: 13, color: COL.blueHot, alpha: 0.96, weight: 500, tracking: 2.4, align: 'right' });
    mono(ctx, '02', ux - 50, uy, { size: 10.5, color: COL.blueMid, alpha: 0.8, tracking: 1.6, align: 'right' });
  }
  return { cx, cy, rS };
}

function drawField(ctx, t, textFade = 1) {
  // deep sky
  ctx.save();
  if (VIG) ctx.drawImage(VIG, 0, 0); else { ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, W, H); }
  ctx.fillStyle = 'rgba(3,9,7,0.35)'; ctx.fillRect(0, 0, W, H);
  ctx.restore();

  const energy = energyAt(t);
  const u = smooth(clamp((t - SECTION.world) / 7.14));
  const beat = clamp(pulseAt(t, 0.15, ['kick', 'snare', 'hat'], 0.9));
  // camera dolly along the field
  const cam = makeCam(
    [0.75 * Math.sin(u * 1.5 + 0.2), 2.28 - 0.2 * u, -4.9 + 2.35 * easeInOutCubic(u)],
    [0.62, 1.06 + 0.08 * u, 7.3],
    1060 + 130 * u
  );
  const C = [2.05, 1.78 + 0.05 * Math.sin(t * 0.6), 7.6];
  const R = 2.12;

  // --- stars ---
  const starSeed = 17;
  for (let i = 0; i < 150; i++) {
    const sx = hash1(i * 3.17 + starSeed) * W;
    const sy = 96 + hash1(i * 7.71 + 2.2) * 380;
    const big = i % 17 === 0;
    const tw = 0.45 + 0.35 * Math.sin(t * (0.6 + hash1(i) * 1.2) + i * 2.1);
    dot(ctx, sx, sy, big ? 1.8 : 0.9 + 0.5 * hash1(i + 3), i % 7 === 0 ? COL.blue : COL.greenMid, (0.16 + 0.26 * hash1(i + 9)) * tw);
    if (big) { line(ctx, sx - 5, sy, sx + 5, sy, COL.green, 0.22 * tw, 1); line(ctx, sx, sy - 5, sx, sy + 5, COL.green, 0.22 * tw, 1); }
  }
  // faint celestial arcs in the sky
  ctx.save();
  ring(ctx, 1430, 230, 470, COL.greenMid, 0.085, 1, -2.1, -0.4);
  ring(ctx, 1430, 230, 486, COL.greenMid, 0.06, 1, 0.1, 1.2, [2, 12]);
  ring(ctx, 1430, 230, 380, COL.blueMid, 0.065, 1, -2.4, -1.1);
  ctx.restore();

  // --- atmosphere / horizon glow ---
  const hz = 458;
  let g = ctx.createLinearGradient(0, hz - 40, 0, hz + 240);
  g.addColorStop(0, 'rgba(42,118,91,0)'); g.addColorStop(0.26, `rgba(46,124,96,${0.14 + 0.08 * beat})`); g.addColorStop(0.5, 'rgba(16,48,37,0.22)'); g.addColorStop(1, 'rgba(5,12,9,0)');
  ctx.fillStyle = g; ctx.fillRect(0, hz - 40, W, 300);
  // horizon hairline
  let hg = ctx.createLinearGradient(0, 0, W, 0);
  hg.addColorStop(0, rgba(COL.green, 0)); hg.addColorStop(0.3, rgba(COL.green, 0.45)); hg.addColorStop(0.68, rgba(COL.green, 0.62)); hg.addColorStop(1, rgba(COL.green, 0));
  ctx.save(); ctx.fillStyle = hg; ctx.fillRect(0, hz - 0.5, W, 1.4); ctx.restore();

  // --- terrain ---
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const zs = []; // far-to-near constant-z curves
  const xMin = -13, xMax = 13, zMin = -2, zMax = 27;
  // constant-z lines (sweeping across x)
  for (let z = zMax; z >= zMin; z -= 1.04) {
    const pts = [];
    for (let x = xMin; x <= xMax; x += 0.52) {
      const h = terrainH(x, z, t, energy);
      pts.push([x, h, z]);
    }
    drawTerrainLine(ctx, cam, pts, z, t, beat, false);
  }
  // constant-x lines (depth lines)
  for (let x = xMin; x <= xMax; x += 0.8) {
    const pts = [];
    for (let z = zMin; z <= zMax; z += 0.52) {
      pts.push([x, terrainH(x, z, t, energy), z]);
    }
    drawTerrainLine(ctx, cam, pts, 9.0, t, beat, true);
  }
  ctx.restore();

  // --- armillary world ---
  const sph = drawWorldSphere(ctx, cam, C, R, t, beat, t * 0.62 + 0.35);

  // drop impact at the section change (15.090) — a clean, single outward bloom
  const dropT = t - SECTION.world;
  if (sph && dropT >= -0.05 && dropT < 1.2) {
    for (let k = 0; k < 3; k++) {
      const q = clamp((dropT - k * 0.09) / 0.85);
      if (q > 0 && q < 1) ring(ctx, sph.cx, sph.cy, sph.rS * 1.15 + 520 * easeOutCubic(q), k === 0 ? COL.greenHot : k === 1 ? COL.green : COL.blueHot, 0.34 * (1 - q), 1.8);
    }
    if (dropT >= 0) {
      const fl = Math.exp(-dropT / 0.16);
      ctx.fillStyle = rgba(COL.greenHot, 0.07 * fl); ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = rgba(COL.greenHot, 0.2 * fl); ctx.fillRect(0, hz - 1, W, 2.4);
    }
  }

  // beat ripples around the sphere
  if (sph) {
    for (let i = 0; i < ACCENTS_SORTED.length; i++) {
      const a = ACCENTS_SORTED[i]; if (a.t > t) continue; const dt = t - a.t;
      if (dt > 0.9) continue; if (a.s < 0.72) continue; if (a.k !== 'kick' && a.k !== 'snare' && a.k !== 'synth') continue;
      const rr = sph.rS * 1.38 + dt * 360;
      ring(ctx, sph.cx, sph.cy, rr, COL.green, 0.22 * a.s * (1 - dt / 0.9), 1.2);
    }
  }

  // --- text column ---
  ctx.save(); ctx.globalAlpha = textFade;
  overline(ctx, 'B.01', 'SIMULATION / WORLD, ONLINE', t, SECTION.world - 0.07, SECTION.engine - 0.12, COL.green);
  ctx.restore();
  ctx.save();
  const txtA = smooth(clamp((t - (SECTION.world - 0.02)) / 0.4)) * textFade;
  ctx.globalAlpha = txtA;
  // soft dark backing behind the text column for legibility over the field
  const tg = ctx.createLinearGradient(0, 0, 760, 0);
  tg.addColorStop(0, `rgba(3,8,6,${0.76 * textFade})`); tg.addColorStop(0.72, `rgba(3,8,6,${0.42 * textFade})`); tg.addColorStop(1, 'rgba(3,8,6,0)');
  ctx.fillStyle = tg; ctx.fillRect(0, 250, 760, 500);

  const lines = [
    { t: 15.16, s: 'world.startSimulation();', c: COL.white },
    { t: 16.42, s: 'simulation.state = RUNNING;', c: COL.whiteDim },
    { t: 17.80, s: 'entities = [ME, YOU];', c: COL.greenHot },
    { t: 19.40, s: 'orbit.bind(me, you);', c: COL.blueHot },
    { t: 21.02, s: 'phase = SEEKING(ENTANGLED);', c: COL.whiteDim },
  ];
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    if (t < ln.t - 0.05) continue;
    const p = easeOutCubic(clamp((t - ln.t) / 0.52));
    const y = 332 + i * 46;
    mono(ctx, String(i + 1).padStart(2, '0'), 150, y, { size: 11, color: COL.greenDim, alpha: 0.9, tracking: 1.2 });
    mono(ctx, '>', 182, y, { size: 20, color: COL.green, alpha: 0.72 });
    typed(ctx, ln.s, 204, y, p, { size: 22, color: ln.c, weight: 400, tracking: 0.2, cursorOn: p < 1 });
    if (p >= 1) {
      const ww = measureText(ctx, ln.s, { family: FONT.mono, size: 22, weight: 400, tracking: 0.2 }).width;
      mono(ctx, 'OK', 204 + ww + 20, y, { size: 10, color: COL.green, alpha: 0.8, tracking: 1.8 });
    }
  }
  // live readouts below
  const ra = smooth(clamp((t - 18.0) / 0.8));
  if (ra > 0) {
    ctx.save(); ctx.globalAlpha = ra * 0.95;
    line(ctx, 150, 590, 512, 590, COL.greenDim, 0.55, 1);
    const ent = clamp((t - 18.2) / 4.0);
    const ang = ((t * 0.62 + 0.35) * 180 / PI) % 360;
    const rows = [
      ['ENTITIES', '02', 'ME + YOU'],
      ['STATE', 'RUNNING', ''],
      ['ORBIT θ', `${(((t * 0.62 + 0.35) * 180 / PI) % 360).toFixed(1).padStart(5, '0')}°`, ''],
      ['ENTANGLEMENT', ent.toFixed(3), ''],
    ];
    for (let i = 0; i < rows.length; i++) {
      const y = 628 + i * 34;
      mono(ctx, rows[i][0], 150, y, { size: 11, color: COL.greenMid, alpha: 0.86, tracking: 2.0 });
      mono(ctx, rows[i][1], 332, y, { size: 15, color: i === 3 ? COL.greenHot : COL.white, alpha: 0.96, weight: 500, tracking: 1.2 });
      if (rows[i][2]) mono(ctx, rows[i][2], 452, y, { size: 10.5, color: COL.blue, alpha: 0.8, tracking: 1.5 });
    }
    // entanglement tiny bar
    line(ctx, 150, 786, 420, 786, COL.greenDim, 0.5, 1);
    line(ctx, 150, 786, 150 + 270 * ent, 786, COL.green, 0.9, 1.4);
    for (let i = 0; i <= 12; i++) line(ctx, 150 + i * 22.5, 782, 150 + i * 22.5, 790, COL.greenDim, 0.6, 1);
    ctx.restore();
  }
  ctx.restore();

  // bottom-right small legend (not the chrome one)
  ctx.save(); ctx.globalAlpha = 0.66 * textFade;
  const bx = 1592, by = 708;
  line(ctx, bx, by, bx + 180, by, COL.greenDim, 0.6, 1);
  mono(ctx, 'WORLD FIELD / 01', bx, by - 14, { size: 10, color: COL.greenMid, alpha: 0.85, tracking: 1.8 });
  mono(ctx, 'ENTITY 01 — ME', bx, by + 26, { size: 10.5, color: COL.green, alpha: 0.9, tracking: 1.8 });
  mono(ctx, 'ENTITY 02 — YOU', bx, by + 48, { size: 10.5, color: COL.blue, alpha: 0.9, tracking: 1.8 });
  ctx.restore();
  // opening-fade from dark (the iris from ACT I covers this)
  if (t < SECTION.world + 0.24) {
    const f = 1 - smooth(clamp((t - SECTION.world) / 0.22));
    ctx.fillStyle = rgba(COL.ink, 0.55 * f); ctx.fillRect(0, 0, W, H);
  }
}

function drawTerrainLine(ctx, cam, pts3, depthHint, t, beat, isDepthLine) {
  let prev = null;
  for (let i = 0; i < pts3.length; i++) {
    const pp = cam.project(pts3[i]);
    if (pp) {
      if (prev) {
        const z = pts3[i][2];
        const h = pts3[i][1];
        const farFade = clamp(1 - (pp[2] - 5) / 34);
        const crest = clamp((h + 0.24) * 0.9);
        let alpha;
        if (isDepthLine) alpha = 0.15 + 0.38 * farFade * (0.55 + 0.45 * crest) + 0.07 * beat;
        else alpha = 0.13 + 0.55 * farFade * (0.45 + 0.55 * crest) + 0.10 * beat;
        // highlight on wave crests
        const col = crest > 0.52 ? COL.green : COL.greenMid;
        ctx.strokeStyle = rgba(col, alpha);
        ctx.lineWidth = crest > 0.55 ? 1.35 : 1.05;
        ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pp[0], pp[1]); ctx.stroke();
        if (crest > 0.66 && pp[2] < 28) {
          ctx.strokeStyle = rgba(COL.greenHot, 0.14 * farFade); ctx.lineWidth = 3.0;
          ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(pp[0], pp[1]); ctx.stroke();
        }
      }
      prev = pp;
    } else prev = null;
  }
}

/* ============================================================
   PHASE 2 — the world engine (22.3 → 29.52)
   ============================================================ */
function drawEngine(ctx, t) {
  ctx.save();
  if (VIG) ctx.drawImage(VIG, 0, 0); else { ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, W, H); }
  // vignette slightly darker
  ctx.fillStyle = 'rgba(3,8,6,0.42)'; ctx.fillRect(0, 0, W, H);
  ctx.restore();

  const cx = 1110, cy = 526;
  const energy = energyAt(t);
  const beat = clamp(pulseAt(t, 0.15, ['kick', 'snare', 'hat'], 0.9));
  const c = smooth(clamp((t - (SECTION.measure - 4.46)) / 3.88)); // convergence 0→1
  const phase = smooth(clamp((t - (SECTION.engine - 0.055)) / 0.9));
  const endB = smooth(clamp((t - (SECTION.measure - 0.78)) / 0.44)); // final squeeze

  // dot grid + stars, positioned around the dial
  if (DOTS) { ctx.save(); ctx.globalAlpha = 0.38; ctx.drawImage(DOTS, 0, 0); ctx.restore(); }
  for (let i = 0; i < 110; i++) {
    const sx = hash1(i * 3.17 + 5) * W, sy = 100 + hash1(i * 7.71 + 8) * 900;
    const d = Math.hypot(sx - cx, sy - cy);
    if (d < 340) continue;
    const tw = 0.4 + 0.35 * Math.sin(t * (0.5 + hash1(i) * 1.1) + i * 1.7);
    dot(ctx, sx, sy, i % 13 === 0 ? 1.7 : 0.9, i % 5 === 0 ? COL.blue : COL.greenMid, (0.12 + 0.25 * hash1(i + 2)) * tw);
  }
  // central atmospheric glow
  let g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 620);
  g.addColorStop(0, `rgba(34,96,74,${0.34 + 0.14 * beat})`); g.addColorStop(0.36, 'rgba(16,44,34,0.26)'); g.addColorStop(0.75, 'rgba(5,12,9,0.14)'); g.addColorStop(1, 'rgba(3,7,5,0)');
  ctx.fillStyle = g; ctx.fillRect(cx - 660, cy - 640, 1320, 1280);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(0.865, 0.865);

  // outer degree dial
  const R0 = 432 - 16 * endB;
  const dialSpin = t * 0.055;
  ring(ctx, 0, 0, R0, COL.green, 0.42, 1.2);
  ring(ctx, 0, 0, R0 + 22, COL.greenDim, 0.42, 1, 0, TAU, [2, 9]);
  for (let i = 0; i < 180; i++) {
    const a = dialSpin + i / 180 * TAU;
    const big = i % 15 === 0, mid = i % 5 === 0;
    const r1 = R0, r2 = R0 + (big ? 20 : mid ? 20 : 10);
    line(ctx, Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a) * r2, Math.sin(a) * r2, COL.green, big ? 0.7 : mid ? 0.5 : 0.3, big ? 1.5 : 1);
  }
  for (let i = 0; i < 24; i++) {
    const a = -PI / 2 + i / 24 * TAU;
    const rr = R0 + 42;
    mono(ctx, String(i * 15).padStart(2, '0'), Math.cos(a) * rr, Math.sin(a) * rr + 4, { size: 9.5, color: i % 6 === 0 ? COL.green : COL.greenMid, alpha: i % 6 === 0 ? 0.8 : 0.48, align: 'center', tracking: 1.1 });
  }
  // main rings
  ring(ctx, 0, 0, 362 - 10 * endB, COL.green, 0.44, 1.4);
  ring(ctx, 0, 0, 350 - 10 * endB, COL.greenDim, 0.5, 1, 0, TAU, [4, 10]);
  ring(ctx, 0, 0, 286 - 8 * endB, COL.blue, 0.34, 1.2);
  ring(ctx, 0, 0, 214, COL.green, 0.26, 1, 0, TAU, [2, 8]);
  ring(ctx, 0, 0, 144, COL.greenHot, 0.22 + 0.1 * beat, 1);

  // rotating bright arcs
  const arcA = t * 0.32;
  ring(ctx, 0, 0, 362 - 10 * endB, COL.greenHot, 0.75, 2.4, arcA, arcA + 0.72);
  ring(ctx, 0, 0, 362 - 10 * endB, COL.greenHot, 0.55, 2.0, arcA + PI, arcA + PI + 0.42);
  ring(ctx, 0, 0, 286 - 8 * endB, COL.blue, 0.7, 2.0, -arcA * 0.8, -arcA * 0.8 + 0.9);
  ring(ctx, 0, 0, 286 - 8 * endB, COL.blue, 0.5, 1.8, -arcA * 0.8 + PI, -arcA * 0.8 + PI + 0.5);
  // radial spokes
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * TAU + t * 0.03;
    const on = i % 4 === 0;
    line(ctx, Math.cos(a) * 310, Math.sin(a) * 310, Math.cos(a) * (on ? 336 : 322), Math.sin(a) * (on ? 336 : 322), COL.green, on ? 0.5 : 0.26, 1);
  }
  // ticks ring near center
  for (let i = 0; i < 90; i++) {
    const a = -t * 0.09 + i / 90 * TAU;
    line(ctx, Math.cos(a) * 252, Math.sin(a) * 252, Math.cos(a) * (i % 5 === 0 ? 268 : 260), Math.sin(a) * (i % 5 === 0 ? 268 : 260), COL.green, i % 5 === 0 ? 0.48 : 0.26, 1);
  }

  // orbits: two ellipses; converge as c→1
  const tEngine0 = SECTION.engine - 0.175;
  const spinBase = 0.62 * (t - tEngine0);
  const thM = spinBase + 0.7;
  const thY = spinBase + 0.7 + PI * (1 - c) + 0.25 * Math.sin((t - tEngine0) * 0.3) * (1 - c);
  const rotM = -0.3 + 0.3 * c, rotY = 0.42 - 0.42 * c;
  const rxM = lerp(526, 248, c) - 14 * endB, ryM = lerp(176, 112, c);
  const rxY = lerp(446, 248, c) - 14 * endB, ryY = lerp(238, 112, c);
  function ellipsePos(th, rx, ry, rot) {
    const ex = Math.cos(th) * rx, ey = Math.sin(th) * ry;
    return [ex * Math.cos(rot) - ey * Math.sin(rot), ex * Math.sin(rot) + ey * Math.cos(rot)];
  }
  function ellipsePt(th, rx, ry, rot, k = 1) { return ellipsePos(th, rx * k, ry * k, rot); }
  // orbit paths
  ctx.save(); ctx.setLineDash([3, 9]);
  ctx.strokeStyle = rgba(COL.green, 0.34); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, rxM, ryM, rotM, 0, TAU); ctx.stroke();
  ctx.strokeStyle = rgba(COL.blue, 0.36); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 0, rxY, ryY, rotY, 0, TAU); ctx.stroke();
  ctx.restore();

  // trails
  function trail(th, rx, ry, rot, col) {
    const n = 52;
    for (let k = 1; k <= n; k++) {
      const a0 = th - (k / n) * 1.45, a1 = th - ((k - 1) / n) * 1.45;
      const p0 = ellipsePos(a0, rx, ry, rot), p1 = ellipsePos(a1, rx, ry, rot);
      line(ctx, p0[0], p0[1], p1[0], p1[1], col, 0.62 * (1 - k / n) ** 1.7, 2.2);
    }
  }
  trail(thM, rxM, ryM, rotM, COL.green);
  trail(thY, rxY, ryY, rotY, COL.blue);

  // chord between ME and YOU
  const pm = ellipsePos(thM, rxM, ryM, rotM), py = ellipsePos(thY, rxY, ryY, rotY);
  const dist = Math.hypot(pm[0] - py[0], pm[1] - py[1]);
  const sep = 180 * (1 - c);
  ctx.save(); ctx.setLineDash([3, 7]); ctx.strokeStyle = rgba(COL.whiteDim, 0.42 * (1 - 0.5 * c)); ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.moveTo(pm[0], pm[1]); ctx.lineTo(py[0], py[1]); ctx.stroke(); ctx.restore();
  // midpoint marker
  if (c > 0.2) {
    const mx = (pm[0] + py[0]) / 2, my = (pm[1] + py[1]) / 2;
    ctx.save(); ctx.strokeStyle = rgba(COL.white, 0.44 * c); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(mx, my, 7 + 4 * Math.sin(t * 3), 0, TAU); ctx.stroke(); ctx.restore();
    if (c > 0.78) {
      const wm = smooth(clamp((c - 0.78) / 0.2));
      ring(ctx, mx, my, 24 + 50 * wm, COL.white, 0.35 * wm * (1 - 0.4 * wm), 1.3);
      dot(ctx, mx, my, 2.6, COL.white, 0.9 * wm);
    }
  }
  // markers
  const mePulse = 1 + 0.22 * beat;
  dot(ctx, pm[0], pm[1], 16 * mePulse, COL.green, 0.14);
  ring(ctx, pm[0], pm[1], 15 + 5 * beat, COL.green, 0.62, 1.4);
  dot(ctx, pm[0], pm[1], 6, COL.greenHot, 0.98);
  // small me label
  mono(ctx, 'ME', pm[0] + 26, pm[1] - 16, { size: 11.5, color: COL.greenHot, alpha: 0.95, tracking: 2.2, weight: 500 });
  ctx.save(); ctx.translate(py[0], py[1]); ctx.rotate(PI / 4 + t * 0.2); ctx.fillStyle = rgba(COL.blue, 0.95); ctx.fillRect(-6, -6, 12, 12); ctx.strokeStyle = rgba(COL.blueHot, 0.95); ctx.lineWidth = 1.4; ctx.strokeRect(-8, -8, 16, 16); ctx.restore();
  ring(ctx, py[0], py[1], 18 + 5 * beat, COL.blue, 0.45, 1.2);
  mono(ctx, 'YOU', py[0] + 26, py[1] - 16, { size: 11.5, color: COL.blueHot, alpha: 0.95, tracking: 2.2, weight: 500 });

  // central core
  const coreR = 64 - 10 * endB;
  ring(ctx, 0, 0, coreR, COL.green, 0.68, 1.6);
  ring(ctx, 0, 0, coreR + 10 + 4 * beat, COL.green, 0.26 + 0.16 * beat, 1, 0, TAU, [2, 7]);
  ring(ctx, 0, 0, 34, COL.greenHot, 0.44 + 0.22 * c, 1.2, 0, TAU);
  // crosshair
  cross(ctx, 0, 0, 90, COL.greenDim, 0.4, 1);
  dot(ctx, 0, 0, 7 + 3 * c + 2 * beat, COL.greenHot, 0.98);
  dot(ctx, 0, 0, 24 + 8 * c, COL.green, 0.14 + 0.1 * c);
  // small arms rotating around core
  for (let k = 0; k < 3; k++) {
    const a = t * (0.7 + k * 0.12) + k * TAU / 3;
    line(ctx, Math.cos(a) * 42, Math.sin(a) * 42, Math.cos(a) * (70 + 18 * c), Math.sin(a) * (70 + 18 * c), COL.green, 0.48, 1.3);
  }
  // convergence burst at the end
  if (t > 29.16) {
    const q = clamp((t - 29.16) / 0.4);
    for (let k = 0; k < 3; k++) {
      const qq = clamp((q - k * 0.11) / 0.7);
      if (qq > 0 && qq < 1) ring(ctx, 0, 0, 70 + 520 * easeOutCubic(qq), COL.greenHot, 0.34 * (1 - qq), 1.6);
    }
    ctx.fillStyle = rgba(COL.greenHot, 0.07 * Math.sin(PI * q)); ctx.beginPath(); ctx.arc(0, 0, 480, 0, TAU); ctx.fill();
  }
  ctx.restore();

  // beat ripples from centre
  for (let i = 0; i < ACCENTS_SORTED.length; i++) {
    const a = ACCENTS_SORTED[i]; if (a.t > t) continue; const dt = t - a.t;
    if (dt > 0.85 || a.s < 0.74 || (a.k !== 'kick' && a.k !== 'snare' && a.k !== 'synth')) continue;
    ring(ctx, cx, cy, 120 + dt * 500, COL.green, 0.26 * a.s * (1 - dt / 0.85), 1.3);
  }

  // --- left data column ---
  overline(ctx, 'B.02', 'ORBIT / THE WORLD ENGINE', t, SECTION.engine + 0.145, SECTION.measure - 0.25);
  ctx.save();
  const a = smooth(clamp((t - (SECTION.engine + 0.205)) / 0.42));
  ctx.globalAlpha = a;
  // dark backing
  const tg = ctx.createLinearGradient(0, 0, 600, 0);
  tg.addColorStop(0, 'rgba(3,8,6,0.82)'); tg.addColorStop(0.72, 'rgba(3,8,6,0.46)'); tg.addColorStop(1, 'rgba(3,8,6,0)');
  ctx.fillStyle = tg; ctx.fillRect(0, 250, 610, 570);

  mono(ctx, 'ANGULAR SEPARATION', 150, 318, { size: 11.5, color: COL.green, alpha: 0.9, tracking: 2.6, weight: 500 });
  line(ctx, 150, 334, 512, 334, COL.greenDim, 0.6, 1);
  // big delta theta
  const deltaStr = sep.toFixed(1).padStart(5, '0');
  text(ctx, 'Δθ', 150, 414, { family: FONT.serif, style: 'italic', size: 62, color: COL.white, alpha: 0.9 });
  text(ctx, deltaStr, 236, 428, { family: FONT.mono, size: 92, weight: 300, color: COL.white, alpha: 0.98, tracking: 1 });
  text(ctx, '°', 236 + measureText(ctx, deltaStr, { family: FONT.mono, size: 92, weight: 300, tracking: 1 }).width + 6, 402, { family: FONT.mono, size: 46, weight: 300, color: COL.green, alpha: 0.9 });
  mono(ctx, 'ME ↔ YOU / orbital phase', 150, 462, { size: 10.5, color: COL.whiteDim, alpha: 0.55, tracking: 1.9 });
  // scale
  line(ctx, 150, 496, 514, 496, COL.greenDim, 0.5, 1);
  for (let i = 0; i <= 9; i++) line(ctx, 150 + i * 364 / 9, 491, 150 + i * 364 / 9, 501, COL.greenDim, i % 3 === 0 ? 0.8 : 0.4, 1);
  const markerX = 150 + 364 * c;
  dot(ctx, markerX, 496, 4.5, COL.greenHot, 0.98);
  line(ctx, markerX, 480, markerX, 512, COL.greenHot, 0.8, 1.2);
  mono(ctx, '180°', 150, 520, { size: 9.5, color: COL.greenMid, alpha: 0.6, tracking: 1.4 });
  mono(ctx, '0°', 514, 520, { size: 9.5, color: COL.greenMid, alpha: 0.6, tracking: 1.4, align: 'right' });

  // table
  const rows = [
    ['θ_ME', `${(((thM * 180 / PI) % 360 + 360) % 360).toFixed(1).padStart(5, '0')}°`, COL.green],
    ['θ_YOU', `${(((thY * 180 / PI) % 360 + 360) % 360).toFixed(1).padStart(5, '0')}°`, COL.blue],
    ['ORBIT RADIUS', `${(250 * (1 - 0.46 * (1 - c))).toFixed(1)}`, COL.white],
    ['PHASE LOCK', `${(c * 100).toFixed(1).padStart(5, '0')}%`, c > 0.8 ? COL.greenHot : COL.white],
  ];
  for (let i = 0; i < rows.length; i++) {
    const y = 588 + i * 36;
    mono(ctx, rows[i][0], 150, y, { size: 11, color: COL.greenMid, alpha: 0.84, tracking: 2.0 });
    mono(ctx, rows[i][1], 354, y, { size: 16, color: rows[i][2], alpha: 0.96, weight: 500, tracking: 1.2 });
    line(ctx, 150, y + 11, 514, y + 11, COL.greenDim, 0.26, 1);
  }
  // status
  const status = t < 25.6 ? 'ORBITS COUPLED' : c > 0.72 ? 'CONVERGENCE / CRITICAL' : 'PHASE LOCK / ENGAGING';
  const stCol = c > 0.72 ? COL.greenHot : COL.green;
  dot(ctx, 156, 782, 3.2, stCol, 0.95);
  mono(ctx, status, 170, 787, { size: 10.5, color: stCol, alpha: 0.9, tracking: 2.2, weight: 500 });
  // convergence bar
  line(ctx, 150, 820, 514, 820, COL.greenDim, 0.55, 1);
  line(ctx, 150, 820, 150 + 364 * c, 820, stCol, 0.92, 1.8);
  for (let i = 0; i <= 18; i++) line(ctx, 150 + i * 364 / 18, 815, 150 + i * 364 / 18, 825, COL.greenDim, i % 3 === 0 ? 0.8 : 0.4, 1);
  mono(ctx, 'CONVERGENCE', 150, 844, { size: 9.5, color: COL.greenMid, alpha: 0.72, tracking: 2.0 });
  mono(ctx, '100%', 514, 844, { size: 9.5, color: COL.whiteDim, alpha: 0.55, tracking: 1.4, align: 'right' });

  // right vertical gauge
  const gx = 1712, gy0 = 300, gy1 = 760;
  line(ctx, gx, gy0, gx, gy1, COL.greenDim, 0.5, 1);
  for (let i = 0; i <= 20; i++) line(ctx, gx - (i % 5 === 0 ? 10 : 5), gy0 + (gy1 - gy0) * i / 20, gx, gy0 + (gy1 - gy0) * i / 20, COL.greenDim, i % 5 === 0 ? 0.75 : 0.35, 1);
  const mY = gy0 + (gy1 - gy0) * (0.5 + 0.5 * Math.sin(thM));
  const yY = gy0 + (gy1 - gy0) * (0.5 + 0.5 * Math.sin(thY));
  dot(ctx, gx, mY, 5, COL.greenHot, 0.95);
  line(ctx, gx - 8, mY, gx + 8, mY, COL.green, 0.6, 1);
  ctx.save(); ctx.translate(gx, yY); ctx.rotate(PI / 4); ctx.fillStyle = rgba(COL.blue, 0.95); ctx.fillRect(-4.5, -4.5, 9, 9); ctx.restore();
  line(ctx, gx - 8, yY, gx + 8, yY, COL.blue, 0.6, 1);
  mono(ctx, 'PHASE', gx, gy0 - 20, { size: 9.5, color: COL.greenMid, alpha: 0.76, align: 'center', tracking: 2.0 });
  mono(ctx, '+π', gx, gy0 - 42, { size: 9.5, color: COL.greenMid, alpha: 0.5, align: 'center', tracking: 1.2 });
  mono(ctx, '−π', gx, gy1 + 22, { size: 9.5, color: COL.greenMid, alpha: 0.5, align: 'center', tracking: 1.2 });
  ctx.restore();

  // left column divider
  line(ctx, 150, 300, 150, 844, COL.greenDim, 0.42, 1);

  // soft flash building into the cut at the verse re-entry
  if (t > SECTION.measure - 0.32) {
    const q = clamp((t - (SECTION.measure - 0.32)) / 0.31);
    ctx.fillStyle = rgba(COL.greenHot, 0.11 * q); ctx.fillRect(0, 0, W, H);
  }
}

/* ============================================================
   public draw
   ============================================================ */
export function drawWorld(ctx, t, opts = {}) {
  const transStart = SECTION.engine - 0.255;
  if (t < transStart) {
    drawField(ctx, t);
    return;
  }
  const trans = easeInOutCubic(clamp((t - transStart) / 0.62));
  if (trans >= 0.999) { drawEngine(ctx, t); return; }
  // iris from the world sphere into the engine
  drawField(ctx, t, 1 - smooth(clamp(trans * 1.9)));
  ctx.save();
  ctx.beginPath();
  const rr = trans * 1350 + 4;
  ctx.arc(1110, 500, rr, 0, TAU);
  ctx.clip();
  drawEngine(ctx, t);
  ctx.restore();
  // ring edge
  ring(ctx, 1110, 500, rr, COL.greenHot, 0.55 * Math.sin(PI * trans), 2.2);
  ring(ctx, 1110, 500, rr + 24, COL.green, 0.3 * Math.sin(PI * trans), 1.2);
}

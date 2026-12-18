// v2 — a small deterministic software-3D renderer for Canvas2D.
// The visual anchor is the 18.7 s "world" shot: one glowing wireframe body,
// a receding floor, orbit geometry and a camera that actually moves through space.
// Everything here is deterministic (no Math.random, no clocks) and bloom-friendly.
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, easeOutCubic, easeInOutCubic,
  rgba, hash1, line, dot,
} from '../lib.js';

export { W, H, COL, TAU, PI, clamp, lerp, smooth, rgba };

/* ------------------------------------------------------------------ vectors */
export const V3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u],
};

export const rotY = (p, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
};
export const rotX = (p, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
};
export const rotZ = (p, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
};

/* ------------------------------------------------------------------ camera */
export function makeCamera(o = {}) {
  const pos = o.pos || [0, 1.8, 9];
  const target = o.target || [0, 0, 0];
  const f = o.f ?? 1350;
  const cx = o.cx ?? 960;
  const cy = o.cy ?? 500;
  const roll = o.roll ?? 0;
  const near = o.near ?? 2.2;
  const far = o.far ?? 24;
  const forward = V3.norm(V3.sub(target, pos));
  const worldUp = o.up || [0, 1, 0];
  let right = V3.norm(V3.cross(worldUp, forward));
  if (!Number.isFinite(right[0]) || V3.len(right) < 0.01) right = [1, 0, 0];
  let up = V3.norm(V3.cross(forward, right));
  if (roll) {
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const r2 = [right[0] * cr + up[0] * sr, right[1] * cr + up[1] * sr, right[2] * cr + up[2] * sr];
    const u2 = [-right[0] * sr + up[0] * cr, -right[1] * sr + up[1] * cr, -right[2] * sr + up[2] * cr];
    right = r2; up = u2;
  }
  const depth = (P) => (P[0] - pos[0]) * forward[0] + (P[1] - pos[1]) * forward[1] + (P[2] - pos[2]) * forward[2];
  const project = (P) => {
    const dx = P[0] - pos[0], dy = P[1] - pos[1], dz = P[2] - pos[2];
    const z = dx * forward[0] + dy * forward[1] + dz * forward[2];
    if (z < near) return null;
    const xc = dx * right[0] + dy * right[1] + dz * right[2];
    const yc = dx * up[0] + dy * up[1] + dz * up[2];
    const k = f / z;
    return [cx + xc * k, cy - yc * k, z];
  };
  return { pos, target, f, cx, cy, roll, near, far, forward, right, up, depth, project };
}

// Orbit camera around target. azim/elev in radians, r distance.
export function orbitCam(o = {}) {
  const target = o.target || [0, 0, 0];
  const r = o.r ?? 9;
  const az = o.azim ?? 0.5;
  const el = o.elev ?? 0.28;
  const pos = [
    target[0] + Math.sin(az) * Math.cos(el) * r,
    target[1] + Math.sin(el) * r,
    target[2] + Math.cos(az) * Math.cos(el) * r,
  ];
  return makeCamera({ pos, target, f: o.f ?? 1350, cx: o.cx ?? 1110, cy: o.cy ?? 470, roll: o.roll ?? 0, near: o.near, far: o.far });
}

// Small deterministic camera shake (for impacts). Keeps the same view, not a jump cut.
export function shakeCam(cam, t, amp = 0.025, seed = 1, speed = 26) {
  if (amp <= 0) return cam;
  const jx = (Math.sin(t * speed * 1.13 + seed * 2.1) + 0.45 * Math.sin(t * speed * 2.71 + seed)) * amp;
  const jy = (Math.sin(t * speed * 0.97 + seed * 3.3 + 1.2) + 0.4 * Math.sin(t * speed * 2.33 + seed * 0.7)) * amp;
  const pos = [cam.pos[0] + jx, cam.pos[1] + jy, cam.pos[2]];
  const tg = [cam.target[0] + jx * 0.5, cam.target[1] + jy * 0.5, cam.target[2]];
  return makeCamera({ pos, target: tg, f: cam.f, cx: cam.cx, cy: cam.cy, roll: cam.roll + jx * 0.02, near: cam.near, far: cam.far });
}

export function depthFade(z, cam, min = 0.14) {
  return 1 - (1 - min) * clamp((z - cam.near) / Math.max(1e-6, cam.far - cam.near));
}

/* ------------------------------------------------------------------ strokes */
export function line3(ctx, cam, A, B, o = {}) {
  const a = cam.project(A), b = cam.project(B);
  if (!a || !b) return;
  const { color = COL.green, alpha = 0.7, width = 1.2, fade = true, fogMin = 0.14 } = o;
  let al = alpha;
  if (fade) al *= depthFade((a[2] + b[2]) * 0.5, cam, fogMin);
  if (al <= 0.002) return;
  const w = width * clamp(7.5 / ((a[2] + b[2]) * 0.5), 0.55, 1.9);
  line(ctx, a[0], a[1], b[0], b[1], color, Math.min(1, al), w);
}

export function poly3(ctx, cam, pts, o = {}) {
  const { color = COL.green, alpha = 0.7, width = 1.2, closed = false, fade = true, fogMin = 0.14, dash = null } = o;
  if (!pts || pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = rgba(color, 1);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.setLineDash(dash || []);
  let prev = null, prevZ = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = cam.project(pts[i]);
    if (!p) { prev = null; continue; }
    if (prev) {
      let al = alpha;
      if (fade) al *= depthFade((prev[2] + p[2]) * 0.5, cam, fogMin);
      if (al > 0.002) {
        const w = width * clamp(7.5 / ((prev[2] + p[2]) * 0.5), 0.55, 1.9);
        ctx.globalAlpha = Math.min(1, al);
        ctx.lineWidth = w;
        ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      }
    }
    prev = p;
  }
  if (closed && prev) {
    const p0 = cam.project(pts[0]);
    if (p0) {
      ctx.globalAlpha = Math.min(1, alpha * (fade ? depthFade((prev[2] + p0[2]) * 0.5, cam, fogMin) : 1));
      ctx.lineWidth = width * clamp(7.5 / ((prev[2] + p0[2]) * 0.5), 0.55, 1.9);
      ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(p0[0], p0[1]); ctx.stroke();
    }
  }
  ctx.restore();
}

export function glow3(ctx, cam, P, radius = 6, color = COL.green, alpha = 0.8, o = {}) {
  const p = cam.project(P);
  if (!p) return null;
  const z = p[2];
  const k = clamp(7 / z, 0.35, 2.2);
  const r = radius * k * (o.scale ?? 1);
  const a = alpha * (o.fade === false ? 1 : depthFade(z, cam, 0.22));
  if (a <= 0.002) return null;
  const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 4.2);
  g.addColorStop(0, rgba(color, 0.55 * a)); g.addColorStop(0.32, rgba(color, 0.22 * a)); g.addColorStop(1, rgba(color, 0));
  ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r * 4.2, 0, TAU); ctx.fill();
  ctx.fillStyle = rgba(COL.white, 0.85 * a); ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(0.6, r * 0.48), 0, TAU); ctx.fill();
  ctx.restore();
  return p;
}

/* ------------------------------------------------------------------ shapes */
// generic wire mesh: vertices [[x,y,z]], edges [[a,b]]
export function mesh3(ctx, cam, verts, edges, o = {}) {
  for (const [a, b] of edges) {
    if (a >= verts.length || b >= verts.length) continue;
    line3(ctx, cam, verts[a], verts[b], o);
  }
}

export function cube3(ctx, cam, c, half, o = {}) {
  const h = half, x = c[0], y = c[1], z = c[2];
  const v = [
    [x - h, y - h, z - h], [x + h, y - h, z - h], [x + h, y + h, z - h], [x - h, y + h, z - h],
    [x - h, y - h, z + h], [x + h, y - h, z + h], [x + h, y + h, z + h], [x - h, y + h, z + h],
  ];
  const e = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  mesh3(ctx, cam, v, e, o);
  if (o.fill) {
    const faces = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]];
    for (const f of faces) {
      const pts = f.map(i => cam.project(v[i]));
      if (pts.every(Boolean)) {
        ctx.save(); ctx.fillStyle = rgba(o.fill, (o.fillAlpha ?? 0.1)); ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath(); ctx.fill(); ctx.restore();
      }
    }
  }
}

// sphere wireframe (lat/long), returning nothing; `rim` adds a soft halo at projected centre.
export function sphere3(ctx, cam, c, r, o = {}) {
  const {
    color = COL.green, alpha = 0.5, width = 1.1, lat = 9, lon = 16, seg = 72,
    rotY: ry = 0, rotX: rx = 0, tilt = 0, halo = 0, haloColor = color, latFrom = -PI / 2, latTo = PI / 2,
    lonFrom = 0, lonTo = TAU, highlight = 0, rimAlpha = 0,
  } = o;
  const tr = (p) => {
    let q = rotY(p, ry); if (rx) q = rotX(q, rx); if (tilt) q = rotZ(q, tilt);
    return [c[0] + q[0] * r, c[1] + q[1] * r, c[2] + q[2] * r];
  };
  if (halo > 0) {
    const p = cam.project(c);
    if (p) {
      const rr = r * cam.f / p[2];
      const g = ctx.createRadialGradient(p[0], p[1], rr * 0.08, p[0], p[1], rr * 2.3);
      g.addColorStop(0, rgba(haloColor, 0.10 * halo)); g.addColorStop(0.42, rgba(haloColor, 0.05 * halo)); g.addColorStop(1, rgba(haloColor, 0));
      ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], rr * 2.3, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
  for (let i = 0; i <= lat; i++) {
    const ph = lerp(latFrom, latTo, i / lat);
    const yy = Math.sin(ph), rr = Math.cos(ph);
    const pts = [];
    for (let j = 0; j <= seg; j++) {
      const a = lerp(lonFrom, lonTo, j / seg);
      pts.push(tr([Math.cos(a) * rr, yy, Math.sin(a) * rr]));
    }
    poly3(ctx, cam, pts, { color, alpha: alpha * (i === 0 || i === lat ? 1.35 : 0.85), width, fogMin: 0.16 });
  }
  for (let j = 0; j < lon; j++) {
    const a = lerp(lonFrom, lonTo, j / lon) + 0.0001;
    const pts = [];
    for (let i = 0; i <= seg / 2; i++) {
      const ph = lerp(latFrom, latTo, i / (seg / 2));
      pts.push(tr([Math.cos(ph) * Math.cos(a), Math.sin(ph), Math.cos(ph) * Math.sin(a)]));
    }
    poly3(ctx, cam, pts, { color, alpha: alpha * 0.72, width: width * 0.86, fogMin: 0.16 });
  }
  if (highlight > 0) {
    // a brighter meridian + equator, to give the body an "instrument" reading
    for (const a0 of [0, PI / 2]) {
      const pts = [];
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * TAU;
        pts.push(tr([Math.cos(a) * Math.cos(a0), Math.sin(a), Math.cos(a) * Math.sin(a0)]));
      }
      poly3(ctx, cam, pts, { color: o.highlightColor || COL.greenHot, alpha: alpha * 1.35 * highlight, width: width * 1.25, fogMin: 0.2 });
    }
  }
  if (rimAlpha > 0) {
    const p = cam.project(c);
    if (p) {
      const rr = r * cam.f / p[2];
      ctx.save(); ctx.strokeStyle = rgba(color, rimAlpha); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, TAU); ctx.stroke(); ctx.restore();
    }
  }
}

export function ring3(ctx, cam, o = {}) {
  const {
    c = [0, 0, 0], r = 3, normal = [0, 1, 0], spin = 0, arc = TAU,
    color = COL.green, alpha = 0.6, width = 1.2, seg = 110, ticks = 0, tickLen = 0.12,
    halo = 0, tickColor = color, start = 0,
  } = o;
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
  poly3(ctx, cam, pts, { color, alpha, width, fogMin: 0.16 });
  if (ticks > 0) {
    for (let k = 0; k < ticks; k++) {
      const a = start + spin + (k / ticks) * TAU;
      const P0 = pt(a), P1 = [
        P0[0] + (u[0] * Math.cos(a) + v[0] * Math.sin(a)) * tickLen,
        P0[1] + (u[1] * Math.cos(a) + v[1] * Math.sin(a)) * tickLen,
        P0[2] + (u[2] * Math.cos(a) + v[2] * Math.sin(a)) * tickLen,
      ];
      line3(ctx, cam, P0, P1, { color: tickColor, alpha: alpha * 0.9, width: width * 0.8, fogMin: 0.16 });
    }
  }
  if (halo > 0) {
    const p = cam.project(c); if (p) {
      const rr = r * cam.f / p[2] * 1.02;
      ctx.save(); ctx.strokeStyle = rgba(color, alpha * halo * 0.5); ctx.lineWidth = width * 3.2; ctx.beginPath();
      ctx.arc(p[0], p[1], rr, 0, TAU); ctx.stroke(); ctx.restore();
    }
  }
}

export function torus3(ctx, cam, o = {}) {
  const { c = [0, 0, 0], R = 2.4, r = 0.8, color = COL.green, alpha = 0.4, width = 1, seg = 56, tube = 12, ry = 0, rx = 0.5 } = o;
  const tr = (p) => ({ p: rotX(rotY(p, ry), rx), });
  for (let i = 0; i < tube; i++) {
    const b = (i / tube) * TAU;
    const pts = [];
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * TAU;
      const q = tr([(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)]).p;
      pts.push([c[0] + q[0], c[1] + q[1], c[2] + q[2]]);
    }
    poly3(ctx, cam, pts, { color, alpha, width, fogMin: 0.15 });
  }
  for (let j = 0; j < 16; j++) {
    const a = (j / 16) * TAU;
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const b = (i / 30) * TAU;
      const q = tr([(R + r * Math.cos(b)) * Math.cos(a), r * Math.sin(b), (R + r * Math.cos(b)) * Math.sin(a)]).p;
      pts.push([c[0] + q[0], c[1] + q[1], c[2] + q[2]]);
    }
    poly3(ctx, cam, pts, { color, alpha: alpha * 0.6, width: width * 0.7, fogMin: 0.15 });
  }
}

// Flat x–z grid / floor. yFn(x,z) optional for terrain. Draws far rows first.
export function grid3(ctx, cam, o = {}) {
  const {
    y = -1.2, x0 = -9, x1 = 9, z0 = -5, z1 = 12, nx = 18, nz = 18,
    color = COL.greenDim, alpha = 0.35, width = 1, yFn = null, fade = true, fogMin = 0.08,
  } = o;
  const rows = [];
  for (let j = 0; j <= nz; j++) {
    const z = lerp(z0, z1, j / nz); const pts = [];
    for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx); pts.push([x, y + (yFn ? yFn(x, z) : 0), z]); }
    rows.push({ z, pts });
  }
  rows.sort((a, b) => b.z - a.z);
  for (const row of rows) {
    const zf = clamp(1 - (row.z - z0) / (z1 - z0));
    poly3(ctx, cam, row.pts, { color, alpha: alpha * (0.4 + 0.6 * zf), width, fade, fogMin });
  }
  for (let i = 0; i <= nx; i++) {
    const x = lerp(x0, x1, i / nx); const pts = [];
    for (let j = 0; j <= nz; j++) { const z = lerp(z0, z1, j / nz); pts.push([x, y + (yFn ? yFn(x, z) : 0), z]); }
    poly3(ctx, cam, pts, { color, alpha: alpha * 0.55, width, fade, fogMin });
  }
}

// A glowing ribbon in 3D: screen-space width around a projected centreline.
export function ribbon3(ctx, cam, pts, width = 8, o = {}) {
  const { color = COL.green, alpha = 0.7, fill = true, core = COL.white, coreAlpha = 0.55, fade = true, fogMin = 0.16, closed = false } = o;
  const P = pts.map(p => cam.project(p));
  const L = [], Rr = [];
  for (let i = 0; i < pts.length; i++) {
    const p = P[i]; if (!p) { L.push(null); Rr.push(null); continue; }
    const pa = P[Math.max(0, i - 1)], pb = P[Math.min(pts.length - 1, i + 1)];
    if (!pa || !pb) { L.push(null); Rr.push(null); continue; }
    let tx = pb[0] - pa[0], ty = pb[1] - pa[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const nx = -ty, ny = tx;
    const k = clamp(7.5 / p[2], 0.35, 2.1);
    const w = width * k * 0.5;
    L.push([p[0] - nx * w, p[1] - ny * w]);
    Rr.push([p[0] + nx * w, p[1] + ny * w]);
  }
  ctx.save();
  if (fill) {
    for (let i = 0; i < pts.length - 1; i++) {
      if (!L[i] || !L[i + 1]) continue;
      const zc = (P[i][2] + P[i + 1][2]) * 0.5;
      const a = alpha * (fade ? depthFade(zc, cam, fogMin) : 1);
      ctx.fillStyle = rgba(color, a * 0.34);
      ctx.beginPath(); ctx.moveTo(L[i][0], L[i][1]); ctx.lineTo(L[i + 1][0], L[i + 1][1]);
      ctx.lineTo(Rr[i + 1][0], Rr[i + 1][1]); ctx.lineTo(Rr[i][0], Rr[i][1]); ctx.closePath(); ctx.fill();
    }
  }
  for (const [edge, eo] of [[L, { color, alpha }], [Rr, { color, alpha: alpha * 0.72 }]]) {
    for (let i = 0; i < pts.length - 1; i++) {
      if (!edge[i] || !edge[i + 1]) continue;
      const zc = (P[i][2] + P[i + 1][2]) * 0.5;
      const a = eo.alpha * (fade ? depthFade(zc, cam, fogMin) : 1);
      if (a <= 0.002) continue;
      const k = clamp(7.5 / zc, 0.4, 1.9);
      ctx.strokeStyle = rgba(eo.color, Math.min(1, a)); ctx.lineWidth = 1.1 * k;
      ctx.beginPath(); ctx.moveTo(edge[i][0], edge[i][1]); ctx.lineTo(edge[i + 1][0], edge[i + 1][1]); ctx.stroke();
    }
  }
  if (coreAlpha > 0) {
    ctx.strokeStyle = rgba(core, coreAlpha * alpha); ctx.lineWidth = 1.0 * clamp(7 / (P[Math.floor(pts.length / 2)]?.[2] || 8), 0.4, 1.6);
    ctx.beginPath(); let started = false;
    for (let i = 0; i < pts.length; i++) {
      if (!P[i]) { started = false; continue; }
      if (!started) { ctx.moveTo(P[i][0], P[i][1]); started = true; } else ctx.lineTo(P[i][0], P[i][1]);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Deterministic 3D particle field around an origin. Regenerated each call from formulas.
export function dust3(ctx, cam, t, o = {}) {
  const { n = 90, spread = [10, 6, 10], center = [0, 0.2, 0], color = COL.green, alpha = 0.5, size = 1.6, drift = 0.18, seed = 1 } = o;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const h1 = hash1(i * 5.13 + seed * 7.7), h2 = hash1(i * 9.71 + seed * 3.1), h3 = hash1(i * 3.37 + seed * 11.3);
    const x = center[0] + (h1 - 0.5) * spread[0] + Math.sin(t * drift + i) * 0.25;
    const y = center[1] + (h2 - 0.5) * spread[1] + Math.cos(t * drift * 0.8 + i * 2.1) * 0.18;
    const z = center[2] + (h3 - 0.5) * spread[2] + Math.cos(t * drift * 0.6 + i) * 0.25;
    const p = cam.project([x, y, z]);
    if (!p) continue;
    const k = clamp(7 / p[2], 0.3, 1.8);
    const a = alpha * depthFade(p[2], cam, 0.12) * (0.45 + 0.55 * hash1(i * 1.77 + 2));
    if (a < 0.02) continue;
    ctx.fillStyle = rgba(i % 7 === 0 ? COL.white : color, Math.min(1, a));
    ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(0.5, size * k * (0.5 + hash1(i * 2.2))), 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// Radial particle burst from a 3D origin; progress 0..1 (deterministic).
export function burst3(ctx, cam, origin, o = {}) {
  const { n = 36, radius = 2.2, progress = 0.4, color = COL.red || '#FF6F5E', alpha = 0.8, size = 2.2, seed = 1, ringRate = 1, gravity = 0.4 } = o;
  if (progress <= 0 || progress >= 1.25) return;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const a = hash1(i * 3.11 + seed) * TAU;
    const el = (hash1(i * 7.31 + seed * 2) - 0.5) * PI * 0.9;
    const sp = 0.35 + 0.65 * hash1(i * 5.77 + seed * 3);
    const rr = radius * sp * (1 - Math.pow(1 - clamp(progress), 2.2)) * ringRate;
    const P = [origin[0] + Math.cos(a) * Math.cos(el) * rr, origin[1] + Math.sin(el) * rr - gravity * progress * progress * 0.4, origin[2] + Math.sin(a) * Math.cos(el) * rr];
    const p = cam.project(P); if (!p) continue;
    const k = clamp(7 / p[2], 0.35, 1.9);
    const fade = 1 - clamp(progress / 1.12);
    ctx.fillStyle = rgba(i % 5 === 0 ? COL.white : color, Math.min(1, alpha * fade * depthFade(p[2], cam, 0.2)));
    ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(0.6, size * k * (0.4 + hash1(i * 1.9))), 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// Translucent 3D plane from 4 corner points (with optional text-free outline).
export function plane3(ctx, cam, corners, o = {}) {
  const { fill = COL.green, fillAlpha = 0.06, stroke = COL.green, strokeAlpha = 0.5, width = 1 } = o;
  const P = corners.map(c => cam.project(c));
  if (P.some(p => !p)) return;
  ctx.save();
  if (fillAlpha > 0) {
    ctx.fillStyle = rgba(fill, fillAlpha); ctx.beginPath();
    ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.closePath(); ctx.fill();
  }
  if (strokeAlpha > 0) {
    ctx.strokeStyle = rgba(stroke, strokeAlpha); ctx.lineWidth = width; ctx.beginPath();
    ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
}

// Minimal 3D-anchored mono label (dot + leader + text). Use sparingly.
export function label3(ctx, cam, P, str, o = {}) {
  const { dx = 16, dy = -10, color = COL.whiteDim, alpha = 0.75, size = 9.5, dotColor = COL.green, align = 'left', tracking = 1.7, leader = true } = o;
  const p = cam.project(P); if (!p) return;
  const x = p[0] + dx, y = p[1] + dy;
  ctx.save();
  if (leader) line(ctx, p[0], p[1], x - 4, y - 3, color, alpha * 0.45, 1);
  dot(ctx, p[0], p[1], 2.2, dotColor, alpha * 0.9);
  ctx.font = `500 ${size}px "IBM Plex Mono", monospace`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = rgba(color, alpha);
  // manual tracking for crispness
  if (tracking > 0) {
    let cx = align === 'right' ? x - str.length * (size * 0.62 + tracking) : x;
    ctx.textAlign = 'left';
    for (const ch of str) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + tracking; }
  } else ctx.fillText(str, x, y);
  ctx.restore();
}

// Convenience: bright "energy" polyline (two-pass, thicker soft underlay + crisp core).
export function glowPoly3(ctx, cam, pts, o = {}) {
  const { color = COL.green, alpha = 0.8, width = 1.6, under = 0.16, closed = false, fogMin = 0.16 } = o;
  if (under > 0) poly3(ctx, cam, pts, { color, alpha: alpha * under, width: width * 4.4, closed, fogMin });
  poly3(ctx, cam, pts, { color: o.core || color, alpha, width, closed, fogMin });
}

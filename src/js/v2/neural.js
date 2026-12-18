// v3 — modest AI / neural motifs shared by several movements.
// Everything is deterministic, 3D-anchored and deliberately low-key: the network is
// a background/actor, never a replacement for the song's own lyric geometry.
import { COL, TAU, PI, clamp, lerp, smooth, rgba, hash1, line, mono, measureText, FONT } from '../lib.js';
import { glow3, line3, poly3, rotY, rotX } from './engine3d.js';

export function neuralField(ctx, cam, o = {}) {
  const {
    center = [0, 0, 0], size = [5.2, 2.6, 2.6], layers = [5, 8, 8, 4],
    t = 0, color = COL.green, accent = COL.blue, alpha = 0.4, nodeR = 2.2,
    activity = 1, seed = 3, ry = 0, rx = 0, tilt = 0, pulses = 6, labels = null,
    connections = 0.7, fog = true,
  } = o;
  const rot = (p) => {
    let q = rotY(p, ry); if (rx) q = rotX(q, rx);
    return q;
  };
  const L = layers.length;
  const nodes = [];
  for (let l = 0; l < L; l++) {
    const x = (l / Math.max(1, L - 1) - 0.5) * size[0];
    const row = [];
    const n = layers[l];
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : (i / (n - 1) - 0.5);
      const yy = u * size[1] + Math.sin(t * 0.7 + l * 1.1 + i * 0.8) * 0.05;
      const zz = Math.sin(i * 2.17 + l * 1.63 + seed) * size[2] * 0.42;
      const q = rot([x, yy, zz]);
      row.push({ p: [center[0] + q[0], center[1] + q[1], center[2] + q[2]], l, i });
    }
    nodes.push(row);
  }
  // edges: limited deterministic sparse connections between adjacent layers
  const edges = [];
  for (let l = 0; l < L - 1; l++) {
    for (let i = 0; i < layers[l]; i++) {
      const nNext = layers[l + 1];
      const deg = Math.max(1, Math.round(connections * 3));
      for (let k = 0; k < deg; k++) {
        const h = Math.floor(hash1(seed * 13.1 + l * 31.7 + i * 7.3 + k * 3.9) * nNext);
        const a = nodes[l][i], b = nodes[l + 1][h];
        const on = 0.35 + 0.65 * activity * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.3 + l * 2.1 + k));
        line3(ctx, cam, a.p, b.p, { color: l === L - 2 ? accent : color, alpha: alpha * 0.32 * on, width: 0.8, fogMin: 0.12 });
        edges.push({ a: a.p, b: b.p, ph: hash1(i * 5.1 + l * 2.7 + k + seed) });
      }
    }
  }
  // travelling pulses
  for (let k = 0; k < pulses; k++) {
    const e = edges[Math.floor(hash1(k * 7.7 + seed + 1) * edges.length)];
    if (!e) continue;
    const u = (t * (0.45 + 0.6 * hash1(k + 2)) + e.ph) % 1;
    const P = [lerp(e.a[0], e.b[0], u), lerp(e.a[1], e.b[1], u), lerp(e.a[2], e.b[2], u)];
    glow3(ctx, cam, P, 2.8, k % 3 === 0 ? COL.greenHot : accent, Math.min(0.85, 0.6 * activity), { fade: fog });
  }
  // nodes
  for (let l = 0; l < L; l++) {
    for (let i = 0; i < layers[l]; i++) {
      const nd = nodes[l][i];
      const lit = 0.5 + 0.5 * Math.sin(t * 1.4 + l * 1.7 + i * 1.9 + seed);
      const a = alpha * (0.45 + 0.55 * lit * (0.5 + 0.5 * activity));
      glow3(ctx, cam, nd.p, nodeR + 0.9, l === L - 1 ? accent : color, Math.min(0.9, a * 1.25), { fade: fog });
    }
  }
  if (labels) {
    for (let l = 0; l < Math.min(labels.length, L); l++) {
      if (!labels[l]) continue;
      // label at the top node of each layer
      const p = nodes[l][nodes[l].length - 1].p;
      const q = cam.project(p);
      if (q) mono(ctx, labels[l], q[0], q[1] - 24, { size: 9, color: l === L - 1 ? accent : COL.whiteDim, alpha: 0.55, align: 'center', tracking: 1.8 });
    }
  }
  return nodes;
}

// Soft attention arcs from a query node to a set of target nodes (curved in screen space).
export function attentionArcs(ctx, cam, o = {}) {
  const { from = [0, 0, 0], targets = [], t = 0, color = COL.blue, alpha = 0.45, width = 1, seed = 2, lift = 0.35 } = o;
  const p0 = cam.project(from); if (!p0) return;
  for (let k = 0; k < targets.length; k++) {
    const p1 = cam.project(targets[k]); if (!p1) continue;
    const a = alpha * (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 2.0 + k * 1.7 + seed)));
    const pts = [];
    for (let i = 0; i <= 18; i++) {
      const u = i / 18;
      const x = lerp(p0[0], p1[0], u), y = lerp(p0[1], p1[1], u) - Math.sin(PI * u) * (60 + 40 * hash1(k + seed));
      pts.push([x, y]);
    }
    ctx.save(); ctx.strokeStyle = rgba(color, Math.min(1, a)); ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
    ctx.restore();
    // pulse dot along the arc
    const u = (t * 0.7 + k * 0.37) % 1;
    const x = lerp(p0[0], p1[0], u), y = lerp(p0[1], p1[1], u) - Math.sin(PI * u) * (60 + 40 * hash1(k + seed));
    ctx.save(); ctx.fillStyle = rgba(color, Math.min(1, a * 1.6)); ctx.beginPath(); ctx.arc(x, y, 2.2, 0, TAU); ctx.fill(); ctx.restore();
  }
}

// Small 2D training-loss curve (for HUD-side readouts; deterministic, no axes noise).
export function lossCurve(ctx, x, y, w, h, o = {}) {
  const { t = 0, start = 0, dur = 3, color = COL.green, alpha = 0.8, label = 'LOSS', value = null } = o;
  const p = clamp((t - start) / dur);
  if (p <= 0 || alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  line(ctx, x, y + h, x + w, y + h, COL.greenDim, 0.5, 1);
  const n = 34; const pts = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const fall = 0.84 * Math.pow(1 - u, 1.6) + 0.16 * (0.5 + 0.5 * Math.cos(u * 21 + start));
    pts.push([x + u * w, y + h - fall * h]);
  }
  const upto = Math.round(n * p);
  ctx.strokeStyle = rgba(color, 0.9); ctx.lineWidth = 1.4; ctx.beginPath();
  for (let i = 0; i <= upto; i++) { if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]); }
  ctx.stroke();
  const last = pts[upto] || pts[0];
  ctx.fillStyle = rgba(COL.white, 0.95); ctx.beginPath(); ctx.arc(last[0], last[1], 2.4, 0, TAU); ctx.fill();
  mono(ctx, label, x, y - 8, { size: 9, color: COL.greenMid, alpha: 0.8, tracking: 1.8 });
  if (value != null) mono(ctx, value, x + w, y - 8, { size: 10, color: COL.white, alpha: 0.85, align: 'right', tracking: 1.2 });
  ctx.restore();
}

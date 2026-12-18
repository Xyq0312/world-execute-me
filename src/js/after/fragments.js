// STATE 13 — FRAGMENTS / DISHEARTENED   (118.380 – 125.860 s)
// "If I can / If I can erase all the pointless / FRAGMENTS
//  Then maybe / Then maybe you won't leave me so / DISHEARTENED"
//
// The small green ME ring left at the end of ISOLATION swells into a ring of 64
// arc fragments.  A thin white scan sweeps the circumference: whatever it touches
// is either erased or knocked off the circle and left floating in the field
// (26 of 64 survive → INTEGRITY 41%).  Under "Then maybe" the survivors drift back
// together into a heart outline with obvious holes; at DISHEARTENED cold blue-white
// cracks split it, the right half lets go and the frame hangs on an unclosed arc.
//
// Times come only from cues.js (LINES via linesBetween, CUE.fragments / maybe /
// disheartened / fragIf).  Deterministic hash only; no red, no amber; no HUD/ruler.
import {
  COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  rgba, FONT, text, mono, line, dot, ring, cross, measureText, hash1,
} from '../lib.js';
import {
  base, overline, softGlow, drawLyric, bandKeyword, CUE, sectionAt,
} from './common.js';
import { linesBetween } from './cues.js';

/* ------------------------------------------------------------------ geometry */
const N = 64;                                   // fragments in the broken ring
const OPEN = { x: 900, y: 438, r: 64 };         // where loss.js leaves the ME ring
const RING = { x: 1272, y: 430, r: 232 };       // the swollen ring, right figure field
const HEART = { x: 1278, y: 430, s: 13.4, slots: 32 };
const SURVIVORS = 26;                           // 26 / 64 = 40.6 % → INTEGRITY 41 %
// Six of the 32 heart slots never receive a fragment.  The right side — the side
// YOU used to occupy — is the broken one: the top notch is torn open on its right
// (slots 0, 1, 2) and the right flank has a gap (10, 11); slot 31 opens the very top.
const MISSING_SLOTS = [0, 1, 2, 10, 11, 31];

function heartPoint(u) {
  const x = 16 * Math.pow(Math.sin(u), 3);
  const y = 13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u);
  return [HEART.x + x * HEART.s, HEART.y - y * HEART.s];
}
function heartSpan(u0, u1, n = 7) {
  const out = [];
  for (let j = 0; j < n; j++) out.push(heartPoint(lerp(u0, u1, j / (n - 1))));
  return out;
}

/* deterministic cast: 64 fragments, 26 survivors, float positions, heart slots */
function buildFragments() {
  const all = [];
  for (let i = 0; i < N; i++) {
    const h1 = hash1(i * 1.37 + 11.2), h2 = hash1(i * 2.71 + 4.8), h3 = hash1(i * 5.19 + 7.3);
    const h4 = hash1(i * 3.33 + 1.9), h5 = hash1(i * 9.41 + 0.7);
    const theta = -PI / 2 + (i + (h1 - 0.5) * 0.45) / N * TAU;
    const pAng = ((((theta + PI / 2) % TAU) + TAU) % TAU) / TAU;
    all.push({ i, h1, h2, h3, h4, h5, theta, pAng, rank: hash1(i * 3.37 + 1.7) });
  }
  const ranked = all.slice().sort((a, b) => a.rank - b.rank);
  const keep = new Set(ranked.slice(0, SURVIVORS).map(f => f.i));
  const present = [...Array(HEART.slots).keys()].filter(s => !MISSING_SLOTS.includes(s));
  let k = 0;
  for (const f of all) {
    f.surv = keep.has(f.i);
    f.color = f.h4 < 0.44 ? COL.greenHot : f.h4 < 0.66 ? COL.green : f.h4 < 0.84 ? COL.white : COL.blueHot;
    f.fLen = 15 + 9 * f.h2;
    f.fBend = (f.h4 - 0.5) * 9;
    if (!f.surv) continue;
    const s = k++;
    f.k = s;
    // floating constellation: a loose, irregular echo of the ring around the field centre
    const phi = (s / SURVIVORS) * TAU + 0.55 + (f.h2 - 0.5) * 0.22;
    const rs = 0.42 + 0.72 * f.h3;
    f.fx = clamp(1275 + Math.cos(phi) * 238 * rs, 1010, 1520);
    f.fy = clamp(448 + Math.sin(phi) * 182 * rs, 255, 655);
    f.fang = phi + PI / 2 + (f.h4 - 0.5) * 1.7;
    // heart slot
    f.slot = present[s];
    const uc = (f.slot + 0.5) / HEART.slots * TAU;
    const du = (PI / HEART.slots) * (0.84 + 0.12 * f.h2);
    f.hu = uc;
    f.heartPts = heartSpan(uc - du, uc + du, 7);
    f.aStartOff = (s / SURVIVORS) * 0.40 + f.h5 * 0.10;
    f.aDur = 0.62 + 0.18 * f.h3;
  }
  const holes = MISSING_SLOTS.map(s => {
    const uc = (s + 0.5) / HEART.slots * TAU;
    const du = (PI / HEART.slots) * 0.56;
    return { s, uc, right: uc > 0 && uc < PI, pts: heartSpan(uc - du, uc + du, 9) };
  });
  return { all, holes };
}

const BUILD = buildFragments();
const FRAGS = BUILD.all;
const HOLES = BUILD.holes;
const BY_K = FRAGS.filter(f => f.surv);

// which floating fragments get an id label + leader (survivor order k → side)
const LABELS = [
  { k: 15, side: 'left' }, { k: 16, side: 'right' }, { k: 20, side: 'right' },
  { k: 4, side: 'below' }, { k: 7, side: 'left' }, { k: 10, side: 'left' }, { k: 13, side: 'right' },
];

/* crack geometry (absolute px, inside the heart figure) */
const CRACKS = [
  { pts: [[1286, 330], [1270, 366], [1264, 396], [1284, 428], [1264, 460], [1282, 494], [1260, 526], [1274, 558], [1262, 590], [1274, 622], [1266, 650]], t0: 0.00, dur: 0.48, color: COL.blueHot, alpha: 0.92, width: 1.8, glow: true },
  { pts: [[1266, 650], [1252, 676], [1264, 700], [1256, 714]], t0: 0.60, dur: 0.34, color: COL.blueHot, alpha: 0.86, width: 1.6, glow: true },
  { pts: [[1282, 440], [1310, 452], [1326, 482], [1356, 474], [1380, 502]], t0: 0.10, dur: 0.36, color: COL.blue, alpha: 0.74, width: 1.35, drop: true },
  { pts: [[1274, 500], [1246, 494], [1228, 514], [1200, 520]], t0: 0.16, dur: 0.32, color: COL.blue, alpha: 0.66, width: 1.25 },
  { pts: [[1420, 300], [1438, 328], [1426, 356], [1446, 384], [1438, 412]], t0: 0.05, dur: 0.34, color: COL.blueHot, alpha: 0.72, width: 1.35, drop: true },
  { pts: [[1146, 318], [1160, 342], [1148, 364], [1158, 384]], t0: 0.18, dur: 0.28, color: COL.blue, alpha: 0.58, width: 1.15 },
];

/* ------------------------------------------------------------------ helpers */
function ringSpan(f, cx, cy, r, half, n = 7) {
  const out = [];
  for (let j = 0; j < n; j++) {
    const a = f.theta + lerp(-half, half, j / (n - 1));
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}
function lerpPts(a, b, u) {
  const out = new Array(a.length);
  for (let j = 0; j < a.length; j++) out[j] = [lerp(a[j][0], b[j][0], u), lerp(a[j][1], b[j][1], u)];
  return out;
}
function floatCentre(f, t) {
  return [
    clamp(f.fx + 4.5 * Math.sin(t * 0.72 + f.k * 1.3), 1000, 1526),
    clamp(f.fy + 3.5 * Math.sin(t * 0.61 + f.k * 2.1 + 1), 250, 660),
  ];
}
function floatSpan(f, t) {
  const [cx, cy] = floatCentre(f, t);
  const ca = Math.cos(f.fang), sa = Math.sin(f.fang);
  const n = 7, L = f.fLen;
  const out = [];
  for (let j = 0; j < n; j++) {
    const u = j / (n - 1) - 0.5;
    const lx = u * L, ly = f.fBend * (1 - 4 * u * u);
    out.push([cx + lx * ca - ly * sa, cy + lx * sa + ly * ca]);
  }
  return out;
}
function strokeFrag(ctx, pts, color, alpha, width = 2.7) {
  if (alpha <= 0.004) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]);
  ctx.strokeStyle = rgba(color, 0.20 * alpha); ctx.lineWidth = width * 3.4; ctx.stroke();
  ctx.strokeStyle = rgba(color, 0.96 * alpha); ctx.lineWidth = width; ctx.stroke();
  ctx.restore();
}

function drawCrack(ctx, pts, p, color, alpha, width, glow = false) {
  if (p <= 0.001 || alpha <= 0.004) return null;
  const lens = [0];
  for (let j = 1; j < pts.length; j++) lens.push(lens[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
  const total = lens[lens.length - 1];
  const target = total * clamp(p);
  const out = [pts[0]];
  for (let j = 1; j < pts.length; j++) {
    if (lens[j] <= target) { out.push(pts[j]); continue; }
    const u = (target - lens[j - 1]) / Math.max(1e-6, lens[j] - lens[j - 1]);
    out.push([lerp(pts[j - 1][0], pts[j][0], u), lerp(pts[j - 1][1], pts[j][1], u)]);
    break;
  }
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(out[0][0], out[0][1]);
  for (let j = 1; j < out.length; j++) ctx.lineTo(out[j][0], out[j][1]);
  if (glow) { ctx.strokeStyle = rgba(COL.blue, 0.20 * alpha); ctx.lineWidth = width * 5; ctx.stroke(); }
  ctx.strokeStyle = rgba(color, alpha); ctx.lineWidth = width; ctx.stroke();
  ctx.restore();
  if (p < 0.995) {
    const tip = out[out.length - 1];
    dot(ctx, tip[0], tip[1], 2.4 + width, COL.white, 0.85 * alpha);
    dot(ctx, tip[0], tip[1], 8 + width * 2, COL.blueHot, 0.16 * alpha);
  }
  return out[out.length - 1];
}

// figure caption that cross-fades between stages without ever changing width abruptly
function xfMono(ctx, t, segs, x, y, o) {
  for (const s of segs) {
    const aIn = smooth(clamp((t - (s.a - 0.1)) / 0.2));
    const aOut = 1 - smooth(clamp((t - (s.b - 0.1)) / 0.2));
    const a = aIn * aOut;
    if (a > 0.004) mono(ctx, s.text, x, y, { ...o, alpha: o.alpha * a });
  }
}

/* ------------------------------------------------------------------ main */
export function drawFragments(ctx, t) {
  const sec = sectionAt(t);
  const ls = linesBetween(117.8, 126.0);
  const ifL = ls.filter(l => /^if i can/i.test(l.text));
  const thenL = ls.filter(l => /^then maybe/i.test(l.text));
  const l1 = ifL[0] || null, l2 = ifL[1] || null;
  const t1 = thenL[0] || null, t2 = thenL[1] || null;

  const tStart = sec.start, tEnd = sec.end;
  const kwFrag = CUE.fragments, kwDis = CUE.disheartened, tMaybe = CUE.maybe;
  const appear = easeOutCubic(clamp((t - tStart) / 0.2));

  /* ---- cue-derived anchors ---- */
  const expandStart = (l1 ? l1.start : CUE.fragIf) + 0.16;
  const scanStart = (l2 ? l2.start : (l1 ? l1.start + 0.8 : CUE.fragIf + 0.8)) + 0.03;
  const expandEnd = Math.max(expandStart + 0.25, Math.min(expandStart + 0.64, scanStart - 0.02));
  const scanEnd = kwFrag - 0.12;
  const scanLen = Math.max(0.3, scanEnd - scanStart);
  const assemble0 = tMaybe - 0.03;

  const pExpRaw = clamp((t - expandStart) / (expandEnd - expandStart));
  const pExp = easeInOutCubic(pExpRaw);
  const gapP = pExpRaw;
  const cx = lerp(OPEN.x, RING.x, pExp), cy = lerp(OPEN.y, RING.y, pExp), rr = lerp(OPEN.r, RING.r, pExp);
  const disX = clamp((t - kwDis) / 0.9);                 // 0 → 1 across DISHEARTENED

  base(ctx, t, { grid: 0.46 });

  ctx.save();
  ctx.globalAlpha = appear;

  /* ---- atmosphere + the horizon the ring was sitting on ---- */
  softGlow(ctx, cx, cy, 440, COL.green, 0.105);
  if (t > kwDis) softGlow(ctx, HEART.x, HEART.y, 360, COL.blue, 0.05 * disX);
  softGlow(ctx, cx, cy, 190, COL.white, 0.05);
  line(ctx, 826, 438, 1752, 438, COL.greenDim, 0.25, 1);
  for (let i = 0; i < 13; i++) {
    const xx = 826 + i * 77;
    line(ctx, xx, 434, xx, 442, COL.greenDim, 0.32, 1);
  }

  /* ---- empty heart slots: faint dotted ghosts of the pieces that are missing ---- */
  const holeIn = smooth(clamp((t - (tMaybe + 0.22)) / 0.45));
  if (holeIn > 0.004) {
    for (const h of HOLES) {
      let a = holeIn;
      if (h.right) a *= 1 - smooth(clamp((t - (kwDis + 0.46)) / 0.32));
      if (a <= 0.004) continue;
      ctx.save();
      ctx.strokeStyle = rgba(COL.blue, 0.46 * a);
      ctx.lineWidth = 1.2; ctx.lineCap = 'round'; ctx.setLineDash([1.4, 5.6]);
      ctx.beginPath();
      ctx.moveTo(h.pts[0][0], h.pts[0][1]);
      for (let j = 1; j < h.pts.length; j++) ctx.lineTo(h.pts[j][0], h.pts[j][1]);
      ctx.stroke();
      ctx.restore();
    }
  }

  /* ---- the fragments ---- */
  let erasedNow = 0;
  for (const f of FRAGS) {
    const tTouch = scanStart + scanLen * f.pAng;
    const half = (TAU / (2 * N)) * lerp(1.04, 0.60 + 0.38 * f.h1, gapP);

    let pts = null, alpha = 1;

    if (t <= tTouch) {
      // still on the ring (it is still swelling during the first instants)
      pts = ringSpan(f, cx, cy, rr, half);
    } else if (!f.surv) {
      // touched and erased: a short outward breath while it goes
      erasedNow++;
      const ep = easeOutCubic(clamp((t - tTouch) / 0.34));
      alpha = 1 - smooth(clamp((t - tTouch) / 0.30));
      if (alpha <= 0.004) continue;
      pts = ringSpan(f, RING.x, RING.y, RING.r + 13 * ep, half);
    } else {
      // touched and knocked loose: ring → float → heart
      const finalRing = ringSpan(f, RING.x, RING.y, RING.r, (TAU / (2 * N)) * (0.60 + 0.38 * f.h1));
      const mv = clamp((t - tTouch) / 0.55);
      const fp = floatSpan(f, t);
      if (mv < 1) {
        pts = lerpPts(finalRing, fp, easeInOutCubic(mv));
      } else {
        const hp = easeInOutCubic(clamp((t - (assemble0 + f.aStartOff)) / f.aDur));
        if (hp <= 0) pts = fp;
        else pts = lerpPts(fp, f.heartPts, hp);
      }
      // DISHEARTENED: the heart is pulled a hair apart; the right half lets go
      if (t > kwDis) {
        const op = smooth(clamp((t - kwDis) / 0.6));
        const d = 1 + 0.034 * op;
        pts = pts.map(([x, y]) => [HEART.x + (x - HEART.x) * d, HEART.y + (y - HEART.y) * d]);
        const rightHalf = f.hu > 0.01 && f.hu < PI - 0.01;
        if (rightHalf) {
          const ds = kwDis + 0.44 + 0.26 * f.h3;
          const dp = smooth(clamp((t - ds) / 0.30));
          alpha *= 1 - dp;
          if (alpha <= 0.004) continue;
          if (dp > 0) {
            const dx = (f.h4 - 0.3) * 14 * dp + 6 * dp;
            const dy = (22 + 16 * f.h1) * dp;
            pts = pts.map(([x, y]) => [x + dx, y + dy]);
          }
        }
      }
    }

    if (!pts) continue;
    strokeFrag(ctx, pts, f.color, alpha, 2.7);
  }

  /* ---- opening: the intact ME ring (same look as loss.js landing) cross-fades out ---- */
  const ringA = 1 - smooth(clamp((t - expandStart) / 0.30));
  if (ringA > 0.004) {
    softGlow(ctx, cx, cy, 330 * (rr / 64), COL.green, 0.12 * ringA);
    softGlow(ctx, cx, cy, 150, COL.white, 0.05 * ringA);
    ring(ctx, cx, cy, rr, COL.green, 0.18 * ringA, 8);
    ring(ctx, cx, cy, rr, COL.greenHot, 0.94 * ringA, 2.4);
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * TAU + t * 0.16;
      const r1 = rr + 6, r2 = rr + (k % 4 === 0 ? 14 : 9);
      dot(ctx, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, 1.8, COL.green, 0.72 * ringA);
    }
    ring(ctx, cx, cy, 12, COL.white, 0.62 * ringA, 1.4);
    ring(ctx, cx, cy, 22, COL.white, 0.18 * ringA, 1);
    cross(ctx, cx, cy, 24, COL.whiteDim, 0.34 * ringA, 1);
    dot(ctx, cx, cy, 4.2, COL.white, 0.96 * ringA);
    mono(ctx, 'ME', cx - 10, cy - rr - 22, { size: 11, color: COL.greenHot, alpha: 0.9 * ringA, tracking: 2.2, weight: 500 });
  }

  /* ---- the scan / eraser: one thin needle running round the circumference ---- */
  const scanA = smooth(clamp((t - (scanStart - 0.10)) / 0.12)) * (1 - smooth(clamp((t - (scanEnd - 0.02)) / 0.16)));
  if (scanA > 0.004) {
    const scanP = clamp((t - scanStart) / scanLen);
    const a = -PI / 2 + TAU * scanP;
    const ca = Math.cos(a), sa = Math.sin(a);
    // comet tail just behind the needle
    for (let j = 0; j < 18; j++) {
      const a0 = a - 0.66 * (j + 1) / 18, a1 = a - 0.66 * j / 18;
      const al = 0.62 * Math.pow(1 - j / 18, 1.8) * scanA;
      if (al <= 0.004) continue;
      ring(ctx, RING.x, RING.y, RING.r, j < 3 ? COL.white : COL.blueHot, al, 2.2, a0, a1);
    }
    // needle across the ring wall
    line(ctx, RING.x + ca * (RING.r - 30), RING.y + sa * (RING.r - 30), RING.x + ca * (RING.r + 34), RING.y + sa * (RING.r + 34), COL.white, 0.82 * scanA, 1.5);
    line(ctx, RING.x + ca * (RING.r - 4), RING.y + sa * (RING.r - 4), RING.x + ca * (RING.r + 52), RING.y + sa * (RING.r + 52), COL.blueHot, 0.42 * scanA, 1);
    const hx = RING.x + ca * RING.r, hy = RING.y + sa * RING.r;
    dot(ctx, hx, hy, 3.8, COL.white, 0.96 * scanA);
    dot(ctx, hx, hy, 11, COL.blueHot, 0.22 * scanA);
  }

  /* ---- cracks: grow out of the open notch once DISHEARTENED lands ---- */
  if (t >= kwDis) {
    for (const c of CRACKS) {
      const p = clamp((t - (kwDis + c.t0)) / c.dur);
      // cracks on the right half let go together with the right-half fragments
      const fall = c.drop ? 1 - smooth(clamp((t - (kwDis + 0.52)) / 0.36)) : 1;
      if (fall > 0.004) drawCrack(ctx, c.pts, p, c.color, c.alpha * fall, c.width, !!c.glow);
    }
  }

  /* ---- "fragment 001…" id tags with leaders, only while the pieces float ---- */
  const labIn = kwFrag + 0.03, labOut = tMaybe - 0.24;
  for (let j = 0; j < LABELS.length; j++) {
    const L = LABELS[j];
    const a = smooth(clamp((t - (labIn + j * 0.03)) / 0.22)) * (1 - smooth(clamp((t - labOut) / 0.20)));
    if (a <= 0.004) continue;
    const f = BY_K[L.k];
    const [fx, fy] = floatCentre(f, t);
    const label = 'fragment ' + String(f.i + 1).padStart(3, '0');
    let lx, ly, align, x0, y0, x1, y1;
    if (L.side === 'left') {
      lx = fx - 23; ly = fy - 8; align = 'right';
      x0 = fx - 7; y0 = fy - 3; x1 = fx - 19; y1 = fy - 8;
    } else if (L.side === 'below') {
      lx = fx + 18; ly = fy + 24; align = 'left';
      x0 = fx + 4; y0 = fy + 5; x1 = fx + 14; y1 = fy + 19;
    } else {
      lx = fx + 24; ly = fy - 8; align = 'left';
      x0 = fx + 7; y0 = fy - 3; x1 = fx + 20; y1 = fy - 8;
    }
    line(ctx, x0, y0, x1, y1, COL.blue, 0.55 * a, 1);
    dot(ctx, x1, y1, 1.9, COL.blueHot, 0.9 * a);
    mono(ctx, label, lx, ly, { size: 10.5, color: COL.blueHot, alpha: 0.94 * a, align, tracking: 1.8 });
  }

  /* ---- figure captions / overline ---- */
  mono(ctx, 'FRAGMENT INDEX  /  13', 1828, 203, { size: 10.5, color: COL.whiteDim, alpha: 0.46, align: 'right', tracking: 1.9 });
  xfMono(ctx, t, [
    { a: tStart - 0.2, b: expandStart + 0.22, text: 'FIG. 13 / ME — ONE RING' },
    { a: expandStart + 0.22, b: kwFrag - 0.10, text: 'FIG. 13 / RING → 64 SEGMENTS' },
    { a: kwFrag - 0.10, b: tMaybe - 0.10, text: 'FIG. 13 / FRAGMENT FIELD' },
    { a: tMaybe - 0.10, b: kwDis - 0.08, text: 'FIG. 13 / RECONSTRUCTION' },
    { a: kwDis - 0.08, b: tEnd + 0.4, text: 'FIG. 13 / RECONSTRUCTION FAILED' },
  ], 900, 203, { size: 10.5, color: COL.greenMid, alpha: 0.82, tracking: 2.0 });
  overline(ctx, 'F.02', 'FRAGMENTS / DISHEARTENED', 1, COL.green);

  /* ---- lyric column ---- */
  const LC = {
    erase: COL.blueHot, pointless: COL.white,
    maybe: COL.greenHot, you: COL.blueHot, me: COL.greenHot,
  };
  if (l1) drawLyric(ctx, t, l1, { x: 148, y: 322, size: 86, maxW: 690, colors: LC, alpha: 0.98, rise: 14, wordDur: 0.22, out: tMaybe - 0.24, outDur: 0.22 });
  if (l2) drawLyric(ctx, t, l2, { x: 148, y: 408, size: 82, maxW: 690, colors: LC, alpha: 0.98, rise: 14, wordDur: 0.22, out: tMaybe - 0.24, outDur: 0.22 });
  if (t1) drawLyric(ctx, t, t1, { x: 148, y: 322, size: 86, maxW: 690, colors: LC, alpha: 0.98, rise: 14, wordDur: 0.22, out: kwDis + 0.30, outDur: 0.30 });
  if (t2) drawLyric(ctx, t, t2, { x: 148, y: 408, size: 82, maxW: 690, colors: LC, alpha: 0.98, rise: 14, wordDur: 0.22, out: kwDis + 0.30, outDur: 0.30 });

  /* ---- right-hand readout column: the fragment ledger ---- */
  const colX = 1560, colR = 1780;
  const colA = smooth(clamp((t - (expandStart - 0.02)) / 0.42));
  if (colA > 0.004) {
    ctx.save();
    ctx.globalAlpha *= colA;
    mono(ctx, 'FRAGMENT SET / 13', colX, 270, { size: 10.5, color: COL.greenMid, alpha: 0.92, tracking: 2.2, weight: 500 });
    line(ctx, colX, 282, colR, 282, COL.greenDim, 0.6, 1);
    const rows = [
      ['TOTAL', 64], ['ERASED', erasedNow], ['REMAIN', N - erasedNow],
    ];
    rows.forEach(([k, v], idx) => {
      const y = 320 + idx * 34;
      mono(ctx, k, colX, y, { size: 11.5, color: COL.greenMid, alpha: 0.9, tracking: 2.0 });
      mono(ctx, String(v).padStart(2, '0'), colR, y, { size: 13.5, color: COL.white, alpha: 0.95, align: 'right', weight: 500, tracking: 1.4 });
    });
    const remain = N - erasedNow;
    const integrity = Math.round(remain / N * 100);
    mono(ctx, 'INTEGRITY', colX, 440, { size: 10.5, color: COL.greenMid, alpha: 0.92, tracking: 2.4, weight: 500 });
    text(ctx, `${integrity}%`, colX - 3, 528, {
      family: FONT.display, weight: 500, size: 92, color: COL.white, alpha: 0.97, tracking: 1.5,
    });
    line(ctx, colX, 556, colR, 556, COL.greenDim, 0.6, 1);

    // MISSING: YOU — appears with DISHEARTENED
    const missA = smooth(clamp((t - (kwDis + 0.10)) / 0.36));
    if (missA > 0.004) {
      ctx.save();
      ctx.strokeStyle = rgba(COL.blueHot, 0.92 * missA); ctx.lineWidth = 1.6;
      ctx.strokeRect(colX + 1.5, 596.5 - 6, 11, 11);
      ctx.restore();
      mono(ctx, 'MISSING:', colX + 24, 600, { size: 13.5, color: COL.whiteDim, alpha: 0.86 * missA, tracking: 2.4, weight: 500 });
      const mw = measureText(ctx, 'MISSING:', { family: FONT.mono, size: 13.5, weight: 500, tracking: 2.4 }).width;
      mono(ctx, 'YOU', colX + 24 + mw + 12, 600, { size: 13.5, color: COL.blueHot, alpha: 0.97 * missA, tracking: 2.6, weight: 500 });
    }
    ctx.restore();
  }

  ctx.restore(); // master

  /* ---- bottom keyword band ---- */
  bandKeyword(ctx, t, {
    str: 'FRAGMENTS', start: kwFrag, out: tMaybe - 0.10, maxSize: 252, label: 'OUTPUT 13 / FRAGMENTS',
    index: 'ERASED 38  /  REMAIN 26 / 64', tracking: 8, color: COL.white, maxW: 1660, x: 148, y: 956,
  });
  bandKeyword(ctx, t, {
    str: 'DISHEARTENED', start: kwDis, maxSize: 238, label: 'OUTPUT 13 / DISHEARTENED',
    index: 'INTEGRITY 41%  /  MISSING: YOU', tracking: 5.5, color: COL.white, maxW: 1676, x: 148, y: 956,
  });
}

export default drawFragments;

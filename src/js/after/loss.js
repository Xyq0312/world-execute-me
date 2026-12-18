// STATE 12 — ISOLATION / LEFT BEHIND   (110.900 – 118.380 s)
// "Though you have left / You have left ×4 / You have left me in / ISOLATION"
//
// The interlocked ME/YOU emblem from the first-60 finale returns on the right.
// Every "left" in the vocal is one more step of YOU away from ME: the blue ring
// pulls out along the track, leaves a hollow slot + index, and the lookup log on
// the left records one more "YOU: not found".  At ISOLATION only the small green
// ME ring is left; a search arc spins down and rests in the empty space where YOU
// used to be.
//
// All lyric / cue times are read from cues.js only (LINES via linesBetween, CUE.lefts,
// CUE.isolation).  No hard-coded cue times; no Math.random; no HUD/ruler/legend.
import {
  COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  rgba, FONT, mono, line, dot, ring, cross, measureText, hash1,
} from '../lib.js';
import {
  base, overline, softGlow, drawLyric, bandKeyword, readoutRow, CUE, sectionAt,
} from './common.js';
import { linesBetween } from './cues.js';

/* ------------------------------------------------------------------ geometry */
const CY = 438;                 // figure horizon
const ME_X0 = 1070, ME_X1 = 900; // ME ring centre: paired → alone (left of centre)
const YOU_X0 = 1130, STEP = 70;  // YOU's starting centre and one step of retreat
const OR0 = 116;                 // initial ring radius (matches the first-60 finale)
const END_FADE = 0.18;           // last fade to ink before the STATE 13 hand-off

/* --------------------------------------------------------------- cue lookup */
// Lyric lines come from cues.js by text (never by hard-coded start times); the
// six "left" beats are CUE.lefts.  The lines and CUE.lefts describe the same
// six moments, so either can drive the log / ghost rows.
function lossData() {
  const ls = linesBetween(108, 120);
  const norm = (s) => (s || '').trim().toLowerCase().replace(/[.,!?;:]+$/g, '');
  const though = ls.find(l => norm(l.text) === 'though you have left') || null;
  const reps = ls.filter(l => norm(l.text) === 'you have left');
  const leftMe = ls.find(l => norm(l.text) === 'you have left me in') || null;
  const all = [though, ...reps.slice(0, 4), leftMe].filter(Boolean);
  let lefts = Array.isArray(CUE.lefts) ? CUE.lefts.slice(0, 6) : null;
  if (!lefts || lefts.length < 6 || all.length < 6) {
    lefts = all.map(l => l.start);
  }
  return { though, reps, leftMe, lefts, iso: CUE.isolation };
}

/* --------------------------------------------------------------- small parts */
function lyricColors() {
  // "You" is blue, "me" is green, the verb is warm white — the same colour code
  // the first 60 s use for YOU / ME inside the lyric column.
  return { You: COL.blueHot, you: COL.blueHot, me: COL.greenHot };
}

function readoutRowWidth(ctx, items, size = 12.5, gap = 30) {
  let total = 0;
  for (let i = 0; i < items.length; i++) {
    const lw = measureText(ctx, items[i].k, { family: FONT.mono, size, weight: 400, tracking: 1.5 }).width;
    const vw = measureText(ctx, items[i].v, { family: FONT.mono, size, weight: 500, tracking: 1.5 }).width;
    total += lw + 8 + vw + (i < items.length - 1 ? gap : 0);
  }
  return total;
}

function centeredReadout(ctx, items, cx, y, o = {}) {
  const { size = 12.5, gap = 30, alpha = 1, labelColor = COL.greenMid, valueColor = COL.white } = o;
  if (alpha <= 0.002) return;
  const w = readoutRowWidth(ctx, items, size, gap);
  readoutRow(ctx, items, cx + w / 2, y, { size, gap, align: 'right', alpha, labelColor, valueColor });
}

// Dashed orbit around the pair.  breakP 0→1: the right-hand (blue) cells drop out
// first, then the rest; by ISOLATION nothing is left of the orbit.
function drawOrbit(ctx, t, cx, cy, rx, ry, breakP, alpha) {
  if (alpha <= 0.004) return;
  const rot = -0.2, N = 16;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(rot);
  for (let k = 0; k < N; k++) {
    const am = (k + 0.5) / N * TAU;
    const right = 0.5 + 0.5 * Math.cos(am);            // 1 on the right, 0 on the left
    const death = 0.16 + 0.58 * hash1(k * 7.13 + 2.7) + (1 - right) * 0.34;
    const keep = 1 - smooth(clamp((breakP - death + 0.16) / 0.22));
    const a = alpha * (1 - breakP) * keep;
    if (a <= 0.004) continue;
    ctx.save();
    ctx.strokeStyle = rgba(COL.blue, 0.34 * a);
    ctx.lineWidth = 1.15; ctx.lineCap = 'round'; ctx.setLineDash([3, 9]);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, (k / N) * TAU + 0.012, ((k + 1) / N) * TAU - 0.012);
    ctx.stroke();
    ctx.restore();
    if (k % 2 === 0) {
      const da = (k + 0.5) / N * TAU + t * 0.045;
      dot(ctx, Math.cos(da) * rx, Math.sin(da) * ry, 2.0, COL.blue, 0.6 * a);
    }
  }
  ctx.restore();
}

// One vacated slot on YOU's track: dashed echo of the blue ring, hollow square,
// and the lookup index below it.
function drawGhost(ctx, k, x, r, a) {
  if (a <= 0.004) return;
  ctx.save();
  ctx.strokeStyle = rgba(COL.blue, 0.78 * a); ctx.lineWidth = 1.4; ctx.lineCap = 'round';
  ctx.setLineDash([4, 9]);
  ctx.beginPath(); ctx.arc(x, CY, r, 0, TAU); ctx.stroke();
  ctx.restore();
  // hollow square = the empty seat where YOU was
  ctx.save();
  ctx.strokeStyle = rgba(COL.blueHot, Math.min(1, a * 2.1)); ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 5.5, CY - 5.5, 11, 11);
  ctx.restore();
  line(ctx, x - 20, CY, x - 12, CY, COL.blue, 0.8 * a, 1);
  line(ctx, x + 12, CY, x + 20, CY, COL.blue, 0.8 * a, 1);
  mono(ctx, String(k + 1).padStart(2, '0'), x, CY + r + 23, {
    size: 10, color: COL.blue, alpha: Math.min(1, a * 2.3), align: 'center', tracking: 2.2,
  });
}

/* ------------------------------------------------------------------ main */
export function drawLoss(ctx, t) {
  const D = lossData();
  const lefts = D.lefts;
  const c0 = lefts[0], c5 = lefts[5], iso = D.iso;
  const sec = sectionAt(t);

  base(ctx, t, { grid: 0.46 });

  const appear = easeOutCubic(clamp((t - sec.start) / 0.22));
  const sceneOut = 1 - easeInCubic(clamp((t - (sec.end - END_FADE - 0.02)) / END_FADE));
  const master = appear * sceneOut;

  /* ---- state from cues ---- */
  const recede = easeInOutCubic(clamp((t - lefts[4]) / Math.max(0.01, iso - lefts[4])));
  const meX = lerp(ME_X0, ME_X1, recede);
  const meR = lerp(OR0, 64, smooth(clamp((t - c0) / Math.max(0.01, iso - c0))));
  const prog = clamp((t - c0) / Math.max(0.01, c5 - c0));
  const youR = lerp(OR0, 88, prog);
  const youA = 1 - smooth(clamp((t - c5) / 0.42));
  let youX = YOU_X0;
  for (let k = 0; k < 5; k++) youX += STEP * easeInOutCubic(clamp((t - lefts[k]) / 0.42));
  const sep = youX - meX;
  const isoA = smooth(clamp((t - iso) / 0.3));
  const preIso = 1 - isoA;
  let lookups = 0;
  for (let k = 0; k < 6; k++) if (t >= lefts[k] - 0.001) lookups = k + 1;

  /* ================================================================ scene */
  ctx.save();
  ctx.globalAlpha = master;

  // Ambience: green under ME, blue under wherever YOU still is.
  softGlow(ctx, meX, CY, 330, COL.green, 0.14);
  softGlow(ctx, meX, CY, 150, COL.white, 0.06);
  if (youA > 0.01) softGlow(ctx, youX, CY, 300, COL.blue, 0.13 * youA);

  // Horizon hairline through the emblem / the track YOU leaves on.
  line(ctx, 826, CY, 1752, CY, COL.greenDim, 0.30, 1);
  for (let i = 0; i < 13; i++) {
    const xx = 826 + i * 77;
    line(ctx, xx, CY - 4, xx, CY + 4, COL.greenDim, 0.38, 1);
  }

  // Orbit (broken dashed arcs around the pair; collapses toward ME as YOU leaves).
  const ocx = meX + 58, ocy = CY - 4;
  const orx = lerp(250, 150, recede), ory = lerp(100, 92, recede);
  const breakP = clamp((t - c0) / Math.max(0.01, iso - c0));
  drawOrbit(ctx, t, ocx, ocy, orx, ory, breakP, 1);

  // Orbiting markers: green dot stays with the orbit, blue square is about to leave.
  const markA = 1 - smooth(clamp((t - c0) / 0.34));
  if (markA > 0.01) {
    const pos = (a) => {
      const ex = Math.cos(a) * orx, ey = Math.sin(a) * ory;
      return [ocx + ex * Math.cos(-0.2) - ey * Math.sin(-0.2), ocy + ex * Math.sin(-0.2) + ey * Math.cos(-0.2)];
    };
    const aM = 3.02 + 0.12 * Math.sin(t * 0.8), aY = 0.35 + 0.12 * Math.sin(t * 0.8 + 0.9);
    const pm = pos(aM), py = pos(aY);
    dot(ctx, pm[0], pm[1], 6.0, COL.greenHot, 0.95 * markA);
    ring(ctx, pm[0], pm[1], 12, COL.green, 0.6 * markA, 1.4);
    dot(ctx, pm[0], pm[1], 19, COL.green, 0.12 * markA);
    ctx.save(); ctx.translate(py[0], py[1]); ctx.rotate(PI / 4);
    ctx.fillStyle = rgba(COL.blueHot, 0.96 * markA); ctx.fillRect(-4.5, -4.5, 9, 9); ctx.restore();
    ring(ctx, py[0], py[1], 14, COL.blue, 0.42 * markA, 1.1);
  }

  // Ghost slots — one per "left" beat, each born exactly on its cue.
  for (let k = 0; k < 6; k++) {
    const tk = lefts[k];
    if (t < tk) continue;
    const span = k === 5 ? 2.55 : 2.6;
    const baseA = k === 5 ? 0.46 : 0.32;
    let a = baseA * (1 - smooth(clamp((t - tk) / span)));
    a *= smooth(clamp((t - tk - 0.10) / 0.30));   // never before the cue; lets the live ring step first
    const gx = YOU_X0 + STEP * k;
    drawGhost(ctx, k, gx, lerp(94, 70, k / 5), a);
  }

  // ---- live YOU ring: steps away, shrinks, dims, and after the last "left" dissolves
  if (youA > 0.004) {
    ring(ctx, youX, CY, youR, COL.blue, 0.18 * youA, 8);
    ring(ctx, youX, CY, youR, COL.blueHot, 0.94 * youA, 2.4);
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * TAU + t * 0.16;
      const r1 = youR + 6, r2 = youR + (k % 4 === 0 ? 14 : 9);
      dot(ctx, youX + Math.cos(a + 0.2) * r1, CY + Math.sin(a + 0.2) * r1, 1.8, COL.blue, 0.72 * youA);
    }
    // YOU's square, carried on the ring's upper right
    const ma = -0.62;
    const mx = youX + Math.cos(ma) * (youR + 21), my = CY + Math.sin(ma) * (youR + 21);
    ctx.save(); ctx.translate(mx, my); ctx.rotate(PI / 4);
    ctx.fillStyle = rgba(COL.blueHot, 0.95 * youA); ctx.fillRect(-4.5, -4.5, 9, 9); ctx.restore();
    ring(ctx, mx, my, 12.5, COL.blue, 0.42 * youA, 1.1);
    mono(ctx, 'YOU', youX + 12, CY + youR + 30, {
      size: 11, color: COL.blueHot, alpha: 0.9 * youA, tracking: 2.2, weight: 500,
    });
  }

  // ---- ME ring: stays on the horizon, gets smaller and lonelier
  ring(ctx, meX, CY, meR, COL.green, 0.18, 8);
  ring(ctx, meX, CY, meR, COL.greenHot, 0.94, 2.4);
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * TAU + t * 0.16;
    const r1 = meR + 6, r2 = meR + (k % 4 === 0 ? 14 : 9);
    dot(ctx, meX + Math.cos(a) * r1, CY + Math.sin(a) * r1, 1.8, COL.green, 0.72);
  }
  mono(ctx, 'ME', meX - 10, CY - meR - 22, {
    size: 11, color: COL.greenHot, alpha: 0.9, tracking: 2.2, weight: 500,
  });

  // ---- shared core / lens while the two rings still overlap
  const mid = (meX + youX) / 2;
  const contactA = clamp(1 - (sep - 60) / 46);
  if (sep < OR0 && contactA > 0.004) {
    const yy = Math.sqrt(Math.max(0, OR0 * OR0 - sep * sep));
    line(ctx, meX, CY - yy, youX, CY - yy, COL.white, 0.32 * contactA, 1.2);
    line(ctx, meX, CY + yy, youX, CY + yy, COL.white, 0.32 * contactA, 1.2);
    dot(ctx, mid, CY - yy, 2.6, COL.white, 0.8 * contactA);
    dot(ctx, mid, CY + yy, 2.6, COL.white, 0.8 * contactA);
  }
  const lensA = clamp(1 - (sep - 60) / 84);
  if (lensA > 0.004) {
    const lg = ctx.createRadialGradient(mid, CY, 2, mid, CY, 150);
    lg.addColorStop(0, rgba(COL.white, 0.2 * lensA)); lg.addColorStop(0.45, rgba(COL.white, 0.055 * lensA)); lg.addColorStop(1, rgba(COL.white, 0));
    ctx.save(); ctx.fillStyle = lg;
    ctx.beginPath(); ctx.ellipse(mid, CY, OR0 * 0.4 * (0.55 + 0.45 * lensA), OR0 * 0.95, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  const coreMidA = 1 - smooth(clamp((sep - 64) / 62));
  if (coreMidA > 0.004) {
    ring(ctx, mid, CY, 21, COL.white, 0.7 * coreMidA, 1.5);
    ring(ctx, mid, CY, 33, COL.white, 0.22 * coreMidA, 1);
    cross(ctx, mid, CY, 46, COL.whiteDim, 0.4 * coreMidA, 1);
    dot(ctx, mid, CY, 6.6, COL.white, 0.98 * coreMidA);
    dot(ctx, mid, CY, 26, COL.white, 0.11 * coreMidA);
  }
  // the small core that stays with ME
  const meCoreA = smooth(clamp((t - lefts[2]) / 1.5));
  if (meCoreA > 0.004) {
    ring(ctx, meX, CY, 12, COL.white, 0.62 * meCoreA, 1.4);
    ring(ctx, meX, CY, 22, COL.white, 0.18 * meCoreA, 1);
    cross(ctx, meX, CY, 24, COL.whiteDim, 0.34 * meCoreA, 1);
    dot(ctx, meX, CY, 4.2, COL.white, 0.96 * meCoreA);
  }

  /* ------------------------------------------------------ ISOLATION: search arc */
  if (t >= iso - 0.001) {
    const p = clamp((t - iso) / 0.84);
    const aStart = -2.42, aEnd = 0.10;
    const sweep = (aEnd - aStart) + TAU;            // one full idle turn + settle in the empty east
    const ang = aStart + sweep * easeOutCubic(p);
    const R = 128;
    // faint search reticle
    ring(ctx, meX, CY, R, COL.greenDim, 0.34 * isoA, 1, 0, TAU, [2, 9]);
    for (let k = 0; k < 4; k++) {
      const a = k / 4 * TAU + PI / 4;
      const r1 = R - 7, r2 = R + 7;
      line(ctx, meX + Math.cos(a) * r1, CY + Math.sin(a) * r1, meX + Math.cos(a) * r2, CY + Math.sin(a) * r2, COL.greenDim, 0.5 * isoA, 1);
    }
    // comet tail of the search arc
    const trail = 0.82, segs = 20;
    for (let j = 0; j < segs; j++) {
      const aS = ang - trail * (j + 1) / segs, aE = ang - trail * j / segs;
      const al = 0.62 * Math.pow(1 - j / segs, 1.7) * isoA;
      if (al <= 0.004) continue;
      ring(ctx, meX, CY, R, j < 3 ? COL.white : COL.blueHot, al, 2.3, aS, aE);
    }
    const hx = meX + Math.cos(ang) * R, hy = CY + Math.sin(ang) * R;
    // radial needle at the scan head
    line(ctx, meX + Math.cos(ang) * (meR + 14), CY + Math.sin(ang) * (meR + 14),
      meX + Math.cos(ang) * (R + 18), CY + Math.sin(ang) * (R + 18), COL.white, 0.34 * isoA, 1);
    dot(ctx, hx, hy, 3.4 * (1 - 0.55 * smooth(clamp((p - 0.86) / 0.14))), COL.white, isoA);
    // the scan comes to rest in empty space
    const restA = smooth(clamp((t - (iso + 0.82)) / 0.3));
    if (restA > 0.004) {
      ring(ctx, hx, hy, 7.5, COL.white, 0.86 * restA, 1.4);
      dot(ctx, hx, hy, 1.7, COL.white, 0.9 * restA);
      const restAng = aEnd;
      const lx = meX + Math.cos(restAng) * (R + 30), ly = CY + Math.sin(restAng) * (R + 30);
      line(ctx, hx + Math.cos(restAng) * 12, hy + Math.sin(restAng) * 12, lx - 6, ly + 4, COL.blue, 0.45 * restA, 1);
      mono(ctx, 'YOU: not found', lx, ly + 4, { size: 11.5, color: COL.blue, alpha: 0.82 * restA, tracking: 1.9, weight: 500 });
    }
  }

  /* ------------------------------------------------------ figure / act labels */
  mono(ctx, 'LOOKUP FIELD  /  12', 1828, 203, { size: 10.5, color: COL.whiteDim, alpha: 0.46, align: 'right', tracking: 1.9 });
  if (preIso > 0.004) mono(ctx, 'FIG. 12 / SUBJECT PAIR', 900, 203, { size: 10.5, color: COL.greenMid, alpha: 0.82 * preIso, tracking: 2.0 });
  if (isoA > 0.004) mono(ctx, 'FIG. 12 / SUBJECT ME', 900, 203, { size: 10.5, color: COL.greenMid, alpha: 0.82 * isoA, tracking: 2.0 });

  overline(ctx, 'F.01', 'ISOLATION / LEFT BEHIND', 1, COL.green);

  /* ------------------------------------------------------------------ lyrics */
  const LC = lyricColors();
  const lyr = { x: 148, y: 344, size: 90, maxW: 706, colors: LC, alpha: 0.98, rise: 14, wordDur: 0.22, outDur: 0.13 };
  if (D.though && D.reps.length >= 1) {
    drawLyric(ctx, t, D.though, { ...lyr, out: D.reps[0].start - 0.11 });
  }
  for (let k = 0; k < Math.min(4, D.reps.length); k++) {
    const nxt = k < 3 ? D.reps[k + 1].start : (D.leftMe ? D.leftMe.start : iso);
    drawLyric(ctx, t, D.reps[k], { ...lyr, out: nxt - 0.11 });
  }
  // "You have left me in" hands over to the keyword that completes the sentence:
  // it lingers only ~0.2 s into ISOLATION and is gone before the landing frame settles.
  if (D.leftMe) drawLyric(ctx, t, D.leftMe, { ...lyr, out: iso - 0.03, outDur: 0.22, wordDur: 0.18 });

  /* --------------------------------------------------------------- lookup log */
  // One row per "left" cue, appended only when that cue is reached; the block
  // clears before ISOLATION so the landing frame is only ring + arc + readout.
  const logOut = 1 - smooth(clamp((t - (iso - 0.38)) / 0.26));
  if (t >= c0 && logOut > 0.004) {
    ctx.save();
    ctx.globalAlpha *= logOut;
    const headA = easeOutCubic(clamp((t - c0) / 0.26));
    mono(ctx, 'LOOKUP LOG', 148, 508, { size: 10.5, color: COL.greenMid, alpha: 0.92 * headA, tracking: 2.4, weight: 500 });
    mono(ctx, `LOOKUPS ${String(lookups).padStart(2, '0')} / 06`, 534, 508, { size: 10, color: COL.whiteDim, alpha: 0.56 * headA, align: 'right', tracking: 2.0 });
    line(ctx, 148, 520, 148 + 386 * headA, 520, COL.greenDim, 0.55, 1);
    for (let k = 0; k < 6; k++) {
      const tk = lefts[k];
      if (t < tk) continue;
      const rowA = easeOutCubic(clamp((t - tk) / 0.22));
      const nextT = k < 5 ? lefts[k + 1] : iso;
      const active = 1 - smooth(clamp((t - nextT) / 0.32));       // current row bright, past rows dim
      const y = 546 + k * 25;
      mono(ctx, String(k + 1).padStart(2, '0'), 148, y, {
        size: 11.5, color: active > 0.5 ? COL.greenHot : COL.green, alpha: rowA * (0.52 + 0.44 * active), weight: 500, tracking: 1.5,
      });
      mono(ctx, tk.toFixed(2).padStart(6, '0'), 180, y, {
        size: 11.5, color: COL.whiteDim, alpha: rowA * (0.34 + 0.42 * active), tracking: 1.2,
      });
      mono(ctx, 'lookFor(YOU)', 254, y, {
        size: 11.5, color: COL.white, alpha: rowA * (0.46 + 0.46 * active), tracking: 1.2,
      });
      mono(ctx, '→', 362, y, { size: 11.5, color: COL.greenMid, alpha: rowA * 0.8, tracking: 1 });
      mono(ctx, 'YOU: not found', 384, y, {
        size: 11.5, color: active > 0.5 ? COL.blueHot : COL.blue, alpha: rowA * (0.5 + 0.46 * active),
        weight: active > 0.5 ? 500 : 400, tracking: 1.25,
      });
    }
    ctx.restore();
  }

  /* ------------------------------------------------------- ISOLATION readout */
  const sumA = smooth(clamp((t - (iso + 0.12)) / 0.36));
  if (sumA > 0.004) {
    const items = [
      { k: 'SUBJECTS', v: '01', color: COL.greenHot },
      { k: 'LOOKUP', v: '06', color: COL.white },
      { k: 'RESULT:', v: '∅', color: COL.blueHot },
    ];
    const w = readoutRowWidth(ctx, items, 12.5, 34);
    const x0 = meX - w / 2;
    const yy = 606 + (1 - sumA) * 5;
    line(ctx, x0, yy - 30, x0 + w, yy - 30, COL.greenDim, 0.5 * sumA, 1);
    mono(ctx, 'LOOKUP SUMMARY', x0, yy - 40, { size: 9.5, color: COL.greenMid, alpha: 0.82 * sumA, tracking: 2.2 });
    centeredReadout(ctx, items, meX, yy, {
      size: 12.5, gap: 34, alpha: sumA, labelColor: COL.greenMid, valueColor: COL.white,
    });
  }

  ctx.restore(); // master

  /* ---------------------------------------------------- bottom keyword band */
  bandKeyword(ctx, t, {
    str: 'ISOLATION', start: iso, out: iso + 0.99, maxSize: 262, label: 'OUTPUT 12 / ISOLATION',
    index: 'LOOKUP 06  /  RESULT: ∅', tracking: 8, color: COL.white, maxW: 1660, x: 148, y: 956,
  });
}

export default drawLoss;

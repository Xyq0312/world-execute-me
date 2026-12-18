// v8 — STATE 15 · EXECUTION / COUNT TO SIX (147.62–162.76 s)
// The verdict is carried out IN THE SAME HIGH COURT (no wheel, no cut):
//   · 147.62 hold the court at T−00; 147.66 → 158.23: the 12 armed gates fire in turn — blade slam,
//     red pillar, inward beam/GOD's gaze, chains, shock — all converging on the condemned ME (+ YOU)
//     on the central execution dock; ME's green core is cut twelve times; the balance tilts & swings,
//     the eye reddens, the floor marks burn; 4 escalation tiers (01–03 / 04–06 / 07–09 / 10–12).
//   · 158.86 → 161.82: the six front gates are raised into the six-tongue tribunal — EIN / DOS /
//     TROIS / NE / FEM / LIU — carved vertically, huge above, chained together; COUNT TO SIX.
//   · 161.82 → 162.76: the 13th strike merges into the red SEAL at (1250,446): 13 / 13, 36 teeth,
//     12 blade tokens at 12 o'clock-first 30°, EXECUTION band → hand-off to onlyexec (162.76).
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, rgba, hash1, mixHex,
  easeInCubic, easeOutCubic,
  line, dot, mono, FONT, measureText, fitSize, text, arcText,
  displayWord, displayWordWidth,
} from '../lib.js';
import { base, overline, softGlow, RED } from '../after/common.js';
import {
  TP4, T1, T_P7, ROUND_T, CNT_DEF, CNT_T, FINAL_T, TONGUE_K,
  pad2, pad4, wv, shotHit, roundAt, countAt, tierOf, tier, TIERS,
  drawArena, towerAnchors, T_CD, CD_T,
} from './trialArena.js';

const T0 = TP4;
const pad2l = pad2;

/* ================================================================== small helpers */
function tag(ctx, str, x, y, o = {}) {
  const { color = COL.white, alpha = 0.86, size = 10.5, weight = 500, tracking = 2.0, align = 'center', bed = 0 } = o;
  if (alpha <= 0.004) return;
  if (bed > 0) {
    const w = measureText(ctx, str, { family: FONT.mono, size, weight, tracking }).width;
    const dx = align === 'left' ? w * 0.5 : align === 'right' ? -w * 0.5 : 0;
    softGlow(ctx, x + dx, y - 4, w * 0.5 + 30, COL.ink, 0.72 * alpha * bed);
  }
  mono(ctx, str, x + 1, y + 1.5, { size, weight, tracking, align, color: COL.ink, alpha: alpha * 0.85 });
  mono(ctx, str, x, y, { size, weight, tracking, align, color, alpha });
}
function shadowText(ctx, str, x, y, o = {}) {
  const { shadow = RED.main, shadowAlpha = 0.6, dx = 2, dy = 3, alpha = 1, ...rest } = o;
  text(ctx, str, x + dx, y + dy, { ...rest, color: shadow, alpha: alpha * shadowAlpha });
  text(ctx, str, x, y, { ...rest, alpha });
}
function arcLabel(ctx, str, cx, cy, r, midAng, top, o = {}) {
  const { size = 12, tracking = 3.0, weight = 500, color = '#FFF2EE', alpha = 0.96 } = o;
  // own arc layout (lib.arcText's angle advance is unreliable when the arc spans a real angle)
  const chars = [...str];
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT.mono}`;
  ctx.letterSpacing = '0px';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const ws = chars.map(c => ctx.measureText(c).width);
  const total = ws.reduce((a, b) => a + b, 0) + tracking * Math.max(0, chars.length - 1);
  const span = total / Math.max(20, r);
  const dir = top ? 1 : -1;
  let cur = top ? midAng - span / 2 : midAng + span / 2;
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] !== ' ') {
      const a = cur + dir * (ws[i] * 0.5) / r;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.rotate(a + PI / 2);
      ctx.fillStyle = rgba(color, alpha);
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
    }
    cur += dir * (ws[i] + tracking) / r;
  }
  ctx.restore();
}
function cornerBrackets(ctx, x, y, w, h, len = 16, color = '#FFE6DF', alpha = 0.72, width = 1.4) {
  const cs = [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]];
  for (const [px, py, dx, dy] of cs) {
    line(ctx, px, py, px + dx * len, py, color, alpha, width);
    line(ctx, px, py, px, py + dy * len, color, alpha, width);
  }
}
const PHASES = ['FIRST STRIKE', 'THE CHAIN', 'THE SURGE', 'THE FINAL HOUR'];

/* ================================================================== bottom band */
function bandKeyword(ctx, t, o) {
  const {
    str, start, out = null, outDur = 0.12, maxSize = 246, label = '', index = '', color = COL.white,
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
  displayWord(ctx, str, 148, y, t, start, { family: FONT.display, size, tracking, color, weight: 500, align: 'left', tOut: out, outDur, stagger: 0.004, dur: 0.160, rise: 30, scale: 0.955 });
}

/* ================================================================== left column — ROUNDS 01..12
   v9 P4 layout: the lyric is a compact mid-size EXECUTION (x 148..~610). NO giant bottom band here:
   the whole centre / lower court (x 900..1600, y 230..985) belongs to the dock, blades, beams, rings. */
function leftRound(ctx, t, k, alpha) {
  if (alpha <= 0.003) return;
  const R = k >= 0 ? tier(k) : TIERS[0];
  const tr = k >= 0 ? tierOf(k) : 0;
  ctx.save(); ctx.globalAlpha = alpha;

  dot(ctx, 150, 290, 2.6, RED.main, 0.94);
  mono(ctx, 'EXECUTION RITE', 162, 294, { size: 10.5, color: RED.main, alpha: 0.94, tracking: 2.5, weight: 500 });
  mono(ctx, k >= 0 ? `ROUND ${pad2(k + 1)} / 12` : 'ROUND 00 / 12', 838, 296, { size: 31, color: k >= 0 ? mixHex(R.hot, '#FFF6F2', 0.25) : '#FFB3A8', alpha: 0.97, align: 'right', weight: 500, tracking: 1.8 });
  mono(ctx, k >= 0 ? `STAGE 0${tr + 1}  /  ${PHASES[tr]}` : 'COMMIT PENDING  /  HOLD', 162, 318, { size: 9.5, color: R.hot, alpha: 0.74, tracking: 2.3, weight: 500 });

  // lyric: compact mid-size EXECUTION — cue-exact, rise 0.125 s — never over the dock
  {
    const dt = k >= 0 ? Math.max(0, t - ROUND_T[k]) : Math.max(0, t - (TP4 - 0.045));
    const hit = k >= 0 ? Math.exp(-dt / 0.15) : 0;
    const sh = k >= 0 ? 2.4 * Math.exp(-dt / 0.09) * Math.sin(dt * 88) : 0;
    const outT = k >= 0 ? (k < 11 ? ROUND_T[k + 1] - 0.08 : 158.80) : 158.80;
    const outA = 1 - easeInCubic(clamp((t - outT) / 0.075));
    if (outA > 0.002) {
      const word = k >= 0 ? 'EXECUTION' : 'ARMED';
      const st = k >= 0 ? ROUND_T[k] : (TP4 - 0.045);
      const size = fitSize(ctx, word, { family: FONT.display, weight: 500, style: 'normal', tracking: 4 }, 505, 100);
      ctx.save();
      ctx.translate(148 + sh, 404);
      const sc = 1 + 0.04 * hit;
      ctx.scale(sc, sc);
      displayWord(ctx, word, 4, 3, t, st, { family: FONT.display, size, tracking: 4, color: RED.mid, weight: 500, stagger: 0.004, dur: 0.125, rise: 8, scale: 0.97, alpha: 0.74 * outA });
      displayWord(ctx, word, 0, 0, t, st, { family: FONT.display, size, tracking: 4, color: '#FFF6F2', weight: 500, stagger: 0.004, dur: 0.125, rise: 8, scale: 0.97, alpha: outA });
      ctx.restore();
    }
    if (k < 0) mono(ctx, 'COMMIT PENDING', 838, 396, { size: 10.5, color: RED.hot, alpha: 0.88, align: 'right', tracking: 2.5, weight: 500 });
    line(ctx, 150, 428, 838, 428, RED.dim, 0.44, 1);
    const ul = easeOutCubic(clamp(dt / 0.22));
    line(ctx, 150, 428, 150 + 110 * ul, 428, R.main, 0.95, 1.9);
    dot(ctx, 150 + 110 * ul, 428, 2.8, R.hot, 0.95);
  }

  // 12-round rail
  {
    const x0 = 150, w = 688, gap = 6, sw = (w - 11 * gap) / 12;
    for (let j = 0; j < 12; j++) {
      const px = x0 + j * (sw + gap);
      const on = j <= k, cur = j === k, tj = tier(j);
      ctx.save();
      ctx.fillStyle = rgba(on ? tj.main : '#5C2A24', on ? 0.94 : 0.46);
      ctx.fillRect(px, 456, sw, 5);
      if (cur) { ctx.fillStyle = rgba('#FFF7F3', 0.92); ctx.fillRect(px, 456, sw, 5); ctx.fillStyle = rgba(tj.main, 0.9); ctx.fillRect(px, 462, sw, 1.6); }
      ctx.restore();
      mono(ctx, pad2(j + 1), px, 478, { size: 8.5, color: on ? tj.hot : '#8A6661', alpha: on ? 0.82 : 0.44, tracking: 1.0, weight: on ? 500 : 400 });
    }
  }

  // the condemned (who the blade is falling on)
  {
    mono(ctx, 'CONDEMNED', 150, 516, { size: 9.5, color: RED.main, alpha: 0.86, tracking: 2.4, weight: 500 });
    const a = k >= 0 ? 0.72 + 0.28 * Math.exp(-Math.max(0, t - ROUND_T[k]) / 0.25) : 0.6;
    mono(ctx, 'ME  +  YOU', 838, 518, { size: 14, color: '#FFF6F2', alpha: a, align: 'right', tracking: 2.6, weight: 500 });
    line(ctx, 150, 528, 838, 528, RED.dim, 0.4, 1);
  }

  // core temperature (300 → 1700 K over the 12 rounds)
  {
    const dt = k >= 0 ? t - ROUND_T[k] : 0;
    const heat = k < 0 ? 0 : clamp((k + easeOutCubic(clamp(dt / 0.42))) / 12);
    const hit = shotHit(t, ROUND_T, 0.042, 0.24);
    const tempK = 300 + 1400 * heat + 70 * hit;
    mono(ctx, 'CORE TEMPERATURE', 150, 558, { size: 10, color: RED.main, alpha: 0.88, tracking: 2.4, weight: 500 });
    mono(ctx, `T ${pad4(tempK)} K`, 838, 558, { size: 12, color: k >= 0 ? R.hot : '#FFB3A8', alpha: 0.94, align: 'right', weight: 500, tracking: 1.6 });
    ctx.save();
    ctx.fillStyle = rgba(RED.dim, 0.46); ctx.fillRect(150, 569, 688, 5);
    if (heat > 0.002) {
      const g = ctx.createLinearGradient(150, 0, 150 + 688 * heat, 0);
      g.addColorStop(0, mixHex('#B8685A', RED.mid, clamp(heat * 1.6)));
      g.addColorStop(1, mixHex(RED.main, '#FFF1EC', clamp(heat * 1.2 - 0.12)));
      ctx.fillStyle = g; ctx.fillRect(150, 569, 688 * heat, 5);
    }
    ctx.restore();
    for (let j = 0; j <= 12; j++) line(ctx, 150 + 688 * j / 12, 576, 150 + 688 * j / 12, 579, RED.dim, 0.5, 1);
    const tipX = 150 + 688 * heat;
    softGlow(ctx, tipX, 571, 26, R.main, 0.26 + 0.3 * hit);
    dot(ctx, tipX, 571.5, 3.0, '#FFF6F2', 0.95);
  }

  // impact trace (seismograph of the 12 strikes)
  {
    const x0 = 150, x1 = 838, y0 = 644, amp = 26;
    mono(ctx, 'IMPACT TRACE', 150, 606, { size: 10, color: RED.main, alpha: 0.84, tracking: 2.4, weight: 500 });
    mono(ctx, `${pad2(Math.max(0, k + 1))} EVENTS`, 838, 606, { size: 9.5, color: COL.whiteDim, alpha: 0.46, align: 'right', tracking: 1.9 });
    line(ctx, x0, y0, x1, y0, RED.dim, 0.42, 1);
    const tA = ROUND_T[0], tB = 158.72;
    const xOf = (tau) => x0 + (x1 - x0) * clamp((tau - tA) / (tB - tA));
    for (let j = 0; j < 12; j++) {
      const gx = xOf(ROUND_T[j]);
      line(ctx, gx, y0, gx, y0 + 5, j <= k ? R.main : RED.dim, j <= k ? 0.62 : 0.34, 1);
    }
    const xEnd = xOf(t);
    if (xEnd > x0 + 1) {
      const trace = (tt) => {
        let v = 0;
        for (let j = 0; j < 12; j++) {
          const d = tt - ROUND_T[j];
          if (d <= 0 || d > 1.6) continue;
          v += (0.5 + 0.5 * j / 11) * Math.exp(-d / 0.16) * Math.sin(d * 30);
        }
        return v;
      };
      const pts = [];
      for (let xx = x0; xx <= xEnd; xx += 2) {
        const tau = tA + (xx - x0) / (x1 - x0) * (tB - tA);
        pts.push([xx, y0 - amp * clamp(trace(tau), -1.25, 1.25)]);
      }
      ctx.save(); ctx.strokeStyle = rgba(R.main, 0.94); ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke(); ctx.restore();
      const lastV = clamp(trace(t - 0.001), -1.25, 1.25);
      const ex = xEnd, ey = y0 - amp * lastV;
      softGlow(ctx, ex, ey, 20 + 16 * shotHit(t, ROUND_T, 0.042, 0.24), R.hot, 0.34);
      dot(ctx, ex, ey, 3.0, '#FFF6F2', 0.98);
      line(ctx, ex, y0 + 14, ex, y0 + 40, R.main, 0.22, 1);
    }
    mono(ctx, `T+ ${(Math.max(0, t - ROUND_T[0])).toFixed(2)} s`, 838, 692, { size: 9, color: COL.whiteDim, alpha: 0.42, align: 'right', tracking: 1.9 });
  }

  // small footer labels only — the old giant EXECUTION band is gone during P4 (the dock needs the floor)
  line(ctx, 150, 712, 838, 712, RED.dim, 0.34, 1);
  mono(ctx, `OUTPUT 13 / EXECUTION  ·  ROUND ${pad2(k >= 0 ? k + 1 : 0)} / 12`, 150, 732, { size: 11, color: R.main, alpha: 0.9, tracking: 2.2, weight: 500 });
  mono(ctx, '12 ROUNDS + FINAL = 13', 838, 732, { size: 9, color: COL.whiteDim, alpha: 0.54, align: 'right', tracking: 1.9 });
  ctx.restore();
}

/* ================================================================== left column — SIX TONGUES */
function leftCount(ctx, t, c, alpha) {
  if (alpha <= 0.003) return;
  ctx.save(); ctx.globalAlpha = alpha;
  dot(ctx, 150, 290, 2.6, RED.main, 0.94);
  mono(ctx, 'THE SIX TONGUES', 162, 294, { size: 10.5, color: RED.main, alpha: 0.94, tracking: 2.5, weight: 500 });
  mono(ctx, `COUNT ${pad2(Math.max(0, c) + 1)} / 06`, 838, 296, { size: 28, color: '#FFF8F4', alpha: 0.96, align: 'right', weight: 500, tracking: 1.6 });
  mono(ctx, 'SIX WORDS.  ONE SENTENCE.', 162, 318, { size: 9.5, color: RED.hot, alpha: 0.74, tracking: 2.3, weight: 500 });

  // the six words, in two rows of three
  for (let i = 0; i < 6; i++) {
    const x = 150 + (i % 3) * 232, y = 398 + Math.floor(i / 3) * 68;
    const active = i === c, past = i < c;
    const wa = CNT_DEF[i].t;
    const hit = active ? Math.exp(-Math.max(0, t - wa) / 0.16) : 0;
    const col = active ? '#FFF8F4' : past ? '#FFB8AB' : '#8A6661';
    const al = active ? 1 : past ? 0.86 : 0.36;   // not-yet-spoken tongues stay dim in the six-word legend
    tag(ctx, CNT_DEF[i].ord, x, y - 38, { size: 8.5, color: active ? RED.hot : past ? '#B8685A' : '#6B4B47', alpha: 0.86 * al, align: 'left', tracking: 2.0 });
    ctx.save();
    if (active) { ctx.translate(x, y); ctx.scale(1 + 0.05 * hit, 1 + 0.05 * hit); ctx.translate(-x, -y); }
    shadowText(ctx, CNT_DEF[i].word, x, y, { family: FONT.display, size: active ? 52 : 42, weight: 500, tracking: 2.6, color: col, alpha: al, align: 'left', shadow: RED.mid, shadowAlpha: active ? 0.7 : 0.35, dx: 2, dy: 3 });
    ctx.restore();
    if (active) {
      const w = measureText(ctx, CNT_DEF[i].word, { family: FONT.display, size: 52, weight: 500, tracking: 2.6 }).width;
      line(ctx, x, y + 12, x + w * easeOutCubic(clamp((t - wa) / 0.24)), y + 12, '#FFE9E2', 0.9, 1.8);
      dot(ctx, x + w, y + 12, 2.6, '#FFF6F2', 0.95);
    }
  }

  const ln = c >= 0 ? CNT_DEF[c] : CNT_DEF[0];
  // active tongue card
  line(ctx, 150, 520, 838, 520, RED.dim, 0.46, 1);
  mono(ctx, 'ACTIVE TONGUE', 150, 544, { size: 9.5, color: RED.main, alpha: 0.86, tracking: 2.4, weight: 500 });
  mono(ctx, `${ln.ord} / 06`, 838, 544, { size: 10, color: RED.hot, alpha: 0.88, align: 'right', tracking: 2.2, weight: 500 });
  shadowText(ctx, ln.word, 150, 600, { family: FONT.display, size: 58, weight: 500, tracking: 4, color: '#FFF8F4', alpha: 0.98, align: 'left', shadow: RED.mid, shadowAlpha: 0.7, dx: 2, dy: 3 });
  const lw = measureText(ctx, ln.word, { family: FONT.display, size: 58, weight: 500, tracking: 4 }).width;
  mono(ctx, ln.name, 150 + lw + 22, 580, { size: 11.5, color: '#FFE9E3', alpha: 0.9, tracking: 2.6, weight: 500 });
  mono(ctx, ln.lang + (ln.native ? '  ·  ' + ln.native : ''), 150 + lw + 22, 600, { size: 19, color: '#FFC9BF', alpha: 0.9, tracking: 2.4, weight: 500 });

  // six pips
  {
    const x0 = 150, w = 688, gap = 8, sw = (w - 5 * gap) / 6;
    for (let j = 0; j < 6; j++) {
      const px = x0 + j * (sw + gap);
      const on = j <= c, cur = j === c;
      const tj = TIERS[Math.min(3, Math.floor(j / 2))];
      ctx.save();
      ctx.fillStyle = rgba(on ? tj.main : '#5C2A24', on ? 0.94 : 0.46);
      ctx.fillRect(px, 636, sw, 5);
      if (cur) { ctx.fillStyle = rgba('#FFF7F3', 0.92); ctx.fillRect(px, 636, sw, 5); }
      ctx.restore();
      mono(ctx, CNT_DEF[j].ord, px, 658, { size: 8.5, color: on ? tj.hot : '#8A6661', alpha: on ? 0.84 : 0.44, tracking: 1.4, weight: on ? 500 : 400 });
    }
  }
  mono(ctx, 'ONE VERDICT  /  13', 838, 658, { size: 9.5, color: RED.hot, alpha: 0.82, align: 'right', tracking: 2.4, weight: 500 });
  mono(ctx, `T+ ${(Math.max(0, t - CNT_T[0])).toFixed(2)} s  /  THE COURT HAS SPOKEN`, 150, 696, { size: 9, color: COL.whiteDim, alpha: 0.5, tracking: 2.1 });
  ctx.restore();
}

/* ================================================================== left column — FINAL GATE 13 / 13 */
function leftFinal(ctx, t, alpha) {
  if (alpha <= 0.003) return;
  const dt = Math.max(0, t - FINAL_T);
  const hit = (1 - Math.exp(-dt / 0.05)) * Math.exp(-dt / 0.24);
  const res = Math.exp(-dt / 0.6);
  ctx.save(); ctx.globalAlpha = alpha;
  dot(ctx, 150, 290, 2.6, '#FFF1EC', 0.95);
  mono(ctx, 'FINAL GATE', 162, 294, { size: 10.5, color: RED.hot, alpha: 0.95, tracking: 2.5, weight: 500 });
  // compact header: FINAL GATE 13 / 13 (no separate floating "13 / 13" at the top centre)
  {
    const fgw = measureText(ctx, 'FINAL GATE', { family: FONT.mono, size: 10.5, weight: 500, tracking: 2.5 }).width;
    line(ctx, 162 + fgw + 12, 290, 162 + fgw + 30, 290, RED.hot, 0.55, 1);
    mono(ctx, '13 / 13', 162 + fgw + 42, 295, { size: 20, color: '#FFF8F4', alpha: 0.97, weight: 500, tracking: 1.6 });
  }
  mono(ctx, 'THE THIRTEENTH STRIKE  /  SEALED', 162, 318, { size: 9.5, color: RED.hot, alpha: 0.76, tracking: 2.3, weight: 500 });

  {
    const sh = 3.2 * Math.exp(-dt / 0.10) * Math.sin(dt * 84);
    const size = fitSize(ctx, 'EXECUTION', { family: FONT.display, weight: 500, style: 'normal', tracking: 4 }, 640, 132);
    ctx.save(); ctx.translate(148 + sh, 424);
    const sc = 1 + 0.05 * hit; ctx.scale(sc, sc);
    displayWord(ctx, 'EXECUTION', 6, 4, t, FINAL_T, { family: FONT.display, size, tracking: 4, color: RED.main, weight: 500, stagger: 0.006, dur: 0.16, rise: 10, scale: 0.97, alpha: 0.82 });
    displayWord(ctx, 'EXECUTION', 0, 0, t, FINAL_T, { family: FONT.display, size, tracking: 4, color: '#FFF9F6', weight: 500, stagger: 0.006, dur: 0.16, rise: 10, scale: 0.97, alpha: 1 });
    ctx.restore();
  }
  line(ctx, 150, 450, 838, 450, RED.main, 0.62, 1);
  line(ctx, 150, 450, 150 + 140 * easeOutCubic(clamp(dt / 0.2)), 450, '#FFF6F2', 0.95, 2.0);

  ctx.save();
  ctx.globalAlpha = alpha * smooth(clamp((t - 161.875) / 0.11));
  mono(ctx, 'TWELVE ROUNDS  ·  SIX TONGUES  ·  ONE FINAL', 150, 490, { size: 12.5, color: '#FFE9E3', alpha: 0.9, tracking: 2.6, weight: 500 });
  mono(ctx, 'ROUNDS', 150, 544, { size: 9.5, color: RED.main, alpha: 0.88, tracking: 2.3, weight: 500 });
  mono(ctx, '12 / 12', 838, 544, { size: 9.5, color: RED.hot, alpha: 0.9, align: 'right', tracking: 2.0, weight: 500 });
  {
    const x0 = 150, w = 688, gap = 6, sw = (w - 11 * gap) / 12;
    for (let j = 0; j < 12; j++) {
      const px = x0 + j * (sw + gap);
      ctx.save();
      const g = ctx.createLinearGradient(px, 0, px + sw, 0);
      g.addColorStop(0, tier(j).main); g.addColorStop(1, tier(j).hot);
      ctx.fillStyle = g; ctx.fillRect(px, 553, sw, 5);
      ctx.fillStyle = rgba('#FFF7F3', 0.55); ctx.fillRect(px, 553, sw, 1.6);
      ctx.restore();
    }
  }
  mono(ctx, 'TONGUES', 150, 586, { size: 9.5, color: RED.main, alpha: 0.88, tracking: 2.3, weight: 500 });
  mono(ctx, '06 / 06', 838, 586, { size: 9.5, color: RED.hot, alpha: 0.9, align: 'right', tracking: 2.0, weight: 500 });
  {
    const w = 688 / 6;
    for (let j = 0; j < 6; j++) {
      const cx = 150 + w * (j + 0.5);
      ctx.save(); ctx.fillStyle = rgba(RED.main, 0.88); ctx.fillRect(150 + w * j + 4, 596, w - 8, 3.5); ctx.restore();
      shadowText(ctx, CNT_DEF[j].word, cx, 620, { family: FONT.display, size: 21, weight: 500, tracking: 3.0, color: '#FFE9E3', align: 'center', shadow: RED.mid, shadowAlpha: 0.55, dx: 1.5, dy: 2, alpha: 0.96 });
    }
  }
  {
    const tempK = 1712 + 60 * hit;
    mono(ctx, 'CORE TEMPERATURE', 150, 652, { size: 9.5, color: RED.main, alpha: 0.88, tracking: 2.3, weight: 500 });
    mono(ctx, `T ${pad4(tempK)} K`, 838, 652, { size: 12, color: '#FFF8F4', alpha: 0.95, align: 'right', weight: 500, tracking: 1.6 });
    ctx.save();
    const g = ctx.createLinearGradient(150, 0, 838, 0);
    g.addColorStop(0, RED.main); g.addColorStop(0.6, '#FFA597'); g.addColorStop(1, '#FFF6F2');
    ctx.fillStyle = g; ctx.fillRect(150, 662, 688, 5);
    ctx.restore();
    softGlow(ctx, 838, 664, 36, RED.hot, 0.28 + 0.3 * hit);
    dot(ctx, 838, 664.5, 3.0, '#FFF8F4', 0.96);
  }
  mono(ctx, 'PROTOCOL COMPLETE — AWAITING STATE 16', 150, 698, { size: 9.5, color: COL.whiteDim, alpha: 0.56 + 0.22 * res, tracking: 2.2 });
  if (Math.floor(t * 6) % 2 === 0) { ctx.save(); ctx.fillStyle = rgba(RED.hot, 0.85); ctx.fillRect(520, 689, 7, 10); ctx.restore(); }
  ctx.restore();
  ctx.restore();
}

/* ================================================================== right cluster */
function clusterHead(ctx, txt, a) {
  tag(ctx, txt, 1774, 294, { size: 9.5, color: RED.main, alpha: 0.88 * a, align: 'right', tracking: 2.3 });
  line(ctx, 1638, 305, 1774, 305, RED.dim, 0.56 * a, 1);
}
function clusterBar(ctx, x0, x1, y, v, a, hot = false) {
  line(ctx, x0, y, x1, y, '#5C2A24', 0.56 * a, 3);
  if (v > 0.002) {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, RED.mid); g.addColorStop(1, hot ? '#FFF6F2' : RED.hot);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x0, y - 1.5, (x1 - x0) * clamp(v), 3); ctx.restore();
    softGlow(ctx, x0 + (x1 - x0) * clamp(v), y, 16, RED.hot, 0.3 * a);
  }
}
function drawCluster(ctx, t, phase, k, c, alpha) {
  if (alpha <= 0.003) return;
  const X = 1774;
  ctx.save(); ctx.globalAlpha = alpha;
  softGlow(ctx, 1706, 400, 190, COL.ink, 0.80);
  softGlow(ctx, 1716, 400, 120, COL.ink, 0.66);
  if (phase === 'round') {
    const R = k >= 0 ? tier(k) : TIERS[0];
    const heat = k < 0 ? 0 : clamp((k + easeOutCubic(clamp((t - ROUND_T[k]) / 0.42))) / 12);
    const hit = shotHit(t, ROUND_T, 0.042, 0.24);
    clusterHead(ctx, 'EXECUTION ENGINE  //  12', 1);
    tag(ctx, 'CURRENT ROUND', X, 332, { size: 9, color: RED.main, alpha: 0.86, align: 'right', tracking: 2.4 });
    if (k < 0) mono(ctx, '00 / 12', X, 374, { size: 34, color: '#FFC9BF', alpha: 0.92, align: 'right', weight: 500, tracking: 1.8 });
    else {
      softGlow(ctx, 1712, 364, 84 + 26 * hit, RED.main, 0.10 + 0.24 * hit);
      mono(ctx, `${pad2(k + 1)} / 12`, X, 374, { size: 34, color: R.hot, alpha: 0.97, align: 'right', weight: 500, tracking: 1.8 });
    }
    line(ctx, 1638, 394, X, 394, RED.dim, 0.44, 1);
    tag(ctx, 'TARGET', X, 420, { size: 9, color: RED.main, alpha: 0.82, align: 'right', tracking: 2.4 });
    mono(ctx, 'ME  +  YOU', X, 446, { size: 17, color: '#FFF1EC', alpha: 0.95, align: 'right', weight: 500, tracking: 1.7 });
    clusterBar(ctx, 1638, X, 458, (Math.max(0, k) + 1) / 12, 0.94, k >= 8);
    tag(ctx, 'CORE TEMP', X, 490, { size: 9, color: RED.main, alpha: 0.82, align: 'right', tracking: 2.4 });
    mono(ctx, `T ${pad4(300 + 1400 * heat + 70 * hit)} K`, X, 516, { size: 17, color: R.hot, alpha: 0.95, align: 'right', weight: 500, tracking: 1.7 });
    line(ctx, 1638, 534, X, 534, RED.dim, 0.4, 1);
    tag(ctx, 'STATUS', X, 558, { size: 9, color: COL.whiteDim, alpha: 0.56, align: 'right', tracking: 2.4 });
    const st = k < 0 ? 'ARMED' : (k >= 11 ? 'COMPLETE' : 'EXECUTING');
    const blink = (Math.floor(t * 6) % 2 === 0) || k >= 11;
    dot(ctx, 1644, 553, 2.4, k >= 11 ? '#FFF4F0' : RED.hot, (blink ? 0.95 : 0.3));
    mono(ctx, st, X, 558, { size: 11.5, color: k >= 11 ? '#FFF6F2' : RED.hot, alpha: 0.92, align: 'right', weight: 500, tracking: 2.2 });
  } else if (phase === 'count') {
    const hit = shotHit(t, CNT_T, 0.04, 0.20);
    const ln = c >= 0 ? CNT_DEF[c] : null;
    clusterHead(ctx, 'TONGUE GATES  //  06', 1);
    tag(ctx, 'COUNT', X, 332, { size: 9, color: RED.main, alpha: 0.86, align: 'right', tracking: 2.4 });
    softGlow(ctx, 1712, 364, 84 + 24 * hit, RED.main, 0.10 + 0.22 * hit);
    mono(ctx, `${pad2(Math.max(0, c) + 1)} / 06`, X, 374, { size: 34, color: '#FFF8F4', alpha: 0.97, align: 'right', weight: 500, tracking: 1.8 });
    line(ctx, 1638, 394, X, 394, RED.dim, 0.44, 1);
    tag(ctx, 'LANGUAGE', X, 420, { size: 9, color: RED.main, alpha: 0.82, align: 'right', tracking: 2.4 });
    mono(ctx, ln ? ln.name : '—', X, 446, { size: 17, color: ln ? '#FFF6F2' : '#FFC9BF', alpha: 0.95, align: 'right', weight: 500, tracking: 2.0 });
    clusterBar(ctx, 1638, X, 458, (c + 1) / 6, 0.94, c >= 4);
    tag(ctx, 'TONGUE', X, 490, { size: 9, color: RED.main, alpha: 0.82, align: 'right', tracking: 2.4 });
    mono(ctx, ln ? `${ln.lang}${ln.native ? '  ·  ' + ln.native : ''}` : '—', X, 516, { size: 17, color: '#FFF6F2', alpha: 0.95, align: 'right', weight: 500, tracking: 2.2 });
    line(ctx, 1638, 534, X, 534, RED.dim, 0.4, 1);
    tag(ctx, 'VERDICT', X, 558, { size: 9, color: COL.whiteDim, alpha: 0.56, align: 'right', tracking: 2.4 });
    mono(ctx, 'PENDING  →  13', X, 583, { size: 11.5, color: RED.hot, alpha: 0.92, align: 'right', weight: 500, tracking: 2.2 });
  } else {
    const hit = shotHit(t, [FINAL_T], 0.06, 0.3);
    clusterHead(ctx, 'FINAL GATE  //  13', 1);
    tag(ctx, 'SEAL', X, 332, { size: 9, color: RED.main, alpha: 0.86, align: 'right', tracking: 2.4 });
    softGlow(ctx, 1712, 364, 84 + 32 * hit, RED.main, 0.12 + 0.26 * hit);
    mono(ctx, 'SEALED', X, 374, { size: 32, color: '#FFF9F6', alpha: 0.98, align: 'right', weight: 500, tracking: 3.2 });
    line(ctx, 1638, 394, X, 394, RED.dim, 0.44, 1);
    // compact facts: one tight line + the "12 + FINAL = 13" key
    mono(ctx, '12 ROUNDS  ·  06 TONGUES', X, 444, { size: 10.5, color: '#FFF6F2', alpha: 0.94, align: 'right', weight: 500, tracking: 1.8 });
    mono(ctx, 'VERDICT 13 / 13', X, 470, { size: 15, color: '#FFF4F0', alpha: 0.97, align: 'right', weight: 500, tracking: 2.2 });
    mono(ctx, '12 ROUNDS + FINAL = 13', X, 492, { size: 8.8, color: '#FFD2C8', alpha: 0.68, align: 'right', tracking: 1.6 });
    line(ctx, 1638, 506, X, 506, RED.dim, 0.4, 1);
    tag(ctx, 'PROTOCOL COMPLETE', X, 527, { size: 9, color: RED.hot, alpha: 0.84, align: 'right', tracking: 2.6 });
  }
  ctx.restore();
}

/* ================================================================== overline */
function drawOverlines(ctx, t) {
  const k = roundAt(t), c = countAt(t);
  if (t < 158.86) {
    const a = (t < 148.0 ? smooth(clamp((t - 147.62 + 0.04) / 0.12)) : 1) * (1 - smooth(clamp((t - 158.80) / 0.14)));
    if (a > 0.003) overline(ctx, 'E.15', 'EXECUTION PROTOCOL — TWELVE GATES', a, RED.main, k < 0 ? 'COMMIT PENDING' : `ROUND ${pad2(k + 1)} / 12`);
  } else if (t < FINAL_T) {
    const a = smooth(clamp((t - 158.92) / 0.15)) * (1 - smooth(clamp((t - 161.68) / 0.12)));
    if (a > 0.003) overline(ctx, 'E.15', 'COUNT TO SIX — SIX TONGUES, ONE VERDICT', a, RED.main, `COUNT ${pad2(Math.max(0, c) + 1)} / 06`);
  } else {
    const a = smooth(clamp((t - 161.82) / 0.12));
    if (a > 0.003) overline(ctx, 'E.15', 'EXECUTION COMPLETE — SIX INTO ONE', a, RED.main, 'FINAL GATE · 13 / 13');
  }
}

/* ================================================================== the giant active tongue word above the six gates */
function drawCountBigWord(ctx, t) {
  const c = countAt(t);
  if (c < 0) return;
  const ln = CNT_DEF[c];
  const age = t - ln.t;
  const outT = c < 5 ? CNT_T[c + 1] - 0.055 : FINAL_T - 0.14;
  const outA = 1 - easeInCubic(clamp((t - outT) / 0.07));
  if (outA <= 0.002) return;
  const size = fitSize(ctx, ln.word, { family: FONT.display, weight: 500, style: 'normal', tracking: 6 }, 560, 138);
  const hit = Math.exp(-age / 0.14);
  const sh = 3.0 * Math.exp(-age / 0.09) * Math.sin(age * 86);
  const X = 1190, Y = 284;
  softGlow(ctx, X, 244, 340, COL.ink, 0.74 * outA);
  softGlow(ctx, X, 244, 190, COL.ink, 0.58 * outA);
  const shk = 1 + 0.05 * hit;
  ctx.save();
  ctx.translate(sh, 0);
  ctx.translate(X, Y); ctx.scale(shk, shk); ctx.translate(-X, -Y);
  displayWord(ctx, ln.word, X + 5, Y + 5, t, ln.t, { family: FONT.display, size, tracking: 6, color: RED.mid, weight: 500, align: 'center', stagger: 0.013, dur: 0.20, rise: 12, scale: 0.955, alpha: 0.78 * outA });
  displayWord(ctx, ln.word, X, Y, t, ln.t, { family: FONT.display, size, tracking: 6, color: '#FFF9F5', weight: 500, align: 'center', stagger: 0.013, dur: 0.20, rise: 12, scale: 0.955, alpha: outA });
  ctx.restore();
  const ww = Math.min(400, displayWordWidth(ctx, ln.word, { family: FONT.display, weight: 500, size, tracking: 6 }));
  const up = easeOutCubic(clamp(age / 0.24));
  line(ctx, X - ww * 0.5 * up, Y + 16, X + ww * 0.5 * up, Y + 16, '#FFE8E2', 0.74 * outA, 1.8);
  dot(ctx, X + ww * 0.5 * up, Y + 16, 2.6, '#FFF6F2', 0.95 * outA);
  // tiny ordinal / language tag sitting to the right of the word
  tag(ctx, `${ln.ord} / 06  ·  ${ln.name}${ln.native ? '  ·  ' + ln.native : ''}`, X, Y + 42, { size: 10, color: '#FFD2C8', alpha: 0.86 * outA, tracking: 2.8, bed: 0.9 });
}

/* ================================================================== vertical carving on the six gate doors */
function drawTongueCarving(ctx, t) {
  if (t < T_P7 + 0.04) return;
  const A = towerAnchors(t);
  if (!A) return;
  for (let i = 0; i < 6; i++) {
    const k = TONGUE_K[i];
    const an = A[k];
    if (!an || !an.top) continue;
    const wa = t - CNT_T[i];
    const on = smooth(clamp((wa + 0.10) / 0.18));   // 0 until just before the cue → 1 after it
    const future = on < 0.34;                        // waiting tongue: dim outline only
    const word = CNT_DEF[i].word;
    const x = an.top[0];
    const yT = an.top[1] + 62;
    const yB = an.base ? an.base[1] - 86 : yT + 200;
    const step = Math.max(20, Math.min(34, (yB - yT) / Math.max(1, word.length)));
    // soft dark plate behind the carved letters so they read over the red door
    ctx.save();
    const gg = ctx.createRadialGradient(x, (yT + yB) * 0.5, 6, x, (yT + yB) * 0.5, Math.max(70, (yB - yT) * 0.72));
    gg.addColorStop(0, `rgba(5,6,6,${0.18 + 0.48 * on})`); gg.addColorStop(0.7, `rgba(5,6,6,${0.08 + 0.32 * on})`); gg.addColorStop(1, 'rgba(5,6,6,0)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(x, (yT + yB) * 0.5, 52, (yB - yT) * 0.62, 0, 0, TAU); ctx.fill();
    ctx.restore();
    line(ctx, x - 30, yT - 24, x - 30, yT + (word.length - 1) * step + 22, '#FFD2C8', 0.14 + 0.18 * on, 1);
    line(ctx, x + 30, yT - 24, x + 30, yT + (word.length - 1) * step + 22, '#FFD2C8', 0.14 + 0.18 * on, 1);
    for (let j = 0; j < word.length; j++) {
      const hitj = Math.exp(-Math.max(0, wa - j * 0.04) / 0.2);
      if (future) {
        ctx.save();
        ctx.font = `500 30px ${FONT.display}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeStyle = rgba('#FFC9BE', 0.36);
        ctx.lineWidth = 1.0;
        ctx.strokeText(word[j], x, yT + j * step);
        ctx.restore();
      } else {
        text(ctx, word[j], x, yT + j * step, { family: FONT.display, size: 30, weight: 500, tracking: 2, color: '#FFF9F5', alpha: (0.62 + 0.38 * on) * (0.8 + 0.2 * hitj), align: 'center', baseline: 'middle' });
      }
    }
    // tiny ordinal under the gate foot
    if (an.base) tag(ctx, CNT_DEF[i].ord, x, an.base[1] + 24, { size: 9.5, color: '#FFE9E2', alpha: future ? 0.24 : 0.86 * on, tracking: 2.2, bed: 0.9 });
  }
}

/* ================================================================== THE THIRTEENTH SEAL (screen anchored, matches exec-dev's hand-off) */
const SCX = 1240, SCY = 442;
function drawSealScene(ctx, t) {
  const dt = Math.max(0, t - FINAL_T);
  const app = smooth(clamp((t - (FINAL_T + 0.005)) / 0.15));
  if (app <= 0.001) return;
  const hit = (1 - Math.exp(-dt / 0.035)) * Math.exp(-dt / 0.26);
  const grow = easeOutCubic(clamp(dt / 0.18));
  const R = 210 * (0.86 + 0.14 * grow + 0.05 * hit);
  const cx = SCX, cy = SCY;
  ctx.save(); ctx.globalAlpha = app;

  // dark pool behind the seal, so the seal & tokens read over the whole court
  {
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, 430);
    g.addColorStop(0, 'rgba(5,6,6,0.78)'); g.addColorStop(0.55, 'rgba(5,6,6,0.62)'); g.addColorStop(1, 'rgba(5,6,6,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 430, 0, TAU); ctx.fill(); ctx.restore();
  }
  // halo + 36 rotating rays
  softGlow(ctx, cx, cy, 540, RED.main, 0.20 + 0.16 * hit);
  softGlow(ctx, cx, cy, 330, '#FF9E8E', 0.18 + 0.18 * hit);
  const rayRot = t * 0.12;
  for (let j = 0; j < 36; j++) {
    const a = j * TAU / 36 + rayRot;
    const r0 = R * 1.56, r1 = R * (j % 3 === 0 ? 3.08 : 2.70) + 44 * hit;
    const g = ctx.createLinearGradient(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    const col = j % 3 === 0 ? '#FFB3A6' : RED.main;
    g.addColorStop(0, rgba(col, (0.26 + 0.22 * hit) * (j % 3 === 0 ? 1.25 : 0.8)));
    g.addColorStop(1, rgba(col, 0));
    ctx.strokeStyle = g; ctx.lineWidth = 1.2 + 0.8 * hit;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
  }
  // shock rings from the 13th strike
  for (let j = 0; j < 3; j++) {
    const q = clamp((dt - j * 0.055) / 0.85);
    if (q <= 0 || q >= 1) continue;
    const e = easeOutCubic(q), fade = Math.pow(1 - q, 1.5);
    ctx.save(); ctx.strokeStyle = rgba(j === 0 ? '#FFF3EF' : RED.main, (j === 0 ? 0.62 : 0.70) * fade); ctx.lineWidth = j === 0 ? 2.4 : 3.2;
    ctx.beginPath(); ctx.arc(cx, cy, 110 + (270 + j * 95) * e, 0, TAU); ctx.stroke(); ctx.restore();
  }
  // sparks / embers (2D)
  for (let j = 0; j < 54; j++) {
    const h1 = hash1(j * 5.13 + 1.7), h2 = hash1(j * 3.71 + 8.3), h3 = hash1(j * 7.31 + 2.9);
    const q = clamp(dt / 0.85);
    if (q <= 0 || q >= 1) continue;
    const e = easeOutCubic(q);
    const ang = h1 * TAU, rad = 70 + (150 + 400 * h2) * e;
    const x = cx + Math.cos(ang) * rad, y = cy + Math.sin(ang) * rad;
    const al = (1 - q) * (0.45 + 0.5 * h3);
    softGlow(ctx, x, y, 7 + 7 * h3, j % 4 === 0 ? '#FFF3EF' : RED.hot, 0.5 * al);
    ctx.save(); ctx.fillStyle = rgba(j % 5 === 0 ? '#FFF6F2' : RED.hot, al); ctx.beginPath(); ctx.arc(x, y, 0.9 + 1.6 * h3, 0, TAU); ctx.fill(); ctx.restore();
  }

  // the medallion
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, R * 0.06, cx, cy, R);
  g.addColorStop(0, 'rgba(92,23,18,0.97)'); g.addColorStop(0.34, 'rgba(124,36,29,0.97)');
  g.addColorStop(0.62, 'rgba(169,55,45,0.97)'); g.addColorStop(0.84, 'rgba(217,90,75,0.97)'); g.addColorStop(1, 'rgba(255,151,135,0.97)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
  // rim thickness (dark crescent at lower-left) + back ring
  ctx.strokeStyle = 'rgba(64,17,13,0.9)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(cx + 3, cy + 4, R * 0.995, 0, TAU); ctx.stroke();
  // bright flash overlay at the strike
  if (hit > 0.01) { ctx.fillStyle = rgba('#FFE2DC', 0.22 * hit); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill(); }
  // rings
  ctx.save();
  ctx.strokeStyle = '#FFE4DE'; ctx.lineWidth = 2.2 + 1.4 * hit; ctx.beginPath(); ctx.arc(cx, cy, R * 0.985, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#FFB9AD'; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, R * 0.90, 0, TAU); ctx.stroke();
  ctx.globalAlpha = 0.62; ctx.strokeStyle = '#FFD2C8'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(cx, cy, R * 0.72, 0, TAU); ctx.stroke();
  ctx.globalAlpha = 0.34; ctx.strokeStyle = '#FFB9AD'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(cx, cy, R * 0.52, 0, TAU); ctx.stroke();
  ctx.restore();
  // 36 rim teeth
  for (let j = 0; j < 36; j++) {
    const a = j * TAU / 36;
    const r0 = R * 0.99, r1 = R * (j % 3 === 0 ? 1.078 : 1.052);
    line(ctx, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, '#FFD9D1', j % 3 === 0 ? 0.68 : 0.5, j % 3 === 0 ? 2.0 : 1.2);
  }
  // 12 socket notches
  for (let j = 0; j < 12; j++) {
    const a = -PI / 2 + j * TAU / 12;
    line(ctx, cx + Math.cos(a) * R * 1.10, cy + Math.sin(a) * R * 1.10, cx + Math.cos(a) * R * 1.22, cy + Math.sin(a) * R * 1.22, '#FFC1B5', 0.6, 1.6);
  }
  // centre glow (restrained so the numeral stays crisp)
  {
    const rr = 62 * (0.9 + 0.10 * hit);
    const gg = ctx.createRadialGradient(cx, cy, rr * 0.05, cx, cy, rr * 1.5);
    gg.addColorStop(0, rgba('#FFF6F2', 0.60 + 0.12 * hit)); gg.addColorStop(0.26, rgba('#FFC9BD', 0.42));
    gg.addColorStop(0.58, rgba(RED.main, 0.28)); gg.addColorStop(0.88, rgba('#B23A2F', 0.08)); gg.addColorStop(1, rgba('#5A1712', 0));
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(cx, cy, rr * 1.5, 0, TAU); ctx.fill();
  }
  ctx.restore();

  // face text — exact numbers from the exec-dev hand-off (centre 1250,446 / radius 210)
  arcLabel(ctx, 'EXECUTION COMPLETE', cx, cy, R * 0.80, -PI / 2, true, { size: 12, tracking: 3.4, color: '#FFF2EE', alpha: 0.96 });
  arcLabel(ctx, 'SIX TONGUES  ·  ONE VERDICT', cx, cy, R * 0.80, PI / 2, false, { size: 10.5, tracking: 3.0, color: '#FFE1DA', alpha: 0.9 });
  mono(ctx, 'FINAL EXECUTION', cx, cy - 72, { size: 10.5, color: '#FFE1DA', alpha: 0.92, align: 'center', tracking: 3.6, weight: 500 });
  {
    const sz = 90 * (1 + 0.06 * hit);
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = `500 ${sz}px ${FONT.display}`; ctx.letterSpacing = '3px';
    ctx.fillStyle = rgba('#3F0D0A', 0.92); ctx.fillText('13 / 13', cx + 5, cy + 29 + 5);
    ctx.fillStyle = rgba('#FFF9F6', 0.98); ctx.fillText('13 / 13', cx, cy + 29);
    ctx.letterSpacing = '0px';
    ctx.restore();
  }
  {
    const size = 15.5;
    const str = 'EIN  ·  DOS  ·  TROIS  ·  NE  ·  FEM  ·  LIU';
    const w = measureText(ctx, str, { family: FONT.display, size, weight: 500, tracking: 2.0 }).width;
    text(ctx, str, cx, cy + 95, { family: FONT.display, weight: 500, size, tracking: 2.0, color: '#FFF2EE', alpha: 0.96, align: 'center' });
    line(ctx, cx - w * 0.5, cy + 108, cx + w * 0.5, cy + 108, '#FFD2C8', 0.36, 1);
  }
  mono(ctx, 'SEALED  ·  EXECUTION 13', cx, cy + 253, { size: 10, color: '#FFD9D0', alpha: 0.86, align: 'center', tracking: 3.4, weight: 500 });

  // 12 red blade-tokens: 01 at 12 o'clock, 30° clockwise, r → 285 px
  const spinT = 0.10 * Math.max(0, t - 162.05);
  for (let j = 0; j < 12; j++) {
    const ang = -PI / 2 + j * TAU / 12 - spinT;
    const tin = easeOutCubic(clamp((dt - 0.03 - j * 0.010) / 0.40));
    if (tin <= 0.01) continue;
    const rt = lerp(430, 285, tin);
    const pulse = 0.5 + 0.5 * Math.sin(t * 9.0 - j * 0.7);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    // kite in local (radial, tangent): tip pointing outward
    const loc = [[rt + 46, 0], [rt + 12, 18], [rt - 34, 0], [rt + 12, -18]];
    const P = loc.map(([rr, tt]) => [cx + ca * rr - sa * tt, cy + sa * rr + ca * tt]);
    const Pb = P.map(([x, y]) => [x + 3, y + 5]);
    ctx.save();
    ctx.fillStyle = 'rgba(42,12,9,0.95)'; ctx.beginPath(); ctx.moveTo(Pb[0][0], Pb[0][1]); for (let e = 1; e < 4; e++) ctx.lineTo(Pb[e][0], Pb[e][1]); ctx.closePath(); ctx.fill();
    ctx.fillStyle = mixHex('#F0604F', '#FFF6F2', 0.34 + 0.36 * tin + 0.18 * pulse);
    ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let e = 1; e < 4; e++) ctx.lineTo(P[e][0], P[e][1]); ctx.closePath(); ctx.fill();
    for (let e = 0; e < 4; e++) {
      line(ctx, P[e][0], P[e][1], P[(e + 1) % 4][0], P[(e + 1) % 4][1], e === 0 || e === 3 ? '#FFF6F2' : '#FFE1DA', 0.92, e === 0 || e === 3 ? 2.2 : 1.3);
    }
    softGlow(ctx, P[0][0], P[0][1], 13 + 8 * pulse * tin, '#FFE4DD', 0.38 * tin);
    softGlow(ctx, P[0][0], P[0][1], 22, RED.hot, 0.22 * tin);
    // socket dot on the rim
    const sx = cx + ca * R * 1.04, sy = cy + sa * R * 1.04;
    softGlow(ctx, sx, sy, 9 + 5 * pulse, '#FFE4DD', 0.5 * tin);
    ctx.restore();
  }
  ctx.restore();
}

/* ================================================================== scrims */
function drawScrims(ctx, t) {
  // left ink backing behind the readout column
  {
    const g = ctx.createLinearGradient(0, 0, 900, 0);
    g.addColorStop(0, 'rgba(5,10,8,0.96)'); g.addColorStop(0.55, 'rgba(5,10,8,0.94)');
    g.addColorStop(0.78, 'rgba(5,10,8,0.76)'); g.addColorStop(0.90, 'rgba(5,10,8,0.40)'); g.addColorStop(1, 'rgba(5,10,8,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 900, 1080);
  }
  // bottom band scrim — only when the giant band is on (six tongues / final). P4 leaves the floor + dock open.
  {
    const bottomA = smooth(clamp((t - 158.70) / 0.22));
    if (bottomA > 0.01) {
      ctx.save(); ctx.globalAlpha = bottomA;
      const g = ctx.createLinearGradient(0, 724, 0, 1016);
      g.addColorStop(0, 'rgba(5,7,7,0)'); g.addColorStop(0.16, 'rgba(5,7,7,0.60)'); g.addColorStop(0.36, 'rgba(5,7,7,0.88)');
      g.addColorStop(0.62, 'rgba(5,7,7,0.95)'); g.addColorStop(1, 'rgba(5,7,7,0.96)');
      ctx.fillStyle = g; ctx.fillRect(0, 724, W, 356);
      ctx.restore();
    }
    // thin HUD guard at the very bottom only (y > 960) so the state bar reads without dimming the dock
    const hg = ctx.createLinearGradient(0, 952, 0, 1080);
    hg.addColorStop(0, 'rgba(5,7,7,0)'); hg.addColorStop(0.5, 'rgba(5,7,7,0.62)'); hg.addColorStop(1, 'rgba(5,7,7,0.94)');
    ctx.fillStyle = hg; ctx.fillRect(0, 952, W, 128);
  }
  // right cluster ink bed
  {
    const g = ctx.createRadialGradient(1700, 420, 20, 1700, 420, 250);
    g.addColorStop(0, 'rgba(5,8,7,0.88)'); g.addColorStop(0.6, 'rgba(5,8,7,0.62)'); g.addColorStop(1, 'rgba(5,8,7,0)');
    ctx.fillStyle = g; ctx.fillRect(1440, 250, 480, 420);
  }
  // final: gentle ink veil so the seal / tokens sit above the court
  const fa = smooth(clamp((t - (FINAL_T - 0.01)) / 0.16));
  if (fa > 0.01) {
    ctx.save();
    const g = ctx.createRadialGradient(1240, 442, 240, 1240, 442, 720);
    g.addColorStop(0, `rgba(5,7,7,${0.10 * fa})`); g.addColorStop(1, `rgba(5,7,7,${0.34 * fa})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

/* ================================================================== MAIN */
export function drawExecution(ctx, t) {
  const tt = clamp(t, TP4, T1 - 0.0005);
  ctx.save();
  const k = roundAt(tt), c = countAt(tt);
  const hitR = shotHit(tt, ROUND_T, 0.042, 0.24);
  const hitC = shotHit(tt, CNT_T, 0.04, 0.20);
  const hitF = shotHit(tt, [FINAL_T], 0.06, 0.32);

  // overall red atmosphere
  let danger;
  if (tt < 158.86) danger = 0.60 + 0.26 * clamp((k + 1) / 12) + 0.10 * hitR;
  else if (tt < FINAL_T) danger = 0.86 + 0.08 * clamp((tt - 158.8) / 2.4) + 0.08 * hitC;
  else danger = 0.95 + 0.05 * hitF;
  base(ctx, tt, { grid: 0.40, danger: clamp(danger, 0, 1.3) });

  // ---- the SAME hall (trialArena) keeps playing through P4/P7/P8
  const S = drawArena(ctx, tt);

  // ---- whole-screen heat on the heaviest hits (≤ 0.05, never a white strobe)
  // v9: every P4 strike lifts the whole hall by a controlled red-white breath (hit frame dY ≈ 7–10, never a white flash)
  if (hitR > 0.01) { ctx.save(); ctx.fillStyle = rgba('#FF5A45', (k >= 6 ? 0.140 : 0.105) * hitR); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (hitC > 0.01) { ctx.save(); ctx.fillStyle = rgba(RED.main, 0.04 * hitC); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (hitF > 0.01) { ctx.save(); ctx.fillStyle = rgba(RED.main, 0.075 * hitF); ctx.fillRect(0, 0, W, H); ctx.restore(); }
  // transition bloom when the 12 rounds give way to the six tongues
  {
    const u = clamp((tt - 158.72) / 0.34);
    const bl = Math.sin(PI * u);
    if (bl > 0.002) { softGlow(ctx, 1160, 470, 560, RED.main, 0.24 * bl); softGlow(ctx, 1160, 470, 300, '#FFD2C8', 0.12 * bl); }
  }

  // ---- six tongues: vertical carving + the giant active word above the gates
  if (tt >= T_P7 + 0.04 && tt < FINAL_T) {
    drawTongueCarving(ctx, tt);
    drawCountBigWord(ctx, tt);
  }
  // ---- 13th seal
  if (tt >= FINAL_T - 0.01) drawSealScene(ctx, tt);

  // ---- scrims
  drawScrims(ctx, tt);

  // ---- left column
  {
    const roundA = smooth(clamp((tt - (TP4 - 0.075)) / 0.05)) * (1 - smooth(clamp((tt - 158.78) / 0.16)));
    const countA = smooth(clamp((tt - 158.98) / 0.12)) * (1 - smooth(clamp((tt - 161.65) / 0.13)));
    const finalA = smooth(clamp((tt - 161.805) / 0.07));
    if (roundA > 0.003) leftRound(ctx, tt, k, roundA);
    if (countA > 0.003) leftCount(ctx, tt, c, countA);
    if (finalA > 0.003) leftFinal(ctx, tt, finalA);
  }

  // ---- right cluster
  {
    const roundA = (1 - smooth(clamp((tt - 158.80) / 0.14))) * smooth(clamp((tt - 147.585) / 0.05));
    const countA = smooth(clamp((tt - 159.02) / 0.12)) * (1 - smooth(clamp((tt - 161.62) / 0.12)));
    const finalA = smooth(clamp((tt - 161.83) / 0.10));
    if (roundA > 0.003) drawCluster(ctx, tt, 'round', k, c, roundA);
    if (countA > 0.003) drawCluster(ctx, tt, 'count', k, c, countA);
    if (finalA > 0.003) drawCluster(ctx, tt, 'final', k, c, finalA);
  }

  // ---- overlines
  drawOverlines(ctx, tt);

  // ---- bottom band — v9: ONLY for the six tongues (COUNT TO SIX) and the final 13 / 13 seal.
  //      During P4 (147.62–158.86) there is NO bottom band and no giant left word: the centre & lower court
  //      (dock, falling blades, beams, shock rings, ME + YOU) stay completely free of text.
  if (tt >= 158.86 && tt < FINAL_T - 0.01) {
    bandKeyword(ctx, tt, {
      str: 'COUNT TO SIX', start: CNT_T[0], out: FINAL_T - 0.14, outDur: 0.10, index: '01  →  06', label: 'COUNT / SIX TONGUES',
      color: '#FFF6F2', accent: RED.main, indexColor: RED.hot, labelColor: RED.main, maxSize: 200, tracking: 8,
    });
  } else if (tt >= FINAL_T - 0.01) {
    bandKeyword(ctx, tt, {
      str: 'EXECUTION', start: FINAL_T, out: null, index: 'OUTPUT 13 · SEALED', label: 'OUTPUT 13 / FINAL',
      color: '#FFF9F6', accent: RED.main, indexColor: RED.hot, labelColor: RED.hot, maxSize: 246, tracking: 7,
    });
  }

  ctx.restore();
}

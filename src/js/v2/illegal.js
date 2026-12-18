// v8 — STATE 14 · ILLEGAL ARGUMENTS / EXCEPTION (125.86–147.62 s)
// "Challenging your God / You have made some ILLEGAL ARGUMENTS"
//
// 125.86: ink + the red eye-slit at (1190,216) + the last embers (the end state of FRAGMENTS).
// 125.86–126.25: the slit tears open into the eye of GOD; light pours out; the HIGH COURT unfolds
// out of the red glow: a colossal GOD (hooded silhouette, crown, halo), a giant balance with
// ME + YOU in the left pan and GOD's sun in the right, a great law circle, a colonnade of spires,
// floating stairs and 12 tall execution gates rising from the abyss at 137.55.
// The machine challenges God → the scale tilts, a red FALSE shard rises, try/catch lightning runs
// from the eye → verdict GOD IS ALWAYS TRUE → APPEAL: DENIED → the 12 gates arm one by one
// (01→12) → T−03 / T−02 / T−01 / T−00 → 147.62 hands over to EXECUTION **in the same hall**.
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, rgba, mixHex,
  easeInCubic, easeOutCubic,
  line, dot, mono, FONT, measureText, fitSize,
  displayWord, displayWordWidth,
} from '../lib.js';
import { base, overline, drawLyric, softGlow, RED } from '../after/common.js';
import {
  T0, TP4, T_CH, W_YOUR, W_GOD, T_SOME, W_HAVE, W_MADE, W_ANY, T_ILL, T_ARGS, T_ILL_END,
  T_RISE, T_VERDICT, T_SEAL, T_PROT, T_EXE, T_CD, CD_T, ARM_T, OPS,
  pad2, wv, track, armedAt, cdIndex, armPulseAt, drawArena,
} from './trialArena.js';

const T_END = TP4;
const pad2l = pad2;

/* ================================================================== small 2D helpers */
function softScrim(ctx, a) {
  if (a <= 0.003) return;
  ctx.save();
  ctx.translate(280, 470); ctx.scale(1, 0.74);
  const g = ctx.createRadialGradient(0, 0, 22, 0, 0, 560);
  g.addColorStop(0, `rgba(4,7,7,${0.95 * a})`);
  g.addColorStop(0.30, `rgba(4,7,7,${0.93 * a})`);
  g.addColorStop(0.50, `rgba(4,7,7,${0.86 * a})`);
  g.addColorStop(0.62, `rgba(4,7,7,${0.70 * a})`);
  g.addColorStop(0.72, `rgba(4,7,7,${0.45 * a})`);
  g.addColorStop(0.82, `rgba(4,7,7,${0.20 * a})`);
  g.addColorStop(0.92, `rgba(4,7,7,${0.05 * a})`);
  g.addColorStop(1, 'rgba(4,7,7,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 560, 0, TAU); ctx.fill();
  ctx.restore();
}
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

/* ================================================================== scrims */
function drawScrims(ctx, t) {
  softScrim(ctx, smooth(clamp((t - 125.94) / 0.30)));
  // bottom band scrim only while ILLEGAL ARGUMENTS is on screen
  const band = wv(t, T_ILL - 0.06, 133.86, 0.12, 0.24);
  const a = 0.40 + 0.60 * band;
  if (a > 0.004) {
    const g = ctx.createLinearGradient(0, 730, 0, 1012);
    g.addColorStop(0, 'rgba(5,7,7,0)');
    g.addColorStop(0.16, `rgba(5,7,7,${0.58 * a})`);
    g.addColorStop(0.34, `rgba(5,7,7,${0.86 * a})`);
    g.addColorStop(0.62, `rgba(5,7,7,${0.95 * a})`);
    g.addColorStop(1, `rgba(5,7,7,${0.96 * a})`);
    ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 730, W, 350); ctx.restore();
  }
}

function drawOverlines(ctx, t) {
  const ACT = [
    [125.86, 129.08, 'I.01', 'TESTIMONY / CHALLENGING GOD', mixHex(COL.blueHot, RED.hot, 0.45), 'ACT 06 / ILLEGAL ARGUMENTS'],
    [129.08, 131.50, 'I.02', 'ARGUMENT / REJECTED', RED.hot, 'ACT 06 / ILLEGAL ARGUMENTS'],
    [131.50, 133.62, 'I.03', 'EXCEPTION / OVERRULED', RED.hot, 'ACT 06 / ILLEGAL ARGUMENTS'],
    [133.62, 137.70, 'I.04', 'VERDICT / APPEAL DENIED', COL.amberHot, 'ACT 06 / ILLEGAL ARGUMENTS'],
    [137.70, 144.66, 'I.05', 'EXECUTION PROTOCOL / ARMING', RED.hot, 'ACT 06 / ILLEGAL ARGUMENTS'],
    [144.66, 147.80, 'I.06', 'TRIGGER WINDOW / T−00', COL.white, 'ACT 06 / ILLEGAL ARGUMENTS'],
  ];
  for (const [s, e, code, label, col, right] of ACT) {
    if (t < s - 0.02 || t > e) continue;
    const a = (s < 126 ? smooth(clamp((t - 125.96) / 0.11)) : smooth(clamp((t - (s - 0.07)) / 0.085))) * (1 - clamp((t - (e - 0.12)) / 0.10));
    if (a > 0.003) overline(ctx, code, label, a, col, right);
  }
}

function clusterAt(t, armed) {
  const o = { h: 'TESTIMONY  //  011', al: 'CHARGE', av: 'CHALLENGING GOD', ac: RED.hot, alc: RED.main, bl: 'AXIOM 00', bv: 'GOD = TRUE', bc: COL.whiteDim, blc: COL.whiteDim, tick: 0 };
  if (t < T_SOME) return o;
  if (t < T_ILL) {
    o.h = 'CALL  //  0x14'; o.al = 'ARGUMENT'; o.av = 'FALSE'; o.ac = RED.hot; o.alc = RED.main;
    o.bl = 'VALIDATOR'; o.bv = 'REJECTED'; o.bc = RED.hot; o.blc = RED.main; return o;
  }
  if (t < T_ILL_END) {
    o.h = 'EXCEPTION  //  0x14'; o.al = 'VERDICT'; o.av = 'ILLEGAL'; o.ac = RED.hot; o.alc = RED.main;
    o.bl = 'GOD'; o.bv = 'ALWAYS TRUE'; o.bc = COL.amberHot; o.blc = COL.amber; return o;
  }
  if (t < T_SEAL) {
    o.h = 'AXIOM  //  00'; o.al = 'GOD'; o.av = 'ALWAYS TRUE'; o.ac = COL.amberHot; o.alc = COL.amber;
    o.bl = 'OPINION'; o.bv = 'FALSE'; o.bc = RED.main; o.blc = RED.dim; return o;
  }
  if (t < T_PROT) {
    o.h = 'VERDICT  //  FINAL'; o.al = 'APPEAL'; o.av = 'DENIED'; o.ac = RED.hot; o.alc = RED.main;
    o.bl = 'AXIOM 00'; o.bv = 'IMMUTABLE'; o.bc = COL.amberHot; o.blc = COL.amber; return o;
  }
  o.h = 'EXECUTION  //  0x0E'; o.alc = RED.main; o.blc = COL.whiteDim;
  if (t < T_CD) {
    o.al = 'SLOTS ARMED'; o.av = pad2(armed) + ' / 12'; o.ac = armed >= 12 ? COL.white : RED.hot;
    if (armed >= 12) { o.bl = 'NEXT'; o.bv = 'ALL LOCKED'; o.bc = COL.amberHot; }
    else { o.bl = 'NEXT'; o.bv = 'SLOT ' + pad2(armed + 1); o.bc = RED.hot; }
    o.tick = armed / 12; return o;
  }
  o.al = 'SLOTS ARMED'; o.av = '12 / 12'; o.ac = COL.white;
  o.bl = 'TRIGGER'; o.bv = t >= CD_T[3] ? 'OPEN' : 'AWAITING'; o.bc = t >= CD_T[3] ? RED.hot : COL.whiteDim;
  o.tick = 1; return o;
}

function drawCluster(ctx, t, armed) {
  const a = smooth(clamp((t - 125.98) / 0.14));
  if (a <= 0.003) return;
  const X = 1774, top = 286;
  {
    ctx.save();
    const g = ctx.createRadialGradient(1694, 372, 26, 1694, 372, 360);
    g.addColorStop(0, `rgba(5,8,7,${0.98 * a})`);
    g.addColorStop(0.40, `rgba(5,8,7,${0.97 * a})`);
    g.addColorStop(0.56, `rgba(5,8,7,${0.90 * a})`);
    g.addColorStop(0.70, `rgba(5,8,7,${0.70 * a})`);
    g.addColorStop(0.84, `rgba(5,8,7,${0.36 * a})`);
    g.addColorStop(0.94, `rgba(5,8,7,${0.10 * a})`);
    g.addColorStop(1, 'rgba(5,8,7,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(1694, 372, 360, 0, TAU); ctx.fill();
    ctx.restore();
  }
  const K = clusterAt(t, armed);
  mono(ctx, K.h, X, top, { size: 10, color: mixHex(COL.whiteDim, RED.main, 0.5), alpha: 0.86 * a, align: 'right', tracking: 2.2, weight: 500 });
  line(ctx, X - 146, top + 11, X, top + 11, RED.dim, 0.7 * a, 1);
  tag(ctx, K.al, X, 328, { size: 9.5, color: K.alc || COL.whiteDim, alpha: 0.9 * a, align: 'right', tracking: 2.3 });
  const vs = K.av.length > 12 ? 21 : 27;
  const pop = Math.exp(-Math.max(0, t - (armed > 0 ? ARM_T[armed - 1] : -9)) / 0.18) * (t < T_CD ? 1 : 0) + (t >= CD_T[cdIndex(t)] ? Math.exp(-Math.max(0, t - CD_T[cdIndex(t)]) / 0.2) : 0);
  softGlow(ctx, 1700, 362, 92 + 28 * pop, K.ac, (0.09 + 0.19 * pop) * a);
  mono(ctx, K.av, X, 364, { size: vs, weight: 500, color: K.ac, alpha: (0.94 + 0.06 * Math.min(1, pop)) * a, align: 'right', tracking: 1.5 });
  line(ctx, X - 146, 388, X, 388, RED.dim, 0.45 * a, 1);
  tag(ctx, K.bl, X, 412, { size: 9.5, color: K.blc || COL.whiteDim, alpha: 0.86 * a, align: 'right', tracking: 2.3 });
  mono(ctx, K.bv, X, 441, { size: 16.5, weight: 500, color: K.bc, alpha: 0.95 * a, align: 'right', tracking: 1.8 });
  const tw = 146;
  line(ctx, X - tw, 462, X, 462, RED.dim, 0.46 * a, 1);
  if (K.tick > 0.001) line(ctx, X - tw, 462, X - tw + tw * K.tick, 462, t >= T_CD ? COL.white : RED.main, 0.95 * a, 2);
}

function stageReadout(ctx, t, armed) {
  let txt, col = COL.whiteDim;
  if (t < T_SOME) { txt = 'TESTIMONY  /  011'; col = mixHex(COL.blue, RED.hot, 0.5); }
  else if (t < T_ILL) { txt = 'ARGUMENT  /  REJECTED'; col = RED.hot; }
  else if (t < T_ILL_END) { txt = 'EXCEPTION  /  0x14'; col = RED.hot; }
  else if (t < T_SEAL) { txt = 'AXIOM  /  IMMUTABLE'; col = COL.amberHot; }
  else if (t < T_PROT) { txt = 'APPEAL  /  DENIED'; col = RED.hot; }
  else if (t < T_CD) { txt = 'ARMING  /  ' + pad2(armed) + ' OF 12'; col = armed >= 12 ? COL.white : RED.hot; }
  else { txt = 'COUNTDOWN  /  T−' + ['03', '02', '01', '00'][cdIndex(t)]; col = t >= CD_T[3] ? COL.white : RED.hot; }
  const ra = (1 - 0.94 * wv(t, T_ILL - 0.08, 133.9, 0.12, 0.24)) * smooth(clamp((t - 125.98) / 0.14));
  if (ra > 0.01) {
    ctx.save();
    const g = ctx.createRadialGradient(1654, 908, 16, 1654, 908, 205);
    g.addColorStop(0, `rgba(5,8,7,${0.90 * ra})`);
    g.addColorStop(0.5, `rgba(5,8,7,${0.82 * ra})`);
    g.addColorStop(0.8, `rgba(5,8,7,${0.40 * ra})`);
    g.addColorStop(1, 'rgba(5,8,7,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(1654, 908, 212, 84, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  mono(ctx, txt, 1774, 934, { size: 10, color: col, alpha: 0.68 * ra, align: 'right', tracking: 2.2, weight: 500 });
  mono(ctx, 'PROCESS 011 / ILLEGAL ARGUMENTS', 1774, 912, { size: 9.2, color: COL.whiteDim, alpha: 0.38 * ra, align: 'right', tracking: 2.0 });
}

/* ---- bottom band: ILLEGAL (131.50) then ARGUMENTS (132.64) — each word on its own cue ---- */
function drawBand(ctx, t) {
  if (t < T_ILL) return;
  const out = 133.50, outDur = 0.12;
  const outA = 1 - easeInCubic(clamp((t - out) / outDur));
  if (outA <= 0.001) return;
  const str = 'ILLEGAL ARGUMENTS';
  const tracking = 5;
  const size = fitSize(ctx, str, { family: FONT.display, weight: 500, style: 'normal', tracking }, 1650, 240);
  const w1 = displayWordWidth(ctx, 'ILLEGAL', { family: FONT.display, size, weight: 500, tracking });
  const gap = size * 0.28;
  const a = easeOutCubic(clamp((t - T_ILL) / 0.34));
  ctx.save(); ctx.globalAlpha = outA;
  line(ctx, 92, 748, 92 + (1828 - 92) * a, 748, COL.greenDim, 0.42, 1);
  line(ctx, 92, 748, 92 + 64 * a, 748, RED.main, 0.96, 1.8);
  mono(ctx, 'OUTPUT // EXCEPTION', 150, 731, { size: 11.5, color: RED.main, alpha: 0.94, tracking: 2.2, weight: 500 });
  const idx = t < T_ARGS ? 'EXCEPTION 0x14  /  OVERRULED' : 'EXCEPTION 0x14  /  File: GodDrinksJava.java:417';
  mono(ctx, idx, 1828, 731, { size: 10.5, color: COL.whiteDim, alpha: 0.62, align: 'right', tracking: 1.9 });
  ctx.restore();
  displayWord(ctx, 'ILLEGAL', 148, 956, t, T_ILL, {
    family: FONT.display, size, tracking, color: RED.hot, weight: 500, align: 'left',
    tOut: out, outDur, stagger: 0.006, dur: 0.24, rise: 30, scale: 0.955,
  });
  displayWord(ctx, 'ARGUMENTS', 148 + w1 + gap, 956, t, T_ARGS, {
    family: FONT.display, size, tracking, color: RED.hot, weight: 500, align: 'left',
    tOut: out, outDur, stagger: 0.006, dur: 0.24, rise: 30, scale: 0.955,
  });
}

/* ---- lyrics L77 / L78 + code block ---- */
function drawLyricsAndCode(ctx, t) {
  if (t < T_SOME) {
    drawLyric(ctx, t, 'L77', { x: 148, y: 326, size: 82, maxW: 700, out: 129.02, outDur: 0.07, colors: { Challenging: RED.hot, your: COL.white, God: COL.white } });
  }
  if (t >= 129.00 && t < T_ILL + 0.18) {
    drawLyric(ctx, t, 'L78', { x: 148, y: 326, size: 82, maxW: 700, out: T_ILL - 0.03, outDur: 0.10, colors: { You: COL.blueHot, have: COL.white, made: COL.white, some: RED.hot } });
    const lines = [
      [129.95, 'try {', COL.whiteDim, 0.72],
      [130.18, '  God.verify(ME);', COL.whiteDim, 0.62],
      [130.50, '} catch (IllegalArgumentException e) {', RED.hot, 0.94],
      [130.86, '  throw new Exception("ILLEGAL ARGUMENTS");', RED.main, 0.92],
      [131.18, '// a fact is not an argument.', COL.whiteDim, 0.56],
    ];
    const ca = smooth(clamp((t - 129.6) / 0.3)) * (1 - smooth(clamp((t - (T_ILL - 0.06)) / 0.16)));
    if (ca > 0.01) {
      ctx.save();
      let y = 426;
      for (const [t0, str, col, al] of lines) {
        const n = Math.floor(clamp((t - t0) / 0.26) * str.length);
        if (t >= t0 && n > 0) {
          const sub = str.slice(0, n);
          const full = measureText(ctx, str, { family: FONT.mono, size: 14, weight: 400, tracking: 0.9 }).width;
          softGlow(ctx, 150 + full * 0.5, y - 5, full * 0.55 + 30, COL.ink, 0.62 * ca);
          mono(ctx, sub, 151, y + 1.4, { size: 14, color: COL.ink, alpha: 0.8 * ca, tracking: 0.9 });
          mono(ctx, sub, 150, y, { size: 14, color: col, alpha: col === RED.hot ? al * ca : al * ca * 0.86, tracking: 0.9 });
        }
        y += 26;
      }
      ctx.restore();
    }
  }
}

/* ---- left-column verdict / arming / countdown typography ---- */
function drawLeftTexts(ctx, t, armed) {
  // 1) "God is always true." (133.76 → 135.52)
  {
    const a = wv(t, 133.62, 135.66, 0.07, 0.14);
    if (a > 0.01) {
      const line1 = {
        id: 'AX1', start: 133.64, end: 135.6, text: 'God is always true.',
        words: [{ text: 'God', start: 133.66 }, { text: 'is', start: 133.90 }, { text: 'always', start: 134.10 }, { text: 'true.', start: 134.38 }],
        keywords: [{ text: 'true.', start: 134.38 }],
      };
      drawLyric(ctx, t, line1, { x: 148, y: 372, size: 82, maxW: 700, wordDur: 0.16, rise: 14, out: 135.50, outDur: 0.15, colors: { God: COL.white, is: COL.whiteDim, always: COL.white, 'true.': RED.hot } });
      const sa = smooth(clamp((t - 134.26) / 0.3)) * (1 - smooth(clamp((t - 135.42) / 0.15)));
      if (sa > 0.01) {
        softGlow(ctx, 310, 448, 190, COL.ink, 0.6 * sa);
        mono(ctx, 'AXIOM 00  /  IMMUTABLE', 150, 438, { size: 11.5, color: COL.amberHot, alpha: 0.9 * sa, tracking: 2.4, weight: 500 });
        const w = measureText(ctx, 'OPINION  =  FALSE', { family: FONT.mono, size: 12, weight: 500, tracking: 1.8 }).width;
        mono(ctx, 'OPINION  =  FALSE', 150, 466, { size: 12, color: RED.main, alpha: 0.85 * sa, tracking: 1.8, weight: 500 });
        line(ctx, 150, 461, 150 + w, 461, RED.main, 0.8 * sa, 1.5);
      }
    }
  }
  // 2) APPEAL: DENIED (135.62 → 137.66)
  {
    const a = wv(t, 135.56, 137.76, 0.16, 0.16);
    if (a > 0.01) {
      const tracking = 6, size = fitSize(ctx, 'APPEAL: DENIED', { family: FONT.display, weight: 500, style: 'normal', tracking }, 690, 104);
      const w1 = displayWordWidth(ctx, 'APPEAL:', { family: FONT.display, size, weight: 500, tracking });
      const out = 137.62, outDur = 0.16;
      ctx.save(); ctx.globalAlpha = a;
      // quiet the scale beam behind the verdict word so "DENIED" stays crisp over the court
      softGlow(ctx, 400, 430, 430, COL.ink, 0.62);
      softGlow(ctx, 600, 424, 290, COL.ink, 0.46);
      line(ctx, 150, 470, 150 + 500 * easeOutCubic(clamp((t - 135.62) / 0.4)), 470, RED.main, 0.62, 1.4);
      ctx.restore();
      displayWord(ctx, 'APPEAL:', 148, 438, t, 135.62, { family: FONT.display, size, tracking, color: COL.white, weight: 500, stagger: 0.012, dur: 0.22, rise: 24, tOut: out, outDur });
      displayWord(ctx, 'DENIED', 148 + w1 + 38, 438, t, 135.86, { family: FONT.display, size, tracking, color: '#FF8A72', weight: 500, stagger: 0.012, dur: 0.22, rise: 24, tOut: out, outDur });
      const sa = smooth(clamp((t - 136.20) / 0.3)) * (1 - smooth(clamp((t - 137.48) / 0.16)));
      if (sa > 0.01) {
        mono(ctx, 'NO FURTHER ARGUMENT MAY BE HEARD.', 150, 506, { size: 11.5, color: COL.whiteDim, alpha: 0.78 * sa, tracking: 2.2, weight: 500 });
        mono(ctx, 'VERDICT FINAL  /  AXIOM 00', 150, 530, { size: 10.5, color: RED.main, alpha: 0.82 * sa, tracking: 2.2 });
      }
    }
  }
  // 3) EXECUTION PROTOCOL / ARMING (137.70 → 144.58)
  {
    const a = wv(t, 137.62, 144.62, 0.2, 0.12);
    if (a > 0.01) {
      softGlow(ctx, 340, 500, 300, COL.ink, 0.60 * a);
      mono(ctx, 'EXECUTION PROTOCOL 0x0E', 150, 300, { size: 11.5, color: RED.main, alpha: 0.92 * a, tracking: 2.6, weight: 500 });
      line(ctx, 150, 314, 150 + 300 * easeOutCubic(clamp((t - 137.7) / 0.4)), 314, RED.dim, 0.6 * a, 1);
      displayWord(ctx, 'ARMING', 146, 448, t, 137.76, {
        family: FONT.display, size: 112, tracking: 10, color: COL.white, weight: 500, stagger: 0.012, dur: 0.24, rise: 26,
        tOut: 144.56, outDur: 0.12,
      });
      const pop = armPulseAt(t) * a;
      const cnt = pad2(armed);
      ctx.save();
      ctx.translate(148, 634); ctx.scale(1 + 0.075 * pop, 1 + 0.075 * pop); ctx.translate(-148, -634);
      softGlow(ctx, 240, 592, 170, armed >= 12 ? COL.white : RED.main, (0.10 + 0.22 * pop) * a);
      mono(ctx, cnt, 148, 626, { size: 136, weight: 500, color: armed >= 12 ? COL.white : RED.hot, alpha: 0.96 * a, tracking: 2 });
      ctx.restore();
      const cw = measureText(ctx, cnt, { family: FONT.mono, size: 136, weight: 500, tracking: 2 }).width;
      mono(ctx, '/ 12', 148 + cw + 18, 622, { size: 42, weight: 500, color: COL.whiteDim, alpha: 0.72 * a, tracking: 3 });
      const y0 = 660, segW = 24, gap = 6;
      line(ctx, 148, y0, 148 + 12 * (segW + gap) - gap, y0, RED.dim, 0.5 * a, 1);
      for (let k = 0; k < 12; k++) {
        const on = k < armed;
        const fl = on ? Math.exp(-Math.max(0, t - ARM_T[k]) / 0.3) : 0;
        const x = 148 + k * (segW + gap);
        ctx.save();
        ctx.fillStyle = on ? rgba(mixHex(RED.main, COL.white, 0.25 + 0.5 * fl), Math.min(1, 0.92 * a)) : rgba(RED.dim, 0.55 * a);
        ctx.fillRect(x, y0 - 4, segW, 8);
        ctx.restore();
      }
      const lineY = 700;
      const lastOp = armed > 0 ? OPS[armed - 1] : null;
      if (lastOp && t >= ARM_T[armed - 1]) {
        const q = clamp((t - ARM_T[armed - 1]) / 0.26);
        const pre = '> SLOT ' + pad2(armed) + '  ';
        const rest = lastOp + '  ... LOCKED';
        // the slot number appears whole at once; only the op text types in (never a bare "> SLOT")
        const n = Math.ceil(rest.length * q);
        mono(ctx, pre + rest.slice(0, n), 150, lineY, { size: 13, color: COL.white, alpha: 0.88 * a, tracking: 1.6, weight: 500 });
      } else {
        mono(ctx, '> STANDBY  /  AWAITING ARM', 150, lineY, { size: 13, color: COL.whiteDim, alpha: 0.62 * a, tracking: 1.6 });
      }
      mono(ctx, 'THREAD 011  /  12 SLOTS  /  ONE TARGET', 150, lineY + 24, { size: 10.5, color: RED.main, alpha: 0.74 * a, tracking: 2.2 });
    }
  }
  // 4) T−03 → T−00 countdown (144.66 → 147.62)
  {
    const a = wv(t, 144.58, 147.80, 0.12, 0.2);
    if (a > 0.01) {
      const ci = cdIndex(t);
      const lab = ['03', '02', '01', '00'][ci];
      const tt = CD_T[ci];
      const pop = Math.exp(-Math.max(0, t - tt) / 0.16);
      softGlow(ctx, 330, 520, 330, COL.ink, 0.66 * a);
      mono(ctx, 'EXECUTION PROTOCOL 0x0E', 150, 300, { size: 11.5, color: RED.main, alpha: 0.92 * a, tracking: 2.6, weight: 500 });
      line(ctx, 150, 314, 150 + 300, 314, RED.dim, 0.6 * a, 1);
      mono(ctx, 'TRIGGER WINDOW  /  T−', 150, 352, { size: 12, color: RED.hot, alpha: 0.9 * a, tracking: 2.6, weight: 500 });
      ctx.save();
      ctx.translate(148, 560); ctx.scale(1 + 0.06 * pop, 1 + 0.06 * pop); ctx.translate(-148, -560);
      softGlow(ctx, 250, 500, 190 + 40 * pop, RED.main, (0.12 + 0.22 * pop) * a);
      mono(ctx, 'T−', 148, 540, { size: 104, weight: 500, color: RED.main, alpha: 0.96 * a, tracking: 2 });
      ctx.restore();
      const tw = measureText(ctx, 'T−', { family: FONT.mono, size: 104, weight: 500, tracking: 2 }).width;
      ctx.save();
      ctx.translate(148 + tw + 10, 560); ctx.scale(1 + 0.075 * pop, 1 + 0.075 * pop); ctx.translate(-(148 + tw + 10), -560);
      mono(ctx, lab, 148 + tw + 10, 540, { size: 226, weight: 500, color: ci === 3 ? COL.white : RED.hot, alpha: 0.98 * a, tracking: 4 });
      ctx.restore();
      const sa = smooth(clamp((t - 144.78) / 0.3)) * a;
      mono(ctx, 'ALL 12 SLOTS ARMED', 150, 612, { size: 15, color: COL.white, alpha: 0.92 * sa, tracking: 3.2, weight: 500 });
      const st = t >= CD_T[3] ? (t >= 147.5 ? 'EXECUTION IMMINENT' : 'TRIGGER WINDOW OPEN') : 'AWAITING TRIGGER';
      const stc = t >= CD_T[3] ? (t >= 147.5 ? COL.white : RED.hot) : COL.whiteDim;
      mono(ctx, st, 150, 640, { size: 11.5, color: stc, alpha: 0.88 * sa, tracking: 2.6, weight: 500 });
      const y0 = 672, segW = 24, gap = 6;
      for (let k = 0; k < 12; k++) {
        const fl = Math.exp(-Math.max(0, t - CD_T[ci]) / 0.22);
        const x = 148 + k * (segW + gap);
        ctx.save(); ctx.fillStyle = rgba(mixHex(RED.main, COL.white, 0.3 + 0.55 * fl), 0.94 * a); ctx.fillRect(x, y0 - 4, segW, 8); ctx.restore();
      }
      mono(ctx, 'THREAD 011  /  SLOTS 12 / 12  /  GOD IS WATCHING', 150, 710, { size: 10.5, color: COL.whiteDim, alpha: 0.58 * a, tracking: 2.2 });
    }
  }
}

/* ================================================================== MAIN */
const WARMK = [[125.86, 0.05], [129.0, 0.09], [131.5, 0.06], [133.7, 0.12], [135.6, 0.08], [137.7, 0.05], [144.6, 0.05], [147.62, 0.06]];
const DANGERK = [[125.86, 0.10], [127.7, 0.16], [129.08, 0.24], [130.5, 0.38], [131.5, 0.52], [132.64, 0.50], [133.62, 0.38], [135.0, 0.30], [135.58, 0.44], [137.7, 0.34], [139.3, 0.36], [144.66, 0.42], [147.0, 0.48], [147.62, 0.52]];

export function drawIllegal(ctx, t) {
  const tt = clamp(t, T0, T_END - 0.0005);
  ctx.save();
  const entryK = smooth(clamp((tt - 125.90) / 0.45));
  base(ctx, tt, { grid: 0.44 * entryK, warm: track(tt, WARMK) * entryK, danger: track(tt, DANGERK) * entryK });
  const S = drawArena(ctx, tt);
  const armed = S.armed;
  drawScrims(ctx, tt);
  drawCluster(ctx, tt, armed);
  drawOverlines(ctx, tt);
  stageReadout(ctx, tt, armed);
  drawLeftTexts(ctx, tt, armed);
  drawLyricsAndCode(ctx, tt);
  drawBand(ctx, tt);
  ctx.restore();
}

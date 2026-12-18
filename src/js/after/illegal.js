// STATE 14 — ILLEGAL ARGUMENTS / EXCEPTION  (125.86 – 147.50 s)
// "Challenging your God / You have made some ILLEGAL ARGUMENTS"
// Cold system → testimony struck → malformed argument → exception red →
// judgment (GOD IS ALWAYS TRUE / APPEAL: DENIED) → 12-slot arming → T− countdown → handoff.
// All timing is cue-driven (findLine / CUE / ACCENTS_SORTED / kick pulses); no hard-coded phrase times.
import {
  COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic,
  rgba, mixHex, FONT, text, textMasked, mono, displayWord, measureText, line, dot, ring,
  cornerBrackets, hash1,
} from '../lib.js';
import {
  RED, base, softGlow, overline, drawLyric, bandKeyword, ringPair, kickPulse, CUE, energyAt,
} from './common.js';
import { findLine, ACCENTS_SORTED, BEAT_PERIOD, beatPhase, SECTIONS } from './cues.js';

/* ------------------------------------------------------------------ timing */
const SEC = SECTIONS.find(s => s.id === '14') || { start: 125.86, end: 147.5 };
const S0 = SEC.start;
const L_CH = findLine('Challenging your God');
const L_SOME = findLine('You have made some');
const L_ILL = findLine('ILLEGAL ARGUMENTS');
const T_CH = L_CH ? L_CH.start : CUE.challenge;
const T_SOME = L_SOME ? L_SOME.start : CUE.madeSome;
const T_KEY = CUE.illegal;
const T_KEY_END = L_ILL ? Math.max(T_KEY + 1.0, L_ILL.end) : T_KEY + 1.5;
const T_BUILD = T_KEY_END;
const T_EXE = CUE.exeStart;

// lyric word onsets (cues may be re-aligned; always read from the line objects)
const W_CH = (L_CH && L_CH.words && L_CH.words.length >= 3) ? L_CH.words : [{ start: T_CH }, { start: T_CH + 1.3 }, { start: T_CH + 1.83 }];
const W_SOME = (L_SOME && L_SOME.words && L_SOME.words.length >= 4) ? L_SOME.words : [{ start: T_SOME }, { start: T_SOME + 0.49 }, { start: T_SOME + 1.47 }, { start: T_SOME + 2.46 }];
const W_YOUR = W_CH[1].start;
const W_GOD = W_CH[2].start;
const W_YOU = W_SOME[0].start;
const W_HAVE = W_SOME[1].start;
const W_MADE = W_SOME[2].start;
const W_SOME4 = W_SOME[3].start;
const T_WARN = W_MADE + 0.12;          // wrong argument lands → warning
const T_VAL = W_MADE + 0.46;           // validator audits the call
const T_MIS = W_SOME4 + 0.05;          // MISMATCH confirmed

// 12 arming slots = the last twelve kicks before the 3.0 s trigger window.
const ARM_T = (() => {
  const ks = ACCENTS_SORTED.filter(a => a.k === 'kick' && a.t > T_BUILD + 0.02 && a.t <= T_EXE - 2.95);
  if (ks.length >= 12) return ks.slice(-12).map(a => a.t);
  return Array.from({ length: 12 }, (_, i) => T_EXE - 3.0 - (11 - i) * BEAT_PERIOD);
})();
const T_ARM = ARM_T[0];
const T_ARM_DONE = ARM_T[11];
const T_CD = T_EXE - 3.0;              // countdown begins at T− 3.0
const T_READY = T_EXE - 0.32;
const T_AX = T_BUILD + 0.14;           // verdict word onsets
const T_STAMP = T_BUILD + 1.84;        // APPEAL: DENIED lands
const G1 = T_KEY + 0.62;               // exception message word onsets

const pad2 = (n) => String(Math.max(0, n)).padStart(2, '0');
const ramp = (t, a, d = 0.3) => smooth(clamp((t - a) / d));
const unramp = (t, a, d = 0.3) => 1 - smooth(clamp((t - a) / d));
const gate = (t, a, b, fi = 0.3, fo = 0.3) => ramp(t, a, fi) * unramp(t, b, fo);

function armedAt(t) {
  let n = 0;
  for (let i = 0; i < ARM_T.length; i++) if (t >= ARM_T[i]) n = i + 1;
  return n;
}

/* ------------------------------------------------------------------ copy */
const COPY_STACK = [
  'at God.verify(God.java:00)',
  'at GodDrinksJava.setOpinion(GodDrinksJava.java:417)',
  'at World.execute(World.java:011)',
  'at Thread.run(Thread.java:748)',
  'at Executor.runWorker(Executor.java:611)',
  'at Process.start(Process.java:011)',
  'at God.judge(God.java:00)',
  'at Court.deny(Appeal.java:404)',
  'at Axiom.assertImmutable(Axiom.java:00)',
  'at World.execute(World.java:011)',
  'at Illegal.<init>(GodDrinksJava.java:417)',
  'at World.execute(World.java:011)',
];
const OPS = [
  'LOCK AXIOM', 'BIND ME', 'BIND YOU', 'SEAL APPEAL', 'NULL OPINION', 'FREEZE WORLD',
  'LOAD GATE', 'SPIN GATE', 'ALIGN BLADE', 'CHECK GOD', 'FINAL LOCK', 'ARM ALL 12',
];
const SIDE_ROWS = [
  { k: 'FILE', v: () => 'GodDrinksJava.java' },
  { k: 'AXIOM', v: () => 'GOD = TRUE' },
  { k: 'OPINION', v: () => 'FALSE' },
  { k: 'APPEAL', v: () => 'DENIED' },
  { k: 'THREAD', v: () => '011' },
  { k: 'SLOT', v: (t) => `${pad2(armedAt(t))} / 012` },
];

/* ================================================================== helpers */
function monoCW(ctx, size, weight = 500) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT.mono}`;
  ctx.letterSpacing = '0px';
  const w = ctx.measureText('M').width;
  ctx.restore();
  return w;
}

// type-on tokens in monospace; n = number of characters revealed so far.
function typedTokens(ctx, x, y, toks, n, size, weight = 500) {
  const cw = monoCW(ctx, size, weight);
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT.mono}`;
  ctx.letterSpacing = '0px';
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  let idx = 0, cx = x;
  for (const tk of toks) {
    if (idx >= n) break;
    const take = Math.min(tk.s.length, Math.max(0, n - idx));
    if (take > 0) {
      ctx.fillStyle = rgba(tk.c || COL.white, tk.a == null ? 1 : tk.a);
      ctx.fillText(tk.s.slice(0, Math.round(take)), cx, y);
      cx += cw * take;
    }
    idx += tk.s.length;
  }
  ctx.restore();
  return cw;
}
function tokLen(toks) { let n = 0; for (const tk of toks) n += tk.s.length; return n; }
// width of a display-font string including tracking (text() returns the untracked width)
function dispW(ctx, str, size, tracking = 0, weight = 500) {
  return measureText(ctx, str, { family: FONT.display, size, weight, tracking }).width;
}

// small key/value pair, left aligned
function kv(ctx, x, y, k, v, vc, o = {}) {
  const ks = o.ks || 10.5, vs = o.vs || 13;
  mono(ctx, k, x, y, { size: ks, color: o.kc || COL.whiteDim, alpha: (o.ka == null ? 0.55 : o.ka), tracking: 2.0 });
  const kw = measureText(ctx, k, { family: FONT.mono, size: ks, weight: 400, tracking: 2.0 }).width;
  mono(ctx, v, x + kw + 9, y, { size: vs, color: vc, alpha: (o.va == null ? 0.95 : o.va), tracking: 1.2, weight: 500 });
  return x + kw + 9 + measureText(ctx, v, { family: FONT.mono, size: vs, weight: 500, tracking: 1.2 }).width;
}

function bracketTicks(ctx, cx, cy, r, n, len, color, alpha, width = 1) {
  for (let i = 0; i < n; i++) {
    const a = -PI / 2 + i / n * TAU;
    const c = Math.cos(a), s = Math.sin(a);
    line(ctx, cx + c * r, cy + s * r, cx + c * (r + len), cy + s * (r + len), color, alpha, width);
  }
}

/* ================================================================== 1. entry chrome */
function drawIdleBand(ctx, t, inA) {
  const a = inA * (1 - ramp(t, T_KEY - 0.10, 0.10));
  if (a <= 0.002) return;
  const warm = ramp(t, W_MADE + 0.2, 0.5);
  const col = mixHex(COL.blue, RED.main, warm);
  ctx.save(); ctx.globalAlpha = a;
  line(ctx, 92, 748, 1828, 748, col, 0.22, 1);
  line(ctx, 92, 748, 166, 748, col, 0.82, 1.8);
  mono(ctx, 'OUTPUT', 150, 731, { size: 11.5, color: col, alpha: 0.9, tracking: 2.2, weight: 500 });
  const idx = t < T_SOME ? 'PROCESS 011 / TESTIMONY 011'
    : t < T_VAL ? 'PROCESS 011 / CALL 0x14'
      : 'PROCESS 011 / ARGUMENT 0x14';
  mono(ctx, idx, 1828, 731, { size: 10.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 1.9 });
  ctx.restore();
}

function drawStatusBadge(ctx, t, inA) {
  const x = 1790, y = 262;
  let label, col = RED.main, a = 0.95, pulse = 0.8;
  if (t < T_SOME) { label = 'CASE 011 / AXIOM 00'; col = COL.blue; a = 0.7; pulse = 0.3; }
  else if (t < T_WARN) { label = 'CALL 0x14 / COMPILING'; col = COL.blue; a = 0.78; pulse = 0.3; }
  else if (t < T_KEY) { label = 'WARNING 0x14'; a = 0.96; pulse = 1; }
  else if (t < T_ARM - 0.35) { label = 'EXCEPTION 0x14'; a = 0.96; pulse = 0.75; }
  else if (t < T_CD) { label = `PROTOCOL 0x0E / ARMED ${pad2(armedAt(t))}`; a = 0.96; pulse = 0.85; }
  else { label = 'PROTOCOL 0x0E / READY'; col = RED.hot; a = 0.98; pulse = 1; }
  a *= inA;
  const k = kickPulse(t, 0.14, 0.9);
  const tw = measureText(ctx, label, { family: FONT.mono, size: 11.5, weight: 500, tracking: 2.4 }).width;
  const dx = x - tw - 17, dy = y - 4;
  dot(ctx, dx, dy, 2.6 + 1.3 * k * pulse, col, a);
  ring(ctx, dx, dy, 6.5 + 2.2 * k * pulse, col, a * 0.4, 1);
  if (pulse > 0.6) {
    const bl = 0.5 + 0.5 * Math.sin(t * TAU * 1.3);
    ring(ctx, dx, dy, 11, col, a * 0.16 * bl * pulse, 1);
  }
  mono(ctx, label, x, y, { size: 11.5, color: col, alpha: a * 0.96, align: 'right', tracking: 2.4, weight: 500 });
  line(ctx, x - tw - 34, y + 11, x, y + 11, col, 0.28 * a, 1);
}

/* ================================================================== 2. ME / YOU emblem */
function ringGeo(t) {
  const P1 = { cx: 1150, cy: 408, or: 96, sep: 50 };
  const P2 = { cx: 966, cy: 486, or: 58, sep: 30 };
  const P3 = { cx: 1312, cy: 478, or: 64, sep: 33 };
  if (t < T_SOME) return { ...P1, orbit: true, cage: 0 };
  if (t < T_SOME + 0.58) {
    const u = easeInOutCubic(clamp((t - T_SOME) / 0.54));
    return { cx: lerp(P1.cx, P2.cx, u), cy: lerp(P1.cy, P2.cy, u), or: lerp(P1.or, P2.or, u), sep: lerp(P1.sep, P2.sep, u), orbit: false, cage: 0 };
  }
  if (t < T_KEY) return { ...P2, orbit: false, cage: 0 };
  if (t < T_KEY + 0.78) {
    const u = easeInOutCubic(clamp((t - T_KEY) / 0.74));
    return { cx: lerp(P2.cx, P3.cx, u), cy: lerp(P2.cy, P3.cy, u), or: lerp(P2.or, P3.or, u), sep: lerp(P2.sep, P3.sep, u), orbit: false, cage: u };
  }
  return { ...P3, orbit: false, cage: 1 };
}

function drawEmblem(ctx, t, inA) {
  const g = ringGeo(t);
  const k = kickPulse(t, 0.15, 0.95);
  const bound = smooth(clamp((t - T_KEY) / 0.7));
  const cdU = t > T_CD ? smooth(clamp((t - T_CD) / (T_EXE - T_CD))) : 0;
  const heat = 0.42 * cdU + 0.16 * bound;
  const pre = smooth(clamp((t - (T_EXE - 0.34)) / 0.34));
  const al = inA * lerp(0.96, 0.86, bound);
  ringPair(ctx, {
    cx: g.cx, cy: g.cy, or: g.or, sep: g.sep, t,
    alpha: al, labels: true, orbit: g.orbit,
    beat: beatPhase(t), pulse: k * (0.85 + 0.45 * cdU) + 0.35 * pre,
    ringWidth: lerp(2.4, 2.0, bound),
    meColor: mixHex(COL.green, RED.main, 0.25 * heat),
    youColor: mixHex(COL.blue, RED.main, 0.25 * heat),
    meHot: mixHex(COL.greenHot, RED.hot, 0.55 * heat),
    youHot: mixHex(COL.blueHot, RED.hot, 0.55 * heat),
    meLabel: 'ME', youLabel: 'YOU', labelSize: 11,
  });
}

/* ================================================================== 3. "Challenging your God" — weighing + testimony */
function drawEyeScale(ctx, t, inA) {
  const a = inA * ramp(t, S0 - 0.14, 0.32) * unramp(t, T_SOME - 0.06, 0.32);
  if (a <= 0.002) return;
  const CX = 1638, EY = 322, PIV = 424, L = 80;
  const u = easeInOutCubic(clamp((t - (W_YOUR + 0.04)) / 0.64)); // "your" → "God": beam settles on GOD
  const tilt = lerp(-0.115, 0.105, u);
  const godPulse = Math.exp(-Math.pow((t - (W_GOD + 0.14)) / 0.17, 2));
  const k = kickPulse(t, 0.15, 0.9);

  ctx.save();
  ctx.globalAlpha = a * 0.9;

  // all-seeing eye (geometry, not illustration): ring + almond lens + iris
  ring(ctx, CX, EY, 46, COL.blue, 0.5, 1.2);
  ring(ctx, CX, EY, 54, COL.blue, 0.24, 1, 0, TAU, [2, 9]);
  bracketTicks(ctx, CX, EY, 46, 24, 6, COL.blue, 0.5, 1);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(CX - 30, EY);
  ctx.quadraticCurveTo(CX, EY - 23, CX + 30, EY);
  ctx.quadraticCurveTo(CX, EY + 23, CX - 30, EY);
  ctx.strokeStyle = rgba(COL.blueHot, 0.92); ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
  const irisX = CX + lerp(-3, 3, u) + Math.sin(t * 0.8) * 1.4;
  ring(ctx, irisX, EY, 9.5 + godPulse * 2, COL.blueHot, 0.95, 1.5);
  dot(ctx, irisX, EY, 3.9 + godPulse * 1.2, COL.white, 0.96);
  dot(ctx, irisX - 2.4, EY - 2.4, 1.2, COL.white, 0.9);
  if (godPulse > 0.03) ring(ctx, CX, EY, 46 + 14 * (1 - godPulse), COL.blueHot, 0.4 * godPulse, 1.2);

  // balance: stem, beam, chains, pans, weights
  line(ctx, CX, PIV, CX, 592, COL.blue, 0.55, 1.4);
  line(ctx, CX, 592, CX, 604, COL.blue, 0.55, 1.4);
  line(ctx, CX - 38, 604, CX + 38, 604, COL.blue, 0.6, 1.4);
  line(ctx, CX - 18, 610, CX + 18, 610, COL.blue, 0.35, 1);
  ring(ctx, CX, PIV, 6.5, COL.blueHot, 0.9, 1.4);
  dot(ctx, CX, PIV, 2.4, COL.white, 0.95);

  const bx1 = CX - L * Math.cos(tilt), by1 = PIV - L * Math.sin(tilt);
  const bx2 = CX + L * Math.cos(tilt), by2 = PIV + L * Math.sin(tilt);
  line(ctx, bx1, by1, bx2, by2, COL.blueHot, 0.86, 2.0);
  ring(ctx, bx1, by1, 4.6, COL.blueHot, 0.9, 1.4);
  ring(ctx, bx2, by2, 4.6, COL.blueHot, 0.9, 1.4);
  for (const [px, py, side] of [[bx1, by1, -1], [bx2, by2, 1]]) {
    for (let j = 1; j <= 3; j++) dot(ctx, px, py + j * 14, 1.3, COL.blue, 0.55);
    const panY = py + 56;
    line(ctx, px - 27, panY, px + 27, panY, COL.blueHot, 0.72, 1.4);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(px, panY, 27, 10, 0, 0, PI);
    ctx.strokeStyle = rgba(COL.blueHot, 0.78); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    // weights sit on the pans
    if (side < 0) {
      ctx.save(); ctx.translate(px, panY - 8 - 2 * u); ctx.rotate(PI / 4);
      ctx.fillStyle = rgba(COL.blueHot, 0.95); ctx.fillRect(-5, -5, 10, 10); ctx.restore();
    } else {
      const r = 8.5 + 1.6 * godPulse;
      ring(ctx, px, panY - 8 - 9 * u, r, COL.white, 0.95, 2.0);
      dot(ctx, px, panY - 8 - 9 * u, 2.6, COL.white, 0.95);
    }
  }
  // pans labels / weights
  const py1 = by1 + 56, py2 = by2 + 56;
  text(ctx, 'YOU', bx1 - 2, py1 + 40, { family: FONT.mono, size: 11.5, color: COL.blueHot, alpha: 0.9, align: 'center', tracking: 2.6, weight: 500 });
  text(ctx, '0.000', bx1 - 2, py1 + 58, { family: FONT.mono, size: 10, color: COL.blue, alpha: 0.66, align: 'center', tracking: 1.6 });
  text(ctx, 'GOD', bx2 + 2, py2 + 40, { family: FONT.mono, size: 11.5, color: COL.white, alpha: 0.94, align: 'center', tracking: 2.6, weight: 500 });
  text(ctx, '∞', bx2 + 2, py2 + 59, { family: FONT.serif, size: 21, color: COL.white, alpha: 0.9, align: 'center' });

  // caption sits under the eye, clear of the testimony console below
  mono(ctx, 'AXIOM 00  /  WEIGHED', CX, 404, { size: 10, color: COL.blue, alpha: 0.62, align: 'center', tracking: 2.4 });
  ctx.restore();
}

function drawTestimony(ctx, t, inA) {
  const a = inA * ramp(t, S0 - 0.14, 0.32) * unramp(t, T_SOME + 0.02, 0.34);
  if (a <= 0.002) return;
  const X0 = 1080, X1 = 1786, HY = 632, RULE = 646, CY = 686, NY = 720;
  const size = 24, cw = monoCW(ctx, size);
  const su = easeOutCubic(clamp((t - (W_YOUR + 0.02)) / 0.58));
  const shown = clamp(Math.floor((t - (T_CH + 0.05)) * 78) + 1, 0, 39);
  const opToks = [
    { s: 'me', c: COL.greenHot },
    { s: '.setOpinion(', c: COL.white },
    { s: '"you are here"', c: mixHex(COL.blueHot, COL.whiteDim, su * 0.6), a: lerp(1, 0.42, su) },
    { s: ', ', c: COL.whiteDim },
    { s: 'false', c: COL.white },
    { s: ');', c: COL.whiteDim },
  ];
  ctx.save();
  ctx.globalAlpha = a;

  // header
  ctx.save(); ctx.fillStyle = rgba(COL.blue, 0.95); ctx.fillRect(X0, HY - 9, 6, 6); ctx.restore();
  mono(ctx, 'TESTIMONY 011 — OPINION OVERRIDE', X0 + 16, HY, { size: 11.5, color: COL.blue, alpha: 0.86, tracking: 2.2, weight: 500 });
  mono(ctx, 'FILE  GodDrinksJava.java', X1, HY, { size: 10.5, color: COL.whiteDim, alpha: 0.48, align: 'right', tracking: 1.9 });
  line(ctx, X0, RULE, X1, RULE, COL.blue, 0.28, 1);

  // code line
  typedTokens(ctx, X0, CY, opToks, shown, size, 500);
  // strike-through over the fact "you are here" (char 15..30)
  if (su > 0) {
    const sx1 = X0 + 15 * cw, sx2 = X0 + 30 * cw;
    line(ctx, sx1 - 2, CY - 8, sx1 - 2 + (sx2 - sx1 + 4) * su, CY - 8, COL.blueHot, 0.95, 2.4);
    if (su > 0.96) {
      line(ctx, sx1 - 8, CY - 15, sx1 - 1, CY - 8, COL.blueHot, 0.8, 1.6);
      line(ctx, sx1 - 8, CY - 1, sx1 - 1, CY - 8, COL.blueHot, 0.8, 1.6);
    }
  }
  // status at right
  if (t >= W_YOUR + 0.30) {
    const sa = ramp(t, W_YOUR + 0.30, 0.2);
    ring(ctx, X1 - 70, CY - 6, 5.5, COL.blueHot, 0.8 * sa, 1.3);
    dot(ctx, X1 - 70, CY - 6, 1.8, COL.blueHot, sa);
    mono(ctx, 'STRICKEN', X1, CY, { size: 12.5, color: COL.blueHot, alpha: sa * 0.96, align: 'right', tracking: 2.4, weight: 500 });
  } else {
    mono(ctx, 'FILED', X1, CY, { size: 12.5, color: COL.blue, alpha: 0.5, align: 'right', tracking: 2.4, weight: 500 });
  }
  // comment
  const ca = ramp(t, W_GOD + 0.08, 0.3);
  if (ca > 0) {
    ctx.save(); ctx.globalAlpha = a * ca;
    mono(ctx, '// a fact is not an argument.', X0, NY, { size: 14, color: COL.blue, alpha: 0.82, tracking: 0.9 });
    ctx.restore();
  }
  ctx.restore();
}

function drawCharge(ctx, t, inA) {
  const a = inA * ramp(t, T_CH - 0.12, 0.20) * unramp(t, T_KEY - 0.02, 0.2);
  if (a <= 0.002) return;
  const red = ramp(t, T_VAL - 0.06, 0.35);
  const c = mixHex(COL.blue, RED.main, red);
  const label = t < T_SOME ? 'CHARGE 01 — CHALLENGING THE AXIOM'
    : t < T_VAL ? 'CHARGE 02 — TYPE CONSTRAINT CHECK'
      : 'CHARGE 02 — ARGUMENT 02 INVALID';
  ctx.save(); ctx.globalAlpha = a;
  line(ctx, 148, 476, 838, 476, c, 0.3, 1);
  line(ctx, 148, 476, 148 + 54, 476, c, 0.85, 1.6);
  dot(ctx, 153, 495, 2.4, c, 0.92);
  mono(ctx, label, 166, 500, { size: 11.5, color: c, alpha: 0.92, tracking: 2.2, weight: 500 });
  mono(ctx, t < T_SOME ? '01 / 02' : '02 / 02', 838, 500, { size: 10.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 1.9 });
  ctx.restore();
}

/* ================================================================== 4. "You have made some" — malformed call */
function drawCodeConsole(ctx, t, inA) {
  const a = inA * ramp(t, T_SOME - 0.06, 0.26) * unramp(t, T_KEY, 0.24);
  if (a <= 0.002) return;
  const X0 = 1088, X1 = 1786, CODX = 1112;
  const size = 23, cw = monoCW(ctx, size);
  const warn = ramp(t, T_WARN, 0.35);
  const k = kickPulse(t, 0.14, 0.9);

  const fCol = t >= T_WARN ? RED.main : COL.white;
  const catchCol = t >= T_WARN ? mixHex(COL.blueHot, RED.main, warn) : COL.blueHot;
  const LINES = [
    { at: W_YOU, cps: 55, toks: [{ s: 'try', c: COL.blueHot }, { s: ' {', c: COL.whiteDim }] },
    { at: W_HAVE, cps: 96, toks: [{ s: '  ', c: COL.white }, { s: 'god', c: COL.white }, { s: '.verify(', c: COL.whiteDim }, { s: 'me', c: COL.greenHot }, { s: ', ', c: COL.whiteDim }, { s: '"you are here"', c: COL.blueHot }, { s: ', ', c: COL.whiteDim }, { s: 'false', c: fCol }, { s: ');', c: COL.whiteDim }] },
    { at: W_MADE, cps: 100, toks: [{ s: '} ', c: COL.whiteDim }, { s: 'catch', c: COL.blueHot }, { s: ' (', c: COL.whiteDim }, { s: 'IllegalArgumentException', c: catchCol }, { s: ' e) {', c: COL.whiteDim }] },
    { at: W_SOME4, cps: 70, toks: [{ s: '  // God is always true.', c: RED.main, a: 0.82 }] },
  ];
  const Y0 = 372, LEAD = 46;

  ctx.save();
  ctx.globalAlpha = a;

  // header
  dot(ctx, X0 + 4, 296, 2.7 + 0.9 * k * warn, mixHex(COL.blue, RED.main, warn), 0.95);
  ring(ctx, X0 + 4, 296, 7.5 + 1.6 * k * warn, mixHex(COL.blue, RED.main, warn), 0.32, 1);
  mono(ctx, 'CALL BUFFER 0x14 — TRY BLOCK', X0 + 18, 300, { size: 11.5, color: mixHex(COL.blue, RED.main, warn), alpha: 0.9, tracking: 2.2, weight: 500 });
  const state = t < T_WARN ? 'COMPILING' : t < T_VAL ? 'TYPE CHECK' : t < T_MIS ? 'VALIDATING' : 'FAILED';
  mono(ctx, state, X1, 300, { size: 10.5, color: t < T_WARN ? COL.blue : RED.main, alpha: 0.72, align: 'right', tracking: 2.0 });

  // rule + error growth
  line(ctx, X0, 316, X1, 316, COL.blue, 0.28, 1);
  const errU = ramp(t, T_WARN, 0.55);
  if (errU > 0) {
    line(ctx, X0, 316, X0 + (X1 - X0) * errU, 316, RED.main, 0.85, 1.6);
    // red corner brackets closing on the call block when the argument is rejected
    const brA = clamp(errU * 1.0) * (0.62 + 0.3 * k);
    cornerBrackets(ctx, X0 - 8, 318, X1 - X0 + 16, 258, 13, RED.main, brA, 1.3);
  }

  // code lines
  let lastStarted = -1;
  for (let i = 0; i < LINES.length; i++) {
    const ln = LINES[i];
    if (t < ln.at) continue;
    const total = tokLen(ln.toks);
    const n = clamp(Math.floor((t - ln.at) * ln.cps) + 1, 0, total);
    const y = Y0 + i * LEAD;
    mono(ctx, pad2(i + 1), X0, y - 1, { size: 10.5, color: COL.whiteDim, alpha: 0.34, tracking: 0 });
    typedTokens(ctx, CODX, y, ln.toks, n, size, 500);
    lastStarted = i;
  }
  // blinking block cursor at the active insert point
  if (lastStarted >= 0) {
    const ln = LINES[lastStarted];
    const total = tokLen(ln.toks);
    const elapsed = t - ln.at;
    if (elapsed < 1.4) {
      const n = clamp(Math.floor(elapsed * ln.cps) + 1, 0, total);
      const y = Y0 + lastStarted * LEAD;
      const blink = (Math.floor(t * 2.4) % 2 === 0) ? 0.82 : 0.14;
      ctx.save(); ctx.fillStyle = rgba(t >= T_WARN ? RED.hot : COL.white, blink); ctx.fillRect(CODX + n * cw + 1, y - 19, Math.max(8, cw - 2), 23); ctx.restore();
    }
  }

  // invalid argument marker: brackets + underline under `false` (char 34..39 of line 2)
  if (t >= T_WARN) {
    const mx = CODX + 34 * cw, my = Y0 + LEAD;
    const mu = easeOutCubic(clamp((t - T_WARN) / 0.24));
    const ma = 0.72 + 0.28 * k;
    line(ctx, mx, my + 8, mx + 5 * cw * mu, my + 8, RED.main, 0.95, 2.2 * mu + 0.4);
    line(ctx, mx - 3, my - 19, mx - 3, my + 3, RED.main, ma, 1.4);
    line(ctx, mx + 5 * cw + 3, my - 19, mx + 5 * cw + 3, my + 3, RED.main, ma, 1.4);
    line(ctx, mx - 3, my - 19, mx + 2, my - 19, RED.main, ma, 1.4);
    line(ctx, mx + 5 * cw + 3, my - 19, mx + 5 * cw - 2, my - 19, RED.main, ma, 1.4);
  }

  // validator strip
  const va = ramp(t, T_VAL - 0.08, 0.3);
  if (va > 0) {
    ctx.save(); ctx.globalAlpha = a * va;
    line(ctx, X0, 584, X1, 584, RED.main, 0.36, 1);
    // scan hairline sweeping down once
    const scan = (t - (T_VAL + 0.02)) / 0.52;
    if (scan >= 0 && scan <= 1) {
      const sy = 320 + scan * 258;
      line(ctx, X0, sy, X1, sy, RED.main, 0.42 * (1 - scan * 0.5), 1.2);
      line(ctx, X0, sy + 3, X1, sy + 3, RED.main, 0.12 * (1 - scan * 0.5), 3);
    }
    // fault specks
    const speckA = va * unramp(t, T_KEY - 0.25, 0.25);
    for (let i = 0; i < 9; i++) {
      const sx = X0 + 40 + hash1(i * 5.7 + 1.3) * (X1 - X0 - 80);
      const sy = 336 + hash1(i * 9.1 + 4.4) * 210;
      const tw = 0.5 + 0.5 * Math.sin(t * (2.2 + hash1(i + 2) * 2.4) + i * 1.9);
      if (tw > 0.35) dot(ctx, sx, sy, 1.2 + hash1(i + 7) * 1.2, RED.main, 0.42 * speckA * tw);
    }
    // row
    kv(ctx, X0, 614, 'VALIDATOR', '', RED.main);
    kv(ctx, 1284, 614, 'EXPECTED', 'true', COL.white);
    kv(ctx, 1478, 614, 'RECEIVED', 'false', RED.main);
    if (t < T_MIS) {
      mono(ctx, 'CHECKING', X1, 614, { size: 11.5, color: RED.main, alpha: 0.55, align: 'right', tracking: 2.4, weight: 500 });
    } else {
      const mu = clamp((t - T_MIS) / 0.2);
      const bw = 112, bh = 28, bx = X1 - bw;
      ctx.save(); ctx.globalAlpha = a * va * (0.7 + 0.3 * mu);
      ctx.fillStyle = rgba(RED.main, 0.16); ctx.fillRect(bx, 597, bw, bh);
      ctx.strokeStyle = rgba(RED.main, 0.95); ctx.lineWidth = 1.4; ctx.strokeRect(bx + 0.5, 597.5, bw - 1, bh - 1);
      ctx.restore();
      text(ctx, 'MISMATCH', bx + bw / 2, 615, { family: FONT.mono, size: 11.5, color: RED.hot, alpha: 0.97, align: 'center', weight: 500, tracking: 2.2 });
    }
    ctx.restore();
  }
  ctx.restore();
}

/* ================================================================== 5. exception red — right chamber */
function drawChamber(ctx, t, inA) {
  const a = ramp(t, T_KEY + 0.06, 0.5);
  if (a <= 0.002) return;
  const CX = 1312, CY = 478;
  const exU = easeOutCubic(clamp((t - T_KEY) / 0.72));
  const bound = ramp(t, T_KEY, 0.8);
  const armed = armedAt(t);
  const armU = smooth(clamp((armed - 0.0) / 12));
  const cdU = t > T_CD ? clamp((t - T_CD) / (T_EXE - T_CD)) : 0;
  const cdE = easeInOutCubic(cdU);
  const k = kickPulse(t, 0.14, 0.9);
  const en = clamp((energyAt(t) - 0.22) / 0.62);
  const pre = smooth(clamp((t - (T_EXE - 0.34)) / 0.34));
  const R_CAGE = 208, R_SPK0 = 186, R_SPK1 = 204, R_PROG = 218;

  ctx.save();
  ctx.globalAlpha = a;

  // horizontal / vertical instrument hairlines (very faint, behind the cage marks)
  line(ctx, CX - 236, CY, CX + 236, CY, RED.dim, 0.34, 1);
  line(ctx, CX, CY - 222, CX, CY + 222, RED.dim, 0.26, 1);

  // outer cage rings (energy gives the cage a slow breath between kicks)
  ring(ctx, CX, CY, R_CAGE, RED.main, 0.34 + 0.12 * bound + 0.10 * en, 1.2);
  bracketTicks(ctx, CX, CY, R_CAGE, 24, 8, RED.main, 0.52 + 0.2 * bound, 1.2);
  ring(ctx, CX, CY, R_PROG, RED.dim, 0.44, 1.2);

  // rotating inner dashed ring
  ctx.save();
  ctx.translate(CX, CY);
  ctx.rotate(t * 0.42);
  ring(ctx, 0, 0, 150, RED.main, 0.4 * exU, 1, 0, TAU, [2, 9]);
  ctx.rotate(-t * 0.42 * 2.1 + 0.5);
  ring(ctx, 0, 0, 140, RED.main, 0.36 * exU, 1.4, 0, 1.15);
  ring(ctx, 0, 0, 140, RED.main, 0.36 * exU, 1.4, PI, PI + 1.15);
  ctx.restore();

  // clamp ring: closes from outside on the exception, tightens on the countdown
  const clampR = lerp(330, 124, exU) - 7 * cdE;
  const crot = t * 0.22 + 0.4;
  for (let kk = 0; kk < 4; kk++) {
    const a0 = crot + kk * PI / 2 + 0.16;
    ring(ctx, CX, CY, clampR, RED.main, 0.74 * exU, 2.2, a0, a0 + PI / 2 - 0.32);
    const ea = a0 + 0.02;
    dot(ctx, CX + Math.cos(ea) * clampR, CY + Math.sin(ea) * clampR, 2.2, RED.hot, 0.85 * exU);
  }
  // lock-in snap ring
  const snap = (t - (T_KEY + 0.45)) / 0.5;
  if (snap >= 0 && snap <= 1) ring(ctx, CX, CY, 124 + 34 * easeOutCubic(snap), RED.hot, 0.4 * (1 - snap), 1.6);

  // 12 arming spokes
  for (let i = 0; i < 12; i++) {
    const ang = -PI / 2 + i / 12 * TAU;
    const c = Math.cos(ang), s = Math.sin(ang);
    const on = t >= ARM_T[i];
    const u = clamp((t - ARM_T[i]) / 0.18);
    const fl = on ? Math.exp(-(t - ARM_T[i]) / 0.15) : 0;
    // unarmed base spoke
    line(ctx, CX + c * R_SPK0, CY + s * R_SPK0, CX + c * R_SPK1, CY + s * R_SPK1, RED.main, 0.34 * exU, 1.4);
    if (on) {
      const e = easeOutCubic(u);
      const r2 = R_SPK0 + (R_SPK1 - R_SPK0) * e;
      line(ctx, CX + c * R_SPK0, CY + s * R_SPK0, CX + c * r2, CY + s * r2, mixHex(RED.main, RED.hot, 0.6 * fl), 0.96, 7 + 3 * fl);
      line(ctx, CX + c * (R_SPK0 + 2), CY + s * (R_SPK0 + 2), CX + c * r2, CY + s * r2, RED.hot, 0.95, 2.2);
      dot(ctx, CX + c * R_SPK1, CY + s * R_SPK1, 3.2 + 2.2 * fl + 1.2 * k * cdU, RED.hot, 0.98);
      if (fl > 0.04) ring(ctx, CX + c * R_SPK1, CY + s * R_SPK1, 6 + 10 * (1 - fl), RED.hot, 0.6 * fl, 1.4);
    }
  }

  // progress arc (armed / 12)
  if (armed > 0) {
    const a0 = -PI / 2, a1 = a0 + TAU * (armed / 12);
    ring(ctx, CX, CY, R_PROG, RED.main, 0.92, 3.0, a0, a1);
    const ex = CX + Math.cos(a1) * R_PROG, ey = CY + Math.sin(a1) * R_PROG;
    dot(ctx, ex, ey, 3.4 + 1.6 * k, RED.hot, 0.98);
  }

  // ---- blade: descends on the countdown, poised just above the ME/YOU core at the handoff
  const bladeU = clamp((t - (T_ARM_DONE + 0.05)) / (T_EXE - 0.03 - (T_ARM_DONE + 0.05)));
  const blA = ramp(t, T_CD - 0.14, 0.3);
  const bladeY = lerp(292, 469, bladeU * bladeU);
  const bladeZ = Math.round(clamp((bladeY - 292) / (469 - 292)) * 100);
  if (blA > 0) {
    const by = bladeY;
    const railA = 0.44 * blA;
    // rails + ticks
    for (const rx of [CX - 178, CX + 178]) {
      line(ctx, rx, 284, rx, 500, RED.main, railA, 1.2);
      for (let j = 0; j <= 6; j++) {
        const ty = 292 + j * 31;
        line(ctx, rx - 4, ty, rx + 4, ty, RED.main, railA * 0.95, 1);
      }
      dot(ctx, rx, by, 2.4, RED.hot, 0.9 * blA);
    }
    // faint full cut plane
    line(ctx, CX - 232, by, CX + 232, by, RED.main, 0.14 * blA + 0.08 * pre, 1);
    // blade body
    line(ctx, CX - 170, by, CX + 170, by, RED.hot, 0.95 * blA, 2.6);
    line(ctx, CX - 118, by + 5, CX + 118, by + 5, RED.main, 0.16 * blA + 0.08 * pre, 8);
    for (const ex of [CX - 170, CX + 170]) line(ctx, ex, by - 9, ex, by + 9, RED.main, 0.95 * blA, 2.0);
    ctx.save(); ctx.translate(CX, by); ctx.rotate(PI / 4);
    ctx.fillStyle = rgba(RED.hot, 0.98 * blA); ctx.fillRect(-4.2, -4.2, 8.4, 8.4); ctx.restore();
    // pre-trigger flare at the blade core
    if (pre > 0.01) {
      const fl = 0.55 + 0.45 * k;
      softGlow(ctx, CX, by, 96, RED.hot, 0.16 * pre * fl);
      dot(ctx, CX, by, 3.6 + 2.4 * pre * fl, COL.white, 0.9 * pre);
    }
  }

  ctx.restore();

  // ---- labels under the chamber (screen coords)
  const LX = CX, LY = 710;
  const baseA = a;
  const l1 = ramp(t, T_KEY + 0.55, 0.4) * unramp(t, T_ARM - 0.36, 0.20);
  const l2 = ramp(t, T_ARM - 0.28, 0.22) * unramp(t, T_CD - 0.42, 0.12);
  const l3 = ramp(t, T_CD - 0.28, 0.24);
  ctx.save(); ctx.globalAlpha = baseA;
  if (l1 > 0.002) mono(ctx, 'CONTAINMENT FIELD 0x14', LX, LY, { size: 10.5, color: RED.main, alpha: 0.82 * l1, align: 'center', tracking: 2.4, weight: 500 });
  if (l2 > 0.002) mono(ctx, `SLOT ${pad2(armed > 0 ? armed - 1 : 0)} / 012  ·  LOCKED`, LX, LY, { size: 10.5, color: RED.main, alpha: 0.88 * l2, align: 'center', tracking: 2.2, weight: 500 });
  if (l3 > 0.002) mono(ctx, `ALL 12 SLOTS LOCKED  ·  BLADE Z ${String(bladeZ).padStart(3, '0')}`, LX, LY, { size: 10.5, color: RED.hot, alpha: 0.88 * l3, align: 'center', tracking: 2.2, weight: 500 });
  ctx.restore();

  // ---- right side docket readouts
  const ra = ramp(t, T_KEY + 0.45, 0.5);
  if (ra > 0.002) {
    ctx.save(); ctx.globalAlpha = a * ra;
    const RX = 1790;
    for (let i = 0; i < SIDE_ROWS.length; i++) {
      const row = SIDE_ROWS[i];
      const yy = 326 + i * 58;
      const isBound = row.k === 'SLOT' && t < T_ARM - 0.34;
      mono(ctx, isBound ? 'BOUND' : row.k, RX, yy, { size: 9.5, color: COL.whiteDim, alpha: 0.46, align: 'right', tracking: 2.3 });
      let vc = COL.white, va = 0.88;
      if (row.k === 'APPEAL') { vc = RED.main; va = 0.96; }
      if (row.k === 'AXIOM') { vc = RED.hot; va = 0.94; }
      if (row.k === 'FILE') { vc = COL.whiteDim; va = 0.62; }
      if (row.k === 'SLOT') { vc = armed > 0 ? RED.main : RED.main; va = armed > 0 ? 0.96 : 0.86; }
      mono(ctx, isBound ? '2 / 2' : row.v(t), RX, yy + 20, { size: 13, color: vc, alpha: va, align: 'right', tracking: 1.3, weight: 500 });
      if (i < SIDE_ROWS.length - 1) line(ctx, RX - 122, yy + 32, RX, yy + 32, RED.main, 0.14, 1);
    }
    ctx.restore();
  }
}

/* ================================================================== 6. exception left column (131.5 – 133.25) */
function drawExceptionLeft(ctx, t, inA) {
  const a = inA * ramp(t, T_KEY + 0.18, 0.3) * unramp(t, T_BUILD - 0.12, 0.18);
  if (a <= 0.002) return;
  const X = 148;
  const k = kickPulse(t, 0.14, 0.9);
  const fault = Math.exp(-Math.pow((t - (T_KEY + 0.04)) / 0.13, 2));
  ctx.save();
  ctx.globalAlpha = a;

  // tag
  dot(ctx, X + 4, 283, 3 + 0.8 * k, RED.main, 0.96);
  mono(ctx, 'EXCEPTION 0x14', X + 18, 287, { size: 12, color: RED.main, weight: 500, tracking: 2.6 });
  line(ctx, X + 148, 283, X + 240, 283, RED.main, 0.5, 1);
  mono(ctx, 'ARGUMENT REJECTED', X + 254, 287, { size: 11.5, color: COL.whiteDim, alpha: 0.72, tracking: 2.2 });

  // exception class heading (type-on / wipe)
  const head = 'IllegalArgumentException';
  const reveal = easeOutCubic(clamp((t - (T_KEY + 0.2)) / 0.34));
  textMasked(ctx, head, X, 374, { family: FONT.mono, size: 44, weight: 500, color: RED.hot, tracking: 0.2, alpha: 0.98 }, reveal, 'lr');
  const hw = measureText(ctx, head, { family: FONT.mono, size: 44, weight: 500, tracking: 0.2 }).width;
  line(ctx, X, 392, X + hw * reveal, 392, RED.main, 0.8, 1.6);
  mono(ctx, 'at God.verify()  —  File: GodDrinksJava.java:417', X + hw, 410, { size: 10.5, color: COL.whiteDim, alpha: 0.6, tracking: 1.8, align: 'right' });

  // message — same italic serif as the vocal, but now it is the machine's sentence
  const msgLine = {
    id: 'AXIOM-MSG', start: G1, text: 'God is always true.',
    words: [{ text: 'God', start: G1 }, { text: 'is', start: G1 + 0.22 }, { text: 'always', start: G1 + 0.42 }, { text: 'true.', start: G1 + 0.68 }],
  };
  drawLyric(ctx, t, msgLine, {
    x: X, y: 486, size: 88, maxW: 720, wordDur: 0.24, rise: 13,
    colors: { God: COL.white, is: COL.whiteDim, always: COL.white, 'true.': RED.main },
  });

  // stack preview
  const sA = ramp(t, T_KEY + 0.34, 0.3);
  if (sA > 0) {
    ctx.save(); ctx.globalAlpha = a * sA;
    line(ctx, X + 2, 540, X + 2, 656, RED.main, 0.42, 1.4);
    for (let i = 0; i < 3; i++) {
      const li = ramp(t, T_KEY + 0.34 + i * 0.12, 0.24);
      if (li <= 0) continue;
      mono(ctx, COPY_STACK[i], X + 18, 560 + i * 26, { size: 15.5, color: i === 0 ? RED.hot : RED.main, alpha: (0.94 - i * 0.12) * li, tracking: 0.4 });
    }
    if (t > T_KEY + 0.8) mono(ctx, '... 47 more', X + 18, 638, { size: 13.5, color: COL.whiteDim, alpha: 0.46, tracking: 0.6 });
    ctx.restore();
  }

  // thin red frame around the docket
  cornerBrackets(ctx, 126, 262, 742, 410, 17, RED.main, (0.42 + 0.34 * fault + 0.1 * k) * ramp(t, T_KEY + 0.18, 0.3), 1.4);
  ctx.restore();
}

/* ================================================================== 7. verdict (133.2 – 138.9) */
function drawVerdictLeft(ctx, t, inA) {
  const a = inA * ramp(t, T_BUILD + 0.02, 0.24) * unramp(t, T_ARM - 0.72, 0.26);
  if (a <= 0.002) return;
  const X = 148;
  const k = kickPulse(t, 0.14, 0.9);
  ctx.save();
  ctx.globalAlpha = a;

  // tag
  dot(ctx, X + 4, 283, 3 + 0.7 * k, RED.main, 0.96);
  mono(ctx, 'VERDICT — AXIOM 00 / FINAL', X + 18, 287, { size: 12, color: RED.main, weight: 500, tracking: 2.6 });
  line(ctx, X + 268, 283, X + 360, 283, RED.main, 0.5, 1);
  mono(ctx, 'IMMUTABLE', X + 374, 287, { size: 11.5, color: COL.whiteDim, alpha: 0.66, tracking: 2.2 });

  // big italic verdict
  const axLine = {
    id: 'AXIOM-00', start: T_AX, text: 'God is always true.',
    words: [{ text: 'God', start: T_AX }, { text: 'is', start: T_AX + 0.24 }, { text: 'always', start: T_AX + 0.44 }, { text: 'true.', start: T_AX + 0.72 }],
  };
  const rr = drawLyric(ctx, t, axLine, {
    x: X, y: 420, size: 104, maxW: 770, wordDur: 0.26, rise: 14,
    colors: { God: COL.white, is: COL.whiteDim, always: COL.white, 'true.': RED.main },
    alpha: 0.98,
  });
  const rw = rr ? rr.width : 640;

  // red rule under the verdict
  const ru = easeOutCubic(clamp((t - (T_AX + 0.72)) / 0.55));
  if (ru > 0) {
    line(ctx, X, 460, X + rw * ru, 460, RED.main, 0.86, 1.6);
    line(ctx, X + rw * ru, 454, X + rw * ru, 466, RED.main, 0.86, 1.4);
  }
  // tiny exhibit note above the rule, right end
  const na = ramp(t, T_AX + 0.9, 0.3);
  if (na > 0) mono(ctx, 'AXIOM 00 / GOD = TRUE', X + rw, 446, { size: 10.5, color: COL.whiteDim, alpha: 0.56 * na, align: 'right', tracking: 2.0 });

  // APPEAL: DENIED stamp
  const su = clamp((t - T_STAMP) / 0.22);
  if (su > 0) {
    const se = easeOutCubic(su);
    const sc = lerp(1.24, 1, se);
    ctx.save();
    ctx.translate(X + 2, 486);
    ctx.rotate(-0.028);
    ctx.scale(sc, sc);
    ctx.globalAlpha = a * (0.3 + 0.7 * se);
    ctx.font = '500 42px "Bodoni Moda", "Instrument Serif", Georgia, serif';
    ctx.letterSpacing = '8px';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const tw = ctx.measureText('APPEAL: DENIED').width;
    ctx.letterSpacing = '0px';
    const bw = tw + 62, bh = 64;
    ctx.strokeStyle = rgba(RED.main, 0.96); ctx.lineWidth = 2.4;
    ctx.strokeRect(0.5, 0.5, bw, bh);
    ctx.strokeStyle = rgba(RED.main, 0.55); ctx.lineWidth = 1;
    ctx.strokeRect(6, 6, bw - 12, bh - 12);
    ctx.fillStyle = rgba(RED.main, 0.06); ctx.fillRect(0, 0, bw, bh);
    // corner pins
    for (const [qx, qy] of [[0, 0], [bw, 0], [0, bh], [bw, bh]]) {
      ctx.fillStyle = rgba(RED.hot, 0.95); ctx.fillRect(qx - 2.5, qy - 2.5, 5, 5);
    }
    ctx.fillStyle = rgba(RED.main, 0.98);
    ctx.font = '500 42px "Bodoni Moda", "Instrument Serif", Georgia, serif';
    ctx.letterSpacing = '8px';
    ctx.fillText('APPEAL: DENIED', 31 + 4, 44);
    ctx.letterSpacing = '0px';
    ctx.restore();
    if (su >= 1) ring(ctx, X + 290, 518, 56 + 26 * (1 - se), RED.main, 0.28 * (1 - se * 0.5), 1.2);
  }

  // caution line (clear of the stamp box above: box bottom ≈ 550, text cap top ≈ 577)
  const ca = ramp(t, T_STAMP + 0.26, 0.3);
  if (ca > 0) {
    dot(ctx, X + 3, 583, 2.2, RED.main, 0.8 * ca);
    mono(ctx, 'NO FURTHER ARGUMENT MAY BE HEARD.', X + 16, 587, { size: 11.5, color: RED.main, alpha: 0.78 * ca, tracking: 2.2, weight: 500 });
  }

  // stack-trace console
  const cA = ramp(t, T_BUILD + 0.36, 0.38);
  if (cA > 0) {
    ctx.save(); ctx.globalAlpha = a * cA;
    line(ctx, X, 606, 900, 606, RED.main, 0.34, 1);
    line(ctx, X, 606, X + 36, 606, RED.main, 0.85, 1.6);
    dot(ctx, X + 4, 621, 2.4, RED.main, 0.92);
    mono(ctx, 'STACK TRACE — EXCEPTION 0x14', X + 16, 625, { size: 11, color: RED.main, alpha: 0.9, tracking: 2.2, weight: 500 });
    mono(ctx, 'SCROLL', 900, 625, { size: 9.5, color: COL.whiteDim, alpha: 0.4, align: 'right', tracking: 2.2 });
    // scroll window (soft edges top/bottom)
    ctx.save();
    ctx.beginPath(); ctx.rect(X - 2, 640, 780, 72); ctx.clip();
    const scroll = Math.max(0, (t - (T_BUILD + 0.48)) * 2.0);
    const bi = Math.floor(scroll), fr = scroll - bi;
    for (let j = 0; j < 4; j++) {
      const idx = (bi + j) % COPY_STACK.length;
      const yy = 652 + j * 24 - fr * 24;
      const v = clamp((yy - 640) / 62);
      const edge = Math.min(clamp((yy - 636) / 14), clamp((716 - yy) / 14));
      if (edge <= 0.02) continue;
      mono(ctx, '  ' + COPY_STACK[idx], X + 8, yy, { size: 15, color: mixHex(RED.main, RED.hot, v), alpha: (0.42 + 0.56 * v) * edge, tracking: 0.4 });
    }
    ctx.restore();
    ctx.restore();
  }
  ctx.restore();
}

/* ================================================================== 8. arming (138.8 – 144.6) */
function drawArmingLeft(ctx, t, inA) {
  const a = inA * ramp(t, T_ARM - 0.46, 0.32) * unramp(t, T_CD - 0.02, 0.11);
  if (a <= 0.002) return;
  const X = 148;
  const armed = armedAt(t);
  const k = kickPulse(t, 0.14, 0.9);
  const done = ramp(t, T_ARM_DONE, 0.2);
  const lp = armed > 0 ? Math.exp(-(t - ARM_T[armed - 1]) / 0.11) : 0;
  ctx.save();
  ctx.globalAlpha = a;

  // tag
  dot(ctx, X + 4, 283, 3 + 0.8 * k, RED.main, 0.96);
  mono(ctx, 'EXECUTION PROTOCOL 0x0E', X + 18, 287, { size: 12, color: RED.main, weight: 500, tracking: 2.6 });
  line(ctx, X + 242, 283, X + 334, 283, RED.main, 0.5, 1);
  mono(ctx, 'ARMED SEQUENCE', X + 348, 287, { size: 11.5, color: COL.whiteDim, alpha: 0.7, tracking: 2.2 });

  // ARMING → ARMED
  if (done < 0.999) {
    displayWord(ctx, 'ARMING', X - 6, 408, t, T_ARM - 0.42, { size: 108, tracking: 8, color: COL.white, weight: 500, alpha: 1 - done, stagger: 0.03, dur: 0.3, rise: 22 });
  }
  if (done > 0.001) {
    displayWord(ctx, 'ARMED', X - 6, 408, t, T_ARM_DONE, { size: 108, tracking: 8, color: RED.hot, weight: 500, alpha: done, stagger: 0.024, dur: 0.24, rise: 16 });
  }

  // counter
  const nstr = pad2(armed);
  const ns = 168, pop = 1 + 0.065 * lp;
  ctx.save();
  ctx.translate(X, 570); ctx.scale(pop, pop);
  text(ctx, nstr, 0, 0, { family: FONT.display, size: ns, weight: 500, color: armed >= 12 ? RED.hot : RED.main, alpha: 0.98 });
  ctx.restore();
  const nw = measureText(ctx, nstr, { family: FONT.display, size: ns, weight: 500 }).width;
  text(ctx, '/ 12', X + nw + 26, 562, { family: FONT.display, size: 60, weight: 500, color: COL.whiteDim, alpha: 0.72, tracking: 1 });

  // meter rule
  const BX1 = 720, BY = 602;
  line(ctx, X, BY, BX1, BY, RED.dim, 0.62, 1);
  const fw = (BX1 - X) * (armed / 12);
  if (fw > 1) line(ctx, X, BY, X + fw, BY, armed >= 12 ? RED.hot : RED.main, 0.95, 2.6);
  for (let i = 0; i <= 12; i++) {
    const xx = X + (BX1 - X) * i / 12;
    line(ctx, xx, BY - 4, xx, BY + 5, RED.main, i <= armed ? 0.8 : 0.38, 1);
  }

  // operation log (last three armed ops)
  if (armed === 0) {
    mono(ctx, '> STANDBY — AWAITING ARM', X, 688, { size: 13.5, color: RED.dim, alpha: 0.9, tracking: 1.2 });
  } else {
    for (let j = 0; j < 3; j++) {
      const idx = armed - 3 + j;
      if (idx < 0) continue;
      const latest = j === 2;
      const yy = 640 + j * 24;
      mono(ctx, (latest ? '> ' : '  ') + pad2(idx) + '  ' + OPS[idx], X + (latest ? 0 : 14), yy, {
        size: 13.5, color: latest ? RED.hot : RED.main, alpha: latest ? 0.96 : (j === 1 ? 0.58 : 0.36), tracking: 1.2, weight: latest ? 500 : 400,
      });
      if (latest && lp > 0.05) {
        const lw = measureText(ctx, '> ' + pad2(idx) + '  ' + OPS[idx], { family: FONT.mono, size: 13.5, weight: 500, tracking: 1.2 }).width;
        line(ctx, X, yy + 7, X + lw * easeOutCubic(clamp((t - ARM_T[idx]) / 0.25)), yy + 7, RED.main, 0.55 * lp + 0.2, 1);
      }
    }
  }
  ctx.restore();
}

/* ================================================================== 9. countdown (144.5 – 147.5) */
function drawCountdownLeft(ctx, t, inA) {
  const a = inA * ramp(t, T_CD + 0.08, 0.22);
  if (a <= 0.002) return;
  const X = 148;
  const remRaw = Math.max(0, T_EXE - t);
  const val = Math.max(0, Math.round((remRaw - 0.06) * 10) / 10);
  const u = clamp(1 - remRaw / 3.0);
  const k = kickPulse(t, 0.14, 0.9);
  const ready = ramp(t, T_READY, 0.16);
  ctx.save();
  ctx.globalAlpha = a;

  // tag
  dot(ctx, X + 4, 283, 3 + 0.8 * k, RED.main, 0.96);
  mono(ctx, 'EXECUTION PROTOCOL 0x0E', X + 18, 287, { size: 12, color: RED.main, weight: 500, tracking: 2.6 });
  line(ctx, X + 242, 283, X + 334, 283, RED.main, 0.5, 1);
  mono(ctx, 'ARMED 12 / 12', X + 348, 287, { size: 11.5, color: RED.hot, alpha: 0.9, tracking: 2.2 });

  // T− prefix + huge remaining time
  text(ctx, 'T−', X, 386, { family: FONT.display, size: 90, weight: 500, color: RED.main, alpha: 0.95, tracking: 4 });
  const numCol = mixHex(RED.main, RED.hot, 0.2 + 0.5 * u);
  const pop = 1 + 0.026 * k * (0.4 + 0.6 * u);
  ctx.save();
  ctx.translate(X + 2, 568); ctx.scale(pop, pop);
  text(ctx, val.toFixed(1), 0, 0, { family: FONT.display, size: 200, weight: 500, color: numCol, alpha: 0.98 });
  ctx.restore();

  // drain bar
  const BX0 = X, BX1 = 712, BY = 602;
  line(ctx, BX0, BY, BX1, BY, RED.dim, 0.66, 1.2);
  const w = (BX1 - BX0) * clamp(remRaw / 3.0);
  if (w > 1) {
    line(ctx, BX0, BY, BX0 + w, BY, RED.main, 0.95, 3.2);
    dot(ctx, BX0 + w, BY, 3.4 + 1.6 * k, RED.hot, 0.98);
  }
  for (let i = 0; i <= 6; i++) {
    const xx = BX0 + (BX1 - BX0) * i / 6;
    line(ctx, xx, BY - 5, xx, BY + 6, RED.main, 0.5, 1);
  }
  mono(ctx, 'AWAITING TRIGGER', BX0, 628, { size: 11.5, color: RED.main, alpha: 0.86, tracking: 2.4, weight: 500 });
  mono(ctx, t < T_READY ? 'THREAD 011 / SLOTS 12' : 'TRIGGER WINDOW OPEN', BX1, 628, { size: 10.5, color: COL.whiteDim, alpha: 0.56, align: 'right', tracking: 2.0 });

  // READY
  if (ready > 0.001) {
    const rk = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(t * TAU * 1.6));
    displayWord(ctx, 'READY', X - 4, 696, t, T_READY, { size: 66, tracking: 16, color: RED.hot, weight: 500, alpha: 0.86 + 0.14 * rk, stagger: 0.016, dur: 0.18, rise: 8 });
    dot(ctx, X + 372, 676, 3.2 + 1.8 * rk, RED.hot, 0.9);
    ring(ctx, X + 372, 676, 8 + 3 * rk, RED.hot, 0.34 * rk, 1.2);
  }
  ctx.restore();
}

/* ================================================================== 10. band: keyword + protocol ledger */
function drawTriggerBand(ctx, t, inA) {
  // small local glitch slices + frame while the keyword lands; drawn under the glyphs
  const f = Math.exp(-Math.pow((t - (T_KEY + 0.04)) / 0.13, 2));
  const gA = (0.5 + 0.5 * f) * ramp(t, T_KEY, 0.14) * unramp(t, T_BUILD + 0.06, 0.26);
  ctx.save(); ctx.globalAlpha = inA * gA;
  if (f > 0.06) {
    for (let i = 0; i < 5; i++) {
      const yy = 812 + hash1(i * 4.7 + 2.1) * 150;
      const xx = 148 + hash1(i * 7.9 + 1.2) * 700;
      const ll = 120 + hash1(i * 3.3 + 8.8) * 420;
      line(ctx, xx, yy, xx + ll, yy, RED.main, 0.34 * f, 2 + hash1(i + 3) * 1.6);
    }
  }
  cornerBrackets(ctx, 96, 766, 1728, 224, 22, RED.main, 0.42 + 0.25 * f, 1.4);
  ctx.restore();
}

function drawProtocolBand(ctx, t, inA) {
  const a = inA * ramp(t, T_BUILD + 0.28, 0.36);
  if (a <= 0.002) return;
  const X0 = 144, SLOT_W = 122, GAP = 16, SY = 856, SH = 54, RULE = 748;
  const armed = armedAt(t);
  const k = kickPulse(t, 0.14, 0.9);
  const pA = unramp(t, T_ARM - 0.48, 0.18);                                  // gone by T_ARM - 0.30
  const pB = ramp(t, T_ARM - 0.28, 0.18) * unramp(t, T_CD - 0.42, 0.12);   // in T_ARM-0.28 … gone at T_CD-0.30
  const pC = ramp(t, T_CD - 0.27, 0.18);                                     // strictly after pB; full by T_CD-0.09
  ctx.save();
  ctx.globalAlpha = a;

  // rule + header
  line(ctx, 92, RULE, 1828, RULE, RED.dim, 0.72, 1);
  line(ctx, 92, RULE, 172, RULE, RED.main, 0.96, 1.8);
  mono(ctx, t < T_ARM - 0.32 ? 'OUTPUT // EXCEPTION' : 'OUTPUT // PROTOCOL', 150, 731, { size: 11.5, color: RED.main, alpha: 0.92, tracking: 2.2, weight: 500 });
  const idx = t < T_ARM - 0.3 ? 'PROCESS 011 / EXCEPTION 0x14'
    : t < T_CD - 0.1 ? 'PROCESS 011 / THREAD 011'
      : 'PROCESS 011 / THREAD 011 — AWAITING CALL';
  mono(ctx, idx, 1828, 731, { size: 10.5, color: COL.whiteDim, alpha: 0.5, align: 'right', tracking: 1.9 });

  // ---- title row: three phases with strictly non-overlapping envelopes (never two groups at once)
  if (pA > 0.002) {
    ctx.save(); ctx.globalAlpha = a * pA;
    const w1 = dispW(ctx, 'ARGUMENT', 44, 5);
    text(ctx, 'ARGUMENT', 146, 816, { family: FONT.display, size: 44, weight: 500, color: COL.white, alpha: 0.94, tracking: 5 });
    text(ctx, 'REJECTED', 146 + w1 + 26, 816, { family: FONT.display, size: 44, weight: 500, color: RED.main, alpha: 0.98, tracking: 5 });
    mono(ctx, 'SLOTS 00 / 12', 1786, 816, { size: 15, color: RED.main, alpha: 0.9, align: 'right', tracking: 2.4, weight: 500 });
    ctx.restore();
  }
  if (pB > 0.002) {
    ctx.save(); ctx.globalAlpha = a * pB;
    const w1 = dispW(ctx, 'EXECUTION', 42, 5);
    text(ctx, 'EXECUTION', 146, 816, { family: FONT.display, size: 42, weight: 500, color: COL.white, alpha: 0.94, tracking: 5 });
    text(ctx, 'PROTOCOL', 146 + w1 + 26, 816, { family: FONT.display, size: 42, weight: 500, color: RED.main, alpha: 0.98, tracking: 5 });
    const pop = 1 + 0.05 * k * (armed > 0 && t - ARM_T[armed - 1] < 0.2 ? 1 : 0);
    ctx.save(); ctx.translate(1786, 818); ctx.scale(pop, pop);
    text(ctx, `ARMED ${pad2(armed)} / 12`, 0, 0, { family: FONT.display, size: 36, weight: 500, color: armed >= 12 ? RED.hot : RED.main, alpha: 0.96, align: 'right', tracking: 3 });
    ctx.restore();
    ctx.restore();
  }
  if (pC > 0.002) {
    ctx.save(); ctx.globalAlpha = a * pC;
    text(ctx, '12 / 12 ARMED', 146, 818, { family: FONT.display, size: 46, weight: 500, color: RED.hot, alpha: 0.98, tracking: 5 });
    const bl = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * TAU * 1.7));
    const aw = measureText(ctx, 'AWAITING TRIGGER', { family: FONT.mono, size: 15, weight: 500, tracking: 2.6 }).width;
    dot(ctx, 1786 - aw - 18, 811, 3 + 1.6 * k, RED.hot, 0.9 * bl);
    ring(ctx, 1786 - aw - 18, 811, 7 + 2 * k, RED.hot, 0.32 * bl, 1);
    mono(ctx, 'AWAITING TRIGGER', 1786, 816, { size: 15, color: RED.main, alpha: 0.92, align: 'right', tracking: 2.6, weight: 500 });
    ctx.restore();
  }

  // ---- hazard strip (exception phase) / thin progress rule (arming)
  if (pA > 0.002) {
    ctx.save(); ctx.globalAlpha = a * pA * 0.9;
    ctx.beginPath(); ctx.rect(X0, 830, 1640, 10); ctx.clip();
    const off = (t * 16) % 22;
    for (let x = X0 - 24; x < 1800; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x + off, 840); ctx.lineTo(x + off + 10, 840); ctx.lineTo(x + off + 22, 830); ctx.lineTo(x + off + 12, 830);
      ctx.closePath(); ctx.fillStyle = rgba(RED.main, 0.34); ctx.fill();
    }
    ctx.restore();
  }
  if (pB + pC > 0.002) {
    ctx.save(); ctx.globalAlpha = a * (pB + pC);
    line(ctx, X0, 839, 1784, 839, RED.dim, 0.62, 1);
    const fw = 1640 * (armed / 12);
    if (fw > 1) line(ctx, X0, 839, X0 + fw, 839, RED.main, 0.88, 1.8);
    ctx.restore();
  }

  // ---- 12 slots
  const cdHi = t >= T_CD ? Math.floor((t - T_CD) / BEAT_PERIOD) % 12 : -1;
  for (let i = 0; i < 12; i++) {
    const x = X0 + i * (SLOT_W + GAP);
    const at = ARM_T[i];
    const on = t >= at;
    const u = easeOutCubic(clamp((t - at) / 0.16));
    const fl = on ? Math.exp(-(t - at) / 0.15) : 0;
    if (!on) {
      ctx.save();
      ctx.strokeStyle = rgba(RED.main, 0.44); ctx.lineWidth = 1.2;
      ctx.strokeRect(x + 0.5, SY + 0.5, SLOT_W - 1, SH - 1);
      // tiny corner notches
      line(ctx, x, SY + 10, x, SY, RED.main, 0.6, 1.6);
      line(ctx, x, SY, x + 10, SY, RED.main, 0.6, 1.6);
      ctx.restore();
      mono(ctx, pad2(i), x + 12, SY + 34, { size: 12.5, color: RED.dim, alpha: 0.95, tracking: 1.4, weight: 500 });
      mono(ctx, '—', x + SLOT_W - 12, SY + 33, { size: 11, color: RED.dim, alpha: 0.8, align: 'right', tracking: 1.4 });
      const a2 = ramp(t, T_BUILD + 0.5 + i * 0.035, 0.3);
      mono(ctx, `SLOT ${pad2(i)}`, x + 2, 932, { size: 9.5, color: RED.dim, alpha: 0.62 * a2, tracking: 1.9 });
    } else {
      // fill rises from the bottom of the slot
      ctx.save();
      const fh = (SH - 2) * u;
      const col = mixHex(RED.main, RED.hot, 0.62 * fl + 0.18 * (i === cdHi ? 1 : 0));
      ctx.fillStyle = rgba(col, 0.9 - 0.1 * fl); ctx.fillRect(x + 1, SY + SH - 1 - fh, SLOT_W - 2, fh);
      // hot top edge
      line(ctx, x + 1, SY + SH - 1 - fh, x + SLOT_W - 1, SY + SH - 1 - fh, RED.hot, 0.85, 1.6);
      ctx.strokeStyle = rgba(RED.hot, 0.55 + 0.4 * fl); ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.5, SY + 0.5, SLOT_W - 1, SH - 1);
      if (fl > 0.05) {
        ctx.strokeStyle = rgba(RED.hot, 0.8 * fl); ctx.lineWidth = 2;
        ctx.strokeRect(x - 3 * fl, SY - 3 * fl, SLOT_W + 6 * fl, SH + 6 * fl);
      }
      ctx.restore();
      const txtA = clamp((t - at) / 0.1);
      mono(ctx, pad2(i), x + 12, SY + 34, { size: 12.5, color: COL.white, alpha: 0.96 * txtA, tracking: 1.4, weight: 500 });
      mono(ctx, 'LOCK', x + SLOT_W - 12, SY + 33, { size: 9.5, color: COL.white, alpha: 0.86 * txtA, align: 'right', tracking: 1.9, weight: 500 });
      mono(ctx, `SLOT ${pad2(i)}`, x + 2, 932, { size: 9.5, color: i === armed - 1 ? RED.hot : COL.whiteDim, alpha: i === armed - 1 ? 0.94 : 0.68, tracking: 1.9 });
      if (fl > 0.05) dot(ctx, x + SLOT_W - 16, SY + 13, 2.2 + 1.6 * fl, COL.white, 0.9 * fl);
    }
  }
  ctx.restore();
}

/* ================================================================== composition */
export function drawIllegal(ctx, t) {
  // smooth entry from ink; red warmth build-up stays ≤ 0.10 full-frame alpha
  const inA = 0.70 + 0.30 * easeOutCubic(clamp((t - S0) / 0.42));
  const danger = clamp(
    0.16 * smooth(clamp((t - (W_MADE + 0.05)) / 0.8)) +
    0.56 * smooth(clamp((t - T_KEY) / 0.5)) +
    0.20 * smooth(clamp((t - T_ARM) / 1.4)) +
    0.12 * smooth(clamp((t - T_READY) / 0.3))
  );
  const k = kickPulse(t, 0.15, 0.95);
  const en = clamp((energyAt(t) - 0.22) / 0.62);
  ctx.save();
  base(ctx, t, { grid: 0.46, danger });

  // overline changes allegiance from cold case file to exception
  const overCol = mixHex(COL.blue, RED.main, smooth(clamp((t - (T_KEY - 0.22)) / 0.4)));
  const rightLbl = t < T_KEY ? 'CONTINUATION' : t < T_ARM - 0.4 ? 'EXCEPTION 0x14' : 'THREAD 011';
  overline(ctx, 'AFTER / 14', 'ILLEGAL ARGUMENTS / EXCEPTION', 1, overCol, rightLbl);

  drawIdleBand(ctx, t, inA);

  // pre-trigger glow behind the chamber (local, low alpha)
  const pre = smooth(clamp((t - (T_EXE - 0.36)) / 0.36));
  if (pre > 0) softGlow(ctx, 1312, 470, 300 + 50 * pre, RED.main, (0.05 + 0.11 * pre + 0.025 * en) * (0.8 + 0.2 * k));

  // --- shot 1: Challenging your God
  drawEyeScale(ctx, t, inA);
  drawTestimony(ctx, t, inA);
  drawEmblem(ctx, t, inA);
  drawCharge(ctx, t, inA);

  // lyrics (never before their cues; both leave when the keyword lands)
  drawLyric(ctx, t, L_CH, {
    x: 148, y: 350, size: 84, maxW: 690, wordDur: 0.24, rise: 16, out: T_KEY, outDur: 0.2,
    colors: { Challenging: COL.greenHot, your: COL.white, God: COL.white }, alpha: 0.97,
  });
  drawLyric(ctx, t, L_SOME, {
    x: 148, y: 442, size: 82, maxW: 690, wordDur: 0.24, rise: 16, out: T_KEY, outDur: 0.2,
    colors: { You: COL.blueHot, have: COL.white, made: COL.white, some: COL.white }, alpha: 0.97,
  });

  // --- shot 2: You have made some (malformed call)
  drawCodeConsole(ctx, t, inA);

  // --- shot 3: exception → verdict
  drawExceptionLeft(ctx, t, inA);
  drawVerdictLeft(ctx, t, inA);
  drawChamber(ctx, t, inA);

  // --- shot 4/5: arming → countdown
  drawArmingLeft(ctx, t, inA);
  drawCountdownLeft(ctx, t, inA);

  drawStatusBadge(ctx, t, inA);

  // --- bottom keyword & protocol ledger
  drawTriggerBand(ctx, t, inA);
  const bandOut = T_BUILD + 0.06;
  bandKeyword(ctx, t, {
    str: 'ILLEGAL ARGUMENTS', start: T_KEY, out: bandOut, maxW: 1640, maxSize: 232, x: 148, y: 956,
    color: RED.main, accent: RED.main, labelColor: RED.main, indexColor: COL.whiteDim,
    label: 'OUTPUT // EXCEPTION', index: 'EXCEPTION 0x14 / File: GodDrinksJava.java:417',
    tracking: 5, weight: 500,
  });
  drawProtocolBand(ctx, t, inA);

  ctx.restore();
}

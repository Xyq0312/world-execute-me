// STATE 10 — SWITCH / TRANCE (88.75 – 103.47 s)
// A cold reversal bench: a 1-bit drum, an F/M polarity throw, an arbitrary
// toggle bank, a 12-hour half-disc, an eight-detent role dial, then a tunnel
// of counter-spinning ellipses that resolves into an amber hypnotic mandala.
// Every lyric / word / keyword time is read from cues.js (line objects via
// linesBetween + CUE); nothing in this file hardcodes a vocal time.
import {
  W, H, COL, TAU, PI, clamp, lerp, smooth, easeInCubic, easeOutCubic, easeInOutCubic, rgba,
  FONT, text, mono, fitSize, displayWordWidth, measureText, setFont, setTracking,
  line, polyline, dot, ring, cross, hash1,
} from '../lib.js';
import {
  base, overline, softGlow, drawLyric, bandKeyword, readoutRow,
  CUE, SECTIONS,
} from './common.js';
import { BEAT_PERIOD, BEAT_OFFSET, BPM, linesBetween } from './cues.js';

/* ---------------------------------------------------------------- setup */
const SEC = SECTIONS.find(s => s.id === '10') || { start: 88.75, end: 103.47 };
const T0 = SEC.start, T1 = SEC.end;
const RAW = linesBetween(88.0, 103.6);
const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
function pick(prefix, fallbackIdx) {
  return RAW.find(l => norm(l.text).startsWith(prefix)) || RAW[fallbackIdx];
}
const L = [
  pick('switchmygender', 0),   // Switch my gender
  pick('toftom', 1),           // To F to M
  pick('andthendowhatever', 2),// And then do whatever
  pick('fromamtopm', 3),       // From AM to PM
  pick('ohmyswitchrole', 4),   // Oh my switch role
  pick('tostom', 5),           // To S to M
  pick('sowecanenter', 6),     // So we can enter
  pick('thetrance', 7),        // The trance, the trance
];
// word time helper — reads the word start from the cue line itself
const wt = (lineObj, i) => (lineObj && lineObj.words && lineObj.words[i]) ? lineObj.words[i].start : lineObj.start;

const AMB = COL.amber, AMB_HOT = COL.amberHot, AMB_DIM = COL.amberDim;
const STAGE_CX = 1345;
const RAIL_Y = 654, READ_Y = 704;

/* ------------------------------------------------------------ primitives */
function rr(ctx, x, y, w, h, r) {
  const q = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.arcTo(x + w, y, x + w, y + h, q);
  ctx.arcTo(x + w, y + h, x, y + h, q);
  ctx.arcTo(x, y + h, x, y, q);
  ctx.arcTo(x, y, x + w, y, q);
  ctx.closePath();
}

function inOut(t, a, b, fi = 0.2, fo = 0.14) {
  const ia = smooth(clamp((t - a) / fi));
  const oa = b == null ? 1 : 1 - smooth(clamp((t - (b - fo)) / fo));
  return clamp(Math.min(ia, oa));
}

// Big Bodoni glyph: outline = unselected pole, filled = selected pole.
function glyph(ctx, ch, x, y, size, o = {}) {
  const { alpha = 1, color = COL.white, filled = true, outlined = false, align = 'center', lineWidth = 1.5 } = o;
  if (alpha <= 0.002) return;
  ctx.save();
  setFont(ctx, { family: FONT.display, size, weight: 500, style: 'normal' });
  setTracking(ctx, 0);
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  if (filled) { ctx.fillStyle = rgba(color, alpha); ctx.fillText(ch, x, y); }
  if (outlined) { ctx.strokeStyle = rgba(color, alpha); ctx.lineWidth = lineWidth; ctx.lineJoin = 'round'; ctx.strokeText(ch, x, y); }
  ctx.restore();
}

// ME = green ring with a dot; YOU = blue ring with a square. Always.
function token(ctx, x, y, kind, r, alpha = 1, o = {}) {
  const { glow = 0.18, pulse = 0, hot = 1 } = o;
  if (alpha <= 0.002) return;
  const base = kind === 'me' ? COL.green : COL.blue;
  const hi = kind === 'me' ? COL.greenHot : COL.blueHot;
  if (glow > 0) softGlow(ctx, x, y, r * 3.6, base, glow + 0.08 * pulse);
  ring(ctx, x, y, r, base, 0.92, Math.max(1.6, r * 0.075));
  ring(ctx, x, y, r + Math.max(4, r * 0.2), base, 0.3 + 0.14 * pulse, 1);
  if (kind === 'me') {
    dot(ctx, x, y, Math.max(2.6, r * 0.27), hi, 0.98 * hot);
  } else {
    const s = r * 0.66;
    ctx.save(); ctx.fillStyle = rgba(hi, 0.98 * hot); ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.restore();
  }
}

function markerRing(ctx, x, y, r, color, alpha = 0.6, width = 1.2) { ring(ctx, x, y, r, color, alpha, width); }

// tiny caption text
function cap(ctx, str, x, y, o = {}) {
  mono(ctx, str, x, y, { size: 9.5, color: COL.whiteDim, alpha: 0.5, align: 'center', tracking: 2.1, ...o });
}

/* ------------------------------------------------------ persistent rail */
// Two-body pair bus: ME (dot) and YOU (square) swap ends on gender / role throws.
function drawPairRail(ctx, t, pG, pR, alpha) {
  if (alpha <= 0.002) return;
  const xL = 1010, xR = 1680, y = RAIL_Y;
  ctx.save();
  ctx.globalAlpha *= alpha;
  line(ctx, xL, y, xR, y, COL.whiteDim, 0.2, 1);
  for (let i = 0; i <= 28; i++) {
    const x = lerp(xL, xR, i / 28);
    const big = i % 7 === 0;
    line(ctx, x, y - (big ? 5 : 2.6), x, y + (big ? 5 : 2.6), big ? AMB : COL.whiteDim, big ? 0.55 : 0.22, 1);
  }
  for (const x of [xL, xR]) line(ctx, x, y - 10, x, y + 10, AMB, 0.55, 1.2);
  cap(ctx, 'PAIR BUS  /  ME ↔ YOU', STAGE_CX, y + 26, { size: 9, alpha: 0.42, tracking: 2.4 });

  const pass = clamp(pG - pR);                    // 0 → 1 (gender) → 0 (role)
  const xm = lerp(xL, xR, pass), xy = lerp(xR, xL, pass);
  const crossQ = Math.sin(PI * pass);             // 0 at rest, 1 at the crossing
  const bump = 1 + 0.30 * crossQ;
  const near = (x) => smooth(clamp((Math.abs(x - STAGE_CX) - 46) / 42));
  const la = near(xm), lb = near(xy);

  // pass flash at the crossing
  if (crossQ > 0.02) {
    ring(ctx, STAGE_CX, y, 18 + 34 * (1 - crossQ), AMB_HOT, 0.5 * crossQ, 1.4);
    softGlow(ctx, STAGE_CX, y, 90, AMB, 0.16 * crossQ);
  }
  // ME token + label (above)
  token(ctx, xm, y, 'me', 15 * bump, 1, { glow: 0.16, pulse: crossQ });
  token(ctx, xy, y, 'you', 15 * bump, 1, { glow: 0.16, pulse: crossQ });
  if (la > 0.01) mono(ctx, 'ME', xm, y - 29, { size: 10.5, color: COL.greenHot, alpha: 0.92 * la, align: 'center', tracking: 2.2, weight: 500 });
  if (lb > 0.01) mono(ctx, 'YOU', xy, y - 29, { size: 10.5, color: COL.blueHot, alpha: 0.92 * lb, align: 'center', tracking: 2.2, weight: 500 });
  ctx.restore();
}

/* ------------------------------------------------------------ readout strip */
function strip(ctx, left, right, alpha = 1) {
  if (alpha <= 0.002) return;
  ctx.save(); ctx.globalAlpha *= alpha;
  readoutRow(ctx, left, 1010, READ_Y, { size: 12, gap: 42, labelColor: AMB_DIM, valueColor: COL.white });
  if (right && right.length) readoutRow(ctx, right, 1718, READ_Y, { size: 12, gap: 34, align: 'right', labelColor: AMB_DIM, valueColor: AMB_HOT });
  ctx.restore();
}

/* ================================================================ PHASE A
   88.75 – 90.15 : REVERSAL DRUM  (Switch my gender)
   A 1-bit rotor: the pointer sweeps 180° over the top, the green/blue halves
   flip, the big 0 / 1 exchange light, and the ME/YOU pair bus swaps ends.   */
function drawDrum(ctx, t, ev) {
  const cx = STAGE_CX, cy = 420, R = 170;
  const p = easeInOutCubic(clamp((t - ev.tSwitch) / 0.5));
  const hit = t >= ev.tSwitch + 0.5 ? Math.exp(-(t - ev.tSwitch - 0.5) / 0.16) : 0;
  const rot = PI * p;
  const a = PI + rot;
  const s0 = 1 - smooth(clamp((p - 0.36) / 0.28));
  const s1 = smooth(clamp((p - 0.6) / 0.26));

  softGlow(ctx, cx, cy, 300, AMB, 0.09 + 0.06 * hit);
  ring(ctx, cx, cy, R + 32, AMB_DIM, 0.62, 1, 0, TAU, [3, 9]);

  // rotating scale ticks
  for (let i = 0; i < 72; i++) {
    const ang = i / 72 * TAU + rot;
    const big = i % 6 === 0;
    const r1 = R + 8, r2 = R + (big ? 23 : 14);
    line(ctx, cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1, cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2,
      big ? AMB : AMB_DIM, big ? 0.85 : 0.55, big ? 1.6 : 1.1);
    if (big && hit > 0.01) dot(ctx, cx + Math.cos(ang) * (R + 25), cy + Math.sin(ang) * (R + 25), 2.4, AMB_HOT, 0.5 * hit);
  }
  // fixed index at 12 o'clock
  ctx.save(); ctx.fillStyle = rgba(AMB_HOT, 0.92);
  ctx.beginPath(); ctx.moveTo(cx - 6, cy - R - 44); ctx.lineTo(cx + 6, cy - R - 44); ctx.lineTo(cx, cy - R - 32); ctx.closePath(); ctx.fill(); ctx.restore();

  // drum body
  ring(ctx, cx, cy, R, AMB, 0.86, 2.2);
  ring(ctx, cx, cy, R - 12, AMB_DIM, 0.55, 1);
  ring(ctx, cx, cy, 68, AMB_DIM, 0.42, 1, 0, TAU, [2, 7]);

  // green / blue half arcs (they rotate 180° with the throw)
  const span = 0.66;
  ring(ctx, cx, cy, R - 27, COL.green, 0.16, 12, a - span, a + span);
  ring(ctx, cx, cy, R - 27, COL.greenHot, 0.92, 4.2, a - span, a + span);
  ring(ctx, cx, cy, R - 27, COL.blue, 0.16, 12, a - PI - span, a - PI + span);
  ring(ctx, cx, cy, R - 27, COL.blueHot, 0.92, 4.2, a - PI - span, a - PI + span);
  dot(ctx, cx + Math.cos(a) * (R - 27), cy + Math.sin(a) * (R - 27), 4.6, COL.greenHot, 0.98);
  dot(ctx, cx + Math.cos(a - PI) * (R - 27), cy + Math.sin(a - PI) * (R - 27), 4.6, COL.blueHot, 0.98);

  // sweep trail
  ring(ctx, cx, cy, R - 2, AMB_HOT, 0.5, 2.0, PI, a);

  // pointer
  const bx = cx + Math.cos(a) * 54, by = cy + Math.sin(a) * 54;
  const tx = cx + Math.cos(a) * (R - 26), ty = cy + Math.sin(a) * (R - 26);
  line(ctx, bx, by, tx, ty, AMB_HOT, 0.96, 2.6, null, 'round');
  ctx.save(); ctx.translate(cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12)); ctx.rotate(a);
  ctx.fillStyle = rgba(AMB_HOT, 0.98); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, 7); ctx.lineTo(-14, -7); ctx.closePath(); ctx.fill(); ctx.restore();
  softGlow(ctx, cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12), 46, AMB_HOT, 0.22 + 0.2 * hit);

  // hub
  ring(ctx, cx, cy, 30, AMB, 0.72, 1.8);
  ring(ctx, cx, cy, 20, AMB_DIM, 0.6, 1);
  dot(ctx, cx, cy, 6.5, AMB_HOT, 0.98);
  cross(ctx, cx, cy, 42, AMB_DIM, 0.36, 1);

  // big 0 / 1 (left / right of the drum)
  for (const [side, sx, sel] of [[0, cx - R - 62, s0], [1, cx + R + 62, s1]]) {
    const gy = cy + 22;
    glyph(ctx, String(side), sx, gy, 84, { alpha: 0.40, color: COL.whiteDim, outlined: true, filled: false });
    if (sel > 0.01) {
      softGlow(ctx, sx, gy - 28, 110, AMB, 0.2 * sel);
      glyph(ctx, String(side), sx, gy, 84, { alpha: 0.96 * sel, color: AMB_HOT, filled: true });
      ring(ctx, sx, gy - 28, 52, AMB_HOT, 0.3 * sel, 1.2, 0.2, 2.2);
    }
    cap(ctx, side === 0 ? 'SIDE 0' : 'SIDE 1', sx, gy + 34, { color: AMB, alpha: 0.5 + 0.38 * sel, tracking: 2.2, size: 9 });
  }
  // small throw bracket under the drum
  line(ctx, cx - 64, cy + R + 22, cx - 64, cy + R + 30, AMB_DIM, 0.7, 1);
  line(ctx, cx - 64, cy + R + 26, cx + 64, cy + R + 26, AMB_DIM, 0.55, 1);
  line(ctx, cx + 64, cy + R + 22, cx + 64, cy + R + 30, AMB_DIM, 0.7, 1);
  mono(ctx, '1-BIT THROW  ·  180°', cx, cy + R + 44, { size: 9.5, color: AMB, alpha: 0.62, align: 'center', tracking: 2.4 });
}

/* ================================================================ PHASE B
   90.15 – 92.03 : POLARITY  (To F to M)
   Two big poles F | M, outline while idle; the filled light + a chunky lever
   travel from F to M on the word cues; ghost M pre-exists as a pole label.   */
function drawPolarity(ctx, t, ev) {
  const cx = STAGE_CX, baseY = 548, size = 296;
  const xF = 1106, xM = 1606, trackY = 606;
  const inA = smooth(clamp((t - ev.pFM) / 0.26));
  const p = easeInOutCubic(clamp((t - ev.tF) / Math.max(0.2, ev.tM - ev.tF)));
  const fSel = smooth(clamp((t - ev.tF) / 0.16)) * (1 - smooth(clamp((t - ev.tF - 0.22) / 0.3)));
  const mSel = smooth(clamp((t - (ev.tM - 0.16)) / 0.24));
  const arrive = t >= ev.tM ? Math.exp(-(t - ev.tM) / 0.18) : 0;

  softGlow(ctx, lerp(xF, xM, p), baseY - 90, 230, AMB, 0.07 + 0.07 * (fSel + mSel) + 0.08 * arrive);
  // stage-local caption row
  cap(ctx, 'POLE 0  /  F', xF, 306, { color: AMB, alpha: 0.55 + 0.35 * fSel, tracking: 2.4 });
  cap(ctx, 'POLE 1  /  M', xM, 306, { color: AMB, alpha: 0.55 + 0.35 * mSel, tracking: 2.4 });
  line(ctx, xF - 84, 322, xF + 84, 322, AMB_DIM, 0.45, 1);
  line(ctx, xM - 84, 322, xM + 84, 322, AMB_DIM, 0.45, 1);

  // ghost outlines + filled selections
  for (const [ch, x, sel, gA] of [['F', xF, fSel, inA], ['M', xM, mSel, inA]]) {
    glyph(ctx, ch, x, baseY, size, { alpha: 0.42 * gA, color: COL.whiteDim, outlined: true, filled: false, lineWidth: 1.5 });
    if (sel > 0.01) {
      softGlow(ctx, x, baseY - 96, 190, AMB, 0.16 * sel);
      glyph(ctx, ch, x, baseY, size, { alpha: 0.97 * sel, color: COL.white, filled: true });
    }
  }

  // throw track
  line(ctx, xF, trackY, xM, trackY, COL.whiteDim, 0.24, 1.2);
  for (let i = 0; i <= 21; i++) {
    const x = lerp(xF, xM, i / 21);
    const big = i % 3 === 0;
    line(ctx, x, trackY - (big ? 6 : 3), x, trackY + (big ? 6 : 3), i / 21 <= p ? AMB : COL.whiteDim, i / 21 <= p ? 0.75 : 0.3, big ? 1.4 : 1);
  }
  // contact posts at both ends
  for (const x of [xF, xM]) { ring(ctx, x, trackY, 9, AMB, 0.8, 1.6); dot(ctx, x, trackY, 3.4, AMB_HOT, 0.95); }
  // energised portion of the track
  const lx = lerp(xF, xM, p);
  line(ctx, xF, trackY, lx, trackY, AMB, 0.82, 2.2, null, 'round');
  softGlow(ctx, xF, trackY, 46, AMB, 0.2);

  // lever knob
  softGlow(ctx, lx, trackY, 72, AMB, 0.24 + 0.2 * arrive);
  ctx.save();
  ctx.fillStyle = rgba(COL.ink, 0.96); rr(ctx, lx - 15, trackY - 37, 30, 62, 11); ctx.fill();
  ctx.fillStyle = rgba(AMB_HOT, 0.96); rr(ctx, lx - 11, trackY - 33, 22, 54, 8); ctx.fill();
  ctx.fillStyle = rgba(COL.ink, 0.55);
  for (let k = 0; k < 3; k++) { rr(ctx, lx - 6, trackY - 24 + k * 13, 12, 3, 1.5); ctx.fill(); }
  ctx.strokeStyle = rgba(AMB, 0.9); ctx.lineWidth = 1.4; rr(ctx, lx - 15, trackY - 37, 30, 62, 11); ctx.stroke();
  ctx.restore();
  // arrival ring
  if (arrive > 0.01) ring(ctx, xM, trackY, 18 + 46 * (1 - arrive), AMB_HOT, 0.65 * arrive, 2);

}

/* ================================================================ PHASE C
   92.03 – 93.63 : WHATEVER  (And then do whatever)
   Nine mini toggles flip in a hash-deterministic cascade between the two
   poles: the mapping is arbitrary, overridden, unspecified.               */
function drawWhatever(ctx, t, ev) {
  const inA = smooth(clamp((t - ev.pWhatever) / 0.24));
  const xs = [];
  for (let i = 0; i < 9; i++) xs.push(1052 + i * 73.5);
  const cy = 438;
  const tStart = ev.pWhatever;

  softGlow(ctx, STAGE_CX, cy, 330, AMB, 0.07);
  // heading
  mono(ctx, 'ARBITRARY MAPPING', STAGE_CX, 298, { size: 11.5, color: AMB, alpha: 0.86 * inA, align: 'center', tracking: 3.0, weight: 500 });
  mono(ctx, '09 CHANNELS  ·  NO SPECIFIED ROUTE', STAGE_CX, 318, { size: 9.5, color: COL.whiteDim, alpha: 0.5 * inA, align: 'center', tracking: 2.0 });
  line(ctx, 1004, 344, 1686, 344, AMB_DIM, 0.55, 1);
  for (let i = 0; i < 8; i++) line(ctx, 1004 + i * 96, 338, 1004 + i * 96, 350, AMB_DIM, 0.6, 1);
  line(ctx, 1004, 338, 1004, 350, AMB_DIM, 0.7, 1); line(ctx, 1686, 338, 1686, 350, AMB_DIM, 0.7, 1);

  // pole anchors F ... M
  glyph(ctx, 'F', 980, 466, 76, { alpha: 0.42 * inA, color: COL.whiteDim, outlined: true, filled: false });
  glyph(ctx, 'M', 1712, 466, 76, { alpha: 0.42 * inA, color: COL.whiteDim, outlined: true, filled: false });
  line(ctx, 1006, cy, 1026, cy, AMB_DIM, 0.55, 1); line(ctx, 1664, cy, 1686, cy, AMB_DIM, 0.55, 1);
  dot(ctx, 1006, cy, 2.4, AMB, 0.8); dot(ctx, 1686, cy, 2.4, AMB, 0.8);

  const top = 394, bot = 486, kTop = 414, kBot = 468;
  for (let i = 0; i < 9; i++) {
    const x = xs[i];
    const a = tStart + 0.05 + 0.82 * hash1(i * 5.17 + 2.3);         // first throw
    const twice = (i === 0 || i === 2 || i === 5 || i === 7);
    const b = tStart + 0.92 + 0.50 * hash1(i * 9.31 + 4.7);        // optional second throw
    const s1 = smooth(clamp((t - a) / 0.15));
    const s2 = twice ? smooth(clamp((t - b) / 0.15)) : 0;
    const s = s1 * (1 - s2);
    const fl = (t >= a ? Math.exp(-(t - a) / 0.11) : 0) + (twice && t >= b ? Math.exp(-(t - b) / 0.11) : 0);
    const ky = lerp(kTop, kBot, s);
    const on = s > 0.5;

    // slot + contacts
    ctx.save(); ctx.fillStyle = rgba(COL.ink, 0.9); rr(ctx, x - 9, top - 8, 18, bot - top + 16, 9); ctx.fill(); ctx.restore();
    line(ctx, x, top, x, bot, on ? AMB : AMB_DIM, on ? 0.85 : 0.6, 1.4);
    for (const yy of [top, bot]) { ring(ctx, x, yy, 5.4, on === (yy === bot) ? AMB_HOT : AMB_DIM, 0.9, 1.2); dot(ctx, x, yy, 2.2, on === (yy === bot) ? AMB_HOT : AMB_DIM, 0.95); }
    // tiny graduation
    for (let q = 1; q < 6; q++) line(ctx, x + 12, lerp(top, bot, q / 6), x + 18, lerp(top, bot, q / 6), AMB_DIM, 0.55, 1);

    // knob
    if (fl > 0.02) softGlow(ctx, x, ky, 46, AMB_HOT, 0.24 * fl + 0.1);
    else softGlow(ctx, x, ky, 34, AMB, 0.16 * s + 0.04);
    ring(ctx, x, ky, 13.5, on ? AMB : AMB_DIM, 0.9, 1.3);
    dot(ctx, x, ky, 9.5, on ? AMB_HOT : '#D9D2C0', 0.78 + 0.2 * s);
    dot(ctx, x, ky, 3.2, on ? '#8A5A28' : COL.ink, 0.55);
    if (fl > 0.02) ring(ctx, x, ky, 15 + 26 * (1 - fl), AMB_HOT, 0.55 * fl, 1.4);

    // bit value + channel code
    mono(ctx, on ? '1' : '0', x, 512, { size: 11, color: on ? AMB_HOT : COL.whiteDim, alpha: on ? 0.95 : 0.5, align: 'center', tracking: 1.5, weight: 500 });
    mono(ctx, 'T' + String(i + 1).padStart(2, '0'), x, 532, { size: 8.5, color: AMB, alpha: 0.55, align: 'center', tracking: 1.8 });
  }
  // quiet footer note
  mono(ctx, 'F → { 0 | 1 } → M', STAGE_CX, 580, { size: 9.5, color: COL.whiteDim, alpha: 0.46, align: 'center', tracking: 2.4 });
}

/* ================================================================ PHASE D
   93.63 – 95.52 : HALF-DISC  (From AM to PM)
   A 12-hour half-disc: night-blue on the left, day-amber on the right, the
   hand sweeps left → over the top → right; AM / PM light in turn.          */
function fmtClock(q) {
  const total = Math.round(clamp(q) * 720);
  const h = Math.floor(total / 60) % 12;
  const m = total % 60;
  const hh = h === 0 ? 12 : h;
  return `${String(hh).padStart(2, '0')}:${String(m).padStart(2, '0')} ${q < 0.999 ? 'AM' : 'PM'}`;
}

function drawHalfDisc(ctx, t, ev) {
  const cx = STAGE_CX, yb = 520, R = 216;
  const inA = smooth(clamp((t - ev.pAmPm) / 0.26));
  const q = easeInOutCubic(clamp((t - ev.tAM) / Math.max(0.3, ev.tPM - ev.tAM + 0.08)));
  const a = PI + PI * q;
  // AM fills on the "AM" word cue, then dims as the hand sweeps away; PM fills
  // as the hand lands on "PM". Before its cue, each pole is an outline only.
  const amSel = smooth(clamp((t - ev.tAM) / 0.16)) * (1 - smooth(clamp((q - 0.26) / 0.3)));
  const pmSel = smooth(clamp((t - (ev.tPM - 0.18)) / 0.22));
  const day = smooth(clamp((q - 0.34) / 0.36));

  // ambient
  softGlow(ctx, cx - R * 0.46, yb - 86, 230, COL.blue, 0.09 * (1 - q));
  softGlow(ctx, cx + R * 0.42, yb - 80, 250, AMB, 0.05 + 0.10 * q);
  softGlow(ctx, cx, yb, 320, AMB, 0.04 + 0.05 * q);

  // sweep sector
  if (q > 0.004) {
    ctx.save();
    const g = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
    g.addColorStop(0, rgba(COL.blue, 0.085)); g.addColorStop(0.5, rgba(COL.blueHot, 0.05)); g.addColorStop(0.72, rgba(AMB, 0.07)); g.addColorStop(1, rgba(AMB_HOT, 0.09));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(cx, yb); ctx.arc(cx, yb, R - 2, PI, a); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // base arcs / rings
  ring(ctx, cx, yb, R + 18, AMB_DIM, 0.55, 1, PI, TAU, [3, 8]);
  ring(ctx, cx, yb, R, COL.whiteDim, 0.22, 1.2, PI, TAU);
  ring(ctx, cx, yb, R, COL.blue, 0.5, 3.2, PI, 1.5 * PI);
  ring(ctx, cx, yb, R, AMB, 0.5, 3.2, 1.5 * PI, TAU);
  // lit portions
  const nightEnd = Math.min(a, 1.5 * PI);
  if (nightEnd > PI + 0.002) { ring(ctx, cx, yb, R, COL.blueHot, 0.95, 4.4, PI, nightEnd); }
  if (a > 1.5 * PI + 0.002) { ring(ctx, cx, yb, R, AMB_HOT, 0.96, 4.4, 1.5 * PI, a); }

  // hour ticks + labels
  for (let i = 0; i <= 12; i++) {
    const ang = PI + PI * i / 12;
    const big = i % 3 === 0;
    const r1 = R - 2, r2 = R - (big ? 18 : 9);
    const lit = ang <= a + 0.001;
    const col = i < 6 ? (lit ? COL.blueHot : COL.blue) : (lit ? AMB_HOT : AMB);
    line(ctx, cx + Math.cos(ang) * r1, yb + Math.sin(ang) * r1, cx + Math.cos(ang) * r2, yb + Math.sin(ang) * r2, col, lit ? 0.92 : 0.45, big ? 1.8 : 1.1);
    if (i === 0 || i === 3 || i === 6 || i === 9 || i === 12) {
      const lab = i === 0 ? '12AM' : i === 3 ? '3' : i === 6 ? '6AM' : i === 9 ? '9' : '12PM';
      const lx = cx + Math.cos(ang) * (R + 34), ly = yb + Math.sin(ang) * (R + 34) + 3.5;
      const align = i === 0 ? 'right' : i === 12 ? 'left' : 'center';
      mono(ctx, lab, i === 0 ? cx - R - 22 : i === 12 ? cx + R + 22 : lx, ly, { size: 10.5, color: lit ? (i < 6 ? COL.blueHot : AMB_HOT) : COL.whiteDim, alpha: lit ? 0.9 : 0.55, align, tracking: 1.7, weight: 500 });
    }
  }
  // horizon + base ticks
  line(ctx, cx - R - 52, yb, cx + R + 52, yb, COL.whiteDim, 0.26, 1);
  for (let i = 0; i <= 24; i++) {
    const x = cx - R - 24 + i * (2 * R + 48) / 24;
    const big = i % 4 === 0;
    line(ctx, x, yb, x, yb + (big ? 7 : 4), COL.whiteDim, big ? 0.36 : 0.2, 1);
  }
  // center axis (6 AM plumb)
  line(ctx, cx, yb, cx, yb - R + 12, COL.whiteDim, 0.16, 1, [3, 7]);

  // moon (left, night) and sun (right, day)
  {
    const mx = cx - 112, my = yb - 104, mr = 15;
    const ma = 0.82 * (1 - 0.45 * day);
    softGlow(ctx, mx, my, 56, COL.blue, 0.14 * (1 - 0.4 * day));
    ctx.save(); ctx.fillStyle = rgba(COL.blueHot, ma);
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.arc(mx + 8.5, my - 5, mr * 0.86, 0, TAU); ctx.fill('evenodd'); ctx.restore();
    const sx = cx + 112, sy = yb - 108, sa = 0.28 + 0.68 * day;
    softGlow(ctx, sx, sy, 62, AMB, 0.24 * day + 0.04);
    ctx.save(); ctx.fillStyle = rgba(AMB_HOT, sa); ctx.beginPath(); ctx.arc(sx, sy, 11, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgba(AMB_HOT, sa * 0.9); ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (let k = 0; k < 12; k++) { const an = k / 12 * TAU + t * 0.12; const r1 = 16, r2 = k % 2 ? 22 : 25; ctx.beginPath(); ctx.moveTo(sx + Math.cos(an) * r1, sy + Math.sin(an) * r1); ctx.lineTo(sx + Math.cos(an) * r2, sy + Math.sin(an) * r2); ctx.stroke(); }
    ctx.restore();
  }

  // sweep hand
  const tx = cx + Math.cos(a) * (R - 22), ty = yb + Math.sin(a) * (R - 22);
  const px = cx + Math.cos(a) * R, py = yb + Math.sin(a) * R;
  line(ctx, cx + Math.cos(a) * 20, yb + Math.sin(a) * 20, tx, ty, AMB_HOT, 0.95, 2.4, null, 'round');
  softGlow(ctx, px, py, 58, q < 0.5 ? COL.blueHot : AMB_HOT, 0.28);
  dot(ctx, px, py, 6.2, COL.white, 1);
  ring(ctx, px, py, 12, q < 0.5 ? COL.blueHot : AMB_HOT, 0.8, 1.6);
  dot(ctx, cx, yb, 4.6, AMB_HOT, 0.95); ring(ctx, cx, yb, 11, AMB, 0.6, 1.2);

  // AM / PM big poles (outline = idle, filled = selected)
  for (const [str, x, sel] of [['AM', 1155, amSel], ['PM', 1535, pmSel]]) {
    const a0 = inA;
    if (sel > 0.01) softGlow(ctx, x, 574, 130, AMB, 0.13 * sel);
    ctx.save();
    setFont(ctx, { family: FONT.display, size: 86, weight: 500, style: 'normal' }); setTracking(ctx, 4);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = rgba(COL.whiteDim, 0.46 * a0); ctx.lineWidth = 1.3; ctx.strokeText(str, x, 608);
    ctx.fillStyle = rgba(COL.white, 0.97 * sel); ctx.fillText(str, x, 608);
    ctx.restore();
  }
  // selected pole underline
  line(ctx, 1155 - 44, 620, 1155 - 44 + 88 * amSel, 620, AMB_HOT, 0.85 * amSel, 1.8);
  line(ctx, 1535 - 44, 620, 1535 - 44 + 88 * pmSel, 620, AMB_HOT, 0.85 * pmSel, 1.8);

  // 12-hour progress bar
  const bx0 = 1129, bx1 = 1561, by = 634;
  line(ctx, bx0, by, bx1, by, COL.whiteDim, 0.22, 1);
  for (let i = 0; i <= 12; i++) { const x = lerp(bx0, bx1, i / 12); line(ctx, x, by - 3, x, by + 3, COL.whiteDim, i % 3 === 0 ? 0.42 : 0.24, 1); }
  const gx = lerp(bx0, bx1, q);
  const bg = ctx.createLinearGradient(bx0, 0, bx1, 0); bg.addColorStop(0, COL.blueHot); bg.addColorStop(0.55, COL.white); bg.addColorStop(1, AMB_HOT);
  ctx.save(); ctx.strokeStyle = bg; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx0, by); ctx.lineTo(Math.max(bx0 + 0.5, gx), by); ctx.stroke(); ctx.restore();
  dot(ctx, gx, by, 4.6, COL.white, 0.98); ring(ctx, gx, by, 9, AMB_HOT, 0.6, 1.2);
}

/* ============================================================ PHASES E+F
   95.52 – 99.29 : ROLE DIAL  (Oh my switch role / To S to M)
   An eight-detent selector. During "Oh my switch role" the pointer scans one
   full revolution; on S / M it lands on S (SUBROUTINE), then throws to M
   (MASTER) over the top. The pair bus swaps ends during the same throw.      */
function drawRole(ctx, t, ev) {
  const cx = STAGE_CX, cy = 402, R = 146;
  const inA = smooth(clamp((t - ev.pRole) / 0.24));
  const spinEnd = ev.tS - 0.08;
  let a;
  if (t < ev.tS) {
    const u = easeInOutCubic(clamp((t - ev.pRole) / Math.max(0.2, spinEnd - ev.pRole)));
    a = PI + TAU * (1 - u);
  } else {
    const u = easeInOutCubic(clamp((t - ev.tS) / Math.max(0.2, ev.tM2 - ev.tS)));
    a = PI + PI * u;
  }
  const aMod = ((a % TAU) + TAU) % TAU;
  const idx = ((Math.round(aMod / (TAU / 8)) % 8) + 8) % 8;
  const names = ['M', 'R1', 'R2', 'R3', 'S', 'R5', 'R6', 'R7'];
  const cur = names[idx];
  const scanning = t < ev.tS;
  const sSel = smooth(clamp((t - ev.tS) / 0.16)) * (1 - smooth(clamp((t - ev.tS - 0.2) / 0.3)));
  const mSel = smooth(clamp((t - (ev.tM2 - 0.14)) / 0.24));
  const arrive = t >= ev.tM2 ? Math.exp(-(t - ev.tM2) / 0.18) : 0;

  softGlow(ctx, cx, cy, 300, AMB, 0.09 + 0.06 * (sSel + mSel) + 0.08 * arrive);
  // outer dial
  ring(ctx, cx, cy, R, AMB, 0.84, 2.2);
  ring(ctx, cx, cy, R + 14, AMB_DIM, 0.55, 1, 0, TAU, [3, 9]);
  for (let i = 0; i < 48; i++) {
    const an = i / 48 * TAU;
    const big = i % 6 === 0;
    line(ctx, cx + Math.cos(an) * (R + 14), cy + Math.sin(an) * (R + 14), cx + Math.cos(an) * (R + (big ? 28 : 21)), cy + Math.sin(an) * (R + (big ? 28 : 21)), big ? AMB : AMB_DIM, big ? 0.8 : 0.5, big ? 1.5 : 1);
  }
  // eight detents
  for (let i = 0; i < 8; i++) {
    const an = i * TAU / 8;
    const isSM = i === 0 || i === 4;
    const px = cx + Math.cos(an) * (R - 10), py = cy + Math.sin(an) * (R - 10);
    ring(ctx, px, py, isSM ? 6.5 : 4.4, isSM ? AMB_HOT : AMB, isSM ? 0.95 : 0.65, 1.5);
    dot(ctx, px, py, isSM ? 2.4 : 1.6, isSM ? AMB_HOT : AMB, 0.95);
  }
  // sweep trail behind the pointer
  ring(ctx, cx, cy, R + 4, AMB_HOT, 0.55, 2.4, a - 1.05, a);
  // pointer from hub to rim
  const pbx = cx + Math.cos(a) * 60, pby = cy + Math.sin(a) * 60;
  const ptx = cx + Math.cos(a) * (R - 22), pty = cy + Math.sin(a) * (R - 22);
  line(ctx, pbx, pby, ptx, pty, AMB_HOT, 0.96, 2.6, null, 'round');
  ctx.save(); ctx.translate(cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12)); ctx.rotate(a);
  ctx.fillStyle = rgba(AMB_HOT, 0.98); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-13, 6.4); ctx.lineTo(-13, -6.4); ctx.closePath(); ctx.fill(); ctx.restore();
  softGlow(ctx, cx + Math.cos(a) * (R - 12), cy + Math.sin(a) * (R - 12), 40, AMB_HOT, 0.22);
  // hub
  ctx.save(); ctx.fillStyle = rgba(COL.ink, 0.86); ctx.beginPath(); ctx.arc(cx, cy, 50, 0, TAU); ctx.fill(); ctx.restore();
  ring(ctx, cx, cy, 50, AMB, 0.8, 1.8);
  ring(ctx, cx, cy, 42, AMB_DIM, 0.6, 1);
  mono(ctx, 'ROLE', cx, cy - 12, { size: 9.5, color: AMB, alpha: 0.8, align: 'center', tracking: 2.6 });
  glyph(ctx, cur, cx, cy + 26, cur.length > 1 ? 34 : 44, { alpha: 0.96, color: AMB_HOT, filled: true });

  // big S / M poles
  for (const [ch, x, sel, sub] of [['S', 1064, sSel, 'SUBROUTINE'], ['M', 1626, mSel, 'MASTER']]) {
    const gy = 478, size = 196;
    softGlow(ctx, x, gy - 64, 140, AMB, 0.14 * sel);
    glyph(ctx, ch, x, gy, size, { alpha: 0.42 * inA, color: COL.whiteDim, outlined: true, filled: false, lineWidth: 1.5 });
    if (sel > 0.01) glyph(ctx, ch, x, gy, size, { alpha: 0.97 * sel, color: COL.white, filled: true });
    mono(ctx, sub, x, 520, { size: 10, color: sel > 0.4 ? AMB_HOT : COL.whiteDim, alpha: 0.62 + 0.34 * sel, align: 'center', tracking: 2.6, weight: 500 });
    line(ctx, x - 46, 532, x + 46, 532, sel > 0.4 ? AMB_HOT : AMB_DIM, 0.5 + 0.4 * sel, 1);
  }
  // connectors from poles into the dial
  line(ctx, 1128, cy, cx - R - 18, cy, AMB_DIM, 0.6, 1, [2, 6]);
  line(ctx, cx + R + 18, cy, 1562, cy, AMB_DIM, 0.6, 1, [2, 6]);
  dot(ctx, 1128, cy, 2.6, sSel > 0.3 ? AMB_HOT : AMB_DIM, 0.9);
  dot(ctx, 1562, cy, 2.6, mSel > 0.3 ? AMB_HOT : AMB_DIM, 0.9);

  // small dynamic tag above the dial
  const tag = scanning ? 'SCANNING  ·  08 DETENTS'
    : (t < ev.tS + 0.2 ? 'DETENT  S  /  SUBROUTINE'
      : (t < ev.tM2 - 0.06 ? 'THROW  S → M' : 'DETENT  M  /  MASTER'));
  mono(ctx, tag, cx, cy - R - 44, { size: 9.5, color: AMB, alpha: 0.72, align: 'center', tracking: 2.6 });
}

/* ================================================================ PHASE G
   99.29 – 101.14 : ENTRY  (So we can enter)
   A counter-spinning tunnel: nine rotated ellipses expand out of the core,
   spokes follow, depth and induction climb.                                */
function drawEntry(ctx, t, ev) {
  const cx = STAGE_CX, cy = 402;
  const u = clamp((t - ev.pEnter) / Math.max(0.2, ev.pTrance - ev.pEnter));
  const dt = t - ev.pEnter;
  const ph = dt * (0.42 + 0.24 * u) + dt * dt * 0.07;
  softGlow(ctx, cx, cy, 70 + 250 * u, AMB, 0.07 + 0.12 * u);
  softGlow(ctx, cx, cy, 40 + 90 * u, COL.white, 0.08 + 0.10 * u);

  // radial spokes
  for (let i = 0; i < 12; i++) {
    const an = i / 12 * TAU + t * 0.24;
    const r0 = 44, r1 = 74 + (196 + 34 * Math.sin(i * 1.7)) * (0.4 + 0.6 * u);
    line(ctx, cx + Math.cos(an) * r0, cy + Math.sin(an) * r0, cx + Math.cos(an) * r1, cy + Math.sin(an) * r1, AMB, 0.24, 1);
  }
  // tunnel rings
  const N = 9;
  for (let k = 0; k < N; k++) {
    let s = ((ph + k / N) % 1 + 1) % 1;
    const rx = 34 + 270 * Math.pow(s, 1.22);
    const ry = rx * (0.50 + 0.17 * Math.sin(k * 1.9 + 0.7));
    const th = k * 0.48 + t * (k % 2 ? -0.44 : 0.44) + 0.15;
    const al = Math.pow(Math.sin(PI * clamp(s)), 1.05);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(th);
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
    ctx.strokeStyle = rgba(k % 3 === 0 ? COL.white : k % 3 === 1 ? AMB_HOT : AMB, 0.78 * al);
    ctx.lineWidth = k % 3 === 0 ? 1.6 : 2.4; ctx.stroke();
    ctx.restore();
    if (k % 3 === 1) {
      const aa = th + t * 0.9;
      const ex = Math.cos(aa) * rx, ey = Math.sin(aa) * ry;
      const wx = cx + ex * Math.cos(th) - ey * Math.sin(th), wy = cy + ex * Math.sin(th) + ey * Math.cos(th);
      if (al > 0.25) dot(ctx, wx, wy, 3.4, AMB_HOT, 0.8 * al);
    }
  }
  // core
  ring(ctx, cx, cy, 18 + 8 * u, AMB_HOT, 0.9, 2);
  ring(ctx, cx, cy, 36 + 12 * u, AMB, 0.32 + 0.1 * u, 1);
  ring(ctx, cx, cy, 58 + 14 * u, AMB_DIM, 0.5, 1, 0, TAU, [2, 6]);
  dot(ctx, cx, cy, 6 + 3.4 * u, COL.white, 0.96);

  // threshold hairlines
  line(ctx, cx - 250, cy + 214, cx - 90, cy + 214, AMB_DIM, 0.5, 1);
  line(ctx, cx + 90, cy + 214, cx + 250, cy + 214, AMB_DIM, 0.5, 1);
  mono(ctx, 'DEPTH  ' + Math.round(u * 100) + '%', cx, cy + 232, { size: 9.5, color: AMB, alpha: 0.72, align: 'center', tracking: 2.6 });
}

/* ================================================================ PHASE H
   101.14 – 103.47 : TRANCE  (The trance, the trance)
   Amber mandala: nested counter-rotating ellipses, a three-arm spiral, beads
   and an eye. A gentle 130-BPM breath (2.17 Hz, ~1.6% scale) — no strobe.    */
function drawTrance(ctx, t, ev) {
  const cx = STAGE_CX, cy = 402;
  const beat = Math.cos((t - BEAT_OFFSET) * TAU / BEAT_PERIOD);       // -1..1 at 2.17 Hz
  const breath = 0.5 + 0.5 * beat;
  const sc = 1 + 0.016 * (breath - 0.5) * 2;
  const hit = Math.exp(-Math.max(0, t - ev.pTrance) / 0.3);

  softGlow(ctx, cx, cy, 450, AMB, 0.085 + 0.035 * breath + 0.09 * hit);
  softGlow(ctx, cx, cy, 190, AMB_HOT, 0.10 + 0.045 * breath + 0.10 * hit);

  ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);

  // outer dial
  ring(ctx, 0, 0, 236, AMB, 0.52, 1.6);
  ring(ctx, 0, 0, 250, AMB_DIM, 0.58, 1, 0, TAU, [3, 9]);
  for (let i = 0; i < 72; i++) {
    const an = i / 72 * TAU + t * 0.1;
    const big = i % 6 === 0;
    line(ctx, Math.cos(an) * 236, Math.sin(an) * 236, Math.cos(an) * (236 + (big ? 15 : 7)), Math.sin(an) * (236 + (big ? 15 : 7)), big ? AMB : AMB_DIM, big ? 0.78 : 0.48, big ? 1.6 : 1);
    if (i % 6 === 0) dot(ctx, Math.cos(an) * 262, Math.sin(an) * 262, 1.8, AMB_HOT, 0.5);
  }
  // three-arm spiral
  for (let j = 0; j < 3; j++) {
    const pts = [];
    for (let k = 0; k <= 72; k++) {
      const u = k / 72;
      const an = j * TAU / 3 + u * TAU * 1.55 - t * 0.44 + 0.4;
      const r = 18 + u * 212;
      pts.push([Math.cos(an) * r, Math.sin(an) * r * (0.86 + 0.14 * u)]);
    }
    polyline(ctx, pts, j === 0 ? AMB_HOT : AMB, j === 0 ? 0.78 : 0.46, j === 0 ? 2.2 : 1.5);
  }
  // nested counter-rotating ellipses
  const E = [
    { rx: 220, ry: 78, th: 0.30 + t * 0.26, c: AMB_HOT, a: 0.78, w: 2.0 },
    { rx: 200, ry: 116, th: -0.62 - t * 0.21, c: AMB, a: 0.62, w: 1.6 },
    { rx: 190, ry: 86, th: 1.57 - t * 0.28, c: AMB, a: 0.56, w: 1.5 },
    { rx: 172, ry: 62, th: 0.95 + t * 0.36, c: AMB, a: 0.62, w: 1.6 },
    { rx: 150, ry: 150, th: 0, c: AMB_HOT, a: 0.40, w: 1.2 },
    { rx: 126, ry: 52, th: 0.10 - t * 0.48, c: AMB, a: 0.56, w: 1.4 },
    { rx: 104, ry: 104, th: 0, c: COL.white, a: 0.32, w: 1.0 },
    { rx: 76, ry: 34, th: 0.52 + t * 0.62, c: AMB_HOT, a: 0.72, w: 1.6 },
  ];
  for (const e of E) {
    ctx.save(); ctx.rotate(e.th);
    ctx.beginPath(); ctx.ellipse(0, 0, e.rx, e.ry, 0, 0, TAU);
    ctx.strokeStyle = rgba(e.c, e.a); ctx.lineWidth = e.w; ctx.stroke();
    ctx.restore();
  }
  // bright rotating arcs on two rings
  ring(ctx, 0, 0, 208, AMB_HOT, 0.72, 2.6, t * 0.55, t * 0.55 + 0.72);
  ring(ctx, 0, 0, 208, AMB_HOT, 0.55, 2.6, t * 0.55 + PI, t * 0.55 + PI + 0.5);
  ring(ctx, 0, 0, 136, COL.white, 0.5, 1.8, -t * 0.7, -t * 0.7 + 0.55);
  ring(ctx, 0, 0, 136, AMB, 0.55, 1.8, -t * 0.7 + PI, -t * 0.7 + PI + 0.9);

  // beads riding the ellipses
  for (const k of [0, 2, 5]) {
    const e = E[k];
    const phi = t * 1.05 + k * 1.3;
    const ex = Math.cos(phi) * e.rx, ey = Math.sin(phi) * e.ry;
    const wx = ex * Math.cos(e.th) - ey * Math.sin(e.th), wy = ex * Math.sin(e.th) + ey * Math.cos(e.th);
    softGlow(ctx, wx, wy, 26, AMB_HOT, 0.3);
    dot(ctx, wx, wy, 4.6, COL.white, 0.96);
    ring(ctx, wx, wy, 10, AMB_HOT, 0.6, 1.2);
  }

  // eye / core
  softGlow(ctx, 0, 0, 86, COL.white, 0.16 + 0.06 * breath);
  ring(ctx, 0, 0, 46 + 5 * breath, AMB, 0.6, 1.2);
  ring(ctx, 0, 0, 30, AMB_HOT, 0.86, 1.8);
  ring(ctx, 0, 0, 13, COL.white, 0.8, 1.4);
  dot(ctx, 0, 0, 8 + 1.4 * breath, COL.white, 0.98);
  cross(ctx, 0, 0, 60 + 8 * breath, AMB, 0.34, 1);
  for (let i = 0; i < 4; i++) {
    const an = i * PI / 2 + t * 0.22;
    dot(ctx, Math.cos(an) * (58 + 6 * breath), Math.sin(an) * (58 + 6 * breath), 2.6, AMB_HOT, 0.8);
  }
  ctx.restore();

}

/* ============================================================ readouts */
function readouts(t, ev) {
  if (t < ev.pFM) {
    const done = t >= ev.tSwitch + 0.5;
    return {
      left: [{ k: 'GENDER BIT', v: '0 → 1' }, { k: 'SWAP', v: done ? '01  DONE' : '00  THROW' }],
      right: [{ k: 'THROW', v: '00 / 03' }],
    };
  }
  if (t < ev.pWhatever) {
    const p = easeInOutCubic(clamp((t - ev.tF) / Math.max(0.2, ev.tM - ev.tF)));
    return {
      left: [{ k: 'POLARITY', v: p < 0.02 ? 'F → M' : p < 0.98 ? 'F → M' : 'M  HELD' }, { k: 'VALUE', v: p < 0.05 ? '0' : p > 0.95 ? '1' : `${(p * 100).toFixed(0)}%` }],
      right: [{ k: 'THROW', v: '01 / 03' }],
    };
  }
  if (t < ev.pAmPm) {
    return {
      left: [{ k: 'MAPPING', v: 'ARBITRARY' }, { k: 'CHANNELS', v: '09 / 09' }],
      right: [{ k: 'ROUTE', v: 'UNSPECIFIED' }],
    };
  }
  if (t < ev.pRole) {
    const q = easeInOutCubic(clamp((t - ev.tAM) / Math.max(0.3, ev.tPM - ev.tAM + 0.08)));
    return {
      left: [{ k: 'LOCAL TIME', v: fmtClock(q) }, { k: 'DAYLIGHT', v: String(Math.round(q * 100)).padStart(2, '0') + '%' }],
      right: [{ k: 'THROW', v: '02 / 03' }],
    };
  }
  if (t < ev.pEnter) {
    const scanning = t < ev.tS;
    const atS = t >= ev.tS && t < ev.tM2 - 0.05;
    const role = scanning ? 'SCANNING' : atS ? 'S' : 'M';
    const assign = scanning ? '—' : atS ? 'SUBROUTINE' : 'MASTER';
    return {
      left: [{ k: 'ROLE', v: role }, { k: 'ASSIGN', v: assign }],
      right: [{ k: 'THROW', v: scanning ? '03 / 03 · SCAN' : '03 / 03' }],
    };
  }
  if (t < ev.pTrance) {
    const u = clamp((t - ev.pEnter) / Math.max(0.2, ev.pTrance - ev.pEnter));
    return {
      left: [{ k: 'ENTRY', v: 'DEPTH ' + String(Math.round(u * 100)).padStart(2, '0') + '%' }, { k: 'INDUCTION', v: (0.6 + 1.57 * u).toFixed(2) + ' Hz' }],
      right: [{ k: 'SPIN', v: 'CW / CCW' }],
    };
  }
  const deg = ((t - ev.pTrance) * 46) % 360;
  return {
    left: [{ k: 'TRANCE', v: 'DEPTH 100%' }, { k: 'PHASE ANGLE', v: deg.toFixed(1) + '°' }, { k: 'BREATH', v: (1 / BEAT_PERIOD).toFixed(2) + ' Hz' }],
    right: [{ k: 'THROW', v: '03 / 03 · HOLD' }],
  };
}

/* ============================================================ overline map */
function overlineFor(t, ev) {
  const list = [
    [T0, ev.pFM, 'F.01', 'REVERSAL DRUM / GENDER BIT', 'DPDT · 1-BIT THROW', AMB],
    [ev.pFM, ev.pWhatever, 'F.02', 'POLARITY / F ↔ M', 'THROW 01 · SINGLE-POLE', AMB],
    [ev.pWhatever, ev.pAmPm, 'F.03', 'MAPPING / ARBITRARY', 'NINE-CHANNEL TOGGLE BANK', AMB],
    [ev.pAmPm, ev.pRole, 'F.04', 'CYCLE / AM ↔ PM', 'HALF-DISC · 12-HOUR SWEEP', AMB],
    [ev.pRole, ev.pSM, 'F.05', 'ROLE / SELECTOR', 'EIGHT-DETENT DIAL', AMB],
    [ev.pSM, ev.pEnter, 'F.06', 'ROLE / S → M', 'SUBROUTINE → MASTER', AMB],
    [ev.pEnter, ev.pTrance, 'F.07', 'ENTRY / COUNTERSPIN', 'INDUCTION · DEPTH RISING', AMB],
    [ev.pTrance, T1 + 9, 'F.08', 'TRANCE / PHASE', 'STROBE OFF · BREATH 2.17 Hz', AMB_HOT],
  ];
  for (const [a, b, code, label, right, col] of list) {
    if (t >= a - 0.04 && t < b) {
      const al = smooth(clamp((t - a + 0.02) / 0.2)) * (b > T1 ? 1 : 1 - smooth(clamp((t - (b - 0.14)) / 0.16)));
      return { code, label, right, col, alpha: al };
    }
  }
  return null;
}

/* ================================================================ public */
export function drawSwitch(ctx, t) {
  const ev = {
    pFM: L[1].start, pWhatever: L[2].start, pAmPm: L[3].start,
    pRole: L[4].start, pSM: L[5].start, pEnter: L[6].start, pTrance: L[7].start,
    tSwitch: wt(L[0], 0),
    tF: wt(L[1], 1), tM: wt(L[1], 3),
    tAM: wt(L[3], 1), tPM: wt(L[3], 3),
    tS: wt(L[5], 1), tM2: wt(L[5], 3),
  };
  const warm = 0.22 + 0.28 * smooth(clamp((t - ev.pAmPm) / Math.max(0.2, ev.pEnter - ev.pAmPm)))
    + 0.5 * smooth(clamp((t - ev.pEnter) / Math.max(0.2, ev.pTrance - ev.pEnter)));
  base(ctx, t, { grid: 0.44, warm });
  const inA = smooth(clamp((t - T0) / 0.22));

  // phases — a short optical crossfade (~0.28 s) straddles each reconfiguration
  const X = (a, b) => smooth(clamp((t - (a - 0.10)) / 0.26)) * (1 - smooth(clamp((t - (b - 0.14)) / 0.28)));
  const fA = smooth(clamp((t - T0) / 0.22)) * (1 - smooth(clamp((t - (ev.pFM - 0.14)) / 0.26)));
  const fB = X(ev.pFM, ev.pWhatever);
  const fC = X(ev.pWhatever, ev.pAmPm);
  const fD = X(ev.pAmPm, ev.pRole);
  const fE = X(ev.pRole, ev.pEnter);
  const fG = X(ev.pEnter, ev.pTrance);
  const fH = smooth(clamp((t - (ev.pTrance - 0.12)) / 0.32));

  const phase = (fa, fn) => { if (fa > 0.002) { ctx.save(); ctx.globalAlpha = inA * fa; fn(); ctx.restore(); } };
  phase(fA, () => drawDrum(ctx, t, ev));
  phase(fB, () => drawPolarity(ctx, t, ev));
  phase(fC, () => drawWhatever(ctx, t, ev));
  phase(fD, () => drawHalfDisc(ctx, t, ev));
  phase(fE, () => drawRole(ctx, t, ev));
  phase(fG, () => drawEntry(ctx, t, ev));
  phase(fH, () => drawTrance(ctx, t, ev));

  // persistent pair bus
  const pG = easeInOutCubic(clamp((t - ev.tSwitch) / 0.5));
  const pR = easeInOutCubic(clamp((t - ev.tS) / Math.max(0.2, ev.tM2 - ev.tS)));
  drawPairRail(ctx, t, pG, pR, inA * 0.96);

  // readout strip
  const ro = readouts(t, ev);
  strip(ctx, ro.left, ro.right, inA * 0.96);

  // overline
  const ov = overlineFor(t, ev);
  if (ov) overline(ctx, ov.code, ov.label, ov.alpha, ov.col, ov.right);

  // ---------------------------------------------------------------- lyrics
  // Group 1: Switch my gender / To F to M
  // Group 2: And then do whatever / From AM to PM
  // Group 3: Oh my switch role / To S to M
  // Group 4: So we can enter / The trance, the trance  (held to the cut)
  const g1out = ev.pWhatever - 0.20, g2out = ev.pRole - 0.20, g3out = ev.pEnter - 0.20;
  const lyr = { x: 148, size: 82, maxW: 690, outDur: 0.16, hi: AMB_HOT, keywordColor: AMB_HOT, rest: COL.white, rise: 14 };
  drawLyric(ctx, t, L[0], { ...lyr, y: 326, out: g1out });
  drawLyric(ctx, t, L[1], { ...lyr, y: 404, out: g1out });
  drawLyric(ctx, t, L[2], { ...lyr, y: 326, out: g2out });
  drawLyric(ctx, t, L[3], { ...lyr, y: 404, out: g2out });
  drawLyric(ctx, t, L[4], { ...lyr, y: 326, out: g3out });
  drawLyric(ctx, t, L[5], { ...lyr, y: 404, out: g3out });
  drawLyric(ctx, t, L[6], { ...lyr, y: 326 });
  drawLyric(ctx, t, L[7], { ...lyr, y: 404 });

  // ---------------------------------------------------------- keyword band
  bandKeyword(ctx, t, {
    str: 'F / M', start: CUE.fToM, out: CUE.amPm - 0.28,
    maxSize: 232, maxW: 1640, label: 'OUTPUT', index: 'THROW 01 · POLARITY',
    color: COL.white, accent: AMB, labelColor: AMB, indexColor: COL.whiteDim, x: 148, y: 956, tracking: 6,
  });
  bandKeyword(ctx, t, {
    str: 'AM / PM', start: CUE.amPm, out: CUE.role - 0.28,
    maxSize: 232, maxW: 1640, label: 'OUTPUT', index: 'THROW 02 · CYCLE',
    color: COL.white, accent: AMB, labelColor: AMB, indexColor: COL.whiteDim, x: 148, y: 956, tracking: 6,
  });
  bandKeyword(ctx, t, {
    str: 'S / M', start: CUE.role, out: CUE.trance - 0.30,
    maxSize: 232, maxW: 1640, label: 'OUTPUT', index: 'THROW 03 · ROLE',
    color: COL.white, accent: AMB, labelColor: AMB, indexColor: COL.whiteDim, x: 148, y: 956, tracking: 6,
  });
  bandKeyword(ctx, t, {
    str: 'TRANCE', start: CUE.trance,
    maxSize: 232, maxW: 1640, label: 'OUTPUT', index: 'STATE 10 / 19 · HOLD',
    color: AMB_HOT, accent: AMB_HOT, labelColor: AMB_HOT, indexColor: COL.whiteDim, x: 148, y: 956, tracking: 7,
  });
}

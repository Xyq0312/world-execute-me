// Persistent instrument frame for the complete run (0 鈥?213.400 s).
// Same visual language as the first-60 frame, extended to the full timeline:
// absolute timecode, 6357-frame counter, 212-second ruler and act boundary marks.
import { W, H, COL, rgba, clamp, line, dot, mono, measureText, FONT } from '../lib.js';
import { sectionAt, pulseAt, SECTIONS } from '../after/cues.js';
import { CUE as OLD_CUE } from '../timeline.js';

export const FULL_DURATION = 213.4;
export const FULL_FRAMES = 6402;

// v2 first-act naming (the 3D rebuild re-choreographs 0–60 s into five movements).
export const V2_ACTS = [
  { start: 0, end: 15.09, id: '00', name: 'BOOT / OBJECT CREATION' },
  { start: 15.09, end: 29.86, id: '01', name: 'SIMULATION / WORLD ONLINE' },
  { start: 29.86, end: 44.37, id: '02', name: 'GEOMETRY / MEASURE' },
  { start: 44.37, end: 51.58, id: '03', name: 'CURRENT / VERTIGO' },
  { start: 51.58, end: 60.0, id: '04', name: 'UNION / TWO BODIES' },
];
function v2SectionAt(t) {
  if (t < 60) {
    for (const a of V2_ACTS) if (t >= a.start && t < a.end) return { ...a, color: COL.green };
    return { ...V2_ACTS[0], color: COL.green };
  }
  return sectionAt(t);
}

function fmtTime(t) {
  const total = Math.max(0, Math.min(FULL_DURATION, t));
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const ms = Math.floor((total * 1000) % 1000);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function drawChromeFull(ctx, t, opts = {}) {
  const after = t >= 60;
  ctx.save();
  // top / bottom grounding gradients
  let g = ctx.createLinearGradient(0, 0, 0, 118);
  g.addColorStop(0, 'rgba(3,7,5,0.95)'); g.addColorStop(0.55, 'rgba(3,7,5,0.80)'); g.addColorStop(0.82, 'rgba(3,7,5,0.42)'); g.addColorStop(1, 'rgba(3,7,5,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 118);
  g = ctx.createLinearGradient(0, H - 126, 0, H);
  g.addColorStop(0, 'rgba(3,7,5,0)'); g.addColorStop(0.45, 'rgba(3,7,5,0.62)'); g.addColorStop(1, 'rgba(2,5,4,0.94)');
  ctx.fillStyle = g; ctx.fillRect(0, H - 126, W, 126);

  // corner crop marks
  const cm = 15, m = 38;
  for (const [x, y, dx, dy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) {
    line(ctx, x, y, x + dx * cm, y, COL.whiteDim, 0.24, 1);
    line(ctx, x, y, x, y + dy * cm, COL.whiteDim, 0.24, 1);
  }

  // identity, top-left
  const beat = clamp(pulseAt(t, 0.16, ['kick'], 0.9));
  dot(ctx, 99, 50, 3.2 + beat * 0.9, COL.green, 0.95);
  ctx.save();
  ctx.strokeStyle = rgba(COL.green, 0.35); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(99, 50, 7 + beat * 2.2, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  mono(ctx, 'world.execute(me);', 116, 55, { size: 16, color: COL.white, alpha: 0.86, weight: 500, tracking: 1.35 });
  const tw = measureText(ctx, 'world.execute(me);', { family: FONT.mono, size: 16, weight: 500, tracking: 1.35 }).width;
  mono(ctx, '/ PROCESS 011 / REV.02', 116 + tw + 14, 55, { size: 12, color: COL.greenMid, alpha: 0.68, tracking: 1.8 });
  mono(ctx, 'SELF-EXECUTION STUDY  //  VOLUMETRIC REBUILD  //  213.400 s', 116, 75, { size: 10.5, color: COL.greenMid, alpha: 0.58, tracking: 1.8 });

  // timecode, top-right
  const tc = fmtTime(t);
  const fr = Math.min(FULL_FRAMES - 1, Math.floor(t * 30 + 1e-6));
  mono(ctx, 'T+ ' + tc, 1828, 55, { size: 15, color: COL.white, alpha: 0.78, align: 'right', weight: 500, tracking: 1.4 });
  mono(ctx, `FRAME ${String(fr).padStart(4, '0')} / ${FULL_FRAMES}`, 1828, 75, { size: 10.5, color: COL.whiteDim, alpha: 0.44, align: 'right', tracking: 1.9 });

  // state, bottom-left
  const sec = v2SectionAt(t);
  const stCol = sec.color || COL.green;
  mono(ctx, `STATE ${sec.id}`, 92, 1016, { size: 11.5, color: stCol, alpha: 0.9, tracking: 2.2, weight: 500 });
  const sw = measureText(ctx, `STATE ${sec.id}`, { family: FONT.mono, size: 11.5, weight: 500, tracking: 2.2 }).width;
  line(ctx, 92 + sw + 12, 1008, 92 + sw + 26, 1008, stCol, 0.55, 1);
  mono(ctx, sec.name, 92 + sw + 38, 1016, { size: 11.5, color: COL.whiteDim, alpha: 0.78, tracking: 1.9 });

  // legend, bottom-right
  let lx = 1828;
  const legend = (label, color, shape) => {
    const twd = measureText(ctx, label, { family: FONT.mono, size: 11.5, weight: 500, tracking: 1.8 }).width;
    mono(ctx, label, lx, 1016, { size: 11.5, color: COL.whiteDim, alpha: 0.72, align: 'right', tracking: 1.8 });
    lx -= twd + 11;
    if (shape === 'square') {
      ctx.save(); ctx.strokeStyle = rgba(color, 0.9); ctx.lineWidth = 1.3; ctx.strokeRect(lx - 5, 1007, 9, 9); ctx.restore();
    } else {
      dot(ctx, lx - 0.5, 1011.5, 4, color, 0.95);
    }
    lx -= 28;
  };
  legend('YOU', COL.blue, 'square');
  legend('ME', COL.green, 'dot');

  // timeline ruler along bottom 鈥?full 212 s
  const x0 = 92, x1 = 1828, y = 1041;
  line(ctx, x0, y, x1, y, COL.whiteDim, 0.17, 1);
  const px = x0 + (x1 - x0) * clamp(t / FULL_DURATION);
  line(ctx, x0, y, px, y, COL.green, 0.62, 1.3);
  for (let s = 0; s <= 212; s += 2) {
    const x = x0 + (x1 - x0) * (s / FULL_DURATION);
    const major = s % 20 === 0, mid = s % 10 === 0;
    const len = major ? 9 : mid ? 6 : 3;
    line(ctx, x, y, x, y + len, major ? COL.white : COL.whiteDim, major ? 0.46 : mid ? 0.3 : 0.18, 1);
    if (major) {
      mono(ctx, String(s).padStart(2, '0'), x, y + 24, { size: 9.5, color: COL.whiteDim, alpha: 0.44, align: s === 0 ? 'left' : 'center', tracking: 1.3 });
    }
  }
  // act boundary ticks above the ruler; faint codes
  if (Array.isArray(SECTIONS)) {
    for (const sec2 of SECTIONS) {
      if (sec2.start <= 0.01) continue;
      const bx = x0 + (x1 - x0) * (sec2.start / FULL_DURATION);
      line(ctx, bx, y - 11, bx, y - 2, sec2.chromeColor || COL.greenDim, 0.7, 1.2);
    }
  }
  // v2 movement boundaries in the first 60 s
  for (const a of V2_ACTS) {
    if (a.start <= 0.01) continue;
    const bx = x0 + (x1 - x0) * (a.start / FULL_DURATION);
    line(ctx, bx, y - 11, bx, y - 2, COL.greenDim, 0.7, 1.2);
  }
  // current marker
  line(ctx, px, y - 7, px, y + 10, COL.greenHot, 0.95, 1.5);
  ctx.save(); ctx.fillStyle = rgba(COL.greenHot, 0.95);
  ctx.beginPath(); ctx.moveTo(px - 4, y - 12); ctx.lineTo(px + 4, y - 12); ctx.lineTo(px, y - 6); ctx.closePath(); ctx.fill(); ctx.restore();

  // terminal status, small, above the bottom-right legend (only in the final hold)
  if (t >= 207.25) {
    const a = clamp((t - 207.25) / 0.5);
    mono(ctx, 'THREAD 011  路  NO ACTIVE CALLS', 1828, 982, { size: 9.5, color: COL.whiteDim, alpha: 0.42 * a, align: 'right', tracking: 2.0 });
  }

  ctx.restore();
}

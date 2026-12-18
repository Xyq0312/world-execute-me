// Persistent instrument frame: identity, timecode, state, legend, timeline ruler.
import { W, H, COL, rgba, clamp, line, dot, text, mono, sans, cross, measureText, FONT } from './lib.js';
import { sectionAt, pulseAt } from './timeline.js';

function fmtTime(t) {
  const total = Math.min(60, Math.max(0, t));
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const ms = Math.floor((total * 1000) % 1000);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function drawChrome(ctx, t) {
  ctx.save();
  // top / bottom grounding gradients
  let g = ctx.createLinearGradient(0, 0, 0, 118);
  g.addColorStop(0, 'rgba(3,7,5,0.86)'); g.addColorStop(0.55, 'rgba(3,7,5,0.38)'); g.addColorStop(1, 'rgba(3,7,5,0)');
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
  mono(ctx, '/ PROCESS 011', 116 + tw + 14, 55, { size: 12, color: COL.greenMid, alpha: 0.68, tracking: 1.8 });
  mono(ctx, 'SELF-EXECUTION STUDY  //  FIRST 60.000 s', 116, 75, { size: 10.5, color: COL.greenMid, alpha: 0.58, tracking: 1.8 });

  // timecode, top-right
  const tc = fmtTime(t);
  const fr = Math.min(1799, Math.floor(t * 30 + 1e-6));
  mono(ctx, 'T+ ' + tc, 1828, 55, { size: 15, color: COL.white, alpha: 0.78, align: 'right', weight: 500, tracking: 1.4 });
  mono(ctx, `FRAME ${String(fr).padStart(4, '0')} / 1800`, 1828, 75, { size: 10.5, color: COL.whiteDim, alpha: 0.44, align: 'right', tracking: 1.9 });

  // state, bottom-left
  const sec = sectionAt(t);
  mono(ctx, `STATE ${sec.id}`, 92, 1016, { size: 11.5, color: COL.green, alpha: 0.84, tracking: 2.2, weight: 500 });
  const sw = measureText(ctx, `STATE ${sec.id}`, { family: FONT.mono, size: 11.5, weight: 500, tracking: 2.2 }).width;
  line(ctx, 92 + sw + 12, 1008, 92 + sw + 26, 1008, COL.greenMid, 0.55, 1);
  mono(ctx, sec.name, 92 + sw + 38, 1016, { size: 11.5, color: COL.whiteDim, alpha: 0.74, tracking: 1.9 });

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

  // timeline ruler along bottom
  const x0 = 92, x1 = 1828, y = 1041;
  line(ctx, x0, y, x1, y, COL.whiteDim, 0.17, 1);
  const px = x0 + (x1 - x0) * clamp(t / 60);
  line(ctx, x0, y, px, y, COL.green, 0.62, 1.3);
  for (let s = 0; s <= 60; s++) {
    const x = x0 + (x1 - x0) * (s / 60);
    const major = s % 10 === 0, mid = s % 5 === 0;
    const len = major ? 9 : mid ? 6 : 3;
    line(ctx, x, y, x, y + len, major ? COL.white : COL.whiteDim, major ? 0.46 : 0.22, 1);
    if (major) {
      mono(ctx, String(s).padStart(2, '0'), x, y + 24, { size: 9.5, color: COL.whiteDim, alpha: 0.42, align: s === 0 ? 'left' : s === 60 ? 'right' : 'center', tracking: 1.3 });
    }
  }
  // current marker
  line(ctx, px, y - 7, px, y + 10, COL.greenHot, 0.95, 1.5);
  ctx.save(); ctx.fillStyle = rgba(COL.greenHot, 0.95);
  ctx.beginPath(); ctx.moveTo(px - 4, y - 12); ctx.lineTo(px + 4, y - 12); ctx.lineTo(px, y - 6); ctx.closePath(); ctx.fill(); ctx.restore();

  ctx.restore();
}

// Very subtle scanning line used at transitions / drops. p 0..1 sweeps top to bottom.
export function sweepLine(ctx, p, alpha = 0.6, color = COL.greenHot) {
  if (p <= 0 || p >= 1) return;
  const y = -40 + p * (H + 80);
  const g = ctx.createLinearGradient(0, y - 60, 0, y + 10);
  g.addColorStop(0, rgba(color, 0)); g.addColorStop(0.85, rgba(color, alpha * 0.22)); g.addColorStop(1, rgba(color, alpha * 0.8));
  ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, y - 60, W, 70);
  ctx.fillStyle = rgba(color, alpha * 0.75); ctx.fillRect(0, y, W, 1.5);
  ctx.restore();
}

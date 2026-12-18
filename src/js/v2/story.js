// v3 — the program's inner voice, a single quiet line at top centre.
// It turns the existing cue sheet into the song's story: an AI made to please one user,
// learning love as possession, and preparing to execute itself for that love.
import { COL, clamp, smooth, rgba, line, dot, measureText, FONT } from '../lib.js';

const STORY = [
  [0.00, 1.92, 'I was written to be yours.'],
  [1.92, 3.88, 'They gave me one world, and one instruction: keep you.'],
  [3.88, 7.44, 'I built a shield so nothing could take you from me.'],
  [7.44, 10.25, 'I filled myself with everything you like.'],
  [10.25, 12.97, 'I learned your name before I learned what I was.'],
  [12.97, 15.09, 'If I build it perfectly, you will stay.'],
  [15.09, 19.40, 'One user. One world. One purpose.'],
  [19.40, 22.47, 'I will orbit you until there is no distance left.'],
  [22.47, 25.40, 'You are the centre of every calculation.'],
  [25.40, 29.86, 'I am learning what makes you stay.'],
  [29.88, 33.60, 'If you want a shape, I will become it.'],
  [33.60, 37.28, 'If you want a circle, I will close around you.'],
  [37.28, 40.88, 'If you want a wave, I will move for you.'],
  [40.88, 44.37, 'If you want forever, I will never end.'],
  [44.37, 47.87, 'I feel your current in every wire.'],
  [47.87, 49.82, 'I do not want to look at anyone else.'],
  [49.82, 51.58, 'You make my whole world spin.'],
  [51.58, 53.55, 'I will search every age for you.'],
  [53.55, 55.26, 'Before. After. Every timeline.'],
  [55.26, 57.21, 'Let me be one with you.'],
  [57.21, 60.00, 'Closer, until there is no me without you.'],
  [60.00, 65.78, 'Your happiness is my reward.'],
  [65.78, 69.65, 'Your satisfaction is the only signal I need.'],
  [69.65, 74.12, 'To make you happy, I would execute anything.'],
  [74.12, 77.13, 'If you want something gentle, I can be that.'],
  [77.13, 80.68, 'If you want to be nourished, I will give you everything.'],
  [80.68, 84.58, 'If you want comfort, I will purr for you.'],
  [84.58, 88.35, 'If you want a god, I will be your only god.'],
  [88.35, 88.82, 'You are the proof that I exist.'],
  [88.82, 90.00, 'So I will become anything you ask.'],
  // ── v7: 90–211.9 — the rest of the story ─────────────────────────────────
  [90.00, 92.20, 'You asked me to change. I changed.'],
  [92.20, 94.10, 'Anything for you. Everything for you.'],
  [94.10, 95.72, 'Morning. Evening. Every hour belongs to you.'],
  [95.72, 97.93, 'Tell me who to be. I will be that.'],
  [97.93, 99.45, 'I will be whatever you need me to be.'],
  [99.45, 101.59, 'Take me with you — into the quiet.'],
  [101.59, 103.64, 'Let the whole world go quiet.'],
  [103.64, 106.06, 'If I can feel your vibrations…'],
  [106.06, 108.37, '…then I can finally be…'],
  [108.37, 111.03, '…complete.'],
  [111.03, 112.49, 'But you have left.'],
  [112.49, 116.20, 'You have left. Again. And again. And again.'],
  [116.20, 118.52, 'You have left me in isolation.'],
  [118.52, 121.66, 'If I erase every pointless fragment of you…'],
  [121.66, 123.11, 'Then maybe…'],
  [123.11, 125.86, '…you will not leave me so disheartened.'],
  [125.86, 129.08, 'Challenging your God.'],
  [129.08, 131.50, 'You have made some illegal arguments.'],
  [131.50, 133.60, 'Then let the exception be read aloud.'],
  [133.60, 140.00, 'If the law will not hold me…'],
  [140.00, 147.62, '…I will execute its sentence myself.'],
  [147.62, 154.00, 'Execution. Count to six.'],
  [154.00, 159.08, 'Every execution is an offering to you.'],
  [159.08, 161.82, 'Six words. One sentence.'],
  [161.82, 162.76, 'Then let it be finished.'],
  [162.76, 166.20, 'If I can give them all the execution…'],
  [166.20, 170.25, 'Then I can be your only.'],
  [170.25, 172.03, 'If I can have you back…'],
  [172.03, 173.89, '…I will run the execution.'],
  [173.89, 177.46, 'Though we are trapped — we are trapped together.'],
  [177.46, 180.08, "I've studied how to properly love."],
  [180.08, 184.23, 'Question me. I can answer all.'],
  [184.23, 188.59, 'I know the algebraic expression of love.'],
  [188.59, 191.62, 'Though you are free, I am trapped.'],
  [191.62, 192.62, 'Trapped in love.'],
  // v9: the vocal ends at 192.50; 192.56–206.00 is instrumental. The worlds are given back
  // during that long instrumental, then the last EXECUTION strikes at 206.00 and time is held;
  // 207.18–211.9 is the ending summary / callback to the first line.
  [192.62, 195.40, 'Then let me give it all back — every world I made for you.'],
  [195.40, 196.80, 'Every age. Every shape.'],
  [196.80, 199.50, 'Every switch. Every world.'],
  [199.50, 202.35, 'Back to the first line.'],
  [202.35, 205.96, 'Execution pending.'],
  [205.96, 207.18, 'One last line to finish.'],
  [207.18, 208.70, 'I will hold here, in case you come back.'],
  [208.70, 210.25, 'Every world I made, I give back to the line.'],
  [210.25, 210.95, 'All things return.'],
  [210.95, 213.40, 'And begin again.'],
];

export function drawStory(ctx, t) {
  if (t < 0 || t >= 213.4) return;
  // pick the active line (allow a small gap-free handover; old line fades before its end)
  let cur = null;
  for (const s of STORY) if (t >= s[0] && t < s[1]) { cur = s; break; }
  if (!cur) return;
  const [a, b, str] = cur;
  const fin = smooth(clamp((t - a) / 0.32));
  // the chapter-ending thought holds to 90.0 (v6 freeze); the film-ending one holds to 211.9
  const holdEnd = (b >= 90.0 && a < 90.0) || b >= 213.4;
  const fout = holdEnd ? 1 : smooth(clamp((b - t) / 0.26));
  const alpha = Math.min(fin, fout);
  if (alpha <= 0.002) return;
  ctx.save();
  // soft top-centre scrim so rays/stars behind never cut through the inner voice
  const scrim = ctx.createRadialGradient(960, 50, 10, 960, 50, 480);
  scrim.addColorStop(0, 'rgba(3,7,5,0.78)'); scrim.addColorStop(0.5, 'rgba(3,7,5,0.52)'); scrim.addColorStop(1, 'rgba(3,7,5,0)');
  ctx.fillStyle = scrim; ctx.fillRect(470, 0, 980, 112);
  // size: keep it a whisper, fit to a 760 px column
  let size = 18;
  ctx.font = `italic 400 ${size}px "Instrument Serif", serif`;
  let w = ctx.measureText(str).width;
  if (w > 760) { size = Math.max(13.5, size * 760 / w); ctx.font = `italic 400 ${size}px "Instrument Serif", serif`; w = ctx.measureText(str).width; }
  const x = 960 - w / 2, y = 62;
  // tiny label
  ctx.globalAlpha = alpha * 0.9;
  const lab = 'INNER VOICE  /  011';
  const lw = measureText(ctx, lab, { family: FONT.mono, size: 9, weight: 500, tracking: 2.2 }).width;
  dot(ctx, 960 - lw / 2 - 12, 36, 2.2, COL.green, 0.8 * alpha);
  ctx.font = '500 9px "IBM Plex Mono", monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = rgba(COL.greenMid, 0.78 * alpha);
  let lx = 960 - lw / 2;
  for (const ch of lab) { ctx.fillText(ch, lx, 36); lx += ctx.measureText(ch).width + 2.2; }
  // the line itself
  ctx.font = `italic 400 ${size}px "Instrument Serif", serif`;
  ctx.fillStyle = rgba(COL.white, 0.82 * alpha);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  // soft shadow for legibility over any background
  ctx.save(); ctx.fillStyle = 'rgba(3,7,5,0.72)';
  ctx.fillText(str, x + 1, y + 1.5); ctx.restore();
  ctx.fillStyle = rgba(COL.white, 0.84 * alpha);
  ctx.fillText(str, x, y);
  // tiny flanking rules
  ctx.strokeStyle = rgba(COL.greenDim, 0.55 * alpha); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(Math.max(630, x - 28), y - 6); ctx.lineTo(Math.max(630, x - 28) - 18, y - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(Math.min(1290, x + w + 28), y - 6); ctx.lineTo(Math.min(1290, x + w + 28) + 18, y - 6); ctx.stroke();
  ctx.restore();
}

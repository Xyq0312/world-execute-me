// Dispatch for the continuation, 60.000 – 211.900 s.
// Each act is a separate module in this folder; section boundaries come from SECTIONS in cues.js.
import { COL, W, H, mono, rgba } from '../lib.js';
import { sectionAt, SECTIONS, CUE } from './cues.js';
import { base, overline } from './common.js';

const MODULE_MAP = {
  '08': ['stim.js', 'drawStim'],
  '09': ['forms.js', 'drawForms'],
  '10': ['switch.js', 'drawSwitch'],
  '11': ['vibration.js', 'drawVibration'],
  '12': ['loss.js', 'drawLoss'],
  '13': ['fragments.js', 'drawFragments'],
  '14': ['illegal.js', 'drawIllegal'],
  '15': ['execution.js', 'drawExecution'],
  '16': ['aftermath.js', 'drawAftermath'],
  '17': ['love.js', 'drawLove'],
  '18': ['finale.js', 'drawFinale'],
  '19': ['finale.js', 'drawFinale'],
};

const loaded = {};
for (const [id, [file, fn]] of Object.entries(MODULE_MAP)) {
  try {
    const m = await import('./' + file);
    if (typeof m[fn] === 'function') loaded[id] = m[fn];
    else console.warn(`after: ${file} has no export ${fn}`);
  } catch (e) {
    console.warn(`after: ${file} not loaded (${e.message})`);
  }
}

function stub(ctx, t, sec) {
  base(ctx, t, { grid: 0.5 });
  overline(ctx, `AFTER / ${sec.id}`, sec.name, 1, sec.color || COL.green, 'CONTINUATION');
  mono(ctx, `[ ${sec.name} — scene module pending ]`, 150, 360, { size: 22, color: COL.whiteDim, alpha: 0.5, tracking: 1.6 });
  mono(ctx, `T+ ${t.toFixed(3)} s`, 150, 400, { size: 14, color: COL.whiteDim, alpha: 0.4, tracking: 1.6 });
}

export function drawAfter(ctx, t) {
  const sec = sectionAt(t);
  const fn = loaded[sec.id];
  if (fn) {
    fn(ctx, t);
  } else {
    stub(ctx, t, sec);
  }
}

export { SECTIONS, CUE };

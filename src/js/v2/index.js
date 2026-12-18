// v2 — VOLUMETRIC REBUILD. One continuous instrument chamber, 0–211.9 s.
// All lyric / drum / energy timing is reused from the final refined cues.
import { drawBoot } from './boot.js';
import { drawGeometry } from './geometry.js';
import { drawCurrent } from './current.js';
import { drawUnion } from './union.js';
// v3 extends the rebuild to 90.000 s: STATE 08 (stim), STATE 09 (forms) and the
// opening of STATE 10 (switch) are new v3 movements. Beyond 90 s the preview only
// falls back to the existing v1 continuation; the v3 deliverable ends at 90.000 s.
import { drawAfter } from '../after/index.js';
import { drawStim } from './stim.js';
import { drawForms } from './forms.js';
import { drawSwitch } from './switch.js';
import { drawWorld } from './world.js';
// v7: full 90–211.9 s continuation, same 3D language as 0–90.
import { drawVibration } from './vibration.js';
import { drawIsolation } from './isolation.js';
import { drawFragments } from './fragments.js';
import { drawIllegal } from './illegal.js';
import { drawExecution } from './execution.js';
import { drawOnlyExec } from './onlyexec.js';
import { drawLoveA } from './loveA.js';
import { drawLoveB } from './loveB.js';
import { drawFinale } from './finale.js';

export function drawV2(ctx, t) {
  if (t < 15.09) return drawBoot(ctx, t);
  if (t < 29.86) return drawWorld(ctx, t, {});
  if (t < 44.37) return drawGeometry(ctx, t);
  if (t < 51.58) return drawCurrent(ctx, t);
  if (t < 60.0) return drawUnion(ctx, t);
  if (t < 74.12) return drawStim(ctx, t);
  if (t < 88.82) return drawForms(ctx, t);
  if (t < 103.64) return drawSwitch(ctx, t);       // switch.js extended to 103.64 (v7)
  if (t < 111.03) return drawVibration(ctx, t);
  if (t < 118.52) return drawIsolation(ctx, t);
  if (t < 125.86) return drawFragments(ctx, t);
  if (t < 147.62) return drawIllegal(ctx, t);
  if (t < 162.76) return drawExecution(ctx, t);
  if (t < 177.46) return drawOnlyExec(ctx, t);
  if (t < 192.62) return drawLoveA(ctx, t);
  if (t < 205.96) return drawLoveB(ctx, t);
  return drawFinale(ctx, t);
}

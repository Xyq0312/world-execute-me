// Timeline for Mili — world.execute(me); first 60.000 s
// Word + keyword times are taken from work/analysis/timeline.json (Demucs vocal stem +
// multi-method onset verification; see work/analysis/ALIGN_REPORT.md). Do not round to beats.
import { BPM, BEAT_PERIOD, BEAT_OFFSET, BEATS, DOWNBEATS, ACCENTS, ACCENTS_SORTED, ENERGY_SMOOTH, ENERGY_RAW, ENERGY_RMS, ENERGY_STEP } from './audio_data.js';

export { BPM, BEAT_PERIOD, BEAT_OFFSET, BEATS, DOWNBEATS, ACCENTS, ACCENTS_SORTED };
export const FPS = 30;
export const DURATION = 60.0;
export const FRAMES = 1800;

// Structural boundaries derived from the audio (kick/downbeat + arrangement analysis).
export const SECTION = {
  world: 15.090,     // instrumental / simulation enters
  engine: 22.475,    // 4-bar world-engine transition
  measure: 29.861,   // verse 1 enters: "If I'm a set of points"
  current: 44.630,   // synth layer / downbeat after the pickup "Switch"
  lift: 59.400,      // new layer enters under "If I can"
};

// Lyric / phrase cue points (seconds, from audio alignment).
export const CUE = {
  power:         { t: 0.180, end: 1.820 },   // Switch on the power line
  pOn: 0.590, pThe: 0.780, pPower: 1.100, pLine: 1.480,
  remember:      { t: 1.920, end: 3.880 },   // Remember to put on PROTECTION
  rTo: 2.600, rPut: 2.840, rOn: 3.080,
  protection:    { t: 3.330, end: 3.880 },
  pieces:        { t: 4.000, end: 5.270 },   // Lay down your pieces
  layDown: 4.450, layYour: 4.760, layPieces: 4.930,
  begin:         { t: 5.290, end: 6.600 },   // And let's begin
  bLets: 5.640, bBegin: 6.070,
  object:        { t: 6.600, end: 7.360 },   // OBJECT CREATION
  creation: 6.950,
  fill:          { t: 7.440, end: 9.910 },   // Fill in my data parameters
  fIn: 7.700, fMy: 8.150, fData: 8.620, fParameters: 8.940,
  init:          { t: 10.250, end: 11.120 }, // INITIALIZATION
  setup:         { t: 11.280, end: 12.950 }, // Set up our new world
  sUp: 11.590, sOur: 11.800, sNew: 12.150, sWorld: 12.320,
  beginThe:      { t: 12.970, end: 13.940 }, // And let's begin the
  btLets: 13.250, btBegin: 13.460, btThe: 13.690,
  simulation:    { t: 13.940, end: 14.600 }, // SIMULATION

  points:        { t: 29.880, end: 31.380 }, // If I'm a set of points
  thenDim:       { t: 31.440, end: 32.840 }, // Then I will give you my
  dimension:     { t: 32.840, end: 33.250 }, // DIMENSION
  circle:        { t: 33.600, end: 34.920 }, // If I'm a circle
  thenCirc:      { t: 35.140, end: 36.510 }, // Then I will give you my
  circumference: { t: 36.510, end: 37.250 }, // CIRCUMFERENCE
  sine:          { t: 37.280, end: 38.720 }, // If I'm a sine wave
  thenTan:       { t: 38.820, end: 40.500 }, // Then you can sit on all my
  tangents:      { t: 40.500, end: 40.880 }, // TANGENTS
  infinity:      { t: 40.880, end: 42.440 }, // If I approach infinity
  thenLim:       { t: 42.520, end: 43.640 }, // Then you can be my
  limitations:   { t: 43.640, end: 44.250 }, // LIMITATIONS

  current:       { t: 44.390, end: 45.980 }, // Switch my current
  curMy: 45.070, curWord: 45.480,
  acdc:          { t: 46.200, end: 47.880 }, // To AC to DC
  ac:            { t: 46.360, end: 46.980 }, // AC (A 46.36, C 46.50)
  dc:            { t: 47.380, end: 47.880 }, // DC (D 47.38, C 47.52)
  acTo: 47.100,
  blind:         { t: 47.870, end: 49.620 }, // And then blind my vision
  blindThen: 48.060, blindWord: 48.320, blindMy: 48.790,
  blindVision:   { t: 49.240, end: 49.620 }, // vision
  dizzy1:        { t: 49.820, end: 50.750 }, // So dizzy
  d1Word: 50.150,
  dizzy2:        { t: 50.750, end: 51.520 }, // so dizzy
  d2Word: 51.090,
  travel:        { t: 51.580, end: 53.300 }, // Oh we can travel
  trWe: 51.770, trCan: 52.390, trTravel: 52.850,
  adbc:          { t: 53.550, end: 55.220 }, // To A.D. to B.C.
  ad:            { t: 53.890, end: 54.490 },
  adTo: 54.490,
  bc:            { t: 54.770, end: 55.220 },
  unite:         { t: 55.260, end: 57.040 }, // And we can unite
  uWe: 55.670, uCan: 56.080, uniteWord: { t: 56.640, end: 57.040 },
  deeply1:       { t: 57.210, end: 58.930 }, // So deeply so deeply
  d1So: 57.210, d1Deeply: 57.520, d2So: 58.090, d2Deeply: 58.460,
  deeply2:       { t: 58.090, end: 58.930 },
  ifICan:        { t: 59.390, end: 60.300 }, // If I can (can @ 60.040, outside the cut)
  ifI: 59.860, iCan: 60.040,
  final: 58.980,                              // cut to the waiting emblem on the one-beat break
  deepEnd: 58.930,
};

export const ENERGY = null;
export function energyAt(t) {
  // gentle, smoothed combined energy (0..1) for ambient density changes
  const x = Math.max(0, Math.min(ENERGY_SMOOTH.length - 1.0001, t / ENERGY_STEP));
  const i = Math.floor(x), u = x - i;
  return ENERGY_SMOOTH[i] * (1 - u) + ENERGY_SMOOTH[i + 1] * u;
}
export function energyRawAt(t) {
  const x = Math.max(0, Math.min(ENERGY_RAW.length - 1.0001, t / ENERGY_STEP));
  const i = Math.floor(x), u = x - i;
  return ENERGY_RAW[i] * (1 - u) + ENERGY_RAW[i + 1] * u;
}

// Decaying pulse from measured accents. Look back up to `window` seconds.
export function pulseAt(t, decay = 0.13, kinds = null, window = 1.4) {
  let p = 0;
  for (let i = ACCENTS_SORTED.length - 1; i >= 0; i--) {
    const a = ACCENTS_SORTED[i];
    if (a.t > t + 0.001) continue;
    const dt = t - a.t;
    if (dt > window) break;
    if (kinds && !kinds.includes(a.k)) continue;
    const v = a.s * Math.exp(-dt / decay);
    if (v > p) p = v;
  }
  return p;
}

export function beatPhase(t) {
  const p = ((t - BEAT_OFFSET) / BEAT_PERIOD) % 1;
  return p < 0 ? p + 1 : p;
}

export function sectionAt(t) {
  if (t < SECTION.world - 0.35) return { id: '00', name: 'BOOT / OBJECT CREATION', short: 'BOOT' };
  if (t < SECTION.measure) return { id: '01', name: 'SIMULATION / WORLD ONLINE', short: 'SIMULATION' };
  if (t < CUE.sine.t) return { id: '02', name: 'MEASURE / DIMENSION', short: 'MEASURE' };
  if (t < CUE.current.t - 0.06) return { id: '03', name: 'MEASURE / LIMIT', short: 'LIMIT' };
  if (t < CUE.travel.t) return { id: '04', name: 'CURRENT / VERTIGO', short: 'CURRENT' };
  if (t < CUE.unite.t) return { id: '05', name: 'TRAVEL / A.D. — B.C.', short: 'TRAVEL' };
  if (t < CUE.final) return { id: '06', name: t < CUE.deeply1.t ? 'UNION / TWO BODIES' : 'UNION / SO DEEPLY', short: 'UNION' };
  return { id: '07', name: 'AWAITING EXECUTION', short: 'ARMED' };
}

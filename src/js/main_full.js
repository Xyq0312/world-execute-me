// Full-run composition: 0–212 s.
// 0–60 s reuses the locked first-act scene modules with the extended instrument chrome;
// 60–211.9 s is composed by ./after/index.js.
import { W, H, COL, clamp, makeVignette, makeDotGrid } from './lib.js';
import { FPS, DURATION, FRAMES } from './after/cues.js';
import { Post } from './post.js';
import { drawChromeFull } from './chrome_full.js';
import { sweepLine } from './chrome.js';
import { initOpening, drawOpening, getOpeningIris } from './opening.js';
import { SECTION, CUE as OLD_CUE } from './timeline.js';
import { initAfter } from './after/common.js';

const params = new URLSearchParams(location.search);
const preview = params.get('preview') === '1';
const src = document.getElementById('src');
const out = document.getElementById('out');
const ctx = src.getContext('2d', { alpha: false });
let post = null;
let vignette = null, dots = null;
let audio = null, playing = false, lastFrameTime = 0;
let activeScenes = { world: null, measure: null, current: null, union: null };
let drawAfter = null;

async function ensureFonts() {
  const list = [
    '400 100px "Instrument Serif"', 'italic 400 100px "Instrument Serif"',
    '400 100px "Bodoni Moda"', '500 100px "Bodoni Moda"', 'italic 400 100px "Bodoni Moda"',
    '300 20px "Inter"', '400 20px "Inter"', '500 20px "Inter"', '600 20px "Inter"',
    '300 20px "IBM Plex Mono"', '400 20px "IBM Plex Mono"', '500 20px "IBM Plex Mono"', '600 20px "IBM Plex Mono"',
  ];
  await document.fonts.ready;
  for (const f of list) { try { await document.fonts.load(f, 'world.execute(me); 0123456789 DIMENSION CIRCUMFERENCE'); } catch (e) {} }
  await document.fonts.ready;
}

function drawFirstAct(ctx, t) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, W, H);
  // ACT I with iris handoff into the simulation world (unchanged from the first-60 film).
  const irisStart = SECTION.world - 0.47;
  const irisEnd = SECTION.world - 0.01;
  if (t < irisStart || !activeScenes.world) {
    drawOpening(ctx, t);
  } else if (t < irisEnd) {
    activeScenes.world(ctx, t, { intro: true });
    const iris = getOpeningIris(t);
    if (iris) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(iris.cx, iris.cy, Math.max(0.1, iris.r), 0, Math.PI * 2, true);
      ctx.clip('evenodd');
      drawOpening(ctx, t);
      ctx.restore();
    }
  } else if (t < SECTION.measure) {
    activeScenes.world(ctx, t, {});
  } else if (t < OLD_CUE.current.t - 0.02) {
    if (activeScenes.measure) activeScenes.measure(ctx, t, {});
  } else if (t < OLD_CUE.travel.t) {
    if (activeScenes.current) activeScenes.current(ctx, t, {});
  } else {
    if (activeScenes.union) activeScenes.union(ctx, t, {});
  }
  if (t >= SECTION.world - 0.49 && t < SECTION.world + 0.07) sweepLine(ctx, clamp((t - (SECTION.world - 0.49)) / 0.56), 0.8, COL.greenHot);
  ctx.restore();
}

function drawScene(t) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (t < 60.0 - 1e-9) {
    drawFirstAct(ctx, t);
  } else {
    ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, W, H);
    if (drawAfter) drawAfter(ctx, t);
  }
  drawChromeFull(ctx, t);
  ctx.restore();
}

function renderAt(t) {
  t = Math.max(0, Math.min(DURATION - 1 / FPS, t));
  drawScene(t);
  post.render({ seed: Math.round(t * FPS) + 1, bloom: 0.58, grain: 0.024, ca: 1.15, vig: 1.0, scan: 0.008, exposure: 1.0, threshold: 0.26, blur: 2 });
  lastFrameTime = t;
}

function capturePNG() { return out.toDataURL('image/png'); }
function captureJPEG(q = 0.95) { return out.toDataURL('image/jpeg', q); }
function captureSourcePNG() { return src.toDataURL('image/png'); }

async function boot() {
  document.body.classList.toggle('preview', preview);
  document.body.classList.toggle('render', !preview);
  await ensureFonts();
  vignette = makeVignette();
  dots = makeDotGrid(60, 0.105, COL.greenMid);
  initOpening(vignette, dots);
  initAfter(vignette, dots);
  post = new Post(src, out);
  try {
    const m = await import('./world.js');
    if (m.initWorld) m.initWorld(vignette, dots);
    activeScenes.world = m.drawWorld;
  } catch (e) { console.warn('world module:', e.message); }
  try {
    const m = await import('./measure.js');
    if (m.initMeasure) m.initMeasure(vignette, dots);
    activeScenes.measure = m.drawMeasure;
  } catch (e) { console.warn('measure module:', e.message); }
  try {
    const m = await import('./current.js');
    if (m.initCurrent) m.initCurrent(vignette, dots);
    activeScenes.current = m.drawCurrent;
  } catch (e) { console.warn('current module:', e.message); }
  try {
    const m = await import('./union.js');
    if (m.initUnion) m.initUnion(vignette, dots);
    activeScenes.union = m.drawUnion;
  } catch (e) { console.warn('union module:', e.message); }
  try {
    const m = await import('./after/index.js');
    drawAfter = m.drawAfter;
  } catch (e) { console.warn('after module:', e.message); }
  window.MV = {
    ready: true, fps: FPS, frames: FRAMES, duration: DURATION,
    renderAt, capturePNG, captureJPEG, captureSourcePNG,
    get lastT() { return lastFrameTime; },
  };
  if (preview) startPreview();
}

function startPreview() {
  const wrap = document.getElementById('wrap');
  const fit = () => {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    wrap.style.transform = `scale(${s})`;
  };
  fit(); window.addEventListener('resize', fit);
  const scrub = document.getElementById('scrub');
  const tc = document.getElementById('tc');
  const st = document.getElementById('state');
  const meta = document.getElementById('meta');
  const btn = document.getElementById('play');
  const mute = document.getElementById('mute');
  audio = new Audio('audio/master_full.wav');
  audio.preload = 'auto';
  let localT = 0;
  const apply = (t) => {
    localT = clamp(t, 0, DURATION - 1 / FPS);
    renderAt(localT);
    if (scrub) scrub.value = String(localT);
    if (tc) tc.textContent = localT.toFixed(3).padStart(6, '0') + ' s';
    if (st) st.textContent = `t=${localT.toFixed(1)}`;
    if (meta) meta.textContent = `frame ${Math.floor(localT * FPS)} / ${FRAMES}`;
  };
  const loop = () => {
    if (playing) {
      let t;
      if (audio && !audio.paused && !Number.isNaN(audio.currentTime) && audio.currentTime > 0) t = audio.currentTime;
      else t = localT + 1 / FPS;
      apply(t);
      if (t >= DURATION - 1 / FPS) { playing = false; if (audio) audio.pause(); btn.textContent = '▶'; }
    }
    requestAnimationFrame(loop);
  };
  if (scrub) scrub.addEventListener('input', () => { apply(Number(scrub.value)); if (audio) audio.currentTime = localT; });
  if (btn) btn.addEventListener('click', () => {
    playing = !playing; btn.textContent = playing ? '❚❚' : '▶';
    if (audio) { if (playing) { audio.currentTime = localT; audio.play().catch(() => {}); } else audio.pause(); }
  });
  if (mute) mute.addEventListener('click', () => { if (audio) { audio.muted = !audio.muted; mute.textContent = audio.muted ? 'audio on' : 'audio off'; } });
  apply(Number(params.get('t') || 0));
  if (Number(params.get('play') || 0) === 1) { playing = true; if (btn) btn.textContent = '❚❚'; if (audio) { audio.currentTime = localT; audio.play().catch(() => {}); } }
  requestAnimationFrame(loop);
}

boot().catch((e) => {
  console.error('BOOT FAILED', e);
  const pre = document.createElement('pre');
  pre.style.cssText = 'position:fixed;left:20px;top:20px;color:#ff8a8a;z-index:99;font:16px monospace;white-space:pre-wrap;max-width:90vw';
  pre.textContent = 'BOOT FAILED: ' + (e && e.stack || e);
  document.body.appendChild(pre);
  window.MV = window.MV || { ready: false, error: String(e) };
});

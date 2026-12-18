// studio.js — UI shell for the live source renderer (studio.html).
//
// The film itself is drawn by js/v2/main.js (the film's own preview runtime): it owns the
// canvas pipeline (#src → post → #out), the clock, audio and the #play / #scrub / #mute /
// #tc / #state / #meta hooks. This file only dresses that runtime:
//   · fits the 1920×1080 #wrap into the stage between the top bar and the control bar
//   · first-click overlay / replay overlay / pause ghost (audio needs one gesture)
//   · clock, progress rail + chapter ticks, chapter chips, hover time-tip
//   · status (RENDERING LIVE / PAUSED / REPLAY), fps + frame-time EMA, mute state
//   · keyboard: Space / ← → (±5 s) / F / M / Home / End / ? / Esc
//   · fullscreen, help drawer, responsive layout, prefers-reduced-motion friendly
// It never rewrites the engine and never calls the renderer itself.

const $ = (id) => document.getElementById(id);

const CH = [
  { t: 0.00, label: '0:00', name: 'BOOT' },
  { t: 29.86, label: '0:30', name: 'GEOMETRY' },
  { t: 60.00, label: '1:00', name: 'STIM' },
  { t: 88.80, label: '1:29', name: 'SWITCH' },
  { t: 111.00, label: '1:51', name: 'ISOLATION' },
  { t: 125.90, label: '2:06', name: 'ILLEGAL' },
  { t: 147.60, label: '2:28', name: 'EXECUTION' },
  { t: 162.80, label: '2:43', name: 'ONLY EXECUTION' },
  { t: 177.50, label: '2:57', name: 'LOVE' },
  { t: 206.00, label: '3:26', name: 'END OF LINE' },
  { t: 207.20, label: '3:27', name: 'SUMMARY' },
];
// every act boundary, for the rail ticks + hover tip
const SECTIONS = [
  { t: 0.00, n: 'BOOT / OBJECT CREATION' },
  { t: 15.09, n: 'SIMULATION / WORLD ONLINE' },
  { t: 29.86, n: 'GEOMETRY / MEASURE' },
  { t: 44.37, n: 'CURRENT / VERTIGO' },
  { t: 51.58, n: 'UNION / TWO BODIES' },
  { t: 60.00, n: 'STIMULATION / SATISFACTION' },
  { t: 74.10, n: 'INSTANCE / ORGANIC FORMS' },
  { t: 88.80, n: 'SWITCH / TRANCE' },
  { t: 103.60, n: 'VIBRATION / COMPLETION' },
  { t: 111.00, n: 'ISOLATION / LEFT BEHIND' },
  { t: 118.50, n: 'FRAGMENTS / DISHEARTENED' },
  { t: 125.90, n: 'ILLEGAL ARGUMENTS / EXCEPTION' },
  { t: 147.60, n: 'EXECUTION / COUNT TO SIX' },
  { t: 162.80, n: 'EXECUTION / ONLY EXECUTION' },
  { t: 177.50, n: 'LOVE / PROOF OF FEELING' },
  { t: 206.00, n: 'EXECUTION / END OF LINE' },
  { t: 207.20, n: 'PROCESS TERMINATED / HOLD' },
];

const stage = $('stage'), wrap = $('wrap'), scrub = $('scrub'), play = $('play'), mute = $('mute');
const tc = $('tc'), clock = $('clock'), clockTot = $('clockTot'), frameVal = $('frameVal');
const statusPill = $('statusPill'), statusText = $('statusText'), fpsVal = $('fpsVal'), msVal = $('msVal');
const playWrap = $('playWrap'), muteWrap = $('muteWrap'), muteLabel = $('muteLabel');
const startOverlay = $('startOverlay'), replayOverlay = $('replayOverlay'), pauseGhost = $('pauseGhost');
const chaptersEl = $('chapters'), ticksEl = $('railTicks'), scrubWrap = $('scrubWrap'), scrubTip = $('scrubTip');
const helpBtn = $('helpBtn'), helpPanel = $('helpPanel'), helpClose = $('helpClose'), fsBtn = $('fsBtn');
const ovHint = $('ovHint');

let DUR = 213.4, FPS = 30, FRAMES = 6402, LAST = 213.4 - 1 / 30;
const qs = new URLSearchParams(location.search);

const ui = {
  started: false, detectionDone: false, ended: false,
  ema: 0, last: 0, lastDom: 0, curChapter: -1, curSection: -1,
  helpOpen: false, dragTip: false, prog: false, mode: '', mu: null, ready: false, readyAt: 0,
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (t) => {
  t = clamp(t, 0, DUR);
  const m = Math.floor(t / 60), s = t - m * 60;
  return String(m).padStart(2, '0') + ':' + s.toFixed(1).padStart(4, '0');
};
const sectionAt = (t) => {
  let s = SECTIONS[0];
  for (const x of SECTIONS) if (t >= x.t - 0.001) s = x;
  return s;
};

/* ─────────────────────────────────────────────────────────── helpers on main.js's hooks */
function isPlaying() { return play.textContent.indexOf('\u275a') >= 0; }        // main.js writes ❚❚ / ▶
function isMuted() { return /audio on/i.test(mute.textContent || ''); }          // main.js: muted → 'audio on'
function currentT() { const v = parseFloat(scrub.value); return Number.isFinite(v) ? v : 0; }
function seek(t) {
  t = clamp(t, 0, LAST);
  scrub.value = String(t);
  scrub.dispatchEvent(new Event('input', { bubbles: true }));  // main.js: apply(t) + audio.currentTime = t
  syncUI(t, true);
}

/* ─────────────────────────────────────────────────────────── stage fit (main.js scales to the window; we scale to the stage) */
function fitStage() {
  const r = stage.getBoundingClientRect();
  if (!r.width || !r.height) return;
  const s = Math.min(r.width / 1920, r.height / 1080);
  wrap.style.transform = 'translate(-50%, -50%) scale(' + s.toFixed(6) + ')';
}
window.addEventListener('resize', () => requestAnimationFrame(fitStage));
if ('ResizeObserver' in window) new ResizeObserver(fitStage).observe(stage);

/* ─────────────────────────────────────────────────────────── chapters + rail ticks */
CH.forEach((c) => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip'; b.dataset.t = String(c.t);
  b.setAttribute('aria-label', 'Jump to ' + c.label + ' — ' + c.name);
  b.innerHTML = '<span class="chipT">' + c.label + '</span><span class="chipN">' + c.name + '</span>';
  b.addEventListener('click', () => seek(c.t));
  chaptersEl.appendChild(b);
});
const chips = Array.from(chaptersEl.children);
SECTIONS.forEach((s) => {
  const i = document.createElement('i');
  i.style.left = (s.t / DUR * 100).toFixed(3) + '%';
  i.title = s.n;
  if (CH.some((c) => Math.abs(c.t - s.t) < 0.02)) i.className = 'major';
  ticksEl.appendChild(i);
});

/* ─────────────────────────────────────────────────────────── time tip on the rail */
function tipAt(clientX) {
  const r = scrubWrap.getBoundingClientRect();
  if (!r.width) return;
  const x = clamp((clientX - r.left) / r.width, 0, 1);
  const t = x * LAST;
  scrubTip.style.left = (x * 100).toFixed(2) + '%';
  scrubTip.innerHTML = '<b>' + fmt(t) + '</b> &nbsp;·&nbsp; ' + sectionAt(t).n;
  scrubTip.classList.add('on');
}
let hovering = false;
function tipAtValue() {
  const t = currentT();
  const x = clamp(t / LAST, 0, 1);
  scrubTip.style.left = (x * 100).toFixed(2) + '%';
  scrubTip.innerHTML = '<b>' + fmt(t) + '</b> &nbsp;·&nbsp; ' + sectionAt(t).n;
  scrubTip.classList.add('on');
}
scrubWrap.addEventListener('pointerenter', () => { hovering = true; });
scrubWrap.addEventListener('pointermove', (e) => { tipAt(e.clientX); });
scrubWrap.addEventListener('pointerleave', () => { hovering = false; if (!ui.dragTip) scrubTip.classList.remove('on'); });
scrubWrap.addEventListener('pointerdown', (e) => { tipAt(e.clientX); ui.dragTip = true; });
window.addEventListener('pointerup', () => { if (ui.dragTip) { ui.dragTip = false; if (!hovering) scrubTip.classList.remove('on'); } });
scrub.addEventListener('input', () => { syncUI(currentT(), true); if (ui.dragTip || hovering) tipAtValue(); });

/* ─────────────────────────────────────────────────────────── overlays: start / replay / resume */
function startFromOverlay() {
  if (ui.started) return;
  ui.started = true;
  if (currentT() >= LAST - 0.6) seek(0);
  const wasPlaying = isPlaying();
  if (wasPlaying) pressPlay();    // main.js may have auto-started without sound → pause first
  pressPlay();                    // …then play (audio.play() inside this user gesture → sound is unlocked)
  hideTip();
  try { document.activeElement && document.activeElement.blur(); } catch (e) {}
  syncUI(currentT(), true);
}
function replay() {
  ui.started = true;
  seek(0);
  if (!isPlaying()) pressPlay();   // main.js: playing = true; audio.currentTime = localT (0); audio.play()
  try { document.activeElement && document.activeElement.blur(); } catch (e) {}
  syncUI(0, true);
}
function pressPlay() { ui.prog = true; try { play.click(); } finally { ui.prog = false; } }   // internal click ≠ user gesture
function togglePlay() { if (ui.ended) replay(); else pressPlay(); }
function hideTip() { ui.dragTip = false; scrubTip.classList.remove('on'); }

startOverlay.addEventListener('click', startFromOverlay);
replayOverlay.addEventListener('click', replay);
pauseGhost.addEventListener('click', () => { if (!ui.ended) pressPlay(); });

// capture-phase: intercept clicks on #play while the film is at its end → replay (main.js would stay stuck at 213.3667)
document.addEventListener('click', (e) => {
  const t = e.target instanceof Element ? e.target.closest('#play') : null;
  if (!t) return;
  if (ui.ended) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); replay(); return; }
  if (!ui.prog) ui.started = true; // a real user click on the transport play button (behind the overlay)
}, true);

// blur buttons after a mouse/touch click so Space always means play/pause (keyboard users keep focus rings)
document.addEventListener('click', (e) => {
  const b = e.target instanceof Element ? e.target.closest('button') : null;
  if (!b) return;
  setTimeout(() => { if (document.activeElement === b) b.blur(); }, 0);
  if (ui.helpOpen && !b.closest('#helpPanel') && b.id !== 'helpBtn') setHelp(false);
});

/* ─────────────────────────────────────────────────────────── mute / fullscreen / help */
fsBtn.addEventListener('click', toggleFs);
function toggleFs() {
  const d = document;
  if (!d.fullscreenElement && !d.webkitFullscreenElement) {
    const el = d.documentElement;
    const fn = el.requestFullscreen || el.webkitRequestFullscreen;
    if (fn) { try { const p = fn.call(el); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  } else {
    const fn = d.exitFullscreen || d.webkitExitFullscreen;
    if (fn) { try { const p = fn.call(d); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  }
}
function onFsChange() {
  const on = !!(document.fullscreenElement || document.webkitFullscreenElement);
  fsBtn.classList.toggle('is-fs', on);
  fsBtn.setAttribute('aria-label', on ? 'Exit fullscreen (F)' : 'Fullscreen (F)');
  fsBtn.title = on ? 'Exit fullscreen (F)' : 'Fullscreen (F)';
  requestAnimationFrame(fitStage);
}
document.addEventListener('fullscreenchange', onFsChange);
document.addEventListener('webkitfullscreenchange', onFsChange);

function setHelp(open) {
  ui.helpOpen = !!open;
  helpPanel.classList.toggle('hidden', !ui.helpOpen);
  helpBtn.setAttribute('aria-expanded', ui.helpOpen ? 'true' : 'false');
  helpBtn.classList.toggle('is-on', ui.helpOpen);
  if (ui.helpOpen) { helpClose.focus({ preventScroll: true }); } else if (document.activeElement === helpClose) { helpClose.blur(); }
}
helpBtn.addEventListener('click', () => setHelp(!ui.helpOpen));
helpClose.addEventListener('click', () => setHelp(false));
document.addEventListener('pointerdown', (e) => {
  if (!ui.helpOpen) return;
  const t = e.target instanceof Element ? e.target : null;
  if (t && (t.closest('#helpPanel') || t.closest('#helpBtn'))) return;
  setHelp(false);
});

/* ─────────────────────────────────────────────────────────── keyboard */
window.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  const tgt = e.target instanceof Element ? e.target : null;
  const k = e.key;
  if (k === ' ' || k === 'Spacebar' || k === 'Enter') {
    const ov = tgt && tgt.closest ? tgt.closest('#startOverlay,#replayOverlay') : null;
    if (ov) { e.preventDefault(); if (ov.id === 'startOverlay') startFromOverlay(); else replay(); return; }
    if (k === 'Enter') return;
    if (tgt && tgt.closest && tgt.closest('button, a')) return;   // let focused buttons act natively
    e.preventDefault();
    if (!ui.started) startFromOverlay(); else togglePlay();
  } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
    e.preventDefault();
    if (!ui.started) { /* seeking before the first click is fine: just move the frame */ }
    seek(currentT() + (k === 'ArrowLeft' ? -5 : 5));
  } else if (k === 'f' || k === 'F') { e.preventDefault(); toggleFs(); }
  else if (k === 'm' || k === 'M') { if (tgt && tgt.id === 'mute') return; e.preventDefault(); mute.click(); }
  else if (k === '?' || (k === '/' && e.shiftKey)) { e.preventDefault(); setHelp(!ui.helpOpen); }
  else if (k === 'Escape') { if (ui.helpOpen) { e.preventDefault(); setHelp(false); } }
  else if (k === 'Home') { e.preventDefault(); seek(0); }
  else if (k === 'End') { e.preventDefault(); seek(LAST); }
  else if (k === 'k' || k === 'K') { e.preventDefault(); togglePlay(); }
});

/* ─────────────────────────────────────────────────────────── state → DOM (called every frame + on demand) */
function syncUI(t, force) {
  if (!Number.isFinite(t)) t = currentT();
  const isP = isPlaying();
  ui.ended = !isP && t >= LAST - 0.09;
  const p = clamp(t / DUR, 0, 1);

  scrubWrap.style.setProperty('--p', (p * 100).toFixed(2) + '%');
  const clk = fmt(t);
  if (force || clock.textContent !== clk) clock.textContent = clk;
  const fr = String(clamp(Math.floor(t * FPS), 0, FRAMES - 1)).padStart(4, '0');
  if (force || frameVal.textContent !== fr) frameVal.textContent = fr;

  // chapter + section highlight
  let ci = 0;
  for (let i = 0; i < CH.length; i++) if (t >= CH[i].t - 0.02) ci = i;
  if (ci !== ui.curChapter) {
    chips.forEach((c, i) => c.classList.toggle('is-on', i === ci));
    ui.curChapter = ci;
    const c = chips[ci], r = chaptersEl;
    if (c && r.scrollWidth > r.clientWidth + 8) {
      const left = c.offsetLeft - r.clientWidth / 2 + c.clientWidth / 2;
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      try { r.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' }); } catch (e) {}
    }
  }
  let si = 0;
  for (let i = 0; i < SECTIONS.length; i++) if (t >= SECTIONS[i].t - 0.02) si = i;
  if (si !== ui.curSection) {
    const kids = ticksEl.children;
    if (kids[ui.curSection]) kids[ui.curSection].classList.remove('cur');
    if (kids[si]) kids[si].classList.add('cur');
    ui.curSection = si;
  }

  // transport / mode — "live" only once the user has actually started it (or autoplay really began with sound)
  const live = isP && ui.started;
  playWrap.classList.toggle('is-playing', live);
  const mode = live ? 'live' : (ui.ended ? 'replay' : 'paused');
  if (ui.mode !== mode) {
    ui.mode = mode;
    statusPill.classList.toggle('is-live', mode === 'live');
    statusPill.classList.toggle('is-paused', mode === 'paused');
    statusPill.classList.toggle('is-replay', mode === 'replay');
    statusText.textContent = mode === 'live' ? 'RENDERING LIVE' : mode === 'replay' ? 'REPLAY READY' : 'PAUSED';
  }
  // mute
  const mu = isMuted();
  if (ui.mu !== mu) {
    ui.mu = mu;
    muteWrap.classList.toggle('is-muted', mu);
    muteLabel.textContent = mu ? 'MUTED' : 'SOUND ON';
    mute.setAttribute('aria-label', mu ? 'Unmute (M)' : 'Mute (M)');
  }
  // overlays
  const showStart = !ui.started;
  const showReplay = ui.started && ui.ended;
  const showGhost = ui.started && !isP && !ui.ended;
  if (startOverlay.classList.contains('hidden') === showStart) startOverlay.classList.toggle('hidden', !showStart);
  if (replayOverlay.classList.contains('hidden') === showReplay) replayOverlay.classList.toggle('hidden', !showReplay);
  if (pauseGhost.classList.contains('hidden') === showGhost) pauseGhost.classList.toggle('hidden', !showGhost);
  const pl = live ? 'Pause (Space)' : (ui.ended ? 'Replay (Space)' : 'Play (Space)');
  if (play.getAttribute('aria-label') !== pl) play.setAttribute('aria-label', pl);
}

/* ─────────────────────────────────────────────────────────── main loop: read main.js's clock, drive the shell */
function tick(now) {
  requestAnimationFrame(tick);
  if (ui.ready && ui.last) { const dt = Math.min(120, now - ui.last); ui.ema = ui.ema ? ui.ema * 0.88 + dt * 0.12 : dt; }
  ui.last = now;

  const t = currentT();
  syncUI(t);

  if (now - ui.lastDom > 240) {
    ui.lastDom = now;
    const fps = ui.ema ? 1000 / ui.ema : 0;
    const settled = ui.ready && now - ui.readyAt > 750 && ui.ema > 0;
    fpsVal.textContent = settled ? String(Math.round(fps)) : '–';
    msVal.textContent = settled ? ui.ema.toFixed(1) : '–';
  }
}
requestAnimationFrame(tick);

/* ─────────────────────────────────────────────────────────── main.js readiness / autoplay probe */
function onReady() {
  ui.ready = true; ui.readyAt = performance.now(); ui.ema = 0; ui.last = 0; ui.lastDom = 0;   // start the fps EMA fresh (ignore boot spikes)
  try { readyBody(); } catch (e) { console.error('studio onReady failed', e); onBootError(e && e.message || e); }
}
function readyBody() {
  const mv = window.MV || {};
  DUR = Number(mv.duration) || 213.4;
  FPS = Number(mv.fps) || 30;
  FRAMES = Number(mv.frames) || 6402;
  LAST = DUR - 1 / FPS;
  try { scrub.max = String(LAST); } catch (e) {}
  clockTot.textContent = '/ ' + fmt(DUR);
  fitStage();
  requestAnimationFrame(fitStage);

  // ?play=1: main.js calls audio.play() immediately. If the browser's autoplay policy blocks it,
  // main.js still advances (fallback clock, ~2× speed, silent) — catch that and wait at 0 for a click.
  if (qs.get('play') !== '1') { ui.detectionDone = true; syncUI(currentT(), true); return; }
  setTimeout(() => {
    if (ui.started) { ui.detectionDone = true; return; }
    const a = currentT();
    setTimeout(() => {
      ui.detectionDone = true;
      if (ui.started) return;
      const rate = (currentT() - a) / 0.45;
      if (rate >= 0.68 && rate <= 1.32) {
        ui.started = true;                    // autoplay actually started with sound → drop the overlay
      } else if (rate > 0.3) {
        if (isPlaying()) pressPlay();         // blocked → pause …
        seek(0);                              // … and hold on frame 0 until the user clicks
      }
      syncUI(currentT(), true);
    }, 450);
  }, 520);
}
function onBootError(msg) {
  ui.detectionDone = true;
  statusPill.classList.remove('is-live', 'is-replay');
  statusPill.classList.add('is-paused');
  statusText.textContent = 'BOOT ERROR';
  const ttl = startOverlay.querySelector('.ovTitle'), sub = startOverlay.querySelector('.ovSub');
  if (ttl) ttl.textContent = 'Could not start';
  if (sub) sub.textContent = '源码启动失败 · 请刷新重试 / check the console (' + String(msg || '').slice(0, 120) + ')';
  if (ovHint) { ovHint.classList.add('ok'); ovHint.textContent = 'BOOT FAILED — SEE CONSOLE'; }
}
const readyIv = setInterval(() => {
  if (window.MV && window.MV.ready) { clearInterval(readyIv); onReady(); }
  else if (window.MV && window.MV.error) { clearInterval(readyIv); onBootError(window.MV.error); }
}, 80);
setTimeout(() => { if (!(window.MV && window.MV.ready)) { clearInterval(readyIv); onBootError('timeout'); } }, 25000);

// first paint of the UI state
syncUI(currentT(), true);

// small handle for QA / debugging from the console (does not drive anything)
window.__studio = { ui, DUR: () => DUR, FPS: () => FPS, FRAMES: () => FRAMES, LAST: () => LAST, t: currentT, seek, replay, startFromOverlay, togglePlay };

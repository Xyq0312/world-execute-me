/* ==========================================================================
   world.execute(me); — LOCAL CINEMA · viewer.js
   No dependencies, no CDN, no tracking. Local film first (/film.mp4 →
   film/film.mp4); if it is not there, stream the GitHub Release asset.
   ========================================================================== */
(() => {
  'use strict';

  /* ────────────────────────────── constants ────────────────────────────── */
  const DUR = 213.4;
  const FPS = 30;
  const FRAMES = 6402;
  const RELEASE_URL = 'https://github.com/Xyq0312/world-execute-me/releases/tag/v10.0';
  // GitHub normalises spaces/parentheses in release asset names to dots — this is the real asset name.
  const REMOTE_URL = 'https://github.com/Xyq0312/world-execute-me/releases/download/v10.0/world.execute.me._v10_full_213s_1080p30.mp4';

  const CHAPTERS = [
    { t: 0,      name: 'BOOT',                       zh: '开机' },
    { t: 15.09,  name: 'WORLD',                      zh: '世界' },
    { t: 29.86,  name: 'GEOMETRY',                   zh: '几何' },
    { t: 44.37,  name: 'CURRENT',                    zh: '电流' },
    { t: 51.58,  name: 'UNION',                      zh: '合体' },
    { t: 60.0,   name: 'STIMULATION',                zh: '刺激' },
    { t: 74.12,  name: 'INSTANCE',                   zh: '实例' },
    { t: 88.82,  name: 'SWITCH / TRANCE',            zh: '切换 / 恍惚' },
    { t: 103.64, name: 'VIBRATION',                  zh: '振动' },
    { t: 111.03, name: 'ISOLATION',                  zh: '隔离' },
    { t: 118.52, name: 'FRAGMENTS',                  zh: '碎片' },
    { t: 125.86, name: 'ILLEGAL ARGUMENTS',          zh: '非法参数' },
    { t: 147.62, name: 'EXECUTION / COUNT TO SIX',   zh: '处决 / 数到六' },
    { t: 162.76, name: 'ONLY EXECUTION',             zh: '只剩处决' },
    { t: 177.46, name: 'LOVE / PROOF OF FEELING',    zh: '爱 / 感受的证明' },
    { t: 205.96, name: 'END OF LINE',                zh: '行末' },
    { t: 207.18, name: 'ENDING SUMMARY / REWIND',    zh: '终场总结 / 倒带' }
  ];

  const reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const motion = () => (reduceMotion.matches ? 'auto' : 'smooth');

  /* ────────────────────────────── dom ────────────────────────────── */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const video = $('#film');
  const stage = $('#stage');
  const screen = $('#screen');
  const player = $('#player');
  const seek = $('#seek');
  const vol = $('#vol');
  const cur = $('#cur');
  const dur = $('#dur');
  const tcBig = $('#tcBig');
  const frameBig = $('#frameBig');
  const chNow = $('#chNow');
  const ticksWrap = $('#ticks');
  const chaptersList = $('#chaptersList');
  const playBtn = $('#playBtn');
  const playHero = $('#playHero');
  const playHeroLabel = $('#playHeroLabel');
  const bigPlay = $('#bigPlay');
  const muteBtn = $('#muteBtn');
  const fsBtn = $('#fsBtn');
  const badge = $('#sourceBadge');
  const sourceLine = $('#sourceLine');
  const sourceText = $('#sourceText');
  const stageErr = $('#stageErr');
  const retryBtn = $('#retryBtn');
  const buffering = $('#buffering');
  const zoom = $('#zoom');
  const contactOpen = $('#contactOpen');
  const zoomClose = $('#zoomClose');
  const toast = $('#toast');

  const chapterBtns = [];
  const tickEls = [];
  let activeIdx = -1;
  let raf = 0;
  let playing = false;

  /* ────────────────────────────── text helpers ────────────────────────────── */
  const pad2 = n => String(n).padStart(2, '0');
  // playback clock: floor (a player never shows 0:60)
  function fmt(s) {
    s = Math.max(0, Math.floor(s + 1e-6));
    return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  }
  // chapter labels: nearest second (matches the running-order sheet: 147.62 → 2:28)
  function fmtRound(s) {
    s = Math.max(0, Math.round(s));
    return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  }
  function fmtStamp(s) {
    s = Math.max(0, Math.min(DUR, s));
    const m = Math.floor(s / 60), sec = Math.floor(s % 60), ms = Math.floor((s - Math.floor(s)) * 1000);
    return pad2(m) + ':' + pad2(sec) + '.' + String(ms).padStart(3, '0');
  }
  function fmtPrecise(s) {
    return Math.floor(s / 60) + ':' + (s % 60).toFixed(2).padStart(5, '0');
  }
  function chapterAt(t) {
    let idx = 0;
    for (let i = 0; i < CHAPTERS.length; i++) if (t + 0.001 >= CHAPTERS[i].t) idx = i;
    return idx;
  }

  /* ────────────────────────────── build chapter list + ticks ────────────────────────────── */
  function buildChapters() {
    CHAPTERS.forEach((ch, i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chapter';
      b.dataset.i = String(i);
      b.title = `${ch.name} — ${fmtPrecise(ch.t)}`;
      b.setAttribute('aria-label', `跳到章节 ${pad2(i)} ${ch.name}（${fmt(ch.t)}）`);

      const idx = document.createElement('span');
      idx.className = 'c-idx';
      idx.textContent = pad2(i);

      const mid = document.createElement('span');
      mid.className = 'c-mid';
      const nm = document.createElement('span');
      nm.className = 'c-name';
      nm.textContent = ch.name;
      const zh = document.createElement('span');
      zh.className = 'c-zh';
      zh.textContent = ch.zh;
      mid.append(nm, zh);

      const tm = document.createElement('span');
      tm.className = 'c-time';
      tm.textContent = fmtRound(ch.t);

      b.append(idx, mid, tm);
      b.addEventListener('click', () => jumpTo(i));
      li.append(b);
      chaptersList.append(li);
      chapterBtns.push(b);
    });

    for (let i = 1; i < CHAPTERS.length; i++) {
      const s = document.createElement('span');
      s.className = 'tick';
      s.style.left = (CHAPTERS[i].t / DUR * 100).toFixed(3) + '%';
      s.title = `${pad2(i)} ${CHAPTERS[i].name} · ${fmtRound(CHAPTERS[i].t)}`;
      ticksWrap.append(s);
      tickEls.push(s);
    }
  }

  /* ────────────────────────────── paint / state ────────────────────────────── */
  function setActive(i) {
    if (i === activeIdx) return;
    activeIdx = i;
    chapterBtns.forEach((b, k) => {
      const on = k === i;
      b.classList.toggle('is-current', on);
      if (on) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    chNow.innerHTML = '<i aria-hidden="true">\u25c6</i> ' + pad2(i) + ' \u00b7 ' + CHAPTERS[i].name;
    // keep the active chip in view in the mobile horizontal scroller
    const b = chapterBtns[i];
    if (b && chaptersList.scrollWidth > chaptersList.clientWidth + 8) {
      const br = b.getBoundingClientRect();
      const lr = chaptersList.getBoundingClientRect();
      if (br.left < lr.left + 4 || br.right > lr.right - 4) {
        chaptersList.scrollBy({ left: br.left - lr.left - 16, behavior: motion() });
      }
    }
  }

  function paint(t) {
    t = Math.max(0, Math.min(DUR, t));
    const p = Math.max(0, Math.min(1, t / DUR));
    cur.textContent = fmt(t);
    dur.textContent = fmt(DUR);
    tcBig.textContent = 'T+ ' + fmtStamp(t);
    frameBig.textContent = 'FR ' + String(Math.min(FRAMES - 1, Math.max(0, Math.floor(t * FPS)))).padStart(4, '0') + ' / ' + FRAMES;
    seek.style.setProperty('--p', (p * 100).toFixed(2) + '%');
    seek.setAttribute('aria-valuetext', fmt(t) + ' / ' + fmt(DUR));
    for (let k = 0; k < tickEls.length; k++) tickEls[k].classList.toggle('is-passed', t + 0.001 >= CHAPTERS[k + 1].t);
    setActive(chapterAt(t));
  }

  function syncUI() {
    const t = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    if (!seekDragging) seek.value = String(Math.max(0, Math.min(DUR, t)));
    paint(t);
  }

  /* ────────────────────────────── playing ────────────────────────────── */
  function setPlayLabels(on) {
    playBtn.setAttribute('aria-label', on ? '暂停' : '播放');
    bigPlay.setAttribute('aria-label', on ? '暂停影片' : '播放影片');
    playHero.classList.toggle('is-playing', on);
    if (playHeroLabel) playHeroLabel.textContent = on ? 'PAUSE FILM' : 'PLAY FILM';
    playHero.setAttribute('aria-label', on ? '暂停影片（带声）' : '播放影片（带声）');
  }

  function startLoop() {
    if (raf) return;
    const step = () => {
      raf = 0;
      if (!playing) return;
      syncUI();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  async function playFilm() {
    if (srcKind === 'fail') { stageErr.hidden = false; return; }
    if (srcKind === 'probing') return;
    if (video.ended || video.currentTime >= DUR - 0.06) {
      try { video.currentTime = 0; } catch (e) {}
    }
    try { await video.play(); } catch (e) { /* blocked / no source — the error handler reports it */ }
  }
  function pauseFilm() { try { video.pause(); } catch (e) {} }
  function togglePlay() { if (video.paused || video.ended) playFilm(); else pauseFilm(); }

  function seekTo(t, autoplay) {
    if (srcKind === 'fail' || srcKind === 'probing') return;
    const tt = Math.max(0, Math.min(DUR - 0.04, t));
    try { video.currentTime = tt; } catch (e) {}
    paint(tt);
    if (!seekDragging) seek.value = String(tt);
    if (autoplay && video.paused) playFilm();
  }
  function jumpTo(i) {
    const ch = CHAPTERS[i];
    if (!ch) return;
    seekTo(ch.t + (i === 0 ? 0 : 0.02), true);
    // on narrow layouts make sure the screen is on screen when the user picks a chapter above it
    const r = stage.getBoundingClientRect();
    if (r.bottom < 40 || r.top > window.innerHeight - 40) {
      stage.scrollIntoView({ behavior: motion(), block: 'center' });
    }
  }
  function nudge(dt) {
    const t = (Number.isFinite(video.currentTime) ? video.currentTime : 0) + dt;
    seekTo(t, false);
  }

  /* ────────────────────────────── volume / mute ────────────────────────────── */
  function updateVolUI() {
    const muted = video.muted || video.volume === 0;
    screen.classList.toggle('is-muted', muted);
    muteBtn.setAttribute('aria-pressed', String(muted));
    muteBtn.setAttribute('aria-label', muted ? '取消静音' : '静音');
    const v = video.muted ? 0 : video.volume;
    vol.value = String(v);
    vol.style.setProperty('--p', Math.round(v * 100) + '%');
    vol.setAttribute('aria-valuetext', Math.round(v * 100) + '%');
  }
  function toggleMute() {
    if (video.muted || video.volume === 0) {
      video.muted = false;
      if (video.volume === 0) video.volume = 0.9;
    } else {
      video.muted = true;
    }
    updateVolUI();
  }

  /* ────────────────────────────── fullscreen ────────────────────────────── */
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  function updateFsUI() {
    const on = !!fsEl();
    fsBtn.setAttribute('aria-label', on ? '退出全屏' : '全屏');
    fsBtn.setAttribute('aria-pressed', String(on));
  }
  async function toggleFullscreen() {
    try {
      if (fsEl()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        return;
      }
      if (screen.requestFullscreen) await screen.requestFullscreen();
      else if (screen.webkitRequestFullscreen) screen.webkitRequestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    } catch (e) { /* ignore: user gesture / unsupported */ }
  }
  document.addEventListener('fullscreenchange', updateFsUI);
  document.addEventListener('webkitfullscreenchange', updateFsUI);

  /* ────────────────────────────── source selection ────────────────────────────── */
  let srcKind = 'probing'; // probing | local | remote | fail
  let srcToken = 0;

  function localCandidates() {
    const out = [];
    const add = (href, name) => {
      if (!href || out.some(x => x.url === href)) return;
      out.push({ url: href, name });
    };
    try {
      // the local viewer server (npm run view) serves /film.mp4 from film/film.mp4
      add(new URL('/film.mp4', location.href).href, '/film.mp4');
      // static hosting (repo root = site root, or a sub-path): film/film.mp4 next to viewer/
      add(new URL('../film/film.mp4', location.href).href, 'film/film.mp4');
      add(new URL('../film.mp4', location.href).href, 'film.mp4');
    } catch (e) { /* ignore */ }
    return out;
  }

  async function probeLocal(url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: { Range: 'bytes=0-0' },
        cache: 'no-store',
        signal: ctrl.signal
      });
      if (!res.ok) return false; // 404 JSON from the local server → not there
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('json') || ct.includes('text/html')) return false;
      if (res.body && res.body.cancel) { try { await res.body.cancel(); } catch (e) {} }
      return true;
    } catch (e) {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  function setBadge(state, text) {
    badge.dataset.state = state;
    badge.textContent = text;
  }
  function setSourceLine(state, text) {
    sourceLine.dataset.state = state;
    sourceText.textContent = text;
  }

  function stopVideo() {
    try { video.pause(); } catch (e) {}
    try { video.removeAttribute('src'); video.load(); } catch (e) {}
    screen.classList.remove('is-playing');
    stage.classList.remove('is-started');
    playing = false; stopLoop(); setPlayLabels(false);
    buffering.hidden = true;
  }

  function useLocal(c) {
    srcKind = 'local';
    setBadge('local', '\u25cf LOCAL \u00b7 film.mp4');
    setSourceLine('local', '正在播放：本地 film.mp4（' + c.name + '）\u00b7 可离线');
    stageErr.hidden = true;
    video.src = c.url;
    try { video.load(); } catch (e) {}
  }
  function useRemote() {
    srcKind = 'remote';
    setBadge('remote', '\u25cb ONLINE \u00b7 RELEASE');
    setSourceLine('remote', '未找到本地成片 \u2192 GitHub Release 在线流（下载后可离线）');
    stageErr.hidden = true;
    video.src = REMOTE_URL;
    try { video.load(); } catch (e) {}
  }
  function showFail() {
    srcKind = 'fail';
    setBadge('fail', '\u2715 NO SIGNAL');
    setSourceLine('fail', '未找到本地成片，在线流也不可用 \u2014 运行 npm run fetch 或打开 Release 下载');
    stageErr.hidden = false;
    buffering.hidden = true;
    screen.classList.remove('is-playing');
    playing = false; stopLoop(); setPlayLabels(false);
  }

  // Find the local master without noisy failed requests where we can:
  //  · npm run view (localhost) exposes /health { film: { exists } } → ask it, no 404s;
  //  · GitHub Pages can never host film/*.mp4 (git-ignored) → go straight to the Release stream;
  //  · any other static host → probe /film.mp4, film/film.mp4, film.mp4.
  async function findLocal() {
    const host = location.hostname;
    if (host === '127.0.0.1' || host === 'localhost' || host === '[::1]') {
      try {
        const r = await fetch(new URL('/health', location.href).href, { cache: 'no-store' });
        if (r.ok) {
          const j = await r.json().catch(() => null);
          if (j && j.film != null) {
            const exists = typeof j.film === 'object' ? !!j.film.exists : !!j.film;
            if (exists) return { url: new URL('/film.mp4', location.href).href, name: '/film.mp4' };
            return null;
          }
        }
      } catch (e) { /* not the viewer server — fall through to probing */ }
    }
    if (/\.github\.io$/i.test(host)) return null;
    for (const c of localCandidates()) {
      if (await probeLocal(c.url)) return c;
    }
    return null;
  }

  async function initSource() {
    const my = ++srcToken;
    srcKind = 'probing';
    setBadge('probing', '\u2026 PROBING');
    setSourceLine('probing', '正在检查本地成片 film/film.mp4 \u2026');
    stageErr.hidden = true;
    stopVideo();
    let local = null;
    try { local = await findLocal(); } catch (e) { local = null; }
    if (my !== srcToken) return;
    if (local) { useLocal(local); return; }
    useRemote();
  }

  /* ────────────────────────────── video events ────────────────────────────── */
  video.addEventListener('error', () => {
    if (srcKind !== 'local' && srcKind !== 'remote') return;
    buffering.hidden = true;
    if (srcKind === 'local') useRemote();
    else if (srcKind === 'remote') showFail();
  });
  video.addEventListener('loadedmetadata', () => { syncUI(); });
  video.addEventListener('durationchange', () => { syncUI(); });
  video.addEventListener('timeupdate', () => { if (!seekDragging) syncUI(); });
  video.addEventListener('seeked', () => { syncUI(); });
  video.addEventListener('play', () => {
    playing = true; srcKind = srcKind; // no-op, keeps state explicit
    screen.classList.add('is-playing');
    stage.classList.add('is-started');
    setPlayLabels(true);
    buffering.hidden = true;
    startLoop();
  });
  video.addEventListener('pause', () => {
    playing = false; stopLoop();
    screen.classList.remove('is-playing');
    setPlayLabels(false);
    syncUI();
  });
  video.addEventListener('ended', () => {
    playing = false; stopLoop();
    screen.classList.remove('is-playing');
    setPlayLabels(false);
    syncUI();
  });
  video.addEventListener('waiting', () => { if (srcKind === 'remote' || (video.currentTime || 0) > 0.05) buffering.hidden = false; });
  video.addEventListener('playing', () => { buffering.hidden = true; });
  video.addEventListener('canplay', () => { buffering.hidden = true; });

  /* ────────────────────────────── controls ────────────────────────────── */
  let seekDragging = false;
  seek.addEventListener('pointerdown', () => { seekDragging = true; });
  window.addEventListener('pointerup', () => { seekDragging = false; });
  window.addEventListener('pointercancel', () => { seekDragging = false; });
  seek.addEventListener('input', () => {
    const t = Math.max(0, Math.min(DUR, parseFloat(seek.value) || 0));
    paint(t);
  });
  seek.addEventListener('change', () => {
    const t = Math.max(0, Math.min(DUR - 0.04, parseFloat(seek.value) || 0));
    seekDragging = false;
    try { video.currentTime = t; } catch (e) {}
    paint(t);
  });

  vol.addEventListener('input', () => {
    const v = Math.max(0, Math.min(1, parseFloat(vol.value) || 0));
    video.volume = v;
    if (v > 0) video.muted = false; else video.muted = true;
    updateVolUI();
  });
  muteBtn.addEventListener('click', toggleMute);
  fsBtn.addEventListener('click', toggleFullscreen);
  playBtn.addEventListener('click', togglePlay);
  bigPlay.addEventListener('click', togglePlay);
  playHero.addEventListener('click', () => {
    togglePlay();
    const r = stage.getBoundingClientRect();
    if (r.bottom > window.innerHeight || r.top < 0) stage.scrollIntoView({ behavior: motion(), block: 'center' });
  });
  stage.addEventListener('click', (e) => {
    if (e.target.closest('button, a, .stage-err')) return;
    togglePlay();
  });
  retryBtn.addEventListener('click', () => { initSource(); });

  /* ────────────────────────────── keyboard ────────────────────────────── */
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (zoom && zoom.open) return; // the lightbox handles its own keys (Esc closes)
    const t = e.target;
    const tag = t && t.tagName ? t.tagName : '';
    if (t && (t.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT')) return;
    const onControl = t && t.closest ? !!t.closest('button, a, summary') : false;
    switch (e.key) {
      case ' ':
      case 'Spacebar':
        if (onControl) return; // keep native button / link activation for keyboard users
        e.preventDefault();
        togglePlay();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        nudge(-5);
        break;
      case 'ArrowRight':
        e.preventDefault();
        nudge(5);
        break;
      case 'f': case 'F':
        e.preventDefault();
        toggleFullscreen();
        break;
      case 'm': case 'M':
        e.preventDefault();
        toggleMute();
        break;
      case 'Home':
        if (!onControl) { e.preventDefault(); seekTo(0, false); }
        break;
      case 'End':
        if (!onControl) { e.preventDefault(); seekTo(DUR - 0.1, false); }
        break;
      default:
        break;
    }
  });

  /* ────────────────────────────── lightbox ────────────────────────────── */
  function openZoom() {
    if (!zoom || !zoom.showModal) return;
    if (zoom.open) return;
    try { zoom.showModal(); } catch (e) {}
  }
  function closeZoom() {
    if (!zoom || !zoom.open) return;
    if (zoom.close) zoom.close(); else zoom.removeAttribute('open');
  }
  if (contactOpen) contactOpen.addEventListener('click', openZoom);
  if (zoomClose) zoomClose.addEventListener('click', closeZoom);
  if (zoom) zoom.addEventListener('click', (e) => { if (e.target === zoom) closeZoom(); });

  /* ────────────────────────────── copy buttons ────────────────────────────── */
  let toastTimer = 0;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 1900);
  }
  async function copyText(text, btn) {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); ok = true; }
    } catch (e) { ok = false; }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.left = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch (e) { ok = false; }
    }
    showToast(ok ? 'COPIED \u2014 已复制到剪贴板' : 'COPY FAILED \u2014 请手动选择文本');
    if (ok && btn) {
      if (!btn.dataset.label) btn.dataset.label = btn.textContent;
      btn.classList.add('is-done');
      btn.textContent = 'COPIED \u2713';
      clearTimeout(btn._t);
      btn._t = setTimeout(() => { btn.classList.remove('is-done'); btn.textContent = btn.dataset.label; }, 1700);
    }
  }
  $$('.copy').forEach(b => b.addEventListener('click', () => copyText(b.dataset.copy || '', b)));

  /* ────────────────────────────── media session (nice-to-have) ────────────────────────────── */
  try {
    if ('mediaSession' in navigator && typeof MediaMetadata === 'function') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'world.execute(me); \u2014 v10 full film',
        artist: 'Mili \u00b7 fan-made procedural 3D film',
        album: 'world.execute(me); \u00b7 LOCAL CINEMA',
        artwork: [{ src: new URL('poster.jpg', location.href).href, sizes: '1600x900', type: 'image/jpeg' }]
      });
    }
  } catch (e) { /* ignore */ }

  /* ────────────────────────────── init ────────────────────────────── */
  function init() {
    buildChapters();
    vidInit();
    paint(0);
    updateVolUI();
    setPlayLabels(false);
    updateFsUI();
    initSource();
  }
  function vidInit() {
    try { video.volume = 0.9; video.muted = false; } catch (e) {}
    vol.value = '0.9';
  }
  init();
})();

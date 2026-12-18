#!/usr/bin/env node
// renderer/render.mjs — deterministic local MP4 renderer for world.execute(me); (v10, 0–213.4 s)
//
//   npm run render                                        full film: 6402 frames → out/…mp4
//   node renderer/render.mjs --start 2700 --end 2706 --workers 1 --out out/_smoke.mp4
//   node renderer/render.mjs --start 0 --end 900 --no-encode     (frames only, out/frames)
//   node renderer/render.mjs --encode-only --out out/film.mp4    (encode existing frames)
//
// How it works: serves ./src on a local port, opens src/stage_v2.html?render=1 in headless
// Chromium (Playwright), calls window.MV.renderAt(t) + capturePNG() for every frame, saves
// out/frames/f_00000.png…, then muxes with ffmpeg to H.264 High@4.2 / yuv420p / CRF 15 / slow /
// 30 fps + AAC 320 kbps / 48 kHz / faststart — the same recipe as the published film.
//
// Encoder: ffmpeg-static (installed by npm install), else FFMPEG_PATH, else ffmpeg on PATH.
// Browser: Playwright's bundled Chromium, else system Microsoft Edge, else system Google Chrome.
//
// Full film: 6402 frames, 213.4 s (audio: src/audio/master_v10_full.m4a). Partial ranges render
// only their frames and cut the audio at start/30 s. Frames are deleted after a successful
// encode unless --keep-frames is given (full run ≈ 19 GB of PNGs).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { REPO_ROOT, parseCli, fmtBytes, isHelp } from '../tools/lib/cli-util.mjs';
import { startStaticServer } from '../tools/lib/static-server.mjs';

const FPS = 30;
const TOTAL_FRAMES = 6402;
const DURATION = 213.4;
const SRC = path.join(REPO_ROOT, 'src');
const DEFAULT_OUT = path.join(REPO_ROOT, 'out', 'world.execute(me)_v10_full_213s_1080p30.mp4');
const DEFAULT_FRAMES = path.join(REPO_ROOT, 'out', 'frames');
const DEFAULT_AUDIO = path.join(SRC, 'audio', 'master_v10_full.m4a');

const HELP = `
world.execute(me); — local renderer (npm run render)

Usage:
  npm run render [-- options]
  node renderer/render.mjs [options]

Core options:
  --start <frame>      first frame, inclusive        (default 0; frame 0 = t 0.000 s)
  --end <frame>        last frame, exclusive         (default ${TOTAL_FRAMES}; 0–${TOTAL_FRAMES} = ${DURATION} s)
  --workers <n>        parallel browser pages         (default 2)
  --out <file>         output MP4                     (default out/world.execute(me)_v10_full_213s_1080p30.mp4)
  --crf <n>            x264 constant rate factor      (default 15 — same as the published film)
  --step <n>           render every n-th frame        (default 1; output fps = 30/n, e.g. --step 3 → 10 fps draft)
  --no-encode          render PNG frames only (out/frames); do not run ffmpeg
  --encode-only        skip rendering; encode frames that already exist in the frames directory
  --keep-frames        keep out/frames after a successful encode (default: deleted; full run ≈ 19 GB)
  --frames-dir <dir>   where PNG frames go            (default out/frames)
  --audio <file>       soundtrack                     (default src/audio/master_v10_full.m4a)
  --browser <name>     auto | chromium | msedge | chrome   (default auto: bundled Chromium → Edge → Chrome)
  --port <n>           local static-server port       (default: a free port)
  --help, -h           show this help

Examples:
  node renderer/render.mjs                                     # full 6402-frame film (~10–15 min, 2 workers)
  node renderer/render.mjs --start 2700 --end 2706 --workers 1 --out out/_smoke.mp4
                                                               # 6 frames / 0.2 s; audio starts at 90.0 s
  node renderer/render.mjs --start 0 --end 900 --no-encode      # frames only → out/frames/f_00000…00899.png
  node renderer/render.mjs --encode-only --out out/film.mp4     # encode existing frames (same --start/--end/--step)

Notes:
  • Frame files are numbered relative to the range: k = (frame - start) / step → f_00000.png …
    so partial renders and --encode-only stay simple; the audio offset is start / 30 s.
  • Output parameters (full film): 1920×1080, 30 fps CFR, H.264 High@4.2, preset slow, CRF 15,
    yuv420p / BT.709, GOP 60 / bf 3 / refs 4, AAC 320 kbps 48 kHz stereo, +faststart.
  • Dependencies: npm install (playwright + ffmpeg-static). No Chromium download needed if
    Microsoft Edge or Google Chrome is installed (npx playwright install chromium for bundled).
  • ffmpeg resolution: ffmpeg-static -> FFMPEG_PATH -> ffmpeg on PATH.
  • Rendering is deterministic: the same t always yields the same frame; no network/timers.
  • Temporary frames: about 19 GB for the full film; disk space is checked up front.
`.trimStart();

function fail(msg, code = 1) {
  console.error(`\n[render] ✗ ${msg}\n`);
  process.exit(code);
}
function log(...a) { console.log('[render]', ...a); }

function parseIntArg(v, name, { min = -Infinity, max = Infinity } = {}) {
  const n = Number(v);
  if (!Number.isFinite(n) || !Number.isInteger(n)) throw new Error(`--${name} must be an integer (got "${v}")`);
  if (n < min || n > max) throw new Error(`--${name} must be between ${min} and ${max} (got ${n})`);
  return n;
}

// ------------------------------------------------------------------ ffmpeg
async function resolveFfmpeg() {
  // 1) explicit FFMPEG_PATH
  const envPath = process.env.FFMPEG_PATH;
  if (envPath) {
    if (fs.existsSync(envPath)) return { path: envPath, source: 'FFMPEG_PATH' };
    log(`FFMPEG_PATH="${envPath}" does not exist — ignoring it.`);
  }
  // 2) ffmpeg-static (npm install)
  try {
    const mod = await import('ffmpeg-static');
    const p = mod.default || mod;
    if (typeof p === 'string' && p && fs.existsSync(p)) return { path: p, source: 'ffmpeg-static' };
  } catch { /* not installed */ }
  // 3) ffmpeg on PATH
  try {
    const r = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
    if (r.status === 0 && !r.error) return { path: 'ffmpeg', source: 'PATH' };
  } catch { /* ignore */ }
  return null;
}

function ffmpegVersion(ffmpegPath) {
  try {
    const r = spawnSync(ffmpegPath, ['-version'], { encoding: 'utf8', timeout: 15000 });
    const line = (r.stdout || '').split(/\r?\n/)[0] || '';
    return line.replace(/^ffmpeg version\s*/i, '').slice(0, 80);
  } catch { return ''; }
}

// ------------------------------------------------------------------ browser
const CHROME_ARGS = [
  // software 2D canvas: avoids Chrome's GPU Canvas2D gradient dithering (which read as faint
  // horizontal stripes in dark areas); WebGL post-processing stays on the GPU.
  '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist',
  '--disable-accelerated-2d-canvas', '--disable-frame-rate-limit', '--disable-gpu-vsync',
  '--hide-scrollbars', '--force-color-profile=srgb', '--disable-background-timer-throttling',
  '--autoplay-policy=no-user-gesture-required',
];

async function launchBrowser(pref) {
  let pw;
  try {
    pw = await import('playwright');
  } catch (e) {
    const err = new Error('The "playwright" package is not installed. Run "npm install" in the repository root first.');
    err.hint = true;
    throw err;
  }
  const { chromium } = pw;
  const tries = [];
  if (pref === 'auto' || pref === 'chromium') tries.push({ name: 'Playwright Chromium (bundled)', opts: {} });
  if (pref === 'auto' || pref === 'msedge') tries.push({ name: 'system Microsoft Edge', opts: { channel: 'msedge' } });
  if (pref === 'auto' || pref === 'chrome') tries.push({ name: 'system Google Chrome', opts: { channel: 'chrome' } });
  if (!tries.length) throw new Error(`Unknown --browser "${pref}" (use auto | chromium | msedge | chrome)`);

  const notes = [];
  for (const t of tries) {
    try {
      const browser = await chromium.launch({ headless: true, args: CHROME_ARGS, ...t.opts });
      return { browser, name: t.name, notes };
    } catch (e) {
      const first = String(e && e.message || e).split(/\r?\n/)[0].slice(0, 140);
      notes.push(`${t.name}: ${first}`);
      log(`browser: ${t.name} unavailable — ${first}`);
    }
  }
  const err = new Error(
    'No usable browser found.\n' +
    '  • Bundled Chromium: run "npx playwright install chromium" (or "npm run setup:browser")\n' +
    '  • or install Microsoft Edge / Google Chrome, or pass --browser msedge|chrome\n' +
    '  Attempts:\n' + notes.map((n) => '    - ' + n).join('\n')
  );
  err.hint = true;
  throw err;
}

// ------------------------------------------------------------------ main
async function main() {
  let args;
  try {
    args = parseCli(process.argv.slice(2), {
      boolean: ['no-encode', 'encode-only', 'keep-frames', 'help'],
      value: ['start', 'end', 'step', 'workers', 'crf', 'out', 'frames-dir', 'audio', 'browser', 'port'],
    });
  } catch (e) {
    fail(`${e.message}\nRun "npm run render -- --help" for usage.`, 2);
  }
  if (isHelp(args.flags, process.argv)) { process.stdout.write(HELP); return; }

  const noEncode = args.flags.has('no-encode');
  const encodeOnly = args.flags.has('encode-only');
  const keepFrames = args.flags.has('keep-frames');
  if (noEncode && encodeOnly) fail('--no-encode and --encode-only cannot be used together.', 2);

  let start, end, step, workers, crf;
  try {
    start = args.opts.start != null ? parseIntArg(args.opts.start, 'start', { min: 0, max: TOTAL_FRAMES - 1 }) : 0;
    end = args.opts.end != null ? parseIntArg(args.opts.end, 'end', { min: 1, max: TOTAL_FRAMES }) : TOTAL_FRAMES;
    step = args.opts.step != null ? parseIntArg(args.opts.step, 'step', { min: 1, max: 30 }) : 1;
    workers = args.opts.workers != null ? parseIntArg(args.opts.workers, 'workers', { min: 1, max: 8 }) : 2;
    crf = args.opts.crf != null ? parseIntArg(args.opts.crf, 'crf', { min: 0, max: 51 }) : 15;
    if (args.opts.port != null && (!Number.isInteger(Number(args.opts.port)) || Number(args.opts.port) < 0)) throw new Error('--port must be a non-negative integer');
  } catch (e) {
    fail(`${e.message}`, 2);
  }
  if (end <= start) fail(`--end (${end}) must be greater than --start (${start}).`, 2);

  const count = Math.ceil((end - start) / step);
  const outFps = FPS / step;
  const startSec = start / FPS;
  const dur = count / outFps;
  const outPath = args.opts.out ? path.resolve(process.cwd(), args.opts.out) : DEFAULT_OUT;
  const framesDir = args.opts['frames-dir'] ? path.resolve(process.cwd(), args.opts['frames-dir']) : DEFAULT_FRAMES;
  const audioPath = args.opts.audio ? path.resolve(process.cwd(), args.opts.audio) : DEFAULT_AUDIO;
  const browserPref = args.opts.browser || 'auto';
  const frameName = (k) => `f_${String(k).padStart(5, '0')}.png`;

  const rangeLabel = `${start}–${end}${step > 1 ? ` step ${step}` : ''}`;
  console.log('');
  console.log('  world.execute(me);  —  local renderer (v10, 0–213.4 s)');
  console.log('  ─────────────────────────────────────────────────────────────');
  console.log(`  range      frames ${rangeLabel}  →  ${count} frame${count === 1 ? '' : 's'} @ ${outFps} fps  =  ${dur.toFixed(3)} s`);
  console.log(`  audio      ${path.relative(REPO_ROOT, audioPath) || audioPath}  (offset ${startSec.toFixed(3)} s, cut ${dur.toFixed(3)} s)`);
  console.log(`  output     ${outPath}`);
  console.log(`  frames dir ${framesDir}`);
  console.log(`  encode     ${noEncode ? 'off (--no-encode)' : encodeOnly ? 'on (--encode-only, render skipped)' : `on — CRF ${crf}, slow, High@4.2, AAC 320k, faststart`}`);
  console.log('');

  // ---- ffmpeg (needed for encoding) ----
  let ffmpeg = null;
  if (!noEncode) {
    ffmpeg = await resolveFfmpeg();
    if (!ffmpeg) {
      fail('ffmpeg not found.\n  • run "npm install" (installs ffmpeg-static)\n  • or set FFMPEG_PATH=/path/to/ffmpeg\n  • or put ffmpeg on your PATH', 1);
    }
    console.log(`  ffmpeg     ${ffmpeg.path}  [${ffmpeg.source}]${ffmpegVersion(ffmpeg.path) ? `  (${ffmpegVersion(ffmpeg.path)})` : ''}`);
  }

  // ---- validate inputs ----
  fs.mkdirSync(framesDir, { recursive: true });
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  if (!noEncode) {
    if (!fs.existsSync(audioPath)) {
      fail(`soundtrack not found: ${audioPath}\n  Expected src/audio/master_v10_full.m4a in the repository.`, 1);
    }
  }

  // ---- existing frames for encode-only ----
  if (encodeOnly) {
    const missing = [];
    for (let k = 0; k < count; k++) if (!fs.existsSync(path.join(framesDir, frameName(k)))) missing.push(k);
    if (missing.length) {
      fail(`--encode-only: ${missing.length} of ${count} frame(s) missing in ${framesDir}\n` +
        `  first missing: ${missing.slice(0, 10).map((k) => frameName(k)).join(', ')}${missing.length > 10 ? ', …' : ''}\n` +
        `  render them first:  node renderer/render.mjs --start ${start} --end ${end}${step > 1 ? ` --step ${step}` : ''} --no-encode`, 1);
    }
    console.log(`  frames     ${count} PNG(s) found in ${framesDir} — encoding only`);
  }

  // ---- disk space advice (frames ≈ 3 MB each) ----
  if (!encodeOnly && !noEncode) {
    const est = count * 2.9 * 1024 * 1024;
    if (est > 2 * 1024 * 1024 * 1024) {
      let free = null;
      try { const sf = fs.statfsSync(framesDir); free = Number(sf.bavail) * Number(sf.bsize); } catch {}
      console.log(`  temp disk  ≈ ${fmtBytes(est)} of PNG frames (auto-deleted after encoding unless --keep-frames)` +
        (free != null ? `; free on target volume: ${fmtBytes(free)}` : ''));
      if (free != null && free < est * 1.15) {
        fail(`not enough free disk space for ${count} PNG frames (need ≈ ${fmtBytes(est * 1.15)}, free ${fmtBytes(free)}).\n` +
          `  free space, or render in chunks, e.g. --start 0 --end 3200 --keep-frames then --start 3200 --end 6402.`, 1);
      }
    }
  }

  const tAll0 = Date.now();
  let browser = null;
  let srv = null;
  let framesDone = false;

  // interrupt: best-effort cleanup, no orphan browser
  const onSig = () => {
    console.error('\n[render] interrupted — closing browser / server …');
    try { srv && srv.close(); } catch {}
    try { browser && browser.close(); } catch {}
    setTimeout(() => process.exit(130), 300);
  };
  process.once('SIGINT', onSig);
  process.once('SIGTERM', onSig);

  try {
    // ============================================================ render frames
    if (!encodeOnly) {
      const t0 = Date.now();
      const b = await launchBrowser(browserPref);
      browser = b.browser;
      console.log(`  browser    ${b.name}`);
      srv = await startStaticServer({ root: SRC, port: args.opts.port != null ? Number(args.opts.port) : 0, tries: 20 });
      console.log(`  server     ${srv.url}  (root: src/)`);
      const pageErrors = [];
      const pages = [];
      const wcount = Math.min(workers, count);
      try {
        for (let w = 0; w < wcount; w++) {
          const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
          page.on('pageerror', (e) => {
            const msg = `[w${w}] ${e.message}`;
            pageErrors.push(msg);
            console.error(`  [pageerror] ${msg}`);
          });
          page.on('console', (m) => {
            if (m.type() === 'error') {
              const t = m.text();
              if (!/favicon|Failed to load resource/i.test(t)) console.error(`  [w${w} console.error] ${t}`);
            }
          });
          await page.goto(`http://127.0.0.1:${srv.port}/stage_v2.html?render=1`, { waitUntil: 'load', timeout: 180000 });
          await page.waitForFunction(() => window.MV && window.MV.ready === true, { timeout: 180000 });
          pages.push({ page, w });
        }
        const info = await pages[0].page.evaluate(() => ({
          fps: window.MV.fps, frames: window.MV.frames, duration: window.MV.duration,
          renderAt: typeof window.MV.renderAt, capturePNG: typeof window.MV.capturePNG,
        }));
        if (info.renderAt !== 'function' || info.capturePNG !== 'function') throw new Error('page is missing window.MV.renderAt/capturePNG');
        if (info.frames !== TOTAL_FRAMES || Math.abs(info.duration - DURATION) > 0.05) {
          console.log(`  note: engine reports ${info.frames} frames / ${info.duration} s (expected ${TOTAL_FRAMES} / ${DURATION})`);
        }
        console.log(`  engine     stage_v2.html?render=1 ready — ${info.fps} fps, ${info.frames} frames, ${info.duration} s; ${wcount} worker${wcount === 1 ? '' : 's'}`);
        console.log('');

        let next = 0;
        let done = 0;
        let failure = null;
        let lastLog = Date.now();
        const logEvery = Math.max(1, Math.min(60, Math.ceil(count / 24)));
        const report = (force = false) => {
          const now = Date.now();
          if (!force && done % logEvery !== 0 && now - lastLog < 15000) return;
          lastLog = now;
          const el = (now - t0) / 1000;
          const rate = done / Math.max(0.001, el);
          const remain = (count - done) / Math.max(0.0001, rate);
          const pct = ((done / count) * 100).toFixed(1).padStart(5);
          const cur = Math.min(end - 1, start + (Math.min(done, count - 1)) * step);
          console.log(`  [${pct}%] ${done}/${count} frames  ${rate.toFixed(2)} fps  elapsed ${Math.floor(el / 60)}:${String(Math.floor(el % 60)).padStart(2, '0')}  eta ${Math.ceil(remain)}s  (last frame f=${cur})`);
        };
        const runWorker = async ({ page, w }) => {
          while (!failure) {
            const k = next;
            if (k >= count) break;
            next += 1;
            const f = start + k * step;
            const t = f / FPS;
            const fn = path.join(framesDir, frameName(k));
            try {
              await page.evaluate((tt) => { window.MV.renderAt(tt); }, t);
              const dataUrl = await page.evaluate(() => window.MV.capturePNG());
              if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png;base64,')) throw new Error('capturePNG() did not return PNG data');
              fs.writeFileSync(fn, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
            } catch (e) {
              failure = new Error(`frame ${f} (t=${t.toFixed(3)} s) failed in worker ${w}: ${e && e.message || e}`);
              break;
            }
            done += 1;
            report(false);
          }
        };
        await Promise.all(pages.map((p) => runWorker(p)));
        if (failure) throw failure;
        report(true);
        if (pageErrors.length) {
          throw new Error(`${pageErrors.length} page error(s) occurred during rendering — frames may be broken; not encoding.\n  ` + pageErrors.slice(0, 6).join('\n  '));
        }
        const el = (Date.now() - t0) / 1000;
        console.log('');
        console.log(`  ✓ rendered ${count} frame${count === 1 ? '' : 's'} in ${el.toFixed(1)}s  (${(count / Math.max(0.001, el)).toFixed(2)} fps avg) → ${framesDir}`);
        framesDone = true;
      } finally {
        for (const p of pages) { try { await p.page.close(); } catch {} }
      }
    }

    // ============================================================ encode
    if (!noEncode) {
      const tEnc = Date.now();
      let missing = 0;
      for (let k = 0; k < count; k++) if (!fs.existsSync(path.join(framesDir, frameName(k)))) missing++;
      if (missing) throw new Error(`cannot encode: ${missing} of ${count} frame(s) missing in ${framesDir}`);

      const isFull = count === TOTAL_FRAMES && start === 0 && step === 1;
      const title = isFull
        ? 'world.execute(me); - volumetric rebuild (v10, full film 0–213.4 s)'
        : `world.execute(me); - volumetric rebuild (v10, frames ${start}–${end}${step > 1 ? ` step ${step}` : ''})`;
      const comment = isFull
        ? 'Full 0.000-213.400 s fan-made 3D reinterpretation of Mili - world.execute(me); original audio + v10 extended ending hold.'
        : `Partial render: frames ${start}-${end - 1} (${dur.toFixed(3)} s), audio from ${startSec.toFixed(3)} s.`;

      const ffArgs = [
        '-hide_banner', '-loglevel', 'warning', '-stats', '-y',
        '-framerate', String(outFps), '-start_number', '0', '-i', path.join(framesDir, 'f_%05d.png'),
        '-ss', startSec.toFixed(6), '-i', audioPath,
        '-map', '0:v:0', '-map', '1:a:0',
        '-vf', 'setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv,scale=1920:1080:flags=lanczos,format=yuv420p',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-profile:v', 'high', '-level', '4.2',
        '-g', '60', '-keyint_min', '30', '-bf', '3', '-refs', '4',
        '-x264-params', 'aq-mode=3:aq-strength=0.9:deblock=0,0:psy-rd=1.0,0.15:colorprim=bt709:transfer=bt709:colormatrix=bt709',
        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
        '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2',
        '-af', `atrim=0:${dur.toFixed(6)},asetpts=PTS-STARTPTS`,
        '-t', dur.toFixed(6), '-r', String(outFps), '-fps_mode', 'cfr', '-frames:v', String(count), '-threads', '0',
        '-movflags', '+faststart',
        '-metadata', `title=${title}`,
        '-metadata', 'artist=Mili',
        '-metadata', `comment=${comment}`,
        outPath,
      ];
      console.log('');
      console.log(`  encoding → ${outPath}`);
      console.log(`  ffmpeg   ${ffmpeg.path}  (H.264 High@4.2 / slow / CRF ${crf} / AAC 320k / faststart; ${count} frames @ ${outFps} fps, audio from ${startSec.toFixed(3)} s)`);
      console.log('');
      const r = spawnSync(ffmpeg.path, ffArgs, { stdio: 'inherit' });
      if (r.error) {
        throw new Error(`could not run ffmpeg (${ffmpeg.path}): ${r.error.message}`);
      }
      if (r.status !== 0) {
        throw new Error(`ffmpeg exited with code ${r.status}`);
      }
      let st;
      try { st = fs.statSync(outPath); } catch { throw new Error(`ffmpeg reported success but ${outPath} was not created`); }
      if (!st.size) throw new Error(`ffmpeg created an empty file: ${outPath}`);
      console.log('');
      console.log(`  ✓ encoded ${outPath}  (${fmtBytes(st.size)})  in ${((Date.now() - tEnc) / 1000).toFixed(1)}s`);
      console.log(`    ${count} frame${count === 1 ? '' : 's'} @ ${outFps} fps = ${dur.toFixed(3)} s;  video 1920×1080 H.264 High@4.2 yuv420p CRF ${crf};  audio AAC 320 kbps 48 kHz from ${startSec.toFixed(3)} s`);

      // cleanup frames after successful encode
      if (!keepFrames) {
        let removed = 0, bytes = 0;
        for (let k = 0; k < count; k++) {
          const fn = path.join(framesDir, frameName(k));
          try { bytes += fs.statSync(fn).size; fs.rmSync(fn, { force: true }); removed++; } catch {}
        }
        try { if (fs.readdirSync(framesDir).length === 0) fs.rmdirSync(framesDir); } catch {}
        console.log(`  cleaned  ${removed} PNG frame${removed === 1 ? '' : 's'} (${fmtBytes(bytes)}) from ${framesDir}`);
      } else {
        console.log(`  frames   kept in ${framesDir} (--keep-frames)`);
      }
      console.log('');
    } else {
      // --no-encode
      console.log('');
      console.log('  --no-encode: frames only. Encode them later with:');
      console.log(`    node renderer/render.mjs --encode-only --start ${start} --end ${end}${step > 1 ? ` --step ${step}` : ''} --out "${outPath}" --crf ${crf}`);
      try {
        let bytes = 0; for (let k = 0; k < count; k++) { try { bytes += fs.statSync(path.join(framesDir, frameName(k))).size; } catch {} }
        console.log(`  frames: ${count} PNG (${fmtBytes(bytes)}) in ${framesDir}`);
      } catch {}
      console.log('');
    }

    console.log(`  done in ${((Date.now() - tAll0) / 1000).toFixed(1)}s`);
    console.log('');
  } catch (e) {
    const msg = e && e.message || String(e);
    console.error(`\n[render] ✗ ${msg}\n`);
    if (e && e.hint === true) {
      // hint already included in the message
    } else if (/ENOSPC|no space/i.test(msg)) {
      console.error('  hint: free disk space (frames are ≈ 19 GB for the full film; use --keep-frames only if you need them).');
    } else if (/EADDRINUSE/i.test(msg)) {
      console.error('  hint: pass --port <n> to choose a static-server port.');
    }
    if (!encodeOnly && !framesDone) console.error('  (frames already written are kept in ' + framesDir + ' for inspection / --encode-only)');
    process.exitCode = 1;
  } finally {
    process.removeListener('SIGINT', onSig);
    process.removeListener('SIGTERM', onSig);
    try { if (srv) await srv.close(); } catch {}
    try { if (browser) await browser.close(); } catch {}
  }
}

main().catch((e) => {
  console.error('[render] fatal:', e && e.stack || e);
  process.exit(1);
});

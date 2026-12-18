// Deterministic frame renderer + H.264/AAC mux for the complete run (0–211.900 s)
// and the standalone continuation (60.000–211.900 s).
//
// Usage:
//   node work/render/render_full.mjs --workers 2 --no-encode       # render all 6357 frames
//   node work/render/render_full.mjs --workers 2 --start 0 --end 1800 --no-encode
//   node work/render/render_full.mjs --encode-only --mode both
//   node work/render/render_full.mjs --encode-only --mode after
//   node work/render/render_full.mjs --encode-only --mode full
//
// Keep the process at BelowNormal priority on Windows to leave the desktop responsive:
//   pwsh -Command "$p=Get-Process -Id $PID; $p.PriorityClass='BelowNormal'; node work/render/render_full.mjs ..."
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { startServer } from './serve.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const FRAMES = path.join(__dirname, 'frames_full');
const OUTDIR = path.join(__dirname, 'audio');
fs.mkdirSync(FRAMES, { recursive: true });

const argv = process.argv.slice(2);
const getArg = (name, def = null) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : def; };
const hasArg = (name) => argv.includes('--' + name);
const workers = Number(getArg('workers', 2));
const start = Number(getArg('start', 0));
const end = Number(getArg('end', 6357));
const fps = 30;
const step = Number(getArg('step', 1));
const encodeOnly = hasArg('encode-only');
const noEncode = hasArg('no-encode');
const skipExisting = hasArg('skip-existing');
const mode = getArg('mode', 'both');           // both | full | after
const crf = getArg('crf', '15');
const fullOut = path.join(ROOT, 'world.execute(me)_full_1080p30.mp4');
const afterOut = path.join(ROOT, 'world.execute(me)_after60_1080p30.mp4');
const fullAudio = path.join(OUTDIR, 'master_full.wav');
const afterAudio = path.join(OUTDIR, 'master_after60.wav');

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const frameName = (f) => `f_${String(f).padStart(5, '0')}.png`;

async function renderFrames() {
  const t0 = Date.now();
  const { server, port } = await startServer(4321 + Math.floor(Math.random() * 300));
  const browser = await chromium.launch({
    channel: 'msedge', headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync', '--hide-scrollbars', '--force-color-profile=srgb', '--disable-background-timer-throttling'],
  });
  let next = start;
  let done = 0, skipped = 0;
  const total = Math.ceil((end - start) / step);
  const pages = [];
  for (let w = 0; w < workers; w++) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => console.log(`[w${w} pageerror]`, e.message));
    await page.goto(`http://127.0.0.1:${port}/stage_full.html?render=1`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.MV && window.MV.ready === true, { timeout: 60000 });
    pages.push({ page, w });
  }
  console.log(`render: ${start}..${end} step ${step} with ${workers} workers → ${FRAMES}`);
  const runWorker = async ({ page, w }) => {
    while (true) {
      const f = next;
      if (f >= end) break;
      next += step;
      const fn = path.join(FRAMES, frameName(f));
      if (skipExisting && fs.existsSync(fn)) { skipped++; done++; continue; }
      const t = f / fps;
      let dataUrl;
      try {
        await page.evaluate((tt) => window.MV.renderAt(tt), t);
        dataUrl = await page.evaluate(() => window.MV.capturePNG());
      } catch (e) {
        console.error(`[w${w}] frame ${f} failed:`, e.message);
        throw e;
      }
      const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
      fs.writeFileSync(fn, buf);
      done++;
      if (done % 60 === 0 || done === total) {
        const el = (Date.now() - t0) / 1000;
        const rate = done / el;
        const remain = (total - done) / Math.max(0.001, rate);
        console.log(`  ${done}/${total} frames  ${rate.toFixed(2)} fps  elapsed ${el.toFixed(0)}s  eta ${remain.toFixed(0)}s  (last f=${f})`);
      }
    }
  };
  await Promise.all(pages.map(p => runWorker(p)));
  await browser.close();
  server.close();
  console.log(`frames done in ${((Date.now() - t0) / 1000).toFixed(1)}s (skipped ${skipped})`);
}

function encodeOne({ out, audio, startFrame, frames, dur, title, comment }) {
  if (!fs.existsSync(audio)) { console.error('missing audio:', audio); process.exit(1); }
  // verify all frames exist
  const missing = [];
  for (let i = 0; i < frames; i++) {
    if (!fs.existsSync(path.join(FRAMES, frameName(startFrame + i)))) missing.push(startFrame + i);
  }
  if (missing.length) {
    console.error('missing frames:', missing.length, missing.slice(0, 12));
    process.exit(1);
  }
  const args = [
    '-hide_banner', '-y',
    '-framerate', '30', '-start_number', String(startFrame), '-i', path.join(FRAMES, 'f_%05d.png'),
    '-i', audio,
    '-map', '0:v:0', '-map', '1:a:0',
    '-vf', 'setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv,scale=1920:1080:flags=lanczos,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-profile:v', 'high', '-level', '4.2',
    '-g', '60', '-keyint_min', '30', '-bf', '3', '-refs', '4',
    '-x264-params', 'aq-mode=3:aq-strength=0.9:deblock=0,0:psy-rd=1.0,0.15:colorprim=bt709:transfer=bt709:colormatrix=bt709',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
    '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2',
    '-af', `atrim=0:${dur},asetpts=PTS-STARTPTS`,
    '-t', String(dur), '-r', '30', '-fps_mode', 'cfr', '-frames:v', String(frames), '-threads', '6',
    '-movflags', '+faststart',
    '-metadata', `title=${title}`,
    '-metadata', 'artist=Mili',
    '-metadata', `comment=${comment}`,
    out,
  ];
  console.log('encoding →', out);
  const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
  if (r.status !== 0) { console.error('ffmpeg failed', r.status); process.exit(1); }
  console.log('encoded:', out, fs.statSync(out).size, 'bytes');
}

async function main() {
  const t0 = Date.now();
  if (!encodeOnly) {
    await renderFrames();
  }
  if (!noEncode) {
    if (mode === 'both' || mode === 'full') {
      encodeOne({
        out: fullOut, audio: fullAudio, startFrame: 0, frames: 6357, dur: 211.9,
        title: 'world.execute(me); — complete visual (fan-made)',
        comment: 'Procedural fan-made visual for the complete 211.900 s run of Mili — world.execute(me); original audio.',
      });
    }
    if (mode === 'both' || mode === 'after') {
      encodeOne({
        out: afterOut, audio: afterAudio, startFrame: 1800, frames: 4557, dur: 151.9,
        title: 'world.execute(me); — after 60.000 s (fan visual)',
        comment: 'Procedural fan-made visual for 60.000–211.900 s of Mili — world.execute(me); original audio, continuation from the first-60 cut.',
      });
    }
  }
  console.log('total', ((Date.now() - t0) / 1000).toFixed(1), 's');
}
main().catch(e => { console.error(e); process.exit(1); });

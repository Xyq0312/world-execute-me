// Deterministic frame renderer + H.264/AAC mux.
// Usage:
//   node work/render/render.mjs                (render all 1800 frames + encode)
//   node work/render/render.mjs --workers 4 --start 0 --end 1800 --no-encode
//   node work/render/render.mjs --encode-only
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { startServer } from './serve.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const FRAMES = path.join(__dirname, 'frames');
const STILLS = path.join(__dirname, '..', 'stills');
fs.mkdirSync(FRAMES, { recursive: true });
fs.mkdirSync(STILLS, { recursive: true });

const argv = process.argv.slice(2);
const getArg = (name, def = null) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : def; };
const hasArg = (name) => argv.includes('--' + name);
const workers = Number(getArg('workers', 4));
const start = Number(getArg('start', 0));
const end = Number(getArg('end', 1800));
const fps = 30;
const step = Number(getArg('step', 1));
const encodeOnly = hasArg('encode-only');
const noEncode = hasArg('no-encode');
const outName = getArg('out', 'world.execute(me)_first60_1080p30.mp4');
const crf = getArg('crf', '15');
const tag = getArg('tag', '');
const master = path.join(__dirname, 'audio', 'master_60s.wav');
const outPath = path.join(ROOT, outName);

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function main() {
  const t0 = Date.now();
  if (!encodeOnly) {
    const { server, port } = await startServer(4321 + Math.floor(Math.random() * 200));
    const browser = await chromium.launch({
      channel: 'msedge', headless: true,
      args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync', '--hide-scrollbars', '--force-color-profile=srgb', '--disable-background-timer-throttling'],
    });
    let next = start;
    let done = 0;
    const total = Math.ceil((end - start) / step);
    const pages = [];
    for (let w = 0; w < workers; w++) {
      const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
      page.on('pageerror', e => console.log(`[w${w} pageerror]`, e.message));
      await page.goto(`http://127.0.0.1:${port}/stage.html?render=1`, { waitUntil: 'load' });
      await page.waitForFunction(() => window.MV && window.MV.ready === true, { timeout: 60000 });
      pages.push({ page, w });
    }
    console.log(`render: ${start}..${end} step ${step} with ${workers} workers → ${FRAMES}`);
    const runWorker = async ({ page, w }) => {
      while (true) {
        const f = next;
        if (f >= end) break;
        next += step;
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
        const fn = `f_${String(f).padStart(5, '0')}${tag ? '_' + tag : ''}.png`;
        fs.writeFileSync(path.join(FRAMES, fn), buf);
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
    console.log(`frames done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  if (!noEncode) {
    // verify frames exist for full range when encoding full film
    if (start === 0 && end === 1800 && step === 1) {
      const missing = [];
      for (let f = 0; f < 1800; f++) {
        if (!fs.existsSync(path.join(FRAMES, `f_${String(f).padStart(5, '0')}.png`))) missing.push(f);
      }
      if (missing.length) { console.error('missing frames:', missing.slice(0, 20), '... total', missing.length); process.exit(1); }
    }
    if (!fs.existsSync(master)) { console.error('missing master audio:', master); process.exit(1); }
    const args = [
      '-hide_banner', '-y',
      '-framerate', '30', '-start_number', '0', '-i', path.join(FRAMES, 'f_%05d.png'),
      '-i', master,
      '-map', '0:v:0', '-map', '1:a:0',
      '-vf', 'setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv,scale=1920:1080:flags=lanczos,format=yuv420p',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-profile:v', 'high', '-level', '4.2',
      '-g', '60', '-keyint_min', '30', '-bf', '3', '-refs', '4',
      '-x264-params', 'aq-mode=3:aq-strength=0.9:deblock=0,0:psy-rd=1.0,0.15:colorprim=bt709:transfer=bt709:colormatrix=bt709',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv',
      '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-ac', '2',
      '-af', 'atrim=0:60,asetpts=PTS-STARTPTS',
      '-t', '60.000', '-r', '30', '-fps_mode', 'cfr',
      '-movflags', '+faststart',
      '-metadata', 'title=world.execute(me); — first 60 seconds (fan visual)',
      '-metadata', 'artist=Mili',
      '-metadata', 'comment=Procedural fan-made visual for the first 60.000 s of Mili — world.execute(me); original audio.',
      outPath,
    ];
    console.log('encoding →', outPath);
    const r = spawnSync('ffmpeg', args, { stdio: 'inherit' });
    if (r.status !== 0) { console.error('ffmpeg failed', r.status); process.exit(1); }
    console.log('encoded:', outPath, fs.statSync(outPath).size, 'bytes');
  }
  console.log('total', ((Date.now() - t0) / 1000).toFixed(1), 's');
}
main().catch(e => { console.error(e); process.exit(1); });

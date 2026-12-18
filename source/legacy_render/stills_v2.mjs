// Render selected stills of the full/continuation film for review.
// Usage: node work/render/stills_full.mjs 60.5 75.2 100.4 ...
//        node work/render/stills_full.mjs --frames 1800 1830 2100
// Env: OUT=work/review/v2  QUALITY=jpg|png  TAG=name
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(ROOT, process.env.OUT || 'work/review/v2');
const TAG = process.env.TAG || '';
const QUALITY = process.env.QUALITY || 'jpg';
fs.mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
let times = [];
if (args[0] === '--frames') {
  times = args.slice(1).map(Number).map(f => f / 30);
} else {
  times = args.map(Number).filter(n => Number.isFinite(n));
}
if (!times.length) { console.error('provide times or --frames'); process.exit(1); }

const { server, port } = await startServer(4621 + Math.floor(Math.random() * 150));
const browser = await chromium.launch({
  channel: 'msedge', headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-accelerated-2d-canvas', '--disable-frame-rate-limit', '--disable-gpu-vsync', '--hide-scrollbars', '--force-color-profile=srgb'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[page ${m.type()}]`, m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${port}/stage_v2.html?render=1`, { waitUntil: 'load' });
await page.waitForFunction(() => window.MV && window.MV.ready === true, { timeout: 60000 }).catch(async (e) => {
  console.log('wait ready failed:', e.message);
  await page.screenshot({ path: path.join(OUT, '_debug_page.png') });
  throw e;
});
const t0 = Date.now();
for (const t of times) {
  await page.evaluate((tt) => window.MV.renderAt(tt), t);
  let dataUrl;
  if (QUALITY === 'png') dataUrl = await page.evaluate(() => window.MV.capturePNG());
  else dataUrl = await page.evaluate(() => window.MV.captureJPEG(0.94));
  const b64 = dataUrl.split(',')[1];
  const fname = `t_${t.toFixed(2).padStart(6, '0')}${TAG ? '_' + TAG : ''}.${QUALITY === 'png' ? 'png' : 'jpg'}`;
  fs.writeFileSync(path.join(OUT, fname), Buffer.from(b64, 'base64'));
  console.log('saved', path.join(OUT, fname));
}
console.log('done', times.length, 'stills in', ((Date.now() - t0) / 1000).toFixed(1), 's');
await browser.close();
server.close();

// Render selected stills for review.
// Usage: node stills.mjs 0.2 1.5 3.2 ...   OR   node stills.mjs --frames 6 45 90
// Env: OUT=../stills  SCALE=1  QUALITY=png|jpg  TAG=name
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, process.env.OUT || '../stills');
const TAG = process.env.TAG || '';
const QUALITY = process.env.QUALITY || 'png';
fs.mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
let times = [];
if (args[0] === '--frames') {
  const fps = 30;
  times = args.slice(1).map(Number).map(f => f / fps);
} else {
  times = args.map(Number).filter(n => Number.isFinite(n));
}
if (!times.length) { console.error('provide times or --frames'); process.exit(1); }

const { server, port } = await startServer(4191 + Math.floor(Math.random() * 200));
const browser = await chromium.launch({
  channel: 'msedge', headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync', '--hide-scrollbars', '--force-color-profile=srgb'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[page ${m.type()}]`, m.text()); });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${port}/stage.html?render=1`, { waitUntil: 'load' });
await page.waitForFunction(() => window.MV && window.MV.ready === true, { timeout: 60000 }).catch(async (e) => {
  console.log('wait ready failed:', e.message);
  await page.screenshot({ path: path.join(OUT, '_debug_page.png') });
  throw e;
});
const t0 = Date.now();
for (const t of times) {
  await page.evaluate((tt) => window.MV.renderAt(tt), t);
  let dataUrl;
  if (QUALITY === 'jpg') dataUrl = await page.evaluate(() => window.MV.captureJPEG(0.95));
  else dataUrl = await page.evaluate(() => window.MV.capturePNG());
  const b64 = dataUrl.split(',')[1];
  const fname = `t_${t.toFixed(2).padStart(5, '0')}${TAG ? '_' + TAG : ''}.${QUALITY === 'jpg' ? 'jpg' : 'png'}`;
  fs.writeFileSync(path.join(OUT, fname), Buffer.from(b64, 'base64'));
  console.log('saved', fname);
}
console.log('done', times.length, 'stills in', ((Date.now() - t0) / 1000).toFixed(1), 's');
await browser.close();
server.close();

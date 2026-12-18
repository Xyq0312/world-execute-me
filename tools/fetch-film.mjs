#!/usr/bin/env node
// tools/fetch-film.mjs — download the published film (GitHub Release asset) to film/film.mp4
//
//   npm run fetch                 → film/film.mp4  (resume-safe .part + SHA-256 verification)
//   npm run fetch -- --force      → re-download / overwrite
//   npm run fetch -- --check      → probe the Release asset (HEAD / byte-range) without downloading
//
// The Release asset is ≈406.7 MiB; it is the pre-rendered 1080p30 MP4 of the film. After it is
// saved you can watch everything offline with `npm run view` (the viewer serves /film.mp4 with
// Range support). No third-party packages are required (Node >= 20 global fetch).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { REPO_ROOT, parseCli, fmtBytes, isHelp } from './lib/cli-util.mjs';
import {
  FILM_URL, FILM_SHA256, FILM_EXPECTED_BYTES, LOCAL_FILM, RELEASE_PAGE, RELEASE_ASSET_NAME,
} from './lib/film-info.mjs';

const HELP = `
world.execute(me); — fetch the film (npm run fetch)

Usage:
  npm run fetch [-- options]
  node tools/fetch-film.mjs [options]

Options:
  --force        download again even if film/film.mp4 already exists (replaces it)
  --check        only probe the Release asset (HEAD + a 1-byte Range request); do not download
  --out <file>   where to save the film (default: film/film.mp4)
  --url <url>    override the asset URL (advanced; default: the v10.0 Release asset)
  --help, -h     show this help

What it does:
  1. downloads ${RELEASE_ASSET_NAME}
     from the GitHub Release ${RELEASE_PAGE}
  2. writes to <out>.part while hashing, then renames to <out>
  3. verifies SHA-256 ${FILM_SHA256}
     and the expected size (${FILM_EXPECTED_BYTES} bytes ≈ 406.7 MiB)

After downloading:  npm run view   → the local cinema plays /film.mp4 offline (Range/seek).
No local film?      npm run view still works: the viewer streams the Release asset online.

Troubleshooting:
  • HTTP 404 — the Release asset may not be uploaded yet, or GitHub renamed the file.
    Open ${RELEASE_PAGE} and download it manually into film/film.mp4.
  • Proxy / network — set HTTPS_PROXY=http://127.0.0.1:7890 (and on Node ≥ 24 set
    NODE_USE_ENV_PROXY=1), or download from the Release page in a browser and move the file here.
  • Checksum mismatch — the download was corrupted or is not the v10 film; re-run with --force.
`.trimStart();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha256File = (file) => new Promise((resolve, reject) => {
  const h = crypto.createHash('sha256');
  const s = fs.createReadStream(file);
  s.on('error', reject);
  s.on('data', (d) => h.update(d));
  s.on('end', () => resolve(h.digest('hex')));
});

async function probe(url) {
  const out = { url, ok: false, status: null, finalUrl: null, contentLength: null, acceptRanges: null, contentType: null, ranges: null };
  // 1) HEAD (GitHub redirects to the object store; fetch follows redirects)
  try {
    const r = await fetch(url, { method: 'HEAD', redirect: 'follow', headers: { 'User-Agent': 'world-execute-me-fetch/1.0' } });
    out.status = r.status;
    out.finalUrl = r.url;
    out.ok = r.ok;
    out.contentLength = r.headers.get('content-length') ? Number(r.headers.get('content-length')) : null;
    out.acceptRanges = r.headers.get('accept-ranges');
    out.contentType = r.headers.get('content-type');
  } catch (e) {
    out.error = String(e && e.message || e);
  }
  // 2) tiny Range probe
  try {
    const r = await fetch(url, {
      method: 'GET', redirect: 'follow', cache: 'no-store',
      headers: { 'User-Agent': 'world-execute-me-fetch/1.0', Range: 'bytes=0-0' },
    });
    const buf = Buffer.from(await r.arrayBuffer());
    out.ranges = {
      status: r.status,
      contentRange: r.headers.get('content-range'),
      bytes: buf.length,
      firstBytesHex: buf.subarray(0, 8).toString('hex'),
    };
  } catch (e) {
    out.ranges = { error: String(e && e.message || e) };
  }
  return out;
}

function printProbe(url, p) {
  console.log('');
  console.log('  world.execute(me);  —  Release asset probe');
  console.log('  ─────────────────────────────────────────────────────────────');
  console.log(`  url            ${url}`);
  if (p.finalUrl && p.finalUrl !== url) console.log(`  final url      ${p.finalUrl.split('?')[0]}`);
  console.log(`  HEAD           ${p.status ?? '—'} ${p.ok ? 'OK' : 'FAILED'}${p.error ? `  (${p.error})` : ''}`);
  if (p.contentLength != null) console.log(`  size           ${p.contentLength} bytes  (${fmtBytes(p.contentLength)})${p.contentLength === FILM_EXPECTED_BYTES ? '  ✓ expected' : `  (expected ${FILM_EXPECTED_BYTES} = ${fmtBytes(FILM_EXPECTED_BYTES)})`}`);
  if (p.contentType) console.log(`  content-type   ${p.contentType}`);
  if (p.acceptRanges) console.log(`  accept-ranges  ${p.acceptRanges}`);
  if (p.ranges) {
    if (p.ranges.error) console.log(`  range probe    FAILED  (${p.ranges.error})`);
    else console.log(`  range probe    HTTP ${p.ranges.status}${p.ranges.contentRange ? `  ${p.ranges.contentRange}` : ''}  first ${p.ranges.bytes} byte(s) = ${p.ranges.firstBytesHex}${p.ranges.status === 206 ? '  ✓ Range supported' : ''}`);
  }
  const ok = p.ok || (p.ranges && (p.ranges.status === 206 || p.ranges.status === 200));
  console.log(`  verdict        ${ok ? 'asset reachable' : 'asset NOT reachable'}`);
  if (!ok) console.log(`  → open the Release page and download manually: ${RELEASE_PAGE}`);
  console.log('');
  return ok;
}

async function main() {
  let args;
  try {
    args = parseCli(process.argv.slice(2), { boolean: ['force', 'check', 'help'], value: ['out', 'url'] });
  } catch (e) {
    console.error(`[fetch] ${e.message}\nRun "npm run fetch -- --help" for usage.`);
    process.exit(2);
  }
  if (isHelp(args.flags, process.argv)) { process.stdout.write(HELP); return; }

  const url = args.opts.url ? String(args.opts.url) : FILM_URL;
  const outPath = args.opts.out ? path.resolve(process.cwd(), args.opts.out) : path.join(REPO_ROOT, LOCAL_FILM);
  const force = args.flags.has('force');

  if (args.flags.has('check')) {
    const p = await probe(url);
    const ok = printProbe(url, p);
    process.exit(ok ? 0 : 1);
  }

  console.log('');
  console.log('  world.execute(me);  —  fetch film (Release asset)');
  console.log('  ─────────────────────────────────────────────────────────────');
  console.log(`  url       ${url}`);
  console.log(`  save to   ${outPath}`);
  console.log(`  sha256    ${FILM_SHA256}`);
  console.log('');

  // already there?
  if (fs.existsSync(outPath) && !force) {
    const st = fs.statSync(outPath);
    process.stdout.write(`  existing file ${fmtBytes(st.size)} — verifying SHA-256 … `);
    const h = await sha256File(outPath);
    if (h === FILM_SHA256) {
      console.log('OK ✓');
      console.log(`  already downloaded and verified: ${outPath}`);
      console.log('  (use --force to download again)');
      console.log('');
      return;
    }
    console.log('MISMATCH');
    console.error(`  existing ${outPath} is not the v10 film (sha256 ${h.slice(0, 16)}…).`);
    console.error('  Re-run with --force to replace it, or delete the file.');
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const partPath = `${outPath}.part`;
  try { fs.rmSync(partPath, { force: true }); } catch {}

  let aborted = false;
  const onSig = () => { aborted = true; };
  process.on('SIGINT', onSig);
  process.on('SIGTERM', onSig);

  let res;
  try {
    res = await fetch(url, {
      method: 'GET', redirect: 'follow',
      headers: { 'User-Agent': 'world-execute-me-fetch/1.0', Accept: 'application/octet-stream' },
    });
  } catch (e) {
    console.error(`  ✗ network error: ${e && e.message || e}`);
    console.error('    • check your connection / proxy:  HTTPS_PROXY=http://127.0.0.1:7890');
    console.error('      (Node ≥ 24: also set NODE_USE_ENV_PROXY=1; or use an HTTP proxy-aware shell)');
    console.error(`    • or download manually from ${RELEASE_PAGE} and save it as:`);
    console.error(`      ${outPath}`);
    process.exit(1);
  }

  if (!res.ok) {
    let body = '';
    try { body = (await res.text()).slice(0, 300).replace(/\s+/g, ' '); } catch {}
    console.error(`  ✗ HTTP ${res.status} ${res.statusText || ''} — could not download the Release asset.`);
    if (res.status === 404) {
      console.error('    The asset may not be uploaded yet, or GitHub renamed the file (spaces/parentheses → dots).');
      console.error(`    Check the Release page: ${RELEASE_PAGE}`);
      console.error(`    Expected asset: ${RELEASE_ASSET_NAME}`);
    }
    if (body) console.error(`    server said: ${body}`);
    console.error(`    • download manually from ${RELEASE_PAGE} and save it as: ${outPath}`);
    process.exit(1);
  }

  const total = res.headers.get('content-length') ? Number(res.headers.get('content-length')) : 0;
  const acceptRanges = res.headers.get('accept-ranges');
  console.log(`  HTTP ${res.status}${res.url && res.url !== url ? ' (redirect followed)' : ''};  size ${total ? `${total} bytes (${fmtBytes(total)})` : 'unknown'};  accept-ranges: ${acceptRanges || 'n/a'}`);
  if (total && total !== FILM_EXPECTED_BYTES) {
    console.log(`  note: content-length ${total} differs from the expected ${FILM_EXPECTED_BYTES} — will verify SHA-256 at the end.`);
  }

  const hash = crypto.createHash('sha256');
  let bytes = 0;
  let lastPrint = 0;
  const t0 = Date.now();
  const isTTY = process.stdout.isTTY;
  const print = (forceLine = false) => {
    const now = Date.now();
    if (!forceLine && now - lastPrint < 400) return;
    lastPrint = now;
    const el = Math.max(0.001, (now - t0) / 1000);
    const rate = bytes / el;
    if (total) {
      const pct = Math.min(100, (bytes / total) * 100);
      const eta = rate > 0 ? (total - bytes) / rate : 0;
      const line = `  ${fmtBytes(bytes)} / ${fmtBytes(total)}  ${pct.toFixed(1).padStart(5)}%  ${fmtBytes(rate).replace(' ', '')}/s  eta ${Math.ceil(eta)}s`;
      if (isTTY) process.stdout.write('\r' + line + '   '); else process.stdout.write(line + '\n');
    } else {
      const line = `  ${fmtBytes(bytes)}  ${fmtBytes(rate).replace(' ', '')}/s`;
      if (isTTY) process.stdout.write('\r' + line + '   '); else process.stdout.write(line + '\n');
    }
  };

  let stream;
  try {
    const nodeBody = res.body && typeof res.body.getReader === 'function' ? Readable.fromWeb(res.body) : res.body;
    stream = fs.createWriteStream(partPath);
    let writeErr = null;
    stream.on('error', (e) => { writeErr = e; });
    for await (const chunk of nodeBody) {
      if (aborted) throw new Error('aborted');
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      hash.update(buf);
      bytes += buf.length;
      if (writeErr) throw writeErr;
      if (!stream.write(buf)) await new Promise((r) => stream.once('drain', r));
      print(false);
    }
    await new Promise((resolve, reject) => stream.end((err) => (err ? reject(err) : resolve())));
    print(true);
    if (isTTY) process.stdout.write('\n');
  } catch (e) {
    try { stream && stream.destroy(); } catch {}
    try { fs.rmSync(partPath, { force: true }); } catch {}
    if (aborted) {
      console.error('\n  download interrupted — partial file removed.');
      process.exit(130);
    }
    console.error(`\n  ✗ download failed: ${e && e.message || e}`);
    console.error(`    retry, or download manually from ${RELEASE_PAGE}`);
    process.exit(1);
  }

  const actualSha = hash.digest('hex');
  const el = (Date.now() - t0) / 1000;
  console.log('');
  console.log(`  downloaded ${fmtBytes(bytes)} in ${el.toFixed(1)}s  (${fmtBytes(bytes / Math.max(0.001, el)).replace(' ', '')}/s)`);
  console.log(`  sha256    ${actualSha}`);
  if (actualSha !== FILM_SHA256) {
    console.error(`  ✗ SHA-256 MISMATCH — expected ${FILM_SHA256}`);
    console.error('    The file is corrupted or is not the v10 film. Partial file removed; try again with --force.');
    try { fs.rmSync(partPath, { force: true }); } catch {}
    process.exit(1);
  }
  console.log('  sha256    ✓ matches the published v10 film');
  try {
    fs.renameSync(partPath, outPath);
  } catch (e) {
    // Windows: rename over an existing file can fail; fall back to copy + unlink.
    try {
      fs.copyFileSync(partPath, outPath);
      fs.rmSync(partPath, { force: true });
    } catch (e2) {
      console.error(`  ✗ could not move the download to ${outPath}: ${e2.message || e2}`);
      process.exit(1);
    }
  }
  console.log(`  saved     ${outPath}  (${fmtBytes(fs.statSync(outPath).size)})`);
  console.log('');
  console.log('  next:  npm run view   → offline local cinema (the viewer serves /film.mp4 with Range/seek)');
  console.log('         or open the file with any video player.');
  console.log('');
}

main().catch((e) => {
  console.error('[fetch] failed:', e && e.stack || e);
  process.exit(1);
});

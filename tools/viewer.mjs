#!/usr/bin/env node
// tools/viewer.mjs — local cinema for world.execute(me);
//
//   npm run view            → http://127.0.0.1:4173 (or next free port), opens the browser
//   npm run view -- --no-open
//
// Serves the repository root so the viewer page (/viewer/index.html) can load its own assets,
// fonts from ../src/fonts, docs, and the film:
//   GET /            → viewer/index.html
//   GET /film.mp4    → film/film.mp4 with HTTP Range (206) when it has been downloaded
//                      (`npm run fetch`); otherwise 404 JSON so the viewer falls back to the
//                      GitHub Release stream.
//   GET /health      → JSON status
// Everything else is served as a plain static file from the repo root (docs/, viewer/, src/ …).
import fs from 'node:fs';
import path from 'node:path';
import {
  REPO_ROOT, parseCli, fmtBytes, openBrowser, bindShutdown, isHelp,
} from './lib/cli-util.mjs';
import { startStaticServer, sendJson, sendText, serveFile, contentTypeFor } from './lib/static-server.mjs';
import { FILM_URL, RELEASE_PAGE, LOCAL_FILM } from './lib/film-info.mjs';

const HELP = `
world.execute(me); — local cinema (npm run view)

Usage:
  npm run view [-- options]
  node tools/viewer.mjs [options]

Options:
  --port <n>     preferred port (default 4173; if busy the next free port is used)
  --host <addr>  bind address (default 127.0.0.1 — local only)
  --no-open      do not open the default browser automatically
  --verbose      print every request
  --help, -h     show this help

What it serves (repository root):
  /              302 → /viewer/  (the local cinema page, so relative assets resolve)
  /viewer/       viewer/index.html + viewer.css / viewer.js / poster.jpg / contact.jpg
  /film.mp4      film/film.mp4 with Range support when downloaded (npm run fetch);
                 if missing → 404 JSON; the viewer then streams the GitHub Release directly.
  /health        JSON: { app, port, film: { exists, bytes }, viewer: { exists } }
  /*             static files from the repo root (viewer/, docs/, src/ …)

Tips:
  • Offline: run "npm run fetch" once (≈406.7 MiB, SHA-256 verified) → film/film.mp4.
  • No local film: keep the network on; the viewer falls back to the GitHub Release stream.
  • Stop the server with Ctrl+C.
`.trimStart();

async function main() {
  let args;
  try {
    args = parseCli(process.argv.slice(2), { boolean: ['no-open', 'verbose', 'help'], value: ['port', 'host'] });
  } catch (e) {
    console.error(`[view] ${e.message}\nRun "npm run view -- --help" for usage.`);
    process.exit(2);
  }
  if (isHelp(args.flags, process.argv)) { process.stdout.write(HELP); return; }

  const host = args.opts.host || '127.0.0.1';
  const wantPort = args.opts.port != null ? Number(args.opts.port) : 4173;
  if (!Number.isInteger(wantPort) || wantPort < 0 || wantPort > 65535) {
    console.error(`[view] invalid --port: ${args.opts.port}`); process.exit(2);
  }

  const viewerIndex = path.join(REPO_ROOT, 'viewer', 'index.html');
  const filmPath = path.join(REPO_ROOT, LOCAL_FILM);
  const releaseAsset = path.join(REPO_ROOT, 'film', 'film.mp4');

  const filmInfo = () => {
    try {
      const st = fs.statSync(filmPath);
      if (st.isFile()) return { exists: true, bytes: st.size, path: LOCAL_FILM };
    } catch {}
    return { exists: false, bytes: 0, path: LOCAL_FILM };
  };

  const routes = [
    {
      // Redirect / → /viewer/ so the viewer page's relative assets (viewer.css, viewer.js,
      // poster.jpg, ../src/fonts, ../film/film.mp4 …) resolve against /viewer/, not /.
      match: (p) => p === '/' || p === '/index.html',
      handle: (req, res) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return false;
        if (!fs.existsSync(viewerIndex)) {
          sendText(res, 404,
            'viewer/index.html was not found in this checkout.\n' +
            'The local cinema page ships in the repository; run "git pull" or re-clone.\n');
          return true;
        }
        res.writeHead(302, { Location: '/viewer/', 'Cache-Control': 'no-store' });
        res.end();
        return true;
      },
    },
    {
      match: (p) => p === '/film.mp4' || p === '/film' || p === `/film/${path.basename(LOCAL_FILM)}`,
      handle: (req, res) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return false;
        if (fs.existsSync(filmPath) && fs.statSync(filmPath).isFile()) {
          return serveFile(req, res, filmPath, { cacheControl: 'no-store', headers: { 'Content-Disposition': 'inline' } });
        }
        sendJson(res, 404, {
          error: 'film_not_downloaded',
          message: 'film/film.mp4 is not present — run "npm run fetch" for offline playback, or let the viewer stream the GitHub Release.',
          local: LOCAL_FILM,
          fetch: 'npm run fetch',
          release: RELEASE_PAGE,
          asset: FILM_URL,
        });
        return true;
      },
    },
    {
      match: (p) => p === '/health' || p === '/__status',
      handle: (req, res) => {
        sendJson(res, 200, {
          app: 'viewer',
          ok: true,
          port: actualPort,
          film: filmInfo(),
          viewer: { exists: fs.existsSync(viewerIndex) },
          release: RELEASE_PAGE,
        });
        return true;
      },
    },
    {
      // /viewer (no trailing slash) → /viewer/ so relative assets resolve
      match: (p) => p === '/viewer' || p === '/docs',
      handle: (req, res) => {
        res.writeHead(301, { Location: p + '/', 'Cache-Control': 'no-store' });
        res.end();
        return true;
      },
    },
  ];

  let actualPort = wantPort;
  const srv = await startStaticServer({
    root: REPO_ROOT,
    host,
    port: wantPort,
    tries: 20,
    index: 'index.html',
    routes,
    log: args.flags.has('verbose') ? (req, p) => console.log(`  ${req.method} ${p}`) : null,
  });
  actualPort = srv.port;

  const { server, port, url } = srv;
  const film = filmInfo();
  console.log('');
  console.log('  world.execute(me);  —  local cinema');
  console.log('  ─────────────────────────────────────────────────────────────');
  console.log(`  → ${url}/viewer/   ( / redirects there )`);
  if (port !== wantPort) console.log(`  (port ${wantPort} was busy — using ${port})`);
  if (film.exists) {
    console.log(`  film      film/film.mp4  (${fmtBytes(film.bytes)})  → offline playback via /film.mp4 (Range OK)`);
  } else {
    console.log('  film      not downloaded  → the viewer streams from the GitHub Release online');
    console.log('            run "npm run fetch" once for offline playback (~406.7 MiB, SHA-256 verified)');
  }
  console.log(`  viewer    ${fs.existsSync(viewerIndex) ? 'viewer/index.html' : 'viewer/index.html MISSING (pull the repo)'}`);
  if (args.flags.has('no-open')) {
    console.log('  browser   --no-open (open the URL above manually)');
  } else {
    const opened = openBrowser(`${url}/`);
    console.log(opened ? '  browser   opening your default browser…' : '  browser   could not launch a browser — open the URL above manually');
  }
  console.log('  stop      Ctrl+C');
  console.log('');

  bindShutdown(() => srv.close());
}

main().catch((e) => {
  console.error('[view] failed:', e && e.message || e);
  if (e && e.code === 'EACCES') console.error('  (port permission denied — try another --port)');
  process.exit(1);
});

#!/usr/bin/env node
// tools/studio.mjs — the live source studio for world.execute(me);
//
//   npm run studio          → http://127.0.0.1:4174 (or next free port), opens the browser
//   npm run studio -- --no-open
//
// This is NOT a video player: the browser executes the entire film source (src/js/**, Canvas-2D
// per frame + post + chrome + story) in real time, with the soundtrack synced from
// src/audio/master_v10_full.m4a. You can play/pause/scrub/chapter-jump.
//
// Serves ONLY src/ (so the studio can fetch js/, fonts/, audio/ …), with HTTP Range support so
// the <audio> element can seek. Opens /studio.html?preview=1&play=1; if src/studio.html is not
// present in this checkout it falls back to /stage_v2.html?preview=1&play=1 (the same engine's
// bare preview page).
import fs from 'node:fs';
import path from 'node:path';
import {
  REPO_ROOT, parseCli, openBrowser, bindShutdown, isHelp,
} from './lib/cli-util.mjs';
import { startStaticServer, sendJson, sendText, serveFile } from './lib/static-server.mjs';

const HELP = `
world.execute(me); — live studio (npm run studio)

Usage:
  npm run studio [-- options]
  node tools/studio.mjs [options]

Options:
  --port <n>     preferred port (default 4174; if busy the next free port is used)
  --host <addr>  bind address (default 127.0.0.1 — local only)
  --no-open      do not open the default browser automatically
  --verbose      print every request
  --help, -h     show this help

What it serves (root = src/):
  /              studio.html?preview=1&play=1  (or stage_v2.html?preview=1&play=1 when
                 src/studio.html is not present in this checkout)
  /studio.html   the studio shell (if present)
  /stage_v2.html the bare preview page (?preview=1)
  /audio/…       master_v10_full.m4a (Range / seek supported)
  /js/… /fonts/… the film source and fonts

Notes:
  • This runs the film's source code live in the browser — there is no MP4 here.
  • Browsers require one click before audio may start (autoplay policy); click PLAY once.
  • Stop the server with Ctrl+C.
`.trimStart();

async function main() {
  let args;
  try {
    args = parseCli(process.argv.slice(2), { boolean: ['no-open', 'verbose', 'help'], value: ['port', 'host'] });
  } catch (e) {
    console.error(`[studio] ${e.message}\nRun "npm run studio -- --help" for usage.`);
    process.exit(2);
  }
  if (isHelp(args.flags, process.argv)) { process.stdout.write(HELP); return; }

  const host = args.opts.host || '127.0.0.1';
  const wantPort = args.opts.port != null ? Number(args.opts.port) : 4174;
  if (!Number.isInteger(wantPort) || wantPort < 0 || wantPort > 65535) {
    console.error(`[studio] invalid --port: ${args.opts.port}`); process.exit(2);
  }

  const SRC = path.join(REPO_ROOT, 'src');
  const studioPath = path.join(SRC, 'studio.html');
  const stagePath = path.join(SRC, 'stage_v2.html');
  const hasStudio = () => fs.existsSync(studioPath);
  const targetPath = () => {
    if (hasStudio()) return '/studio.html?preview=1&play=1';
    if (fs.existsSync(stagePath)) return '/stage_v2.html?preview=1&play=1';
    return '/studio.html?preview=1&play=1';
  };
  let actualPort = wantPort;
  const routes = [
    {
      match: (p) => p === '/' || p === '/index.html',
      handle: (req, res) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return false;
        if (hasStudio()) return serveFile(req, res, studioPath);
        if (fs.existsSync(stagePath)) return serveFile(req, res, stagePath);
        sendText(res, 404, 'src/studio.html and src/stage_v2.html were not found in this checkout.\n');
        return true;
      },
    },
    {
      match: (p) => p === '/health' || p === '/__status',
      handle: (req, res) => {
        sendJson(res, 200, {
          app: 'studio',
          ok: true,
          port: actualPort,
          studio: hasStudio(),
          stage_v2: fs.existsSync(stagePath),
          target: targetPath(),
          audio: fs.existsSync(path.join(SRC, 'audio', 'master_v10_full.m4a')),
        });
        return true;
      },
    },
  ];

  const srv = await startStaticServer({
    root: SRC,
    host,
    port: wantPort,
    tries: 20,
    index: 'index.html',
    routes,
    log: args.flags.has('verbose') ? (req, p) => console.log(`  ${req.method} ${p}`) : null,
  });
  actualPort = srv.port;
  const { url } = srv;
  const target = targetPath();
  const studio = hasStudio();

  console.log('');
  console.log('  world.execute(me);  —  LIVE STUDIO  (source rendered in your browser)');
  console.log('  ─────────────────────────────────────────────────────────────');
  console.log(`  → ${url}${target}`);
  if (srv.port !== wantPort) console.log(`  (port ${wantPort} was busy — using ${srv.port})`);
  console.log(`  engine    ${studio ? 'src/studio.html  +  src/js/**' : 'src/stage_v2.html?preview=1  (studio.html is not in this checkout yet — using the bare preview)'}`);
  console.log('  this is   the film source running live (Canvas-2D per frame + post + chrome + story), not an MP4');
  console.log('  audio     src/audio/master_v10_full.m4a — browsers need one click before sound starts');
  if (args.flags.has('no-open')) {
    console.log('  browser   --no-open (open the URL above manually)');
  } else {
    const opened = openBrowser(`${url}${target}`);
    console.log(opened ? '  browser   opening your default browser…' : '  browser   could not launch a browser — open the URL above manually');
  }
  console.log('  stop      Ctrl+C');
  console.log('');

  bindShutdown(() => srv.close());
}

main().catch((e) => {
  console.error('[studio] failed:', e && e.message || e);
  if (e && e.code === 'EACCES') console.error('  (port permission denied — try another --port)');
  process.exit(1);
});

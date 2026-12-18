// tools/lib/cli-util.mjs — tiny CLI helpers shared by the tools (no dependencies).
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Minimal `--flag`, `--key value`, `--key=value`, `-h` parser. Unknown options throw. */
export function parseCli(argv, { boolean = [], value = [] } = {}) {
  const bset = new Set(boolean);
  const vset = new Set(value);
  const flags = new Set();
  const opts = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') { flags.add('help'); continue; }
    if (a === '--') { positional.push(...argv.slice(i + 1)); break; }
    if (!a.startsWith('--')) { positional.push(a); continue; }
    let key = a.slice(2);
    let val = null;
    const eq = key.indexOf('=');
    if (eq >= 0) { val = key.slice(eq + 1); key = key.slice(0, eq); }
    if (bset.has(key)) {
      if (val != null) throw new Error(`Option --${key} does not take a value`);
      flags.add(key);
      continue;
    }
    if (vset.has(key)) {
      if (val == null) {
        val = argv[++i];
        if (val == null) throw new Error(`Option --${key} needs a value`);
      }
      opts[key] = val;
      continue;
    }
    throw new Error(`Unknown option: --${key}`);
  }
  return { flags, opts, positional };
}

export function fmtBytes(n) {
  if (!Number.isFinite(n)) return '?';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MiB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GiB`;
}

export function fmtDuration(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

/** Open a URL in the default browser (best-effort, detached). Returns true if a launcher was spawned. */
export function openBrowser(url) {
  if (process.env.NO_OPEN === '1') return false;
  try {
    let child;
    if (process.platform === 'win32') {
      // `start "" <url>` — the empty title argument is required so URLs with & / ? work.
      child = spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true });
    } else if (process.platform === 'darwin') {
      child = spawn('open', [url], { detached: true, stdio: 'ignore' });
    } else {
      child = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' });
    }
    child.on('error', () => {});
    child.unref();
    return true;
  } catch {
    return false;
  }
}

/** Install SIGINT/SIGTERM handlers that close the server and exit cleanly. */
export function bindShutdown(close, { onExit } = {}) {
  let done = false;
  const stop = async (code = 0) => {
    if (done) return;
    done = true;
    try { await close(); } catch {}
    try { if (onExit) onExit(); } catch {}
    process.exit(code);
  };
  process.on('SIGINT', () => { stop(0); });
  process.on('SIGTERM', () => { stop(0); });
  process.on('SIGHUP', () => { stop(0); });
  return stop;
}

export function isHelp(flags, argv) {
  return flags.has('help') || argv.includes('-h');
}

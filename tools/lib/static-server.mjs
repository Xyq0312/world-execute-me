// tools/lib/static-server.mjs
// Dependency-free static file server with HTTP Range (byte-range) support.
// Shared by: tools/viewer.mjs (root = repo), tools/studio.mjs (root = src),
//            renderer/render.mjs (root = src, headless frames).
// No third-party packages; Node >= 20.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

export const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4a': 'audio/mp4',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.aac': 'audio/aac',
  '.flac': 'audio/flac',
  '.vtt': 'text/vtt',
  '.pdf': 'application/pdf',
  '.zip': 'application/zip',
};

export function contentTypeFor(file) {
  return MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
}

/** Send a small text response. */
export function sendText(res, status, text, headers = {}) {
  if (res.headersSent) { try { res.end(); } catch {} return; }
  const body = Buffer.from(String(text), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(body);
}

/** Send a JSON response. */
export function sendJson(res, status, obj, headers = {}) {
  if (res.headersSent) { try { res.end(); } catch {} return; }
  const body = Buffer.from(JSON.stringify(obj, null, 2) + '\n', 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(body);
}

/**
 * Parse a single-range `Range` header against a file size.
 * Returns: null (no/ignored range), { start, end } or { unsatisfiable: true }.
 * Only single `bytes=a-b` / `bytes=a-` / `bytes=-n` ranges are supported; anything else is ignored
 * (RFC 9110 allows a server to ignore Range and return 200).
 */
export function parseRange(header, size) {
  if (!header || typeof header !== 'string') return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m) return null;
  const [, a, b] = m;
  if (a === '' && b === '') return null;
  if (a === '') {
    const n = Number(b);
    if (!Number.isFinite(n) || n <= 0) return null;
    return { start: Math.max(0, size - n), end: size - 1 };
  }
  const start = Number(a);
  if (!Number.isFinite(start)) return null;
  if (start >= size) return { unsatisfiable: true };
  let end = b === '' ? size - 1 : Number(b);
  if (!Number.isFinite(end) || end < start) return null;
  end = Math.min(end, size - 1);
  return { start, end };
}

/**
 * Serve a regular file (GET/HEAD, Range-aware). Returns true when it responded,
 * false when the path is missing / not a regular file (caller may send its own 404).
 */
export function serveFile(req, res, filePath, opts = {}) {
  const { cacheControl = 'no-store', index = 'index.html', headers: extra = {} } = opts;
  let st;
  try { st = fs.statSync(filePath); } catch { return false; }
  if (st.isDirectory()) {
    const idx = path.join(filePath, index);
    try { st = fs.statSync(idx); } catch { return false; }
    if (!st.isFile()) return false;
    filePath = idx;
  }
  if (!st.isFile()) return false;

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendText(res, 405, 'Method Not Allowed\n', { Allow: 'GET, HEAD' });
    return true;
  }

  const size = st.size;
  const type = contentTypeFor(filePath);
  const baseHeaders = {
    'Content-Type': type,
    'Accept-Ranges': 'bytes',
    'Cache-Control': cacheControl,
    'Last-Modified': st.mtime.toUTCString(),
    'X-Content-Type-Options': 'nosniff',
    ...extra,
  };

  const range = parseRange(req.headers.range, size);
  if (range && range.unsatisfiable) {
    res.writeHead(416, {
      ...baseHeaders,
      'Content-Range': `bytes */${size}`,
      'Content-Length': 0,
    });
    res.end();
    return true;
  }

  let status = 200;
  let start = 0;
  let end = size - 1;
  if (range) {
    status = 206;
    start = range.start;
    end = range.end;
    baseHeaders['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }
  const length = size === 0 ? 0 : end - start + 1;
  baseHeaders['Content-Length'] = length;

  res.writeHead(status, baseHeaders);
  if (req.method === 'HEAD' || length === 0) { res.end(); return true; }

  const stream = fs.createReadStream(filePath, { start, end });
  let closed = false;
  const cleanup = () => { if (closed) return; closed = true; try { stream.destroy(); } catch {} };
  res.on('close', cleanup);
  req.on('aborted', cleanup);
  stream.on('error', () => {
    cleanup();
    try { res.destroy(); } catch {}
  });
  stream.pipe(res);
  return true;
}

/**
 * Bind an http.Server on `port`; if the port is busy (EADDRINUSE) and port != 0,
 * try port+1, port+2, ... up to `tries` times. Resolves with the actual port.
 */
export function listenWithFallback(server, { port = 0, host = '127.0.0.1', tries = 20 } = {}) {
  return new Promise((resolve, reject) => {
    let attempt = 0;
    const tryListen = (p) => {
      const onError = (err) => {
        server.removeListener('listening', onListening);
        if (err && err.code === 'EADDRINUSE' && port !== 0 && attempt < tries) {
          attempt += 1;
          tryListen(p + 1);
        } else {
          reject(err);
        }
      };
      const onListening = () => {
        server.removeListener('error', onError);
        resolve(server.address().port);
      };
      server.once('error', onError);
      server.once('listening', onListening);
      server.listen(p, host);
    };
    tryListen(port);
  });
}

/**
 * Create + start a static server.
 *   root    directory served at /
 *   port    preferred port (0 = random, default 0); busy port → port+1 (tries times)
 *   routes  [{ match(pathname, url, req), handle(req, res, url, pathname) }] tried before static files
 * Resolves { server, port, host, url, close() }.
 */
export async function startStaticServer({
  root,
  host = '127.0.0.1',
  port = 0,
  tries = 20,
  index = 'index.html',
  cacheControl = 'no-store',
  routes = [],
  log = null,
}) {
  const ROOT = path.resolve(root);
  const server = http.createServer(async (req, res) => {
    let pathname = '/';
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      try { pathname = decodeURIComponent(url.pathname); } catch { return sendText(res, 400, '400 Bad Request\n'); }
      if (pathname.includes('\0')) return sendText(res, 400, '400 Bad Request\n');
      if (log) log(req, pathname);
      for (const r of routes) {
        let matched = false;
        try { matched = r.match(pathname, url, req); } catch { matched = false; }
        if (matched) {
          const handled = await r.handle(req, res, url, pathname);
          if (handled !== false) return;
        }
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return sendText(res, 405, '405 Method Not Allowed\n', { Allow: 'GET, HEAD' });
      }
      const rel = pathname.replace(/^\/+/, '');
      const fp = path.resolve(ROOT, rel || index);
      const relCheck = path.relative(ROOT, fp);
      if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) return sendText(res, 403, '403 Forbidden\n');
      let st = null;
      try { st = fs.statSync(fp); } catch {}
      if (st && st.isDirectory()) {
        const idx = path.join(fp, index);
        if (fs.existsSync(idx)) { if (serveFile(req, res, idx, { cacheControl, index })) return; }
        return sendText(res, 404, `404 Not Found: ${pathname}\n`);
      }
      if (serveFile(req, res, fp, { cacheControl, index })) return;
      return sendText(res, 404, `404 Not Found: ${pathname}\n`);
    } catch (e) {
      try { sendText(res, 500, '500 Internal Server Error\n' + String(e && e.message || e) + '\n'); } catch {}
    }
  });
  server.on('clientError', (err, socket) => {
    try { socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'); } catch {}
  });
  const actual = await listenWithFallback(server, { port, host, tries });
  return {
    server,
    port: actual,
    host,
    url: `http://${host}:${actual}`,
    close: () => new Promise((resolve) => {
      try { server.close(() => resolve()); } catch { resolve(); }
      try { server.closeAllConnections?.(); } catch {}
      setTimeout(resolve, 1500).unref?.();
    }),
  };
}

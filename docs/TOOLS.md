# TOOLS — local cinema, live studio, fetch & renderer

Everything in this repository is built around **one film source** (`src/`, 0–213.4 s / 6402 frames)
and **one published MP4** (GitHub Release `v10.0`, 406.7 MiB, SHA-256
`8aca5cfbc4149f95c5d4fc59cc55832af25d75a669ff5a1c738d2dc049ea100f`).

There are four local tools, all **Node.js ≥ 20, zero runtime network calls** except the optional
Release download:

| tool | command | what it does | default URL |
|---|---|---|---|
| **Local cinema** | `npm run view` | serves the viewer page + the film with HTTP Range; offline when `film/film.mp4` exists, otherwise the page streams the Release | `http://127.0.0.1:4173/` → redirects to `/viewer/` |
| **Fetch film** | `npm run fetch` | downloads the Release MP4 to `film/film.mp4` (`.part` + SHA-256 check) | — |
| **Live studio** | `npm run studio` | serves `src/` and opens the studio page: the **source runs live in the browser** (not a video) | `http://127.0.0.1:4174/studio.html?preview=1&play=1` |
| **Renderer** | `npm run render` | deterministic Playwright + ffmpeg CLI: frames → H.264/AAC MP4, same parameters as the published film | writes `out/…mp4` |

One-click launchers live in the repository root:
`view.bat` / `view.command` / `view.sh`, `studio.bat` / `studio.command` / `studio.sh`,
`render.bat` / `render.sh`. On first run they run `npm install` for you (the viewer/studio need
only Node built-ins; the renderer needs `playwright` + `ffmpeg-static`).

---

## 0. Prerequisites

- **Node.js ≥ 20** (tested on v24.18.1). `node -v` should print v20+.
- **npm** (bundled with Node).
- Optional for rendering: `ffmpeg` (not required — `ffmpeg-static` is installed by `npm install`),
  and a Chromium-family browser (Playwright's bundled Chromium, or Microsoft Edge / Google Chrome).
- Optional for verification only: `ffprobe` (comes with most ffmpeg installs).

```bash
npm install                 # installs playwright + ffmpeg-static (≈ 23 packages, one ffmpeg binary)
npx playwright install chromium   # OPTIONAL: download Playwright's bundled Chromium
                                  # or: npm run setup:browser   (skip if Edge/Chrome is installed)
```

> **Behind a proxy (e.g. China):** npm / `fetch` use the environment proxy.
> ```powershell
> $env:HTTP_PROXY='http://127.0.0.1:7890'; $env:HTTPS_PROXY='http://127.0.0.1:7890'
> # Node ≥ 24: also $env:NODE_USE_ENV_PROXY='1' so the built-in fetch() honours the proxy
> npm install
> ```
> ```bash
> HTTP_PROXY=http://127.0.0.1:7890 HTTPS_PROXY=http://127.0.0.1:7890 NODE_USE_ENV_PROXY=1 npm install
> ```
> `npm install` only needs the network once. On this build machine `npm install` took ~5 s and
> the full `npm run fetch` download took **41 s at 9.9 MiB/s** through the proxy.

`node_modules/`, `out/`, `film/*.mp4` and `film/*.part` are git-ignored. `package-lock.json` is
committed so `npm ci` / `npm install` is reproducible (`playwright 1.66.x`, `ffmpeg-static 5.3.0`).

---

## 1. Local cinema — `npm run view`

```bash
npm run view                 # http://127.0.0.1:4173 → 302 → /viewer/ ; opens the browser
npm run view -- --no-open    # do not launch the browser (headless/server use)
npm run view -- --port 4200  # preferred port (busy port → next free one: 4173, 4174, … +20)
npm run view -- --verbose    # log every request
```

- Server root = **repository root**; `GET /` → **302 `/viewer/`** so the viewer's relative assets
  (`viewer.css`, `viewer.js`, `poster.jpg`, `contact.jpg`, `favicon.svg`, `../src/fonts/*.ttf`,
  `../film/film.mp4`) resolve correctly.
- `GET /film.mp4` → `film/film.mp4` with **HTTP Range** (`Accept-Ranges: bytes`; `206` partial,
  `416` unsatisfiable, `HEAD` supported). If the local film is absent it returns **404 JSON**
  `{ "error": "film_not_downloaded", "hint": "npm run fetch", … }`; the viewer then falls back to
  the GitHub Release stream automatically.
- `GET /health` → `{ app:"viewer", ok:true, port, film:{ exists, bytes, path }, viewer:{ exists } }`.
- Everything else (`/viewer/*`, `/docs/*`, `/src/*`, `/film/*`) is plain static from the repo root.
- Ports: starts at **4173**; if busy it tries 4174, 4175 … (never touches other services).
- Stop with **Ctrl+C** (the server closes cleanly; no background process is left).
- Offline: `npm run fetch` once → `film/film.mp4` → everything works with the network off.
- No local film and no network: the viewer shows `NO SIGNAL` and points to `npm run fetch` / the
  Release page.

Tested (headless Edge, local film present): `/` → 302 → `/viewer/` → 200 (22,236 B HTML);
`viewer.css`/`viewer.js`/`favicon.svg`/`poster.jpg` 200; `/film.mp4` 200 (426,452,495 B),
`Range: bytes=0-99` → `206 bytes 0-99/426452495`, tail range `206`, out-of-range → `416`;
`/health` 200; `/nope` 404; page loaded with **0 pageerror / 0 console error** and the local film
detected as `LOCAL · film.mp4`.

---

## 2. Fetch the film — `npm run fetch`

```bash
npm run fetch                    # download Release asset → film/film.mp4 (or verify existing file)
npm run fetch -- --force         # download again / replace an existing file
npm run fetch -- --check         # HEAD + 1-byte Range probe only (no download)
npm run fetch -- --out film/x.mp4
npm run fetch -- --url <url>     # advanced: override the asset URL
```

- Asset: `https://github.com/Xyq0312/world-execute-me/releases/download/v10.0/world.execute.me._v10_full_213s_1080p30.mp4`
  (GitHub normalised the name's spaces/parentheses to dots; the v10.0 Release holds this file).
- Saved to **`film/film.mp4`** (git-ignored). While downloading it writes `film/film.mp4.part`,
  hashes on the fly, then renames. On failure/interrupt the `.part` is removed.
- Verifies **SHA-256 `8aca5cfbc4149f95c5d4fc59cc55832af25d75a669ff5a1c738d2dc049ea100f`** and
  expected size **426,452,495 B (406.7 MiB)**; a mismatch is an error (delete + re-run `--force`).
- If `film/film.mp4` already exists (without `--force`) it is verified and reported as OK, or you
  are told to `--force` when it is a different file.
- On 404/network errors it prints the Release page link; you can always download the asset in a
  browser and save it as `film/film.mp4`.
- `--check` output on the published asset: HEAD `200 OK`, final URL on
  `release-assets.githubusercontent.com`, size 426,452,495 ✓, `accept-ranges: bytes`, range probe
  `HTTP 206 bytes 0-0/426452495`.

Tested: `--check` ✓; verifying an existing correct file ✓; full `--force` download 406.7 MiB in
**41.2 s** (9.9 MiB/s) → SHA-256 match ✓.

---

## 3. Live source studio — `npm run studio`

```bash
npm run studio                # http://127.0.0.1:4174 → opens /studio.html?preview=1&play=1
npm run studio -- --no-open
npm run studio -- --port 4300
npm run studio -- --verbose
```

- **Not a video**: the browser executes the whole film source (`src/js/**` — Canvas-2D per frame,
  post-processing, chrome, story) in real time with `src/audio/master_v10_full.m4a` synced from
  the page. Play / pause / scrub / chapter jump are available in the studio shell.
- Server root = **`src/`**, with **Range** support (the audio element can seek in the m4a).
- Opens `src/studio.html?preview=1&play=1`; if `src/studio.html` is not present in a checkout it
  falls back automatically to `src/stage_v2.html?preview=1&play=1` (the same engine's bare preview
  page). `GET /` serves `studio.html` (or `stage_v2.html` as fallback).
- `GET /health` → `{ app:"studio", ok:true, port, studio:bool, stage_v2:bool, target, audio:bool }`.
- Ports: starts at **4174**, busy → next free (+20). Stop with Ctrl+C.
- **Audio autoplay:** browsers block sound until a user gesture; the studio's PLAY overlay asks
  for one click. If you open `stage_v2.html?preview=1&play=1` directly, click the play control
  once as well.
- Real-time rendering is CPU-heavy at 1920×1080; on a slow laptop prefer `npm run view`
  (prerendered film) or `npm run render`.

Tested (dedicated port 4522 while other agents were using 4173/4174): health `studio:true`,
`/` and `/studio.html` 200 (12–13 KB HTML), `/stage_v2.html` 200, `/js/v2/main.js` 200,
`/js/v2/onlyexec.js` 200, fonts 200, `/audio/master_v10_full.m4a` 200 + `Range: bytes=0-99` →
`206 bytes 0-99/8625513`, `/nope` 404.

---

## 4. Renderer — `npm run render`

A deterministic **local MP4 renderer**: headless Chromium renders the real source frame-by-frame
via `window.MV.renderAt(t)` + `window.MV.capturePNG()`; ffmpeg muxes to H.264/AAC.

```bash
npm run render                                              # FULL film: 6402 frames → out/world.execute(me)_v10_full_213s_1080p30.mp4
node renderer/render.mjs --start 2700 --end 2706 --workers 1 --out out/_smoke.mp4   # 0.2 s smoke, audio from 90.0 s
node renderer/render.mjs --workers 2                        # same as npm run render
node renderer/render.mjs --start 0 --end 900 --no-encode     # frames only → out/frames/
node renderer/render.mjs --encode-only --out out/film.mp4    # encode frames that already exist
```

### Options

| option | default | meaning |
|---|---|---|
| `--start <frame>` | `0` | first frame, inclusive (`0` = 0.000 s) |
| `--end <frame>` | `6402` | last frame, exclusive (`6402` = 213.400 s) |
| `--workers <n>` | `2` | parallel browser pages (1–8) |
| `--crf <n>` | `15` | x264 CRF; the published film is CRF 15 |
| `--out <file>` | `out/world.execute(me)_v10_full_213s_1080p30.mp4` | output MP4 |
| `--step <n>` | `1` | render every n-th frame; output fps becomes `30/n` (draft, e.g. `--step 3` → 10 fps) |
| `--no-encode` | off | render PNG frames only; do not call ffmpeg |
| `--encode-only` | off | skip rendering; encode existing frames |
| `--keep-frames` | off | keep PNG frames after a successful encode (default: deleted) |
| `--frames-dir <dir>` | `out/frames` | where PNG frames go |
| `--audio <file>` | `src/audio/master_v10_full.m4a` | soundtrack |
| `--browser <name>` | `auto` | `auto` → bundled Chromium → Edge (`msedge`) → Chrome (`chrome`); or force one |
| `--port <n>` | free | local static-server port for the render page |
| `--help, -h` | | usage |

### What happens

1. resolves **ffmpeg**: `FFMPEG_PATH` → `ffmpeg-static` (installed by `npm install`) → `ffmpeg` on
   `PATH`; prints which one it used.
2. launches a browser: Playwright's bundled Chromium first; if it is not installed, falls back to
   system **Microsoft Edge**, then **Google Chrome**. Prints the browser used.
3. starts a tiny static server with root = `src/` (Range-capable) and opens
   `stage_v2.html?render=1` in 1–8 headless pages, waits for `window.MV.ready`.
4. renders the frame range: frame `f → t = f / 30`; calls `window.MV.renderAt(t)` and
   `MV.capturePNG()`; writes `out/frames/f_00000.png …` — **numbered relative to the range**:
   `k = (f − start) / step`, so a partial render starts at `f_00000.png`.
5. encodes with ffmpeg:
   - full film: **1920×1080**, 30 fps CFR, H.264 **High@4.2**, preset **slow**, **CRF 15**,
     yuv420p / BT.709, GOP 60 / keyint 30 / bf 3 / refs 4, x264 `aq-mode=3:aq-strength=0.9:deblock=0,0:psy-rd=1.0,0.15`,
     AAC **320 kbps**, 48 kHz stereo, `+faststart`, title/artist/comment metadata;
   - partial range: the same recipe, video `-start_number 0 -framerate 30/step -frames:v count`,
     **audio cut with `-ss start/30 -t duration`** (e.g. `--start 2700` → audio begins at 90.000 s);
   - `--step n` → output fps `30/n`, audio still starts at `start/30` and is cut to the same duration.
6. after a successful encode the PNG frames are deleted unless `--keep-frames` (the full run is
   ≈ 19 GB of PNGs). `--no-encode` keeps them and prints the exact `--encode-only` command.
7. prints progress every ~4 % / 15 s with fps + ETA; on error keeps frames for `--encode-only`,
   prints a hint, exits non-zero.

### Smoke test (verified on this machine)

```
node renderer/render.mjs --start 2700 --end 2706 --workers 1 --out out/_smoke.mp4
```

- ffmpeg: `node_modules/ffmpeg-static/ffmpeg.exe` (ffmpeg 6.1.1-essentials) — `ffmpeg-static` source.
- browser: **system Microsoft Edge** — bundled Playwright Chromium was not installed on the build
  machine, so the fallback path was exercised (log: `Playwright Chromium (bundled) unavailable …
  Executable doesn't exist … → system Microsoft Edge`).
- engine: `stage_v2.html?render=1 ready — 30 fps, 6402 frames, 213.4 s`.
- 6 frames rendered in 1.6 s → 6 PNG, 17.8 MiB → encoded **398.5 KiB** in 0.4 s → frames cleaned.
- `ffprobe`: video `h264 / High / level 42 / 1920×1080 / yuv420p / 30/1 fps / 6 frames / 0.200 s`;
  audio `aac / LC / 48000 Hz / stereo / ~297 kb/s / 0.200 s`; `format duration 0.200000`; `moov`
  before `mdat` → **faststart OK**; no decode errors.
- **Audio-offset check** (decoded PCM cross-correlation): smoke audio vs master at **90.0 s** →
  correlation **0.9966** (lag 5.3 ms = AAC encoder delay); vs master at 0.0 s → **0.018** — i.e. the
  audio really is cut from 90.0 s, not from the start.
- Frame check (`-ss 0.1` → 90.1 s): `Switch my gender / FORM LOCKED`, HUD `T+ 01:30.100`,
  `FRAME 2703 / 6402`, total `213.400 s` — the correct STATE 10 frame.

Other tested paths: `--no-encode` (3 PNGs, `f_00000…00002`), `--encode-only` (encodes those 3,
cleans them), `--step 2 --start 2700 --end 2706` → 3 frames @ 15 fps / 0.200 s.

### Expectations & limits

- **Full film** (`--workers 2`): ≈ **10–15 minutes** on the build machine (heavier towards the end),
  6402 PNG frames ≈ 19 GB temp, output ≈ 406.7 MiB at CRF 15. Not run in this round (the published
  Release film was used for verification); the smoke/partial paths above were.
- Rendering is deterministic: identical `t` → identical PNG. No network / timers are used by the
  film source. `--keep-frames` exists for inspection; you can also resume in chunks:
  `--start 0 --end 3200 --keep-frames` then `--start 3200 --end 6402 --keep-frames`, and encode
  the two spans separately (e.g. concat with ffmpeg) or use one frames dir + `--encode-only`.
- Disk space is checked up front for runs whose PNG estimate > 2 GB (full film needs ≈ 22 GB free).
- `--start` must be `< --end`; ranges are clamped to 0…6402; invalid arguments exit with code 2.
- Playwright's bundled Chromium is the first choice; `npm run setup:browser` installs it. Without
  it, Edge or Chrome is used. On Linux CI install Chromium (`npx playwright install --with-deps chromium`).
- On Linux the `--use-angle=d3d11` / `--enable-gpu` flags are harmless hints; software canvas still
  applies (`--disable-accelerated-2d-canvas`).

### Troubleshooting

| symptom | fix |
|---|---|
| `The "playwright" package is not installed` | run `npm install` in the repository root |
| `No usable browser found` | `npx playwright install chromium` (or `npm run setup:browser`), or install Edge/Chrome, or `--browser msedge` / `--browser chrome` |
| `ffmpeg not found` | `npm install` (ffmpeg-static) or `FFMPEG_PATH=/path/to/ffmpeg` or put `ffmpeg` on PATH |
| `not enough free disk space` | free ≈ 22 GB, or render in chunks (see above), or use `--step 2` (half the frames) for a draft |
| `--encode-only: N frame(s) missing` | render first: `node renderer/render.mjs --start A --end B --no-encode`, then `--encode-only --start A --end B` |
| `EADDRINUSE` | pass `--port <n>` (the renderer normally uses a free ephemeral port) |
| page error listed during rendering | frames may be broken; the renderer stops before encoding and keeps the frames for inspection |
| Browser opens but the page 404s | make sure `viewer/` and `src/` exist (a complete clone); `git pull` / re-clone |

---

## 5. Quick reference

| item | value |
|---|---|
| Film | 213.400 s · 6402 frames @ 30 fps · 1920×1080 · H.264 High@4.2 · yuv420p · CRF 15 slow · AAC 320 kbps 48 kHz · faststart |
| Release asset | `world.execute.me._v10_full_213s_1080p30.mp4` · 426,452,495 B · SHA-256 `8aca5cfb…ea100f` |
| Release page | https://github.com/Xyq0312/world-execute-me/releases/tag/v10.0 |
| Local film | `film/film.mp4` (git-ignored) |
| Default render output | `out/world.execute(me)_v10_full_213s_1080p30.mp4` (git-ignored) |
| Temporary frames | `out/frames/f_00000.png …` (git-ignored; ~19 GB full; auto-cleaned) |
| Soundtrack | `src/audio/master_v10_full.m4a` (213.4 s, AAC 320 kbps) |
| Viewer port | 4173 (+1 … +20 if busy) |
| Studio port | 4174 (+1 … +20 if busy) |
| npm scripts | `view`, `fetch`, `studio`, `render`, `setup:browser` |
| Launchers | `view.bat/.sh/.command`, `studio.bat/.sh/.command`, `render.bat/.sh` |

### File map (owned by the tooling)

```
package.json / package-lock.json      npm scripts + pinned deps (playwright, ffmpeg-static)
renderer/render.mjs                   local renderer CLI
tools/viewer.mjs                      local cinema server (root = repo, / → /viewer/, /film.mp4 Range)
tools/fetch-film.mjs                  Release downloader + SHA-256 check (+ --check probe)
tools/studio.mjs                      live studio server (root = src, Range)
tools/lib/static-server.mjs           shared static server: Range / 206 / 416, MIME, port fallback, routes
tools/lib/cli-util.mjs                arg parser, bytes/duration format, openBrowser, Ctrl+C handling
tools/lib/film-info.mjs               Release URL / asset / SHA-256 / film constants
view.bat  view.sh  view.command       launchers (auto npm install on first run)
studio.bat studio.sh studio.command   launchers
render.bat render.sh                  launchers
docs/TOOLS.md                         this file
```

### A note on `--no-open`, ports and background processes

- `view`/`studio` stay in the foreground; **Ctrl+C** closes the server cleanly (SIGINT/SIGTERM
  handlers, HTTP keep-alive connections are closed, no child processes are spawned except the
  detached browser launcher).
- `--no-open` never launches a browser; `NO_OPEN=1` in the environment has the same effect.
- Busy ports are skipped automatically; the actual URL is always printed in the banner.

### Verification log for this tooling round

- `node --check` on all new `.mjs` files: OK; `bash -n` on `view.sh`, `view.command`, `studio.sh`,
  `studio.command`, `render.sh`: OK; no BOM / no mojibake in the authored files.
- `npm install` (through `HTTP(S)_PROXY=http://127.0.0.1:7890`): 22 packages in 5 s;
  `ffmpeg-static` binary 82.8 MB present; `playwright 1.66.1`.
- `npm run view` / `npm run studio` / `npm run fetch` / `npm run render` `--help`: exit 0.
- `view.bat --no-open --port 4541`: health OK, `/` → 302 `/viewer/` → 200; `studio.bat --no-open
  --port 4542`: health `studio:true`, `/` 200 HTML; `render.bat --help` / `view.sh --help`: OK.
- viewer E2E (headless Edge): 0 pageerror, 0 console error, video element present, local film
  detected. Studio page `src/studio.html` present; `/stage_v2.html` fallback reachable.
- renderer smoke (2700–2706) + `--no-encode` + `--encode-only` + `--step 2`: OK (numbers above).
- fetch: `--check` ✓, existing-file verify ✓, full 406.7 MiB download ✓ (sha256 match).
- Not run here: the full 6402-frame render (≈10–15 min) and macOS/Linux GUI browser launch (the
  shell scripts were syntax-checked; the Windows `.bat` path and auto-open helper were exercised
  with `--no-open`). The Release asset was probed and downloaded successfully.

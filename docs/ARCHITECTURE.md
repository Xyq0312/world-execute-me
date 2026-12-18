# Architecture — how a 213.4 s procedural film is built from code

No video files, no footage, no 3D model assets, no WebGL: every frame is drawn at
runtime by Canvas 2D code driven by a single time value `t` (seconds). The same
`drawV2(ctx, t)` path is used by the live studio, the stills tool and the MP4
renderer, so **what you see in the browser is the film**.

## Data flow

```
work/analysis (source/analysis)           src/js/after/cues.js
  audio analysis / forced align   ──►   LINES · CUE · SECTIONS · ACCENTS
  (timeline, energy, lyric words)                 │
                                                  ▼
src/js/v2/main.js  ──►  drawV2(ctx, t)  ──►  drawChromeFull / drawStory / Post
   (renderAt)             │
                          ├─ boot / current / union / geometry / stim / forms
                          ├─ switch / vibration / isolation / fragments
                          ├─ illegal + trialArena / execution
                          ├─ onlyexec
                          └─ loveA / loveB / finale
                 │
                 ├─ live studio:  requestAnimationFrame + <audio> currentTime
                 ├─ stills:       MV.renderAt(t) → PNG/JPEG
                 └─ renderer:     Playwright MV.renderAt(frame/30) → PNG → ffmpeg
```

- **Time is the only input.** Every module computes its state from `t`; no
  accumulation, no randomness at runtime (`hash1` deterministic PRNG), no
  timers, no network. Rendering the same frame twice gives the same pixels.
- **State dispatch** (`src/js/v2/index.js`): pure function of `t`:
  `t < 103.64 → switch`, `< 111.03 → vibration`, `< 118.52 → isolation`,
  `< 125.86 → fragments`, `< 147.62 → illegal`, `< 162.76 → execution`,
  `< 177.46 → onlyexec`, `< 192.62 → loveA`, `< 205.96 → loveB`,
  else `finale` (plus the 0–90 modules before 103.64).
- **Trial arena** (`trialArena.js`) is a shared 3D stage + camera for P3/P4/P7
  (125.86–162.76): giant eye + crown + colonnade/stairs + 12 red steel gates +
  balance + floor mandala + execution dock. `illegal.js` draws the P3 overlays,
  `execution.js` the P4 overlays (12 rounds, six tongues, 13/13 seal).
  `onlyexec.js` (162.76–177.46) is a separate 3D arena (blood moon, crown ring,
  12 blades, 12 blue OTHER YOU clones, cage).
- **Ending** (`loveB.js` 192.62–203.6 rewind + 203.6–205.96 final-strike build;
  `finale.js` 205.96–207.18 strike/TIME HELD, 207.18–213.4 ending summary and
  the extended 1.5 s final hold).
- **Chrome** (`chrome.js`): persistent HUD — timecode, `FRAME n / 6402`,
  section label, 213.4 s ruler, act ticks, legend, status; `FULL_DURATION` /
  `FULL_FRAMES` are the single source for the total length.
- **Story** (`story.js`): fan-written inner-voice lines; fade-in 0.32 s,
  hold-to-end for the last line (213.4).
- **Post** (`post.js`): vignette, grain/dither, chromatic edge, scan off;
  `--disable-accelerated-2d-canvas` is used for deterministic output.

## Time layers

| Layer | Source | Notes |
|---|---|---|
| Music | `src/audio/master_v10_full.m4a` (213.4 s; original song + fades + 1.5 s silence tail) | the film's full audio master (AAC 320k); the original FLAC is not redistributed |
| Lyrics / timing | `LINES` in `src/js/after/cues.js` | 122 lines, 395 words, 153 keywords, 705 accents, aligned by `source/analysis/` |
| Energy / accents | `ACCENTS_SORTED` / `CUE` | drive flashes / hits / cuts |
| Camera | per-module `cameraAt(t)` | keyframe-interpolated orbit camera, deterministic |
| Chrome | `chrome.js` | timecode, frame counter, ruler, acts, legend |
| Story | `story.js` | fan inner voice, 0.32 s fades |
| Ending hold | `finale.js` `T_END = 213.40` | `alive` gate starts at 211.88; ≤211.88 identical to v9 |

## Rendering pipeline

1. `tools/studio.mjs` / `renderer/render.mjs` serve `src/` over localhost.
2. Playwright opens `stage_v2.html?render=1`; `main.js` initialises fonts,
   Canvas 2D and the post stack.
3. For each frame `f` in `[start, end)`: `MV.renderAt(f / 30)` → `capturePNG()`
   → write `out/frames/f_XXXXX.png` (workers run independent pages).
4. ffmpeg muxes frames + audio (offset `start/30` for partial ranges, CRF 15
   slow, High@4.2, yuv420p, BT.709, AAC 320k, faststart, 30 fps CFR, 6402
   frames for the full film).
5. Frames are removed after a successful encode unless `--keep-frames`.

## Determinism / QA

- `hash1` / fixed seeds; no `Math.random`, `Date.now`, `performance.now`-based
  visuals, timers, network in the drawing code.
- QA scripts in `source/qa/`: ffprobe/audio correlation (`qa_audio_v10.py`),
  luma/event/palette/sync (`qa_visual_v10.py`), stripe/row-parity
  (`stripe_check_v10.py`), 0–90 comparison (`compare_0_90.py`), contact sheet
  (`make_sheet_v10.py`).
- Reported numbers (v10 full): 6402 frames / 213.4 s; YAVG mean 37.51, range
  27.7–74.4; |ΔY| max 17.35 at 29.87 (0–90 legacy cut); 206.00 strike 9.8;
  202.40 burst 16.9; extended hold 211.90–213.38 |ΔY| max 0.21; audio
  r 0.999503 / lag 0; sync 122 lines 3.3–33.3 ms, 0 lines >1 frame; red
  sections 08/13/14/15/16/17/18 only; section 19 red 0; decode 0 errors.
  See `docs/QA_v10.md`.

## How to change something

- Change timings/lyrics: edit `LINES`/`CUE`/`SECTIONS` in `src/js/after/cues.js`
  (or rebuild with `source/analysis/`), then adjust the relevant module.
- Change a scene: edit the matching `src/js/v2/<state>.js`; check with
  `node renderer/render.mjs --start <frame> --end <frame+6>`; frames at 30 fps
  (`frame = round(t * 30)`).
- Change total length: update `story.js`, `chrome.js` (`FULL_DURATION`,
  `FULL_FRAMES`), `src/js/after/cues.js` (`DURATION`, `FRAMES`), the last
  `finale.js` camera key, the audio master, and the renderer's default end.
- Change the ending hold: `finale.js` `T_END`, `alive` gate, camera key, and
  `story.js` last line end.

## Repository map

- `src/js/v2/*.js` — the film (30+ modules, ~2 MB).
- `src/js/after/*` — cues + shared helpers; `src/js/lib.js`, `post.js`,
  `engine3d.js`, `neural.js`, `forms.js`, `world.js`, `boot.js`, `stim.js`,
  `geometry.js`, `current.js`, `union.js` — engine / early acts.
- `renderer/render.mjs` — CLI renderer (Playwright + ffmpeg-static).
- `tools/viewer.mjs`, `tools/studio.mjs`, `tools/fetch-film.mjs` — local cinema,
  live renderer server, release downloader.
- `viewer/` — polished local cinema page.
- `source/analysis/` — audio/lyric alignment scripts & data.
- `source/qa/` — QA scripts & reports; `docs/QA_v10.md` — final report.
- `source/legacy_render/` — historical render scripts (reference only).

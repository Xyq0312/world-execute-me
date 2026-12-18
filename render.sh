#!/bin/sh
# world.execute(me); -- local MP4 renderer launcher (Linux / macOS / Git Bash)
set -e
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "[render] Node.js 20 or newer is required: https://nodejs.org/" >&2
  exit 1
fi
if [ ! -d node_modules ]; then
  if ! command -v npm >/dev/null 2>&1; then
    echo "[render] npm not found - install dependencies manually: npm install" >&2
    exit 1
  fi
  echo "[render] First run - installing dependencies with npm install ... this downloads playwright and ffmpeg-static."
  npm install --no-audit --no-fund || { echo "[render] npm install failed. Run 'npm install' manually, then run render again." >&2; exit 1; }
fi
exec node renderer/render.mjs "$@"

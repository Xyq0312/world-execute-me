#!/bin/sh
# world.execute(me); -- live source studio launcher (macOS double-click)
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "[studio] Node.js 20 or newer is required: https://nodejs.org/" >&2
  echo "Press Enter to close."
  read _ || true
  exit 1
fi
if [ ! -d node_modules ] && command -v npm >/dev/null 2>&1; then
  echo "[studio] First run - installing dependencies with npm install ..."
  npm install --no-audit --no-fund || echo "[studio] npm install failed - continuing; the studio only needs Node built-ins."
fi
exec node tools/studio.mjs "$@"

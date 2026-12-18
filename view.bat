@echo off
rem world.execute(me); -- local cinema launcher (Windows)
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [view] Node.js 20 or newer is required. Install it from https://nodejs.org/ and run this again.
  pause
  exit /b 1
)
if not exist "node_modules\" (
  echo [view] First run - installing dependencies with npm install ...
  call npm install --no-audit --no-fund
  if errorlevel 1 echo [view] npm install failed - continuing; the local cinema only needs Node built-ins.
)
call npm run view -- %*
if errorlevel 1 pause
endlocal

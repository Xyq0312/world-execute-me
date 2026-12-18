@echo off
rem world.execute(me); -- live source studio launcher (Windows)
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [studio] Node.js 20 or newer is required. Install it from https://nodejs.org/ and run this again.
  pause
  exit /b 1
)
if not exist "node_modules\" (
  echo [studio] First run - installing dependencies with npm install ...
  call npm install --no-audit --no-fund
  if errorlevel 1 echo [studio] npm install failed - continuing; the studio only needs Node built-ins.
)
call npm run studio -- %*
if errorlevel 1 pause
endlocal

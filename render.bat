@echo off
rem world.execute(me); -- local MP4 renderer launcher (Windows)
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo [render] Node.js 20 or newer is required. Install it from https://nodejs.org/ and run this again.
  pause
  exit /b 1
)
if not exist "node_modules\" (
  echo [render] First run - installing dependencies with npm install ... this downloads playwright and ffmpeg-static, please wait.
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [render] npm install failed. Run "npm install" manually, then run render again.
    pause
    exit /b 1
  )
)
call npm run render -- %*
if errorlevel 1 pause
endlocal

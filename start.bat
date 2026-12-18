@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (
  echo Install Node.js 22: https://nodejs.org
  pause
  exit /b 1
)
if not exist "node_modules\vite\bin\vite.js" (
  echo Installing dependencies. Wait...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
)
echo Open in the browser: http://localhost:8080
call npm run dev
pause

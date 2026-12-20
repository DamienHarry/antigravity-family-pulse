@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js 24 LTS with npm is required. See https://nodejs.org/
  pause
  exit /b 1
)
where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo npm is missing. Install Node.js with npm, then try again.
  pause
  exit /b 1
)
echo Antigravity Family Pulse - Cloudflare setup
echo This runs Wrangler and may create or update a Worker and D1 database
echo named antigravity-family-pulse and antigravity-family-pulse-db.
echo Check your Cloudflare account and plan before continuing.
echo The admin key and invitations are private. Do not share this screen.
echo.
choice /C YN /N /M "Continue with Cloudflare setup? [Y/N] "
if not "%ERRORLEVEL%"=="1" exit /b 0
call npm.cmd run deploy:guided
set "result=%ERRORLEVEL%"
echo.
if not "%result%"=="0" echo Setup was not completed. See the message above.
pause
exit /b %result%

@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Please install the Node.js 24 LTS release from https://nodejs.org/ first.
  pause
  exit /b 1
)
node.exe "%~dp0start.mjs" %*
if errorlevel 1 pause

@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo This local server needs Node.js. Install Node.js 22.12 or newer, then try again.
  echo Alternatively open Pocket-Ceylon-7.2.0.html in your browser and select a place manually.
  pause
  exit /b 1
)
node.exe scripts\local.mjs --open
if errorlevel 1 pause

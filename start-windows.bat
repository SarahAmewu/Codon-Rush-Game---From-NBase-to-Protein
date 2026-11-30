@echo off
setlocal enabledelayedexpansion
title Ribosome Race — PC Launcher

echo ==================================================
echo   Ribosome Race — Local PC Launcher (Windows)
echo ==================================================
echo.

cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js is not installed on this PC.
  echo.
  echo Fix: Download and install Node.js 22 LTS from https://nodejs.org
  echo      Then double-click start-windows.bat again.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo First-time setup: installing packages (this takes ~20-40 seconds)...
  call npm install
  if %errorlevel% neq 0 (
    echo.
    echo [ERROR] npm install failed. See TROUBLESHOOTING.md for quick fixes.
    pause
    exit /b 1
  )
)

echo Running quick health check...
node scripts/doctor.mjs --quick
if %errorlevel% neq 0 (
  echo.
  echo [ERROR] Health check found an issue above. See TROUBLESHOOTING.md for fixes.
  pause
  exit /b 1
)

if "%PORT%"=="" set PORT=3000

echo.
echo Starting Ribosome Race at http://localhost:%PORT%
echo Keep this window open while playing. Press Ctrl+C to stop.
echo.

start "" "http://localhost:%PORT%"
call npm run dev

if %errorlevel% neq 0 (
  echo.
  echo [ERROR] The server exited unexpectedly.
  echo Tip: Run "npm run check" in Command Prompt to diagnose build errors.
  pause
  exit /b 1
)

pause

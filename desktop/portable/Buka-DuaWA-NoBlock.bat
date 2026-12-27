@echo off
setlocal
title DuaWA - Launcher Resmi Tanpa Blokir Smart App Control

set "WA_URL=https://web.whatsapp.com"
set "BASE_DIR=%LOCALAPPDATA%\DuaWA"
set "SLOT1_DIR=%BASE_DIR%\Slot1"
set "SLOT2_DIR=%BASE_DIR%\Slot2"

if not exist "%SLOT1_DIR%" mkdir "%SLOT1_DIR%"
if not exist "%SLOT2_DIR%" mkdir "%SLOT2_DIR%"

set "BROWSER="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set "BROWSER=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"

if not defined BROWSER (
  echo Microsoft Edge atau Google Chrome tidak ditemukan di PC ini.
  echo Silakan instal salah satunya untuk menjalankan DuaWA tanpa blokir Smart App Control.
  pause
  exit /b 1
)

echo Membuka DuaWA (Slot 1 dan Slot 2) memakai browser resmi bertanda tangan digital...
start "" "%BROWSER%" --app=%WA_URL% --user-data-dir="%SLOT1_DIR%" --no-first-run --no-default-browser-check --disable-sync
timeout /t 1 /nobreak >nul
start "" "%BROWSER%" --app=%WA_URL% --user-data-dir="%SLOT2_DIR%" --no-first-run --no-default-browser-check --disable-sync

endlocal

@echo off
setlocal
title Build DuaWA PC (.exe)
echo Memeriksa Node.js...
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Unduh terlebih dahulu dari https://nodejs.org (versi LTS).
  pause
  exit /b 1
)
echo Menginstal dependensi Electron...
call npm install
if errorlevel 1 (
  echo Gagal menginstal dependensi.
  pause
  exit /b 1
)
echo Membangun DuaWA-Setup.exe dan DuaWA-Portable.exe...
call npm run dist
if errorlevel 1 (
  echo Build gagal.
  pause
  exit /b 1
)
echo.
echo Selesai! Periksa folder "dist" untuk file DuaWA-Setup.exe dan DuaWA-Portable.exe.
pause
endlocal

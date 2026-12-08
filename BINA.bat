@echo off
chcp 65001 >nul
echo ============================================
echo  RPH Studio v2.0 - Bina untuk GitHub Pages
echo ============================================
echo.
echo Langkah 1: Pasang bahan (sekali sahaja)...
call npm install --legacy-peer-deps
if errorlevel 1 (
  echo.
  echo RALAT: npm install gagal. Pastikan Node.js sudah dipasang.
  pause
  exit /b 1
)
echo.
echo Langkah 2: Bina dist...
call npm run build
if errorlevel 1 (
  echo.
  echo RALAT: build gagal.
  pause
  exit /b 1
)
echo.
echo ============================================
echo  SIAP! Folder dist/ sudah terhasil.
echo  Publish ISI folder dist/ ke branch gh-pages.
echo  (Lihat BACA-SAYA.txt)
echo ============================================
pause

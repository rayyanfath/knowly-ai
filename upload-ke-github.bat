@echo off
setlocal
echo ========================================================
echo MENGUPLOAD PROYEK KNOWLY AI KE GITHUB (rayyanfath/knowly-ai)
echo ========================================================
echo.

cd /d "%~dp0"

echo Menyiapkan remote GitHub...
git remote remove origin 2>nul
git remote add origin https://github.com/rayyanfath/knowly-ai.git

echo Memeriksa branch main...
git branch -M main

echo.
echo Melakukan push ke GitHub...
echo (Jika jendela browser atau login GitHub muncul, silakan klik Sign In)
git push -u origin main

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================================
    echo BERHASIL! Kode proyek Anda sudah ada di:
    echo https://github.com/rayyanfath/knowly-ai
    echo Sekarang Anda bisa langsung pilih repo ini di Render.com!
    echo ========================================================
) else (
    echo.
    echo [CATATAN] Pastikan Anda sudah membuat repo kosong bernama 'knowly-ai' di:
    echo https://github.com/new
)

pause

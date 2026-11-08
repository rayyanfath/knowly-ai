@echo off
setlocal enabledelayedexpansion

echo ===================================================
echo       Knowly AI Android APK Build Script
echo ===================================================
echo.

cd /d "%~dp0"

if not defined JAVA_HOME (
    if exist "C:\Program Files\Microsoft\jdk-17.0.21.21-hotspot" (
        set "JAVA_HOME=C:\Program Files\Microsoft\jdk-17.0.21.21-hotspot"
        set "PATH=!JAVA_HOME!\bin;!PATH!"
        echo [*] Menggunakan JDK 17 yang terdeteksi: !JAVA_HOME!
    ) else if exist "C:\Program Files\Android\Android Studio\jbr" (
        set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
        set "PATH=!JAVA_HOME!\bin;!PATH!"
        echo [*] Menggunakan Android Studio JBR: !JAVA_HOME!
    )
)

echo [*] Memulai proses kompilasi Debug APK...
call gradlew.bat assembleDebug

if %ERRORLEVEL% equ 0 (
    echo.
    echo ===================================================
    echo [V] BERHASIL! Debug APK siap digunakan di:
    echo     app\build\outputs\apk\debug\app-debug.apk
    echo     atau di root: ..\knowly-ai-debug.apk
    echo ===================================================
    copy /y "app\build\outputs\apk\debug\app-debug.apk" "..\knowly-ai-debug.apk" >nul 2>&1
    echo.
) else (
    echo.
    echo [X] Gagal melakukan build. Pastikan JDK 17 dan Android SDK sudah terpasang.
    echo.
)

pause

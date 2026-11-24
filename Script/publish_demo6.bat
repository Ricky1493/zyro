@echo off
setlocal
title Zyro Commerce - Demo6 Publish Launcher

echo ==========================================================
echo Starting Demo6 Website Publishing...
echo ==========================================================

cd /d "%~dp0\.."
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Publish-Demo6Website.ps1"

if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Publishing script encountered an error (Code: %ERRORLEVEL%).
) else (
    echo.
    echo [SUCCESS] Script finished successfully.
)

echo.
pause

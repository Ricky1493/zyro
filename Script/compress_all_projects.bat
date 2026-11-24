@echo off
setlocal
title Zyro Commerce - 3-Project Source Backup Launcher

echo ==========================================================
echo Starting 3-Project Clean Source Compression...
echo ==========================================================

cd /d "%~dp0\.."
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Compress-AllProjects.ps1"

if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Compression script encountered an error (Code: %ERRORLEVEL%).
) else (
    echo.
    echo [SUCCESS] Source compression completed successfully.
)

echo.
pause

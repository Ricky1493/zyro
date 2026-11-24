@echo off
setlocal
title Zyro - Launching All Services

echo ==========================================================
echo   ZYRO COMMERCE - FULL-STACK DEV LAUNCHER
echo ==========================================================
echo.
echo Launching:
echo   1. Backend API (Port 5000)
echo   2. Company Admin (Port 5173)
echo   3. Commerce Storefront (Port 5176)
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Start-AllProjects.ps1" %*

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Failed to start services. Error code: %ERRORLEVEL%
    pause
)

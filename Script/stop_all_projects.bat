@echo off
setlocal
title Zyro - Stopping All Services

echo ==========================================================
echo   ZYRO COMMERCE - STOPPING ALL DEV SERVICES
echo ==========================================================
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Stop-AllProjects.ps1"

echo.
pause

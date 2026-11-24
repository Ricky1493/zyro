<#
.SYNOPSIS
    Starts all three Zyro services (Backend Web API, Company Admin, and Commerce Storefront) simultaneously.

.DESCRIPTION
    Launches:
      1. Backend .NET Web API on http://127.0.0.1:5000
      2. Company Admin Frontend on http://localhost:5173/ca/login
      3. Commerce Storefront Website on http://localhost:5176

.PARAMETER OpenBrowser
    Automatically opens your browser to the Storefront and Company Admin portals after launch.

.EXAMPLE
    .\Script\Start-AllProjects.ps1
    .\Script\Start-AllProjects.ps1 -OpenBrowser
#>

[CmdletBinding()]
param(
    [switch]$OpenBrowser = $false
)

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ScriptDir
Set-Location $RootDir

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   ZYRO COMMERCE - FULL-STACK DEV LAUNCHER                " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# ----------------------------------------------------------------------
# Helper: Check if a port is in use
# ----------------------------------------------------------------------
function Test-PortInUse([int]$Port) {
    try {
        $tcp = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
        return ($null -ne $tcp)
    } catch {
        return $false
    }
}

# ----------------------------------------------------------------------
# 1. Pre-Flight Checks
# ----------------------------------------------------------------------
Write-Host "`n[1/4] Checking Prerequisites..." -ForegroundColor Yellow

$DotnetPath = Get-Command "dotnet" -ErrorAction SilentlyContinue
if (-not $DotnetPath) {
    Write-Host "ERROR: .NET SDK (dotnet) not found in PATH." -ForegroundColor Red
    exit 1
}
Write-Host " -> .NET SDK detected: $(& dotnet --version)" -ForegroundColor Green

$NpmPath = Get-Command "npm" -ErrorAction SilentlyContinue
if (-not $NpmPath) {
    Write-Host "ERROR: Node.js / npm not found in PATH." -ForegroundColor Red
    exit 1
}
Write-Host " -> Node.js / npm detected" -ForegroundColor Green

$ApiProj = Join-Path $RootDir "backend\CRMCommerce.API\CRMCommerce.API.csproj"
$FrontendDir = Join-Path $RootDir "frontend"
$CommerceDir = Join-Path $RootDir "commerce-website"

if (-not (Test-Path $ApiProj)) { Write-Host "ERROR: Backend project not found at: $ApiProj" -ForegroundColor Red; exit 1 }
if (-not (Test-Path $FrontendDir)) { Write-Host "ERROR: Frontend directory not found at: $FrontendDir" -ForegroundColor Red; exit 1 }
if (-not (Test-Path $CommerceDir)) { Write-Host "ERROR: Commerce directory not found at: $CommerceDir" -ForegroundColor Red; exit 1 }

# ----------------------------------------------------------------------
# 2. Port Conflict Checks & Warnings
# ----------------------------------------------------------------------
Write-Host "`n[2/4] Verifying Target Ports..." -ForegroundColor Yellow

$Port5000InUse = Test-PortInUse 5000
$Port5173InUse = Test-PortInUse 5173
$Port5176InUse = Test-PortInUse 5176

if ($Port5000InUse) {
    Write-Host " [!] Port 5000 is already active (Backend API may already be running)." -ForegroundColor DarkYellow
} else {
    Write-Host " -> Port 5000 is ready for Backend API." -ForegroundColor Gray
}

if ($Port5173InUse) {
    Write-Host " [!] Port 5173 is already active (Company Admin may already be running)." -ForegroundColor DarkYellow
} else {
    Write-Host " -> Port 5173 is ready for Company Admin." -ForegroundColor Gray
}

if ($Port5176InUse) {
    Write-Host " [!] Port 5176 is already active (Commerce Storefront may already be running)." -ForegroundColor DarkYellow
} else {
    Write-Host " -> Port 5176 is ready for Commerce Storefront." -ForegroundColor Gray
}

# ----------------------------------------------------------------------
# 3. Launch Services in Separate Interactive Windows
# ----------------------------------------------------------------------
Write-Host "`n[3/4] Launching Services..." -ForegroundColor Yellow

# A. Backend API (Port 5000)
if (-not $Port5000InUse) {
    Write-Host " -> Launching Backend API on http://127.0.0.1:5000..." -ForegroundColor Green
    $ApiCmd = "cd /d `"$RootDir`" && title [Zyro API] Backend Server (:5000) && dotnet run --project `"$ApiProj`" --urls `"http://127.0.0.1:5000`""
    Start-Process -FilePath "cmd.exe" -ArgumentList "/k `"$ApiCmd`"" -WindowStyle Normal
} else {
    Write-Host " -> Skipping Backend API launch (already active on port 5000)." -ForegroundColor DarkGray
}

Start-Sleep -Milliseconds 800

# B. Company Admin (Port 5173)
if (-not $Port5173InUse) {
    Write-Host " -> Launching Company Admin on http://localhost:5173..." -ForegroundColor Green
    $AdminCmd = "cd /d `"$FrontendDir`" && title [Zyro CA] Company Admin Frontend (:5173) && npm run dev"
    Start-Process -FilePath "cmd.exe" -ArgumentList "/k `"$AdminCmd`"" -WindowStyle Normal
} else {
    Write-Host " -> Skipping Company Admin launch (already active on port 5173)." -ForegroundColor DarkGray
}

Start-Sleep -Milliseconds 800

# C. Commerce Storefront (Port 5176)
if (-not $Port5176InUse) {
    Write-Host " -> Launching Commerce Storefront on http://localhost:5176..." -ForegroundColor Green
    $StoreCmd = "cd /d `"$CommerceDir`" && title [Zyro Store] Commerce Website (:5176) && npm run dev"
    Start-Process -FilePath "cmd.exe" -ArgumentList "/k `"$StoreCmd`"" -WindowStyle Normal
} else {
    Write-Host " -> Skipping Commerce Storefront launch (already active on port 5176)." -ForegroundColor DarkGray
}

# ----------------------------------------------------------------------
# 4. Success Summary & Navigation URLs
# ----------------------------------------------------------------------
Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "   ALL THREE SERVICES ARE RUNNING!                        " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  1. Commerce Storefront:   http://localhost:5176" -ForegroundColor Cyan
Write-Host "  2. Company Admin Portal:  http://localhost:5173/ca/login" -ForegroundColor Cyan
Write-Host "  3. Backend API & Swagger: http://127.0.0.1:5000/swagger" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " Tip: To stop all running services at once, run:           " -ForegroundColor DarkGray
Write-Host "      .\Script\Stop-AllProjects.ps1                        " -ForegroundColor DarkGray
Write-Host "==========================================================`n" -ForegroundColor Green

if ($OpenBrowser) {
    Start-Sleep -Seconds 2
    Start-Process "http://localhost:5176"
    Start-Process "http://localhost:5173/ca/login"
}

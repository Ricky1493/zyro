<#
.SYNOPSIS
    Automated Build & Publishing Script for CRMCommerce.API.
.DESCRIPTION
    1. Executes dotnet publish in Release configuration for net8.0.
    2. Packages output into deploy/demo6_api_build.zip.
#>

[CmdletBinding()]
param()

$ErrorActionPreference = "Stop"
$StartTime = Get-Date

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   ZYRO COMMERCE - API PUBLISHING AUTOMATION SCRIPT       " -ForegroundColor Cyan
Write-Host "   Timestamp: $($StartTime.ToString('yyyy-MM-dd HH:mm:ss'))" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ScriptDir
Set-Location $RootDir

$DeployDir = Join-Path $RootDir "deploy"
$PublishDir = Join-Path $DeployDir "api_publish"
$ZipFile = Join-Path $DeployDir "demo6_api_build.zip"

if (-not (Test-Path $DeployDir)) {
    New-Item -ItemType Directory -Path $DeployDir -Force | Out-Null
}

Write-Host "`n[1/3] Cleaning previous publish output..." -ForegroundColor Yellow
if (Test-Path $PublishDir) {
    Remove-Item -Recurse -Force $PublishDir
}
if (Test-Path $ZipFile) {
    Remove-Item -Force $ZipFile
}

Write-Host "`n[2/3] Compiling and publishing CRMCommerce.API (Release)..." -ForegroundColor Yellow
& dotnet publish "$RootDir\backend\CRMCommerce.API\CRMCommerce.API.csproj" -c Release -o $PublishDir
if ($LASTEXITCODE -ne 0) {
    throw "dotnet publish failed with exit code $LASTEXITCODE"
}

Write-Host "`n[3/3] Compressing into deploy/demo6_api_build.zip..." -ForegroundColor Yellow
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($PublishDir, $ZipFile, [System.IO.Compression.CompressionLevel]::Optimal, $false)

$ZipItem = Get-Item $ZipFile
$Duration = ((Get-Date) - $StartTime).TotalSeconds

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "   API PUBLISH SUCCESSFUL!                               " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "Output Zip:    $($ZipItem.FullName)" -ForegroundColor White
Write-Host "Size:          $([math]::Round($ZipItem.Length / 1MB, 2)) MB" -ForegroundColor White
Write-Host "Duration:      $([math]::Round($Duration, 1)) seconds" -ForegroundColor White
Write-Host "==========================================================" -ForegroundColor Green

<#
.SYNOPSIS
    Automated Build & Publishing Script for Demo6 Website (Storefront + Company Admin).
.DESCRIPTION
    1. Builds commerce-website (Storefront) using npm run build.
    2. Builds frontend (Company Admin) using npm run build.
    3. Stalls and stages output into single-site hierarchy:
       - Storefront at root (/)
       - Company Admin at (/ca/)
    4. Configures IIS URL Rewrite rules (web.config at root and /ca/web.config).
    5. Includes fallback CMS banner media.
    6. Compresses into deploy/demo6_full_build.zip ready for deployment.
#>

[CmdletBinding()]
param(
    [switch]$SkipBuild = $false
)

$ErrorActionPreference = "Stop"
$StartTime = Get-Date

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   ZYRO COMMERCE - DEMO6 PUBLISHING AUTOMATION SCRIPT    " -ForegroundColor Cyan
Write-Host "   Timestamp: $($StartTime.ToString('yyyy-MM-dd HH:mm:ss'))" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Resolve project root (parent directory of Script folder)
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ScriptDir
Set-Location $RootDir

$DeployDir = Join-Path $RootDir "deploy"
$StagingDir = Join-Path $DeployDir "demo6_staging"
$LiveDemo6Dir = Join-Path $DeployDir "demo6"
$ZipFile = Join-Path $DeployDir "demo6_full_build.zip"

if (-not (Test-Path $DeployDir)) {
    New-Item -ItemType Directory -Path $DeployDir -Force | Out-Null
}

# ----------------------------------------------------------------------
# Step 1: Build Projects
# ----------------------------------------------------------------------
if (-not $SkipBuild) {
    Write-Host "`n[1/5] Building Commerce Storefront (commerce-website)..." -ForegroundColor Yellow
    Push-Location (Join-Path $RootDir "commerce-website")
    try {
        & cmd /c "npm run build"
        if ($LASTEXITCODE -ne 0) { throw "Commerce website build failed with exit code $LASTEXITCODE" }
    } finally {
        Pop-Location
    }

    Write-Host "`n[2/5] Building Company Admin (frontend)..." -ForegroundColor Yellow
    Push-Location (Join-Path $RootDir "frontend")
    try {
        & cmd /c "npm run build:ca"
        if ($LASTEXITCODE -ne 0) { throw "Frontend company admin build failed with exit code $LASTEXITCODE" }
    } finally {
        Pop-Location
    }
} else {
    Write-Host "`n[1/5] & [2/5] Skipping build step (-SkipBuild specified)..." -ForegroundColor DarkGray
}

# ----------------------------------------------------------------------
# Step 2: Clean & Prepare Staging
# ----------------------------------------------------------------------
Write-Host "`n[3/5] Assembling Staging Hierarchy..." -ForegroundColor Yellow

if (Test-Path $StagingDir) {
    Remove-Item -Path $StagingDir -Recurse -Force
}
New-Item -ItemType Directory -Path $StagingDir -Force | Out-Null

$StoreDist = Join-Path $RootDir "commerce-website\dist"
$AdminDist = Join-Path $RootDir "frontend\dist"

if (-not (Test-Path $StoreDist)) { throw "Storefront dist folder not found at: $StoreDist" }
if (-not (Test-Path $AdminDist)) { throw "Company Admin dist folder not found at: $AdminDist" }

# Copy Storefront to root of staging
Write-Host " -> Copying Storefront dist to staging root..." -ForegroundColor Gray
Copy-Item -Path "$StoreDist\*" -Destination $StagingDir -Recurse -Force

# Copy Company Admin to /ca
$StagingCADir = Join-Path $StagingDir "ca"
Write-Host " -> Copying Company Admin dist to /ca..." -ForegroundColor Gray
New-Item -ItemType Directory -Path $StagingCADir -Force | Out-Null
Copy-Item -Path "$AdminDist\*" -Destination $StagingCADir -Recurse -Force

# ----------------------------------------------------------------------
# Step 3: Inject IIS URL Rewrite Configurations
# ----------------------------------------------------------------------
Write-Host "`n[4/5] Injecting IIS URL Rewrite Configurations..." -ForegroundColor Yellow

# Root web.config
$RootWebConfig = @"
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <defaultDocument enabled="true">
      <files>
        <clear />
        <add value="index.html" />
      </files>
    </defaultDocument>

    <rewrite>
      <rules>
        <!-- 1. Allow existing physical files (static assets, images, CSS, JS) to serve directly -->
        <rule name="Existing Files" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAny">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" />
          </conditions>
          <action type="None" />
        </rule>

        <!-- 2. Company Admin SPA: All /ca and /ca/* virtual routes rewrite to /ca/index.html -->
        <rule name="Company Admin SPA Routes" stopProcessing="true">
          <match url="^ca(/.*)?$" />
          <action type="Rewrite" url="/ca/index.html" />
        </rule>

        <!-- 3. Storefront SPA: All other virtual routes rewrite to root /index.html -->
        <rule name="Storefront SPA Routes" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_URI}" pattern="^/(api)" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>

    <staticContent>
      <remove fileExtension=".json" />
      <mimeMap fileExtension=".json" mimeType="application/json" />
      <remove fileExtension=".woff" />
      <mimeMap fileExtension=".woff" mimeType="application/font-woff" />
      <remove fileExtension=".woff2" />
      <mimeMap fileExtension=".woff2" mimeType="application/font-woff2" />
      <remove fileExtension=".svg" />
      <mimeMap fileExtension=".svg" mimeType="image/svg+xml" />
      <remove fileExtension=".webp" />
      <mimeMap fileExtension=".webp" mimeType="image/webp" />
    </staticContent>
    <httpErrors errorMode="DetailedLocalOnly" />
  </system.webServer>
</configuration>
"@

Set-Content -Path (Join-Path $StagingDir "web.config") -Value $RootWebConfig -Encoding UTF8
Write-Host " -> Injected Root web.config" -ForegroundColor Green

# /ca/web.config
$CAWebConfig = @"
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <clear />
        <rule name="CARoutes" stopProcessing="true">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="index.html" />
        </rule>
      </rules>
    </rewrite>
    <httpErrors errorMode="DetailedLocalOnly" />
  </system.webServer>
</configuration>
"@

Set-Content -Path (Join-Path $StagingCADir "web.config") -Value $CAWebConfig -Encoding UTF8
Write-Host " -> Injected /ca/web.config (with <clear /> rule protection)" -ForegroundColor Green

# Copy Fallback CMS Assets if present
$CmsSourceDir = Join-Path $RootDir "backend\CRMCommerce.API\wwwroot\uploads\cms"
$CmsTargetDir = Join-Path $StagingDir "uploads\cms"
if (Test-Path $CmsSourceDir) {
    New-Item -ItemType Directory -Path $CmsTargetDir -Force | Out-Null
    Copy-Item -Path "$CmsSourceDir\*" -Destination $CmsTargetDir -Force -ErrorAction SilentlyContinue
    Write-Host " -> Synchronized CMS fallback upload assets" -ForegroundColor Green
}

# Also sync to deploy/demo6 directory for local inspection
if (Test-Path $LiveDemo6Dir) {
    Copy-Item -Path "$StagingDir\*" -Destination $LiveDemo6Dir -Recurse -Force
    Write-Host " -> Updated deploy/demo6 folder" -ForegroundColor Green
}

# ----------------------------------------------------------------------
# Step 4: Package into Zip Archive
# ----------------------------------------------------------------------
Write-Host "`n[5/5] Compressing into deploy/demo6_full_build.zip..." -ForegroundColor Yellow

if (Test-Path $ZipFile) {
    Remove-Item -Path $ZipFile -Force
}

Compress-Archive -Path "$StagingDir\*" -DestinationPath $ZipFile -CompressionLevel Optimal

# Cleanup staging
Remove-Item -Path $StagingDir -Recurse -Force

$EndTime = Get-Date
$Duration = $EndTime - $StartTime
$ZipSizeMB = [math]::Round(((Get-Item $ZipFile).Length / 1MB), 2)

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "   PUBLISH SUCCESSFUL!                                   " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "Output Zip:    $ZipFile" -ForegroundColor Cyan
Write-Host "Size:          $ZipSizeMB MB" -ForegroundColor Cyan
Write-Host "Duration:      $([math]::Round($Duration.TotalSeconds, 1)) seconds" -ForegroundColor Cyan
Write-Host "`nDeployment Instructions for Demo6:" -ForegroundColor White
Write-Host "1. Upload 'deploy/demo6_full_build.zip' to Demo6 Plesk/cPanel File Manager." -ForegroundColor Gray
Write-Host "2. Extract directly into the 'httpdocs' (or site root) directory." -ForegroundColor Gray
Write-Host "3. Storefront will be live at: https://demo6.way2webhost.com/" -ForegroundColor Gray
Write-Host "4. Company Admin will be live at: https://demo6.way2webhost.com/ca/login" -ForegroundColor Gray
Write-Host "==========================================================`n" -ForegroundColor Green

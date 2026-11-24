<#
.SYNOPSIS
    Compresses all three core projects (backend, frontend, commerce-website) into a single clean zip file.
.DESCRIPTION
    Creates a lightweight source archive by excluding heavy build/cache directories:
    - node_modules/
    - bin/ and obj/
    - dist/
    - .git/ and .vs/
    - deploy/ and *.zip
#>

[CmdletBinding()]
param(
    [string]$OutputZipName = "zyro_all_projects_source.zip",
    [switch]$IncludeTimestamp = $true
)

$ErrorActionPreference = "Stop"
$StartTime = Get-Date

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   ZYRO COMMERCE - 3-PROJECT SOURCE BACKUP SCRIPT        " -ForegroundColor Cyan
Write-Host "   Timestamp: $($StartTime.ToString('yyyy-MM-dd HH:mm:ss'))" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Resolve project root
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ScriptDir
Set-Location $RootDir

$DeployDir = Join-Path $RootDir "deploy"
if (-not (Test-Path $DeployDir)) {
    New-Item -ItemType Directory -Path $DeployDir -Force | Out-Null
}

$PrimaryZipPath = Join-Path $DeployDir $OutputZipName
$TimestampStr = $StartTime.ToString("yyyyMMdd_HHmmss")
$VersionedZipName = "zyro_all_projects_source_$TimestampStr.zip"
$VersionedZipPath = Join-Path $DeployDir $VersionedZipName

# Projects & target directories to archive
$Targets = @(
    "backend",
    "frontend",
    "commerce-website",
    "database",
    "Script"
)

# Directories to exclude from compression
$ExcludedDirNames = [System.Collections.Generic.HashSet[string]]::new(
    [string[]]@(
        "node_modules",
        "bin",
        "obj",
        "dist",
        ".git",
        ".vs",
        ".gemini",
        ".vscode",
        "deploy",
        "backupfolder",
        "logs"
    ),
    [System.StringComparer]::OrdinalIgnoreCase
)

# File extensions to exclude
$ExcludedExtensions = [System.Collections.Generic.HashSet[string]]::new(
    [string[]]@(".zip", ".log", ".tmp", ".suo", ".user"),
    [System.StringComparer]::OrdinalIgnoreCase
)

Write-Host "`nScanning and filtering files across targets..." -ForegroundColor Yellow
$FilesToZip = [System.Collections.Generic.List[PSObject]]::new()

foreach ($target in $Targets) {
    $targetPath = Join-Path $RootDir $target
    if (-not (Test-Path $targetPath)) {
        Write-Host " -> Notice: Target '$target' not found, skipping." -ForegroundColor DarkGray
        continue
    }

    Write-Host " -> Scanning project: $target..." -ForegroundColor Gray

    # Enumerate all files recursively with exclusion checking
    $allFiles = Get-ChildItem -Path $targetPath -Recurse -File -Force -ErrorAction SilentlyContinue

    foreach ($file in $allFiles) {
        $ext = $file.Extension
        if ($ExcludedExtensions.Contains($ext)) { continue }

        # Check if any parent folder in relative path is excluded
        $relPath = $file.FullName.Substring($RootDir.Length).TrimStart('\', '/')
        $pathParts = $relPath.Split([System.IO.Path]::DirectorySeparatorChar, [System.IO.Path]::AltDirectorySeparatorChar)

        $isExcluded = $false
        foreach ($part in $pathParts) {
            if ($ExcludedDirNames.Contains($part)) {
                $isExcluded = $true
                break
            }
        }

        if (-not $isExcluded) {
            $FilesToZip.Add([PSCustomObject]@{
                FullPath = $file.FullName
                RelativePath = $relPath
            })
        }
    }
}

# Also include root config files if present (package.json, README.md, etc.)
$RootConfigFiles = Get-ChildItem -Path $RootDir -File -ErrorAction SilentlyContinue | Where-Object {
    -not $ExcludedExtensions.Contains($_.Extension) -and
    -not $_.Name.StartsWith(".")
}
foreach ($rf in $RootConfigFiles) {
    $FilesToZip.Add([PSCustomObject]@{
        FullPath = $rf.FullName
        RelativePath = $rf.Name
    })
}

Write-Host "`nTotal source files selected: $($FilesToZip.Count)" -ForegroundColor Green

# ----------------------------------------------------------------------
# Zip Creation via System.IO.Compression
# ----------------------------------------------------------------------
Write-Host "`nCreating compressed archive..." -ForegroundColor Yellow
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

if (Test-Path $PrimaryZipPath) {
    Remove-Item -Path $PrimaryZipPath -Force
}

$zipFileStream = [System.IO.File]::Open($PrimaryZipPath, [System.IO.FileMode]::Create)
$zipArchive = [System.IO.Compression.ZipArchive]::new($zipFileStream, [System.IO.Compression.ZipArchiveMode]::Create)

$counter = 0
$total = $FilesToZip.Count

try {
    foreach ($item in $FilesToZip) {
        $entryName = $item.RelativePath.Replace('\', '/')
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $zipArchive,
            $item.FullPath,
            $entryName,
            [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null

        $counter++
        if ($counter % 500 -eq 0 -or $counter -eq $total) {
            $percent = [math]::Round(($counter / $total) * 100)
            Write-Progress -Activity "Compressing all projects source" -Status "Archived $counter of $total files ($percent%)" -PercentComplete $percent
        }
    }
} finally {
    Write-Progress -Activity "Compressing all projects source" -Completed
    $zipArchive.Dispose()
    $zipFileStream.Dispose()
}

# Copy versioned backup if requested
if ($IncludeTimestamp) {
    Copy-Item -Path $PrimaryZipPath -Destination $VersionedZipPath -Force
}

$EndTime = Get-Date
$Duration = $EndTime - $StartTime
$ZipSizeMB = [math]::Round(((Get-Item $PrimaryZipPath).Length / 1MB), 2)

Write-Host "`n==========================================================" -ForegroundColor Green
Write-Host "   SOURCE COMPRESSION SUCCESSFUL!                        " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
Write-Host "Primary Output:    $PrimaryZipPath" -ForegroundColor Cyan
if ($IncludeTimestamp) {
    Write-Host "Versioned Backup:  $VersionedZipPath" -ForegroundColor Cyan
}
Write-Host "Files Included:    $total source files" -ForegroundColor Cyan
Write-Host "Archive Size:      $ZipSizeMB MB" -ForegroundColor Cyan
Write-Host "Duration:          $([math]::Round($Duration.TotalSeconds, 1)) seconds" -ForegroundColor Cyan
Write-Host "`nExcluded directories: node_modules, bin, obj, dist, .git, .vs, deploy" -ForegroundColor DarkGray
Write-Host "==========================================================`n" -ForegroundColor Green

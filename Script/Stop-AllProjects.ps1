<#
.SYNOPSIS
    Stops all running Zyro local development services (Ports 5000, 5173, and 5176).

.DESCRIPTION
    Safely finds and terminates processes listening on:
      - Port 5000 (Backend API / dotnet)
      - Port 5173 (Company Admin / node)
      - Port 5176 (Commerce Storefront / node)

.EXAMPLE
    .\Script\Stop-AllProjects.ps1
#>

[CmdletBinding()]
param()

$ErrorActionPreference = "SilentlyContinue"

Write-Host "==========================================================" -ForegroundColor Yellow
Write-Host "   ZYRO COMMERCE - STOPPING ALL DEV SERVICES              " -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Yellow

$TargetPorts = @(5000, 5173, 5176)
$StoppedCount = 0

foreach ($Port in $TargetPorts) {
    try {
        $connections = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
        if ($connections) {
            foreach ($conn in $connections) {
                $pidToKill = $conn.OwningProcess
                if ($pidToKill -and $pidToKill -ne 0) {
                    $proc = Get-Process -Id $pidToKill -ErrorAction SilentlyContinue
                    $procName = if ($proc) { $proc.ProcessName } else { "Unknown" }
                    Write-Host " -> Terminating process on port $Port (PID: $pidToKill, Name: $procName)..." -ForegroundColor Red
                    Stop-Process -Id $pidToKill -Force -ErrorAction SilentlyContinue
                    $StoppedCount++
                }
            }
        } else {
            Write-Host " -> Port $Port: No active service running." -ForegroundColor DarkGray
        }
    } catch {
        Write-Host " -> Could not query port $Port : $_" -ForegroundColor DarkGray
    }
}

Write-Host "`n==========================================================" -ForegroundColor Green
if ($StoppedCount -gt 0) {
    Write-Host "   SUCCESS: Stopped $StoppedCount service process(es).    " -ForegroundColor Green
} else {
    Write-Host "   All targeted ports (5000, 5173, 5176) were already idle." -ForegroundColor Green
}
Write-Host "==========================================================`n" -ForegroundColor Green

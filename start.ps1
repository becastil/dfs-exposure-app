param(
  [int]$BackendPort = 5000,
  [int]$FrontendPort = 3000,
  [switch]$OpenBrowser
)

Write-Host "DFS Exposure App - Windows starter" -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error "Node.js is not installed or not on PATH. Install Node 16+ from https://nodejs.org and retry."
  exit 1
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  Write-Error "npm is not installed or not on PATH. Install Node 16+ (includes npm) and retry."
  exit 1
}

function Start-Server {
  param(
    [Parameter(Mandatory=$true)][string]$WorkDir,
    [Parameter(Mandatory=$true)][string]$Command,
    [Parameter(Mandatory=$true)][string]$Title
  )
  Write-Host "Starting $Title in $WorkDir..." -ForegroundColor Cyan
  $ps = New-Object System.Diagnostics.ProcessStartInfo
  $ps.FileName = "powershell.exe"
  # Keep the new window open for logs
  $ps.Arguments = ('-NoExit -ExecutionPolicy Bypass -NoLogo -Command "{0}"' -f $Command)
  $ps.WorkingDirectory = $WorkDir
  $ps.UseShellExecute = $true
  $ps.WindowStyle = 'Normal'
  [void][System.Diagnostics.Process]::Start($ps)
}

$repoRoot = $PSScriptRoot
$backendDir = Join-Path $repoRoot 'backend'
$frontendDir = Join-Path $repoRoot 'frontend'

if (-not (Test-Path $backendDir)) {
  Write-Error "Backend folder not found at $backendDir"
  exit 1
}
if (-not (Test-Path $frontendDir)) {
  Write-Error "Frontend folder not found at $frontendDir"
  exit 1
}

# Backend: set PORT for Express in the child process only
$backendCmd = ('$env:PORT={0}; npm start' -f $BackendPort)
# Frontend: CRA dev server
$frontendCmd = "npm start"

Start-Server -WorkDir $backendDir -Command $backendCmd -Title "DFS Backend (port $BackendPort)"
Start-Server -WorkDir $frontendDir -Command $frontendCmd -Title "DFS Frontend (port $FrontendPort)"

Write-Host "Servers launching in separate PowerShell windows..." -ForegroundColor Green
Write-Host "- Backend: http://localhost:$BackendPort" -ForegroundColor DarkGray
Write-Host "- Frontend: http://localhost:$FrontendPort" -ForegroundColor DarkGray

if ($OpenBrowser) {
  Start-Sleep -Seconds 5
  Start-Process "http://localhost:$FrontendPort"
}

Write-Host "Tip: If script execution is blocked, run: Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned" -ForegroundColor Yellow

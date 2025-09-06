Write-Host "DFS Exposure App - Windows setup" -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error "Node.js is not installed or not on PATH. Install Node 16+ from https://nodejs.org and retry."
  exit 1
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  Write-Error "npm is not installed or not on PATH. Install Node 16+ (includes npm) and retry."
  exit 1
}

$repoRoot = $PSScriptRoot
$backendDir = Join-Path $repoRoot 'backend'
$frontendDir = Join-Path $repoRoot 'frontend'

Write-Host "Installing backend dependencies..." -ForegroundColor Cyan
Push-Location $backendDir
try {
  npm install
  # Ensure uploads directory exists for multer
  $uploads = Join-Path $backendDir 'uploads'
  if (-not (Test-Path $uploads)) { New-Item -ItemType Directory -Path $uploads | Out-Null }
} finally {
  Pop-Location
}

Write-Host "Installing frontend dependencies..." -ForegroundColor Cyan
Push-Location $frontendDir
try {
  npm install
} finally {
  Pop-Location
}

Write-Host "Setup complete. Use .\\start.ps1 to launch both servers." -ForegroundColor Green


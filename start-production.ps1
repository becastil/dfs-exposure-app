# Production startup script for DFS Exposure Analysis App
param(
    [string]$BackendPort = "5000",
    [string]$FrontendPort = "3000",
    [switch]$BuildFirst = $false
)

Write-Host "🚀 Starting DFS Exposure Analysis App in PRODUCTION mode..." -ForegroundColor Green

# Check if environment files exist
if (!(Test-Path "backend\.env")) {
    Write-Host "⚠️  Backend .env file not found. Creating from template..." -ForegroundColor Yellow
    if (Test-Path "backend\.env.example") {
        Copy-Item "backend\.env.example" "backend\.env"
        Write-Host "✅ Created backend/.env from template. Please review and update with your production values." -ForegroundColor Green
    } else {
        Write-Host "❌ No backend/.env.example found. Please create environment configuration." -ForegroundColor Red
        exit 1
    }
}

if (!(Test-Path "frontend\.env")) {
    Write-Host "⚠️  Frontend .env file not found. Creating from template..." -ForegroundColor Yellow
    if (Test-Path "frontend\.env.example") {
        Copy-Item "frontend\.env.example" "frontend\.env"
        Write-Host "✅ Created frontend/.env from template. Please review and update with your production values." -ForegroundColor Green
    } else {
        Write-Host "❌ No frontend/.env.example found. Please create environment configuration." -ForegroundColor Red
        exit 1
    }
}

# Set production environment variables
$env:NODE_ENV = "production"

# Build frontend if requested
if ($BuildFirst) {
    Write-Host "🔨 Building frontend for production..." -ForegroundColor Cyan
    Set-Location frontend
    npm run build
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Frontend build failed!" -ForegroundColor Red
        exit 1
    }
    Set-Location ..
}

# Check if ports are available
$backendInUse = (Get-NetTCPConnection -LocalPort $BackendPort -ErrorAction SilentlyContinue | Measure-Object).Count -gt 0
$frontendInUse = (Get-NetTCPConnection -LocalPort $FrontendPort -ErrorAction SilentlyContinue | Measure-Object).Count -gt 0

if ($backendInUse) {
    Write-Host "❌ Port $BackendPort is already in use. Please stop the existing service or choose a different port." -ForegroundColor Red
    exit 1
}

if ($frontendInUse) {
    Write-Host "❌ Port $FrontendPort is already in use. Please stop the existing service or choose a different port." -ForegroundColor Red
    exit 1
}

try {
    # Start backend
    Write-Host "🖥️  Starting backend server on port $BackendPort..." -ForegroundColor Cyan
    $backendJob = Start-Job -ScriptBlock {
        Set-Location $using:PWD\backend
        $env:NODE_ENV = "production"
        $env:PORT = $using:BackendPort
        npm start
    }

    # Wait a moment for backend to start
    Start-Sleep -Seconds 3

    # Start frontend (serving built files)
    Write-Host "🌐 Starting frontend server on port $FrontendPort..." -ForegroundColor Cyan
    $frontendJob = Start-Job -ScriptBlock {
        Set-Location $using:PWD\frontend
        $env:NODE_ENV = "production"
        $env:PORT = $using:FrontendPort
        npx serve -s build -l $using:FrontendPort
    }

    Write-Host ""
    Write-Host "✅ DFS Exposure Analysis App started successfully!" -ForegroundColor Green
    Write-Host ""
    Write-Host "📍 Backend API: http://localhost:$BackendPort" -ForegroundColor Cyan
    Write-Host "📍 Frontend App: http://localhost:$FrontendPort" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "⚡ Production mode active with:"
    Write-Host "   • Environment variables loaded from .env files"
    Write-Host "   • Security middleware enabled"
    Write-Host "   • Rate limiting active"
    Write-Host "   • Production optimizations applied"
    Write-Host ""
    Write-Host "🛑 Press Ctrl+C to stop both servers"
    Write-Host ""

    # Monitor jobs and wait
    while ($true) {
        if ($backendJob.State -eq "Failed" -or $frontendJob.State -eq "Failed") {
            Write-Host "❌ One of the services failed. Check the logs above." -ForegroundColor Red
            break
        }
        Start-Sleep -Seconds 1
    }

} catch {
    Write-Host "❌ Error starting services: $_" -ForegroundColor Red
} finally {
    # Clean up jobs
    if ($backendJob) {
        Stop-Job $backendJob -PassThru | Remove-Job
    }
    if ($frontendJob) {
        Stop-Job $frontendJob -PassThru | Remove-Job
    }
    Write-Host "🛑 Services stopped." -ForegroundColor Yellow
}
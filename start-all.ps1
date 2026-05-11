# Chat Application Startup Script for Windows
# Run with: .\start-all.ps1

Write-Host "╔════════════════════════════════════════╗" -ForegroundColor Blue
Write-Host "║   Chat Application Startup Script     ║" -ForegroundColor Blue
Write-Host "╚════════════════════════════════════════╝" -ForegroundColor Blue
Write-Host ""

# Check if MongoDB is running
Write-Host "Checking MongoDB..." -ForegroundColor Yellow
$mongod = Get-Process mongod -ErrorAction SilentlyContinue
if ($mongod) {
    Write-Host "✓ MongoDB is running" -ForegroundColor Green
} else {
    Write-Host "✗ MongoDB is not running" -ForegroundColor Red
    Write-Host "  Please start MongoDB first:" -ForegroundColor Yellow
    Write-Host "  mongod"
    exit 1
}

# Check if Redis is running
Write-Host "Checking Redis..." -ForegroundColor Yellow
$redis = Get-Process redis-server -ErrorAction SilentlyContinue
if ($redis) {
    Write-Host "✓ Redis is running" -ForegroundColor Green
} else {
    Write-Host "✗ Redis is not running" -ForegroundColor Red
    Write-Host "  Please start Redis first:" -ForegroundColor Yellow
    Write-Host "  redis-server"
    exit 1
}

Write-Host ""
Write-Host "All prerequisites met!" -ForegroundColor Green
Write-Host ""

# Start backend server
Write-Host "Starting Backend Server (NestJS)..." -ForegroundColor Blue
$backendJob = Start-Job -ScriptBlock { npm run start:dev }
Write-Host "✓ Backend started (Job ID: $($backendJob.Id))" -ForegroundColor Green
Write-Host "  URL: http://localhost:3000"
Write-Host "  API Docs: http://localhost:3000/api"

# Wait for backend to initialize
Start-Sleep -Seconds 3

# Start React frontend
Write-Host ""
Write-Host "Starting React Client (Next.js)..." -ForegroundColor Blue
Push-Location public\chat-client-site
$frontendJob = Start-Job -ScriptBlock { npm run dev }
Pop-Location
Write-Host "✓ React Client started (Job ID: $($frontendJob.Id))" -ForegroundColor Green
Write-Host "  URL: http://localhost:3001"

Write-Host ""
Write-Host "╔════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║     All Services Running! 🚀           ║" -ForegroundColor Green
Write-Host "╚════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
Write-Host "Backend:      " -NoNewline
Write-Host "http://localhost:3000" -ForegroundColor Blue
Write-Host "API Docs:     " -NoNewline
Write-Host "http://localhost:3000/api" -ForegroundColor Blue
Write-Host "React Client: " -NoNewline
Write-Host "http://localhost:3001" -ForegroundColor Blue
Write-Host ""
Write-Host "Press Ctrl+C to stop all servers" -ForegroundColor Yellow
Write-Host ""
Write-Host "Monitoring job outputs..." -ForegroundColor Cyan
Write-Host "Use 'Receive-Job $($backendJob.Id)' to see backend logs" -ForegroundColor Cyan
Write-Host "Use 'Receive-Job $($frontendJob.Id)' to see frontend logs" -ForegroundColor Cyan
Write-Host ""

# Keep script running
try {
    while ($true) {
        Start-Sleep -Seconds 1
        
        # Check if jobs are still running
        if ((Get-Job -Id $backendJob.Id).State -ne 'Running') {
            Write-Host "Backend job stopped!" -ForegroundColor Red
            break
        }
        if ((Get-Job -Id $frontendJob.Id).State -ne 'Running') {
            Write-Host "Frontend job stopped!" -ForegroundColor Red
            break
        }
    }
}
finally {
    Write-Host ""
    Write-Host "Shutting down servers..." -ForegroundColor Yellow
    Stop-Job $backendJob, $frontendJob
    Remove-Job $backendJob, $frontendJob
    Write-Host "Servers stopped" -ForegroundColor Green
}

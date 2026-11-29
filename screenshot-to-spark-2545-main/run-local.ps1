$ErrorActionPreference = "Stop"

$projectDir = $PSScriptRoot
$workspaceDir = Split-Path -Parent $projectDir
$backendDir = Join-Path $workspaceDir "GeoGard_backend\backend"
$pythonExe = Join-Path $workspaceDir ".venv\Scripts\python.exe"
$logDir = Join-Path $projectDir ".run-logs"
$apiPort = 8011
$webPort = 5173

if (-not (Test-Path -LiteralPath $pythonExe)) {
  throw "Python environment not found at $pythonExe. Create it from the app folder with: py -3.12 -m venv .venv"
}
if (-not (Test-Path -LiteralPath (Join-Path $backendDir "app\main.py"))) {
  throw "FastAPI backend not found at $backendDir"
}

New-Item -ItemType Directory -Force -Path $logDir | Out-Null

try {
  $health = Invoke-RestMethod -Uri "http://127.0.0.1:$apiPort/api/health" -TimeoutSec 2
  Write-Host "Backend already running at http://127.0.0.1:$apiPort (status: $($health.status))"
} catch {
  while ($apiPort -lt 8020) {
    $listener = $null
    try {
      $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $apiPort)
      $listener.Start()
      $listener.Stop()
      break
    } catch {
      $apiPort++
    } finally {
      if ($listener) { $listener.Stop() }
    }
  }
  if ($apiPort -ge 8020) { throw "No free backend port found between 8011 and 8019." }

  $apiUrl = "http://127.0.0.1:$apiPort"
  $pythonArgs = "-m uvicorn app.main:app --host 127.0.0.1 --port $apiPort"
  Start-Process -FilePath $pythonExe -ArgumentList $pythonArgs -WorkingDirectory $backendDir -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logDir "backend-out.log") -RedirectStandardError (Join-Path $logDir "backend-error.log") | Out-Null

  $backendReady = $false
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    Start-Sleep -Seconds 1
    try {
      $health = Invoke-RestMethod -Uri "$apiUrl/api/health" -TimeoutSec 2
      # Health indicates that the API process is ready. Individual dataset flags
      # are reported separately and must not prevent the frontend from starting.
      $backendReady = $health.status -eq "ok"
      if ($backendReady) { break }
    } catch { }
  }
  if (-not $backendReady) {
    $log = Get-Content (Join-Path $logDir "backend-error.log") -Raw -ErrorAction SilentlyContinue
    throw "FastAPI did not become healthy at $apiUrl. Check .run-logs\backend-error.log. $log"
  }
  Write-Host "Backend ready at $apiUrl"
}

$apiUrl = "http://127.0.0.1:$apiPort"
$webUrl = "http://127.0.0.1:$webPort"
try {
  Invoke-WebRequest -Uri $webUrl -TimeoutSec 2 | Out-Null
  Write-Host "Frontend already responding at $webUrl"
} catch {
  while ($webPort -lt 5180) {
    $listener = $null
    try {
      $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $webPort)
      $listener.Start()
      $listener.Stop()
      break
    } catch {
      $webPort++
    } finally {
      if ($listener) { $listener.Stop() }
    }
  }
  if ($webPort -ge 5180) { throw "No free frontend port found between 5173 and 5179." }
  $webUrl = "http://127.0.0.1:$webPort"
  $startFrontend = "cd /d `"$projectDir`" && set VITE_COASTGUARD_API_URL=$apiUrl && npm run dev -- --host 127.0.0.1 --port $webPort"
  Start-Process -FilePath "cmd.exe" -ArgumentList "/c", $startFrontend -WorkingDirectory $projectDir -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logDir "frontend-out.log") -RedirectStandardError (Join-Path $logDir "frontend-error.log") | Out-Null

  $frontendReady = $false
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    Start-Sleep -Seconds 1
    try {
      Invoke-WebRequest -Uri $webUrl -TimeoutSec 2 | Out-Null
      $frontendReady = $true
      break
    } catch { }
  }
  if (-not $frontendReady) {
    $log = Get-Content (Join-Path $logDir "frontend-error.log") -Raw -ErrorAction SilentlyContinue
    throw "Vite did not become reachable at $webUrl. Check .run-logs\frontend-error.log. $log"
  }
  Write-Host "Frontend ready at $webUrl"
}

Start-Process $webUrl
Write-Host "CoastGuard is running. Logs: $logDir"

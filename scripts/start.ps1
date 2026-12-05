$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$node = (Get-Command node).Source
foreach ($path in @('.env', 'dist/index.html', 'node_modules')) {
    if (!(Test-Path $path)) { throw 'Run scripts/setup.ps1 first.' }
}
$port = & $node --env-file=.env -p 'process.env.PORT || 3100'
if ($LASTEXITCODE -ne 0) { throw 'Could not load the local application port.' }
if (Test-Path 'runtime/nook-server.json') {
    $previous = Get-Content 'runtime/nook-server.json' | ConvertFrom-Json
    $running = Get-Process -Id $previous.ProcessId -ErrorAction SilentlyContinue
    if ($running -and $running.StartTime.ToUniversalTime().Ticks.ToString() -eq $previous.StartTicks) {
        Write-Host "NOOK is already running on port $port."
        return
    }
    Remove-Item 'runtime/nook-server.json'
}
if (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue) {
    throw "Port $port is already in use."
}
New-Item -ItemType Directory -Path runtime -Force | Out-Null
$process = Start-Process -FilePath $node -ArgumentList 'server/app.mjs' -PassThru -WorkingDirectory (Get-Location).Path -RedirectStandardOutput 'runtime/server.log' -RedirectStandardError 'runtime/server-error.log'
@{ ProcessId = $process.Id; StartTicks = $process.StartTime.ToUniversalTime().Ticks.ToString() } |
    ConvertTo-Json | Set-Content 'runtime/nook-server.json'
for ($attempt = 0; $attempt -lt 30; $attempt++) {
    $process.Refresh()
    if ($process.HasExited) { break }
    try {
        $health = Invoke-RestMethod "http://localhost:$port/api/health" -TimeoutSec 1
        if ($health.status -eq 'ok') { Write-Host "NOOK is running at http://localhost:$port"; return }
    } catch {
        Start-Sleep -Milliseconds 300
    }
}
& (Join-Path $PSScriptRoot 'stop.ps1')
throw 'NOOK or PostgreSQL failed the readiness check. See runtime/server-error.log.'

$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
. (Join-Path $PSScriptRoot 'node-tools.ps1')
$node = Get-NookNode
foreach ($path in @('.env', 'dist/index.html', 'node_modules')) {
    if (!(Test-Path $path)) { throw 'Run scripts/setup.ps1 first.' }
}
$configJson = & $node 'server/local-config.mjs' 'web'
if ($LASTEXITCODE -ne 0) { throw 'Check PORT, HOST, APP_ORIGIN, and COOKIE_SECURE in .env.' }
$config = $configJson | ConvertFrom-Json
$port = $config.port
$healthUrl = $config.url + '/api/health'
if (Test-Path 'runtime/nook-server.json') {
    $previous = Get-Content 'runtime/nook-server.json' | ConvertFrom-Json
    $running = Get-Process -Id $previous.ProcessId -ErrorAction SilentlyContinue
    if ($running -and $running.StartTime.ToUniversalTime().Ticks.ToString() -eq $previous.StartTicks) {
        try {
            $health = Invoke-RestMethod $healthUrl -TimeoutSec 5
            if ($health.status -ne 'ok') { throw 'Unexpected API health response.' }
            Write-Host "NOOK is already running at $($config.url)."
            return
        } catch {
            throw "NOOK is running on port $port, but its database health check failed. Check PostgreSQL and runtime/server-error.log."
        }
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
        $health = Invoke-RestMethod $healthUrl -TimeoutSec 5
        if ($health.status -eq 'ok') { Write-Host "NOOK is running at $($config.url) (configured origin $($config.origin))."; return }
    } catch {
        $healthError = $_.ErrorDetails.Message
        Start-Sleep -Milliseconds 300
    }
}
& (Join-Path $PSScriptRoot 'stop.ps1')
throw "NOOK failed the readiness check at $healthUrl. Check PostgreSQL, DATABASE_URL, and runtime/server-error.log. $healthError"

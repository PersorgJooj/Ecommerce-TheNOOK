# Shared by the three test commands. Keep all settings local to this invocation.
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
. (Join-Path $PSScriptRoot 'node-tools.ps1')
$repo = (Get-Item -LiteralPath "$PSScriptRoot/..").FullName
# Express rejects hidden path segments when serving the built storefront.
$base = if ($IsLinux) { $HOME } else { [Environment]::GetFolderPath('LocalApplicationData') }
$root = Join-Path $base 'NOOK-Live'
$active = Join-Path $root 'active.txt'

function New-TestId { [guid]::NewGuid().ToString('N') }

function Invoke-TestSession([string]$Action, [scriptblock]$Body) {
    [void][IO.Directory]::CreateDirectory($root)
    try { $lock = [IO.File]::Open("$root/session.lock", 'OpenOrCreate', 'ReadWrite', 'None') }
    catch { throw "Another NOOK test command is active or $root is inaccessible. Exit the menu first." }
    $saved = [Environment]::GetEnvironmentVariables()
    Push-Location -LiteralPath $repo
    try {
        if ($Action -eq 'setup') {
            if (Test-Path $active) { throw 'Test session already exists. Use test-run.ps1 or test-stop.ps1 first.' }
            $id = New-TestId
        } else {
            if (!(Test-Path $active)) {
                if ($Action -eq 'stop') { Write-Host 'No active test session.'; return }
                throw 'Run scripts/test-setup.ps1 first.'
            }
            $id = Get-Content -LiteralPath $active -Raw
            if ($id -notmatch '^[a-f0-9]{32}$') { throw 'Invalid session marker. Refusing to continue.' }
        }
        $work = Join-Path $root $id
        $app = Join-Path $work 'app'
        $data = Join-Path $work 'pg'
        $settings = Join-Path $work 'session.json'
        $evidence = Join-Path $work 'evidence'
        if ($Action -ne 'setup') {
            $session = Get-Content -LiteralPath $settings -Raw | ConvertFrom-Json
            if ($session.repo -ne $repo) { throw "Run this command from $($session.repo)." }
            $pgBin = $session.pgBin
        }
        if ($Action -ne 'stop') {
            $node = Get-NookNode
            $npm = Get-NookNpm
            foreach ($key in $saved.Keys) {
                if ($key -match '^(PG[A-Z_]+|DOTENV_CONFIG_.*|NODE_OPTIONS|CHROMIUM_PATH|TEST_LEGACY_.*|DATABASE(_ADMIN)?_URL|PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD)$') {
                    [Environment]::SetEnvironmentVariable($key, $null)
                }
            }
            $env:HOST = '127.0.0.1'
            $env:PORT = '33150'
            $env:APP_ORIGIN = 'http://127.0.0.1:33150'
            $env:TEST_BASE_URL = $env:APP_ORIGIN
            $env:TEST_RESTART_PORT = '33151'
            $env:COOKIE_SECURE = 'false'
            $env:PLAYWRIGHT_BROWSERS_PATH = "$work/browsers"
            $env:UPLOAD_DIR = "$work/uploads"
        }
        & $Body
    } finally {
        Pop-Location
        foreach ($key in [Environment]::GetEnvironmentVariables().Keys) {
            if (!$saved.Contains($key)) { [Environment]::SetEnvironmentVariable($key, $null) }
        }
        foreach ($key in $saved.Keys) {
            if ([Environment]::GetEnvironmentVariable($key) -cne $saved[$key]) {
                [Environment]::SetEnvironmentVariable($key, $saved[$key])
            }
        }
        $lock.Dispose()
    }
}

function Set-TestConfig([string]$Database) {
    $env:DEMO_OWNER_EMAIL = 'owner@nook.test'
    $env:DEMO_CUSTOMER_EMAIL = 'customer@nook.test'
    $env:DEMO_OWNER_PASSWORD = $session.owner
    $env:DEMO_CUSTOMER_PASSWORD = $session.buyer
    $env:CHROMIUM_PATH = $session.browser
    $env:DATABASE_ADMIN_URL = "postgresql://nook_test_admin:$($session.admin)@127.0.0.1:55494/$Database"
    $env:DATABASE_URL = "postgresql://nook_test_app:$($session.client)@127.0.0.1:55494/$Database"
}

function New-EvidenceFolder([string]$Label) {
    $path = Join-Path $evidence "$(Get-Date -Format yyyyMMdd-HHmmss-fff)-$Label"
    Write-Host "Evidence: $path"
    (New-Item -ItemType Directory -Path $path).FullName
}

function Invoke-Logged([string]$Label, [string]$File, [string[]]$Arguments) {
    Write-Host "Running $Label..."
    $log = Join-Path $logs "$Label.log"
    # Windows PowerShell wraps native stderr in ErrorRecord, even for successful tools.
    $ErrorActionPreference = 'Continue'
    & $File @Arguments 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath $log | Out-Host
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($exitCode -ne 0) { throw "$Label failed (exit $exitCode). See $log" }
}

function Assert-FreePort([int]$Port) {
    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $Port)
    try { $listener.ExclusiveAddressUse = $true; $listener.Start() }
    catch { throw "127.0.0.1:$Port is busy or unavailable. No existing listener will be stopped." }
    finally { $listener.Stop() }
}

function Get-StartToken($Process) {
    # Linux .NET estimates boot time separately in each shell. Use kernel ticks there.
    if ($IsLinux) { return ([IO.File]::ReadAllText("/proc/$($Process.Id)/stat") -split ' ')[21] }
    $Process.StartTime.ToUniversalTime().Ticks.ToString()
}

function Save-TestProcess($Process, [string]$Name) {
    @{ id = $Process.Id; started = Get-StartToken $Process } |
        ConvertTo-Json | Set-Content -LiteralPath "$work/$Name.json" -Encoding ASCII
}

function Get-TestProcess([string]$Name) {
    $record = "$work/$Name.json"
    if (!(Test-Path -LiteralPath $record)) { return }
    $info = Get-Content -LiteralPath $record -Raw | ConvertFrom-Json
    $proc = Get-Process -Id $info.id -ErrorAction SilentlyContinue
    if (!$proc) { return }
    if ($IsLinux -and (Get-Content "/proc/$($proc.Id)/stat" -ErrorAction SilentlyContinue) -match '\) Z ') { return }
    if ((!$IsLinux -and $proc.ProcessName -ne $Name) -or (Get-StartToken $proc) -ne $info.started) {
        throw "Process identity changed for $Name. Refusing to operate on PID $($info.id)."
    }
    $proc
}

function Stop-TestApi {
    $api = Get-TestProcess 'node'
    if ($api) {
        $api.Kill()
        for ($i = 0; $i -lt 50 -and (Get-TestProcess 'node'); $i++) { Start-Sleep -Milliseconds 100 }
        if (Get-TestProcess 'node') { throw 'Test API did not exit.' }
    }
    if (Test-Path "$work/node.json") { Remove-Item -LiteralPath "$work/node.json" }
}

function Stop-TestCluster {
    $pg = Get-TestProcess 'postgres'
    if (!(Test-Path "$data/postmaster.pid")) {
        if ($pg) { throw 'Missing test postmaster.pid. Refusing to stop PostgreSQL.' }
        return
    }
    $lines = Get-Content -LiteralPath "$data/postmaster.pid"
    if (!$pg -or $pg.Id -ne $lines[0] -or [IO.Path]::GetFullPath($lines[1]) -ne [IO.Path]::GetFullPath($data) -or $lines[3] -ne '55494') {
        throw "Cannot confirm test PostgreSQL identity. Inspect $data."
    }
    & "$pgBin/pg_ctl" -D $data -m fast -w stop
    if ($LASTEXITCODE -ne 0) { throw "Could not stop test cluster in $data." }
}

function Start-TestApi {
    Stop-TestApi
    Assert-FreePort 33150
    $db = 'nook_run_' + (New-TestId)
    Set-TestConfig $db
    Invoke-Logged 'fixture' $node @('test-db.mjs','clone',$db)
    $env:UPLOAD_DIR = "$work/uploads/$db"
    [void][IO.Directory]::CreateDirectory($env:UPLOAD_DIR)
    $api = Start-Process -FilePath $node -ArgumentList 'server/app.mjs' -PassThru -WorkingDirectory $app -RedirectStandardOutput "$logs/api.log" -RedirectStandardError "$logs/api-errors.log"
    Save-TestProcess $api 'node'
    for ($i = 0; $i -lt 40; $i++) {
        Start-Sleep -Milliseconds 250
        if ($api.HasExited) { break }
        try {
            $check = Invoke-RestMethod "$env:TEST_BASE_URL/api/health" -UseBasicParsing -TimeoutSec 2
            if ($check.status -eq 'ok' -and !$api.HasExited) {
                $homePage = Invoke-WebRequest "$env:TEST_BASE_URL/" -UseBasicParsing -TimeoutSec 2
                if ($homePage.StatusCode -ne 200) { throw 'Storefront unavailable.' }
                Write-Host "Test API and storefront ready at $env:TEST_BASE_URL"
                return
            }
        } catch { $detail = $_.Exception.Message }
    }
    Stop-TestApi
    throw "Test API or storefront failed at $env:TEST_BASE_URL. Check /api/health and /. $detail See $logs/api-errors.log and $work/postgres.log."
}

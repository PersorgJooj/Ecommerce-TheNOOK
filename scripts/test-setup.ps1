#requires -Version 5.1
param([string]$ChromiumPath)
. (Join-Path $PSScriptRoot 'test-common.ps1')

function Find-Postgres {
    $candidates = @()
    $command = Get-Command pg_ctl -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($command) { $candidates += Split-Path $command.Source }
    if ($env:ProgramFiles) {
        $candidates += Get-ChildItem "$env:ProgramFiles/PostgreSQL" -Directory -ErrorAction SilentlyContinue |
            Sort-Object Name -Descending | ForEach-Object { Join-Path $_.FullName 'bin' }
        $candidates += Get-ItemProperty 'HKLM:\SOFTWARE\PostgreSQL\Installations\*' -ErrorAction SilentlyContinue |
            Where-Object { $_.'Base Directory' } | ForEach-Object { Join-Path $_.'Base Directory' 'bin' }
    }
    $suffix = if ($env:OS -eq 'Windows_NT') { '.exe' }
    foreach ($bin in $candidates) {
        if ((Test-Path -LiteralPath "$bin/pg_ctl$suffix") -and (Test-Path -LiteralPath "$bin/initdb$suffix")) { return $bin }
    }
    throw 'Install PostgreSQL with initdb and pg_ctl or add its bin directory to PATH.'
}

Invoke-TestSession setup {
    $pgBin = Find-Postgres
    foreach ($port in 55494,33150,33151) { Assert-FreePort $port }
    $browser = $null
    if ($ChromiumPath) { $browser = (Get-Item -LiteralPath $ChromiumPath -ErrorAction Stop).FullName }
    Write-Host "PostgreSQL: $pgBin"
    $logs = New-EvidenceFolder setup
    $session = @{ repo = $repo; pgBin = $pgBin; browser = $browser; admin = New-TestId
                  client = New-TestId; owner = New-TestId; buyer = New-TestId }
    $session | ConvertTo-Json | Set-Content -LiteralPath $settings -Encoding UTF8
    Set-TestConfig 'nook_fixture'
    # Copy only the source needed to build and test. No demo .env, runtime or dependencies.
    [void][IO.Directory]::CreateDirectory($app)
    foreach ($entry in 'db','public','server','shared','src','tests','index.html','package.json','package-lock.json',
                       'playwright.config.ts','tsconfig.json','vite.config.ts','scripts/test-db.mjs') {
        Copy-Item -LiteralPath "$repo/$entry" -Destination $app -Recurse
    }
    Set-Location -LiteralPath $app
    Invoke-Logged 'install' $npm @('ci','--no-audit','--no-fund')
    if (!$browser) {
        try { Invoke-Logged 'chromium' $node @('node_modules/@playwright/test/cli.js','install','chromium') }
        catch { throw "$_ Retry with -ChromiumPath pointing to an installed Chrome or Chromium executable." }
    }
    Invoke-Logged 'build' $npm @('run','build')
    try {
        Set-Content -LiteralPath "$work/password" -Value $session.admin -Encoding ASCII
        Invoke-Logged 'initdb' "$pgBin/initdb" @('-D',$data,'-U','nook_test_admin','-A','scram-sha-256',"--pwfile=$work/password",'-E','UTF8')
    } finally { Remove-Item -LiteralPath "$work/password" -ErrorAction SilentlyContinue }

    [IO.File]::WriteAllText($active, $id)
    try {
        Invoke-Logged 'start-db' "$pgBin/pg_ctl" @('-D',$data,'-l',"$work/postgres.log",'-o','-h 127.0.0.1 -p 55494','-w','start')
        $pg = Get-Process -Id (Get-Content -LiteralPath "$data/postmaster.pid" -TotalCount 1)
        Save-TestProcess $pg 'postgres'
        Invoke-Logged 'templates' $node @('test-db.mjs','init')
        Invoke-Logged 'migrate' $npm @('run','db:migrate')
        Invoke-Logged 'seed' $npm @('run','db:seed')
        Invoke-Logged 'catalog' $node @('tests/seed-catalog.mjs')
        Invoke-Logged 'examples' $npm @('run','db:examples')
        Start-TestApi
        Write-Host 'Ready. Run .\scripts\test-run.ps1'
    } catch {
        Write-Warning "Setup failed. Check $logs and $work/postgres.log."
        Stop-TestApi
        Stop-TestCluster
        Remove-Item -LiteralPath $active
        throw
    }
}

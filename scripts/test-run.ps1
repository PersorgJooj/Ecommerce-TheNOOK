#requires -Version 5.1
param([ValidateSet('Unit','Integration','Restart','Migration','Headed','Headless','All')][string]$Suite)
. (Join-Path $PSScriptRoot 'test-common.ps1')

function Invoke-Suite([string]$Choice) {
    $logs = New-EvidenceFolder $Choice
    $all = $Choice -eq 'All'
    if ($all -or $Choice -eq 'Unit') {
        Invoke-Logged 'unit' $npm @('test','--','--reporter=verbose')
    }
    if ($Choice -eq 'Unit') { return }
    if (!(Get-TestProcess 'postgres')) { throw 'Test database stopped. Run test-stop.ps1 then test-setup.ps1.' }
    if ($Choice -ne 'Migration') { Start-TestApi }
    if ($all -or $Choice -eq 'Integration') { Invoke-Logged 'integration' $npm @('run','test:integration') }
    if ($all -or $Choice -eq 'Restart') {
        Assert-FreePort 33151
        Invoke-Logged 'restart' $npm @('run','test:restart')
    }
    if ($all -or $Choice -eq 'Migration') {
        $legacy = 'nook_legacy_' + (New-TestId)
        Invoke-Logged 'legacy' $node @('test-db.mjs','clone',$legacy)
        $env:TEST_LEGACY_ADMIN_URL = $env:DATABASE_ADMIN_URL -replace '/[^/]+$', "/$legacy"
        $env:TEST_LEGACY_APP_URL = $env:DATABASE_URL -replace '/[^/]+$', "/$legacy"
        Invoke-Logged 'migration' $node @('--test','tests/migration.test.mjs')
    }
    if ($all -or $Choice -in 'Headed','Headless') {
        $options = @('run','test:e2e','--',"--output=$logs/browser")
        if ($Choice -eq 'Headed') { $options += '--headed' }
        Invoke-Logged 'playwright' $npm $options
    }
}

Invoke-TestSession run {
    Set-Location -LiteralPath $app
    Set-TestConfig 'nook_fixture'
    if ($Suite) { Invoke-Suite $Suite; return }
    $choices = 'Unit','Integration','Restart','Migration','Headed','Headless','All'
    while ($true) {
        Write-Host "`n1 Unit   2 Integration   3 Restart   4 Migration"
        Write-Host '5 Browser (visible)   6 Browser (headless)   7 All (headless)   0 Exit menu'
        $answer = Read-Host 'Choose 0-7'
        if ($null -eq $answer -or $answer -eq '0') { break }
        if ($answer -notmatch '^[1-7]$') { continue }
        try { Invoke-Suite $choices[([int]$answer - 1)] }
        catch { Write-Warning $_.Exception.Message }
    }
}

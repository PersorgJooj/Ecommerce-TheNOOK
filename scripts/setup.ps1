param([switch]$Docker)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
function Invoke-Checked($Command, [string[]]$Arguments) {
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Command failed with exit code $LASTEXITCODE." }
}
. (Join-Path $PSScriptRoot 'node-tools.ps1')
$node = Get-NookNode
$npm = Get-NookNpm
Write-Host "Using Node.js $(& $node --version)."
if (!(Test-Path '.env')) {
    Copy-Item '.env.example' '.env'
    throw 'Created .env. Follow LOCAL_SETUP.md to configure PostgreSQL and set demo passwords, then rerun setup.'
}
if ($Docker) {
    Get-Command docker | Out-Null
    Invoke-Checked docker @('compose','up','-d','--wait')
}
Invoke-Checked $npm @('ci')
Invoke-Checked $npm @('run','db:migrate')
Invoke-Checked $npm @('run','db:seed')
Invoke-Checked $npm @('run','db:examples')
Invoke-Checked $npm @('run','build')

Write-Host "NOOK setup is complete. Run scripts/start.ps1 to start the local demo."

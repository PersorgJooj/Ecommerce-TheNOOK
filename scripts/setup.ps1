param([switch]$Docker)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
function Invoke-Checked($Command, [string[]]$Arguments) {
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Command failed with exit code $LASTEXITCODE." }
}
Get-Command node,npm | Out-Null
Invoke-Checked node @('-e', 'const [a,b]=process.versions.node.split(".").map(Number); if (!(a >= 24 || (a === 22 && b >= 13))) process.exit(1)')
if (!(Test-Path '.env')) {
    Copy-Item '.env.example' '.env'
    throw 'Created .env. Follow LOCAL_SETUP.md to configure PostgreSQL and set demo passwords, then rerun setup.'
}
if ($Docker) {
    Get-Command docker | Out-Null
    Invoke-Checked docker @('compose','up','-d','--wait')
}
Invoke-Checked npm @('ci')
Invoke-Checked npm @('run','db:migrate')
Invoke-Checked npm @('run','db:seed')
Invoke-Checked npm @('run','db:examples')
Invoke-Checked npm @('run','build')

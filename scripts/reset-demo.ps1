$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
Get-Command node,npm | Out-Null
if (!(Test-Path '.env') -or !(Test-Path 'node_modules')) { throw 'Run setup.ps1 first.' }
$target = & node --env-file=.env -p 'const u = new URL(process.env.DATABASE_ADMIN_URL); u.hostname + ":" + (u.port || 5432) + u.pathname'
if ($LASTEXITCODE -ne 0) { throw 'Could not read the database target.' }
Write-Host "This erases all demo accounts, listings and order history in $target. Uploaded files are preserved."
if ((Read-Host 'Type RESET to confirm') -cne 'RESET') { Write-Host 'Reset cancelled.'; return }
& (Join-Path $PSScriptRoot 'stop.ps1')
& node db/reset.mjs RESET
if ($LASTEXITCODE -ne 0) { throw 'Database reset failed.' }
& npm run db:seed
if ($LASTEXITCODE -ne 0) { throw 'Seed failed.' }
& npm run db:examples
if ($LASTEXITCODE -ne 0) { throw 'Example orders could not be seeded.' }

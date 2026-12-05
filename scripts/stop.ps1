$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$state = 'runtime/nook-server.json'
if (!(Test-Path $state)) { Write-Host 'No NOOK server was started by start.ps1.'; return }
$saved = Get-Content $state | ConvertFrom-Json
$process = Get-Process -Id $saved.ProcessId -ErrorAction SilentlyContinue
if ($process -and $process.StartTime.ToUniversalTime().Ticks.ToString() -eq $saved.StartTicks) {
    Stop-Process -Id $process.Id
    $process.WaitForExit()
}
Remove-Item $state
Write-Host 'NOOK server stopped.'

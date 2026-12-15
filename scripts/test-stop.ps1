#requires -Version 5.1
. (Join-Path $PSScriptRoot 'test-common.ps1')
Invoke-TestSession stop {
    Stop-TestApi
    Stop-TestCluster
    Remove-Item -LiteralPath $active
    Write-Host "Test session stopped. Evidence retained in $evidence"
}

function Get-NookNode {
    $node = Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (!$node) { throw 'Install Node.js 22.13+ in the 22 series, or Node.js 24 or later, then reopen PowerShell.' }

    $reported = & $node.Source --version
    if ($LASTEXITCODE -ne 0 -or $reported -notmatch '^v(\d+)\.(\d+)\.\d+') {
        throw 'Could not determine the Node.js version. Check that node --version works in this terminal.'
    }

    $major = [int]$Matches[1]
    $minor = [int]$Matches[2]
    if ($major -lt 24 -and ($major -ne 22 -or $minor -lt 13)) {
        throw "Found Node.js $reported. NOOK needs Node.js 22.13+ in the 22 series, or Node.js 24 or later."
    }

    return $node.Source
}

function Get-NookNpm {
    $npm = Get-Command npm.cmd -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if (!$npm) { $npm = Get-Command npm -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1 }
    if (!$npm) { throw 'npm was not found. Reinstall Node.js with npm and reopen PowerShell.' }
    return $npm.Source
}

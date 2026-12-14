# Run NOOK tests on Windows

Use a new **PowerShell 7.4+** window as a standard user. Install Git, Node 24 and PostgreSQL 17 with command-line tools per [local setup](../../LOCAL_SETUP.md). Adjust the first two paths if needed. Run the blocks in order in the same window. These commands target Windows and were reviewed on Linux.

## 1. Create a private workspace

This tests committed HEAD. A clean local clone excludes untracked demo files. All connection settings are process-local. Never copy a demo .env, point these tests at an existing server or run reset-demo. The tests change stock, accounts, orders, photos and even a database constraint.

```powershell
Set-Location C:\Ecommerce-TheNOOK
$env:Path = "C:\Program Files\PostgreSQL\17\bin;$env:Path"
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$run = Join-Path $env:TEMP ("nook-" + [guid]::NewGuid().ToString('N'))
$logs = Join-Path $run 'evidence'
New-Item -ItemType Directory -Path $logs | Out-Null
Write-Host "Run folder $run"
git clone --quiet --no-hardlinks . "$run\app"
Set-Location "$run\app"
if (Test-Path .env) { throw 'Unexpected .env in test clone' }
foreach ($portNumber in 55494,33150,33151) {
  if (Get-NetTCPConnection -State Listen -LocalPort $portNumber -ErrorAction SilentlyContinue) {
    throw "Port $portNumber is busy. Stop here."
  }
}
$env:HOST = '127.0.0.1'
$env:PORT = '33150'
$env:APP_ORIGIN = 'http://localhost:33150'
$env:TEST_BASE_URL = $env:APP_ORIGIN
$env:TEST_RESTART_PORT = '33151'
$env:COOKIE_SECURE = 'false'
$env:UPLOAD_DIR = "$run\uploads"
New-Item -ItemType Directory $env:UPLOAD_DIR | Out-Null
$env:DEMO_OWNER_EMAIL = 'owner@nook.test'
$env:DEMO_CUSTOMER_EMAIL = 'customer@nook.test'
$env:DEMO_OWNER_PASSWORD = [guid]::NewGuid().ToString('N')
$env:DEMO_CUSTOMER_PASSWORD = [guid]::NewGuid().ToString('N')
$env:CHROMIUM_PATH = $null
$env:PLAYWRIGHT_BROWSERS_PATH = "$run\browsers"
npm.cmd ci
npx.cmd playwright install chromium
& {
  Get-Date -Format o
  git rev-parse HEAD
  node --version
  npm.cmd --version
  postgres --version
  npx.cmd playwright --version
  node -e "console.log(require('playwright').chromium.executablePath())"
} | Tee-Object "$logs\versions.txt"
npm.cmd test 2>&1 | Tee-Object "$logs\unit.txt"
npm.cmd run build 2>&1 | Tee-Object "$logs\build.txt"
```

If the browser download is unavailable, use an installed browser with `$env:CHROMIUM_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'` if that file exists. Record its version and the substitution. The unit suite needs no server or database.

## 2. Provision and run

The cluster below has its own data directory and listens only on loopback. The admin creates the schema and fixtures. Express uses a restricted login. The legacy database starts at 001 with two role records and three synthetic listings. Its placeholder hashes are never used for login. Run this entire block together. A command failure stops subsequent steps and triggers cleanup.

```powershell
$pgData = "$run\pg"
$env:PGPASSWORD = [guid]::NewGuid().ToString('N')
$appPw = [guid]::NewGuid().ToString('N')
$admin = "postgresql://postgres:$($env:PGPASSWORD)@127.0.0.1:55494"
$client = "postgresql://nook_app:$appPw@127.0.0.1:55494"
$env:DATABASE_ADMIN_URL = "$admin/nook"
$env:DATABASE_URL = "$client/nook"
$env:TEST_LEGACY_ADMIN_URL = "$admin/nook_legacy"
$env:TEST_LEGACY_APP_URL = "$client/nook_legacy"
$pgArgs = @('-X','-w','-h','127.0.0.1','-p','55494','-U','postgres','-v','ON_ERROR_STOP=1')
$api = $null
$started = $false
try {
  Set-Content "$run\pw" $env:PGPASSWORD -Encoding ascii
  initdb -D $pgData -U postgres -A scram-sha-256 --pwfile="$run\pw" -E UTF8
  Remove-Item -LiteralPath "$run\pw"
  pg_ctl -D $pgData -l "$run\postgres.log" -o "-h 127.0.0.1 -p 55494" -w start
  $started = $true
  "CREATE ROLE nook_app LOGIN PASSWORD '$appPw';" | psql @pgArgs -d postgres
  psql @pgArgs -d postgres -c 'CREATE DATABASE nook'
  psql @pgArgs -d postgres -c 'CREATE DATABASE nook_legacy'
  psql @pgArgs -d nook_legacy -f .\db\001.sql
  @'
CREATE TABLE schema_migrations(filename text PRIMARY KEY);
INSERT INTO schema_migrations VALUES ('001.sql');
INSERT INTO users(email,name,password_hash,role) VALUES
('a@example.test','Owner','unused','owner'),('b@example.test','Buyer','unused','customer');
INSERT INTO categories(name) VALUES ('Legacy');
INSERT INTO products(sku,name,category_id,brand,size,color,condition,measurements,description,flaws,price,stock,front,back,status)
SELECT 'OLD-'||n,'Shirt',1,'','M','Blue','Good','','Sample','None',100,1,'/front','/back','published' FROM generate_series(1,3) n;
'@ | psql @pgArgs -d nook_legacy
  npm.cmd run db:migrate
  npm.cmd run db:seed
  node tests/seed-catalog.mjs
  npm.cmd run db:examples
  node --test tests/migration.test.mjs 2>&1 | Tee-Object "$logs\migration.txt"
  $api = Start-Process node.exe -ArgumentList 'server/app.mjs' -PassThru -WorkingDirectory $PWD.Path -RedirectStandardOutput "$logs\api.txt" -RedirectStandardError "$logs\api-errors.txt"
  $ready = $false
  foreach ($attempt in 1..40) {
    Start-Sleep -Milliseconds 250
    if ($api.HasExited) { throw 'Test API exited' }
    try {
      $health = Invoke-RestMethod "$env:TEST_BASE_URL/api/health" -TimeoutSec 2
      if ($health.status -eq 'ok') { $ready = $true; break }
    } catch { continue }
  }
  if (!$ready -or $api.HasExited) { throw 'Test API unavailable' }
  npm.cmd run test:integration 2>&1 | Tee-Object "$logs\integration.txt"
  npm.cmd run test:restart 2>&1 | Tee-Object "$logs\restart.txt"
  npm.cmd run test:e2e 2>&1 | Tee-Object "$logs\browser.txt"
} finally {
  if ($api -and !$api.HasExited) { $api.Kill(); $api.WaitForExit() }
  if ($started) { pg_ctl -D $pgData -m fast -w stop }
  if (Test-Path test-results) { Copy-Item test-results $logs -Recurse }
  Write-Host "Private evidence folder $logs"
}
```

## 3. Check and keep evidence

Compare runner totals with [the results](TEST_RESULTS.md). An intentional failed sale can log PostgreSQL 23514 during integration. Use the runner verdict. Playwright saves screenshots and retains traces on failure. Keep original logs for failed attempts and mark unstarted suites **not run**. Check files for contact details, cookies and credentials before sharing.

Copy only reviewed evidence outside the run folder. For another attempt start from step 1 with a fresh cluster, especially after migration. After confirming shutdown, leave the clone and delete only the generated folder if no longer needed. Close the dedicated shell to discard environment variables.

```powershell
Set-Location $env:TEMP
if ((Split-Path $run -Leaf) -match '^nook-[0-9a-f]{32}$' -and
    !(Test-Path "$run\pg\postmaster.pid")) {
  Remove-Item -LiteralPath $run -Recurse -Force -Confirm
}
```

# Live testing on Windows

Use **Windows PowerShell 5.1 or newer** as a standard user. Install [Node.js and PostgreSQL](../../LOCAL_SETUP.md) with npm, `initdb` and `pg_ctl`. Setup checks PATH, Program Files and the PostgreSQL registry. It needs internet for dependencies and Chromium. You do not need the demo server, its password or a demo `.env`.

## Rehearse before the presentation

From the repository root, run these commands separately.

```powershell
.\scripts\test-setup.ps1
.\scripts\test-run.ps1 -Suite All
```

Setup copies the current source into a private workspace, builds it, starts a separate PostgreSQL cluster and seeds fictional accounts, products and orders. It checks both the storefront and [API health](http://127.0.0.1:33150/api/health). Wait for **Ready**. You can close PowerShell and return to the same checkout under the same Windows account.

If Chromium cannot download, rerun setup with an installed browser. Adjust the path to match your computer.

```powershell
.\scripts\test-setup.ps1 -ChromiumPath 'C:\Program Files\Google\Chrome\Application\chrome.exe'
```

## Present live

```powershell
.\scripts\test-run.ps1
```

Choose **1** to show the individual business rules, then **5** to watch the owner publish a garment and the customer reserve it. Leave the browser alone while Playwright completes all seven journeys. Use **0** to leave the menu. The test server stays running.

| Key | Suite | Direct command |
|---|---|---|
| 1 | Vitest unit | `.\scripts\test-run.ps1 -Suite Unit` |
| 2 | API integration | `.\scripts\test-run.ps1 -Suite Integration` |
| 3 | API restart | `.\scripts\test-run.ps1 -Suite Restart` |
| 4 | Legacy migration | `.\scripts\test-run.ps1 -Suite Migration` |
| 5 | Visible Chromium | `.\scripts\test-run.ps1 -Suite Headed` |
| 6 | Background Chromium | `.\scripts\test-run.ps1 -Suite Headless` |
| 7 | All five suites, browser in background | `.\scripts\test-run.ps1 -Suite All` |

Each API or browser selection starts with a fresh database copy and upload folder. **All** shares one fresh copy across its API, restart and browser tests. Migration always gets a separate copy with only `001.sql`, both roles and three listings. A failed command stops that selection. Record any remaining suites as **not run**. Compare the runner summaries with [the audit results](TEST_RESULTS.md) and report live results separately.

## Stop and keep evidence

Exit the menu first, then run the following.

```powershell
.\scripts\test-stop.ps1
```

Stop checks the recorded process identities and PostgreSQL data directory. It leaves the workspace intact. Each run prints a timestamped evidence path under `%LOCALAPPDATA%\NOOK-Live\<session>\evidence`. Open the corresponding `browser` folder for screenshots and failure traces. Keep the session private. It includes generated passwords, and traces may contain cookies or pickup details. Share only reviewed evidence.

Run setup again after stopping to pick up source changes. Each run uses additional disk space. After saving evidence and confirming shutdown you can remove just that inactive session folder.

## Troubleshooting

- **Port busy** — The cluster uses 55494, the API 33150 and restart 33151, all on 127.0.0.1. Check for an earlier test session. Never stop an unrelated listener or redirect testing to the demo.
- **Startup failure** — Check the printed setup logs, `postgres.log` and `api-errors.log`. If a session remains active, use the stop script before retrying. A process identity mismatch requires manual review.
- **Integration logs 23514** — One test deliberately blocks a sale to verify rollback. Use the test runner verdict.

# Local setup

## Prepare the database

Use PostgreSQL 17 and create a database named `nook`. Its administrative account runs migrations and seeds. Create a separate login for the application so its API connection cannot alter the schema.

With native PostgreSQL, launch `psql -h 127.0.0.1 -U postgres -d postgres`, then run these commands once:

```sql
CREATE DATABASE nook;
CREATE ROLE nook_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
\password nook_app
```

For Docker Desktop, copy `.env.example` to `.env`, set `POSTGRES_PASSWORD` in that file and, if needed, set `POSTGRES_PORT`. Run `docker compose up -d --wait`. The container creates `nook` on first boot. Run `docker compose exec postgres psql -U postgres -d nook`, then run `CREATE ROLE nook_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;` and `\password nook_app` once. Reuse the existing volume and credentials on subsequent starts.

Set `DATABASE_ADMIN_URL` and `DATABASE_URL` in `.env` to the native or Compose host and port. Percent-encode password characters that have special meaning in URLs. The runtime URL must use the restricted `nook_app` login. Migrations create tables and grant application access. For security, reserve the admin connection for maintenance commands.

## Configure and launch

Set distinct local demo passwords of at least 10 characters and no more than 72 UTF-8 bytes for `DEMO_OWNER_PASSWORD` and `DEMO_CUSTOMER_PASSWORD`. Choose corresponding email addresses or use the example addresses. Seed reruns retain existing account passwords and inventory. Use the reset procedure to recreate a disposable database with new credentials, after backing up anything you need.

```powershell
.\scripts\setup.ps1         # add -Docker if using Docker Compose
.\scripts\start.ps1
```

Open **http://localhost:3100**. For the owner workspace, use the link in the storefront footer or visit **http://localhost:3100/owner** and sign in with the configured owner account. Use a separate browser profile for simultaneous owner and customer sessions. The demo runs with local assets and services after dependency installation.

On Linux or macOS, the equivalent commands are:

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run db:examples
npm run build
npm start
```

## Walk through an order

1. Browse the catalog, select a garment with available stock, view its front and back, and add it to your bag or choose Buy now.
2. Sign in as a customer, enter pickup contact details, acknowledge the simulated QR step and submit. Check the unpaid receipt.
3. In the owner workspace, approve demo fulfillment and mark the order ready for pickup.
4. Refresh customer order status. Copy the pickup code and enter it in Owner → Orders → Verify pickup. Review the matching order and confirm handover.
5. Confirm the customer receipt shows Completed and the code has disappeared. Use the reports page to see the updated demo order counts. To demonstrate restoration, cancel a different, unfulfilled order and check the original listing stock.

The demo includes 14 fictional listings and two example orders when both demo accounts are configured. Pickup address and hours are placeholders. Public registration only grants customer access.

## Verify

Start a dedicated local demo database and server. The API and browser suites create fictional accounts, products, and orders, so use a disposable demo database. Set `TEST_BASE_URL` to the app origin if it differs from the default.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:integration
npm run test:restart
npx playwright install chromium
npm run test:e2e
```

When suitable Chromium is already installed, set `CHROMIUM_PATH` to use it. Responsive screenshots are written to the ignored `test-results/` directory.

## Stop, reset, back up, and restore

`.\scripts\stop.ps1` stops the process started by the Windows start script. It leaves PostgreSQL and its data available. With Docker, `docker compose stop` pauses the database and retains its volume.

Use `.\scripts\reset-demo.ps1` for a disposable local database. Type `RESET` when prompted. The script accepts matching loopback connections to the specific `nook` database, clears demo records, then reseeds. It preserves the uploaded image directory.

To back up, first stop the app so the database and photo directory stay in sync. With native PostgreSQL tools, use:

```powershell
pg_dump -h 127.0.0.1 -p 5432 -U postgres -Fc -f nook-backup.dump nook
Copy-Item -Recurse runtime\uploads nook-upload-backup
```

Adjust the port and paths for your configuration. Keep backups private and outside the repository. To restore, provision a fresh empty local `nook` database and the same restricted role, then run `pg_restore --exit-on-error -h 127.0.0.1 -p 5432 -U postgres -d nook nook-backup.dump`. Restore the image backup to the configured `UPLOAD_DIR` before starting. Rerun migrations to apply grants and confirm photos and receipts load.

## Troubleshooting

- **Database connection refused** — check the native service or `docker compose ps`, port mapping, credentials, and database name.
- **Request origin is not allowed** — open the exact origin in `APP_ORIGIN` and restart after changing it. `localhost` and `127.0.0.1` are distinct browser origins.
- **Owner sign-in fails after changing `.env`** — seeding keeps passwords for existing users. Use the original password or reset only a disposable demo database.
- **Port already in use** — adjust `PORT` and the URL in `APP_ORIGIN` together. Windows process output is in `runtime/server.log` and `runtime/server-error.log`.
- **Uploaded images missing after moving machines** — restore the matching upload directory alongside the database backup.

### Diagnose sign-in from the local build

Use the address printed by `scripts/start.ps1`. Open `/api/health` on that same address. HTTP 200 with `{"status":"ok"}` confirms the API can reach the authentication tables with its configured DB account. An HTTP 503 identifies a PostgreSQL connection, credential, schema, or permission problem. If the browser cannot connect, start NOOK and check `runtime/server-error.log`, the printed bind address, and whether another process owns the port. Check the browser Network tab for the status of `POST /api/login`; HTTP 401 means the credentials did not match, and HTTP 403 prompts you to check `APP_ORIGIN`. A secure cookie requires an HTTPS origin. Local HTTP uses the default `COOKIE_SECURE=false`.

Use the original password set when each account was first seeded. Editing a demo password in `.env` changes new account provisioning only.

## Update an existing Windows installation

After the update is merged to `main`, run these commands in the existing NOOK checkout. The fast-forward update protects any local Git edits. If Git reports a conflict or a diverged branch, resolve that before rebuilding.

```powershell
.\scripts\stop.ps1
git switch main
git pull --ff-only origin main
npm.cmd ci
npm.cmd run db:catalog
npm.cmd run build
.\scripts\start.ps1
```

To review the update before merge, fetch and check out the PR branch `fix/nook-auth-and-visuals` in place of the two `main` commands. Keep your existing `.env`, PostgreSQL database, upload directory and account passwords. The original 14 listings use their existing image URLs. The catalog command inserts any missing demo SKUs, including the two new accessories, and preserves existing listings. A database reset is unnecessary for this update.

Use the address printed at startup for customer sign-in and use `/owner` for the owner workspace. The `localhost` and `127.0.0.1` addresses hold separate browser sessions. If the earlier server was started with `npm start` instead of the PowerShell script, stop it in its terminal first.

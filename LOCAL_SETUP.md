# Local setup

## First-time setup on Windows

### 1. Install software and clone NOOK

Install Git, Node.js 22.13 or newer in the 22 series (or Node.js 24 or newer), and PostgreSQL 17 with SQL Shell. Open PowerShell after installation. The examples use `C:\Ecommerce-TheNOOK`. If Windows blocks writing to `C:\`, clone in a folder you own and substitute that path.

```powershell
cd C:\
git clone https://github.com/PersorgJooj/Ecommerce-TheNOOK.git
cd C:\Ecommerce-TheNOOK
Copy-Item .env.example .env
```

If PowerShell blocks `npm.ps1`, substitute `npm.cmd` for `npm` in the commands below.

### 2. Configure PostgreSQL and .env

Make sure the PostgreSQL Windows service is running. Open **SQL Shell (psql)** from the Start menu. Connect to server `127.0.0.1`, database `postgres`, and port `5432` as user `postgres`, using the password you set when installing PostgreSQL. On the first installation, run:

```sql
CREATE DATABASE nook;
CREATE ROLE nook_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE;
\password nook_app
\q
```

Enter a password for the restricted `nook_app` login when prompted. If the database and login already exist, use their existing credentials.

Back in PowerShell, open the project's configuration file:

```powershell
notepad .env
```

- In `DATABASE_URL`, replace `replace-me` with the `nook_app` password. The site uses this restricted login.
- In `DATABASE_ADMIN_URL`, replace `replace-me` with the `postgres` password. Migrations and catalog seeding use this login.
- Keep `127.0.0.1:5432/nook` in both URLs for the default database setup. Use your PostgreSQL port if it differs. Percent-encode URL-reserved characters in database passwords, such as `@` as `%40` and `#` as `%23`.
- Set `DEMO_CUSTOMER_EMAIL`, `DEMO_CUSTOMER_PASSWORD`, `DEMO_OWNER_EMAIL`, and `DEMO_OWNER_PASSWORD`. Use distinct email addresses or keep the example addresses. Choose passwords of at least 10 characters and at most 72 UTF-8 bytes.
- Keep `PORT=3100`, `APP_ORIGIN=http://localhost:3100`, and `COOKIE_SECURE=false` for local HTTP.

### 3. Install, migrate, seed, and build

Run each command from the folder containing `package.json`. If one fails, fix it before continuing.

```powershell
npm ci
npm run db:migrate
npm run db:seed
npm run build
npm start
```

The seed creates the configured accounts, categories and 30 academic demo listings with Smithsonian photographs. Demo prices, condition grades and stock are simulated. Sign in as the owner to add and publish shop garments with their own front and back photos.

## Everyday startup and stopping

Make sure PostgreSQL is running, then use the existing build and data:

```powershell
cd C:\Ecommerce-TheNOOK
npm start
```

Keep the terminal open while using NOOK. To stop the website, press **Ctrl+C** in that terminal. The PostgreSQL service can keep running.

- **Customer** — use the credentials originally set in `DEMO_CUSTOMER_EMAIL` and `DEMO_CUSTOMER_PASSWORD`. Public registration also creates customer accounts. [Customer storefront](http://localhost:3100)
- **Owner** — use the credentials originally set in `DEMO_OWNER_EMAIL` and `DEMO_OWNER_PASSWORD`. Use a separate browser profile to sign in with both roles at once. [Owner workspace](http://localhost:3100/owner)

Editing a demo password in `.env` affects new account provisioning. An existing account still uses its original password.

## Update after a GitHub merge

Stop NOOK with **Ctrl+C**. Back up the database and upload directory together before upgrading, and record the current checkout with `git rev-parse HEAD`. In the existing project folder, check your branch and local changes before pulling:

```powershell
cd C:\Ecommerce-TheNOOK
git status --short --branch
```

Save any local changes you want to keep before switching branches. Then update `main` and rebuild:

```powershell
git switch main
git pull --ff-only origin main
npm ci
npm run db:migrate
npm run db:catalog
npm run build
npm start
```

If Git reports a diverged branch or any command fails, resolve that issue before continuing. The migration command applies pending migrations transactionally. Migration `002.sql` preserves the existing rows and their original stock accounting. Historical simulated payments and sales remain unrecorded. Migration `004.sql` limits new listings and new order lines to one garment. It leaves existing stock and recorded order quantities unchanged. The catalog command adds missing demo categories and products without overwriting existing listings or stock. Keep your existing `.env`, PostgreSQL database, passwords, and upload folder. A normal update needs no database reset.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| npm cannot find `package.json` | Run `cd C:\Ecommerce-TheNOOK` (or use your clone path), then `dir package.json`. Run your npm command from that folder. |
| PostgreSQL connection refused | In Windows **Services**, start the PostgreSQL service. Verify the database host and port in both database URLs. |
| Sign-in shows “Failed to fetch” | Keep `npm start` running and open `http://localhost:3100/api/health`. HTTP 200 with `{"status":"ok"}` means the API can reach the database. HTTP 503 points to PostgreSQL, credentials, or migrations. If the browser cannot connect, check the startup terminal for errors. |
| Port 3100 is already in use | Stop the earlier NOOK process with **Ctrl+C**. To use another port, change both `PORT` and `APP_ORIGIN` in `.env`, restart, and open the new URL. |
| Old interface or missing frontend | Stop NOOK, run `npm run build`, run `npm start`, and refresh the browser. |
| Invalid configuration or HTTP 403 | Make sure the file is named `.env` and sits next to `package.json`. Verify both database URLs, the port, `APP_ORIGIN`, and `COOKIE_SECURE=false` for local HTTP. Restart after saving. Open the same address consistently so the browser uses the same session. |
| Sign-in returns HTTP 401 | Check the email and original password for the seeded account. |

## Optional PowerShell automation

After configuring PostgreSQL and `.env`, `.\scripts\setup.ps1` can run dependency installation, migrations, seeding, and the build. `.\scripts\start.ps1` and `.\scripts\stop.ps1` manage a background process. Use the stop script if you used the background start script.

Docker Desktop is another way to run PostgreSQL. Set `POSTGRES_PASSWORD` and `POSTGRES_PORT` in `.env`, then run `docker compose up -d --wait`. Compose creates the `nook` database on its first boot. Run `docker compose exec postgres psql -U postgres -d nook` to create the `nook_app` role and set its password with the SQL above. Match the database URLs to the Compose credentials and port, then continue with the npm setup. Reuse the same volume and credentials on later starts.

## Walk through an order

1. Browse the catalog, select a garment with available stock, view its front and back, and add it to your bag or choose Buy now.
2. Sign in as a customer, enter and review pickup contact details, then select **Reserve items**. On the pending order page, acknowledge the simulated QR step. The hold lasts 30 minutes.
3. In the owner workspace, open Orders and select **Confirm simulated payment**. Refresh the customer order to view the printable unpaid receipt. Select **Start preparation**, then **Mark ready for pickup**.
4. Refresh customer order status. Copy the pickup code and enter it in Owner → Orders → Verify pickup. Review the matching order and confirm handover.
5. Confirm the customer receipt shows Completed and the code has disappeared. Use Reports to generate and reopen a saved snapshot of demo sales and inventory. To demonstrate restoration, cancel a different, unfulfilled order and check the original listing stock.

Fresh installations start without product listings. Publish garments from the owner workspace using real front and back photographs. Migration `003.sql` archives old demo listings that still use generated photos while retaining their stock and order links. Pickup address and hours are placeholders. Public registration only grants customer access.

## Verify

Start a fresh disposable local test database and server. The API and browser suites create fictional accounts, products, and orders, so use a disposable demo database. Set `TEST_BASE_URL` to the app origin if it differs from the default.

```sh
npm run lint
npm run typecheck
npm test
npm run build
node tests/seed-catalog.mjs
npm run db:examples
npm run test:integration
npm run test:restart
npx playwright install chromium
npm run test:e2e
```

To verify the upgrade path, restore a pre-upgrade demo dump containing only migration `001.sql` and at least three published in-stock listings into a separate disposable database. Set `TEST_LEGACY_ADMIN_URL` and `TEST_LEGACY_APP_URL` to that copy, then run `node --test tests/migration.test.mjs`. The test inserts fixtures, upgrades that copy, and exercises legacy confirmation and cancellation. Use a fresh restore for every run.

When suitable Chromium is already installed, set `CHROMIUM_PATH` to use it. Responsive screenshots are written to the ignored `test-results/` directory.

## Back up and restore

To back up, first stop the app so the database and photo directory stay in sync. With native PostgreSQL tools, use:

```powershell
pg_dump -h 127.0.0.1 -p 5432 -U postgres -Fc -f nook-backup.dump nook
Copy-Item -Recurse runtime\uploads nook-upload-backup
```

Adjust the port and paths for your configuration. Keep backups private and outside the repository. To restore, provision a fresh empty local `nook` database and the same restricted role, then run `pg_restore --exit-on-error -h 127.0.0.1 -p 5432 -U postgres -d nook nook-backup.dump`. Restore the image backup to the configured `UPLOAD_DIR` before starting. Rerun migrations to apply grants and confirm photos and receipts load.

### Roll back an upgrade

Stop the application and keep the upgraded database and uploads available for investigation. Restore the pre-upgrade database dump to a separate, empty database and copy the matching upload backup into a separate directory. Use the restricted PostgreSQL role from the backed-up installation and repoint both database URLs and `UPLOAD_DIR` to the restored copies. Run the previous recorded commit in a separate checkout, then run `npm ci`, `npm run build`, and `npm start` there. Check login, catalog images and a prior receipt before returning the restored instance to use. The new schema is a forward migration. Running the old binary against it can bypass reservation accounting. Any activity recorded after the backup stays in the upgraded database.

## Reset a disposable test database

Use `.\scripts\reset-demo.ps1` only when you intend to erase the accounts, listings, and order history in a disposable local `nook` database. Stop a foreground `npm start` process with **Ctrl+C** first. The script asks you to type `RESET`, checks that the database is local, and preserves uploaded files.

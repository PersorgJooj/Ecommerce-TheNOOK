# NOOK Thrift

NOOK is a pickup-only thrift shop demo. Customers browse individual secondhand listings. The owner manages stock, confirms simulated QR payments, prepares orders, and verifies pickup codes. All demo orders remain unpaid.

## First-time Windows setup

Install Git, Node.js 22.13 or newer in the 22 series (or Node.js 24 or newer), and PostgreSQL 17. Open PowerShell, then clone NOOK and copy its local configuration template:

```powershell
cd C:\
git clone https://github.com/PersorgJooj/Ecommerce-TheNOOK.git
cd C:\Ecommerce-TheNOOK
Copy-Item .env.example .env
```

If Windows blocks writing to `C:\`, clone in a folder you own and use that path in the commands. Create the database and its restricted login, then fill in the database URLs and demo credentials. [Database and .env configuration](LOCAL_SETUP.md#2-configure-postgresql-and-env)

Run each command from the project folder after configuring PostgreSQL and `.env`:

```powershell
npm ci
npm run db:migrate
npm run db:seed
npm run build
npm start
```

The catalog starts with two academic demo listings using Smithsonian photographs. Sign in as the owner to publish shop garments with their own front and back photos. If PowerShell blocks `npm.ps1`, use `npm.cmd` in place of `npm`.

## Everyday startup

Make sure PostgreSQL is running, then run:

```powershell
cd C:\Ecommerce-TheNOOK
npm start
```

Keep the terminal open. Press **Ctrl+C** in that terminal to stop NOOK.

- **Customer** — sign in with the credentials originally set in `DEMO_CUSTOMER_EMAIL` and `DEMO_CUSTOMER_PASSWORD`. [Customer storefront](http://localhost:3100)
- **Owner** — sign in with the credentials originally set in `DEMO_OWNER_EMAIL` and `DEMO_OWNER_PASSWORD`. [Owner workspace](http://localhost:3100/owner)

Everyday startup uses the existing build, dependencies, and data. See the local guide for [updating after a GitHub merge](LOCAL_SETUP.md#update-after-a-github-merge), [troubleshooting](LOCAL_SETUP.md#troubleshooting), and [optional PowerShell automation](LOCAL_SETUP.md#optional-powershell-automation).

## Development

In two terminals, run `npm run api` and `npm run dev`. Set `APP_ORIGIN=http://localhost:5173` and open `http://localhost:5173`. For the built demo, restore `APP_ORIGIN=http://localhost:3100`, run `npm run build`, and start with `npm start`.

Project references include the [local-demo contract](LOCAL_DEMO_CONTRACT.md), [design direction](DESIGN.md), [approved BPMD](docs/references/nook/images/BPMD-approved.png), [SRS traceability](docs/SRS_COMPLIANCE.md), and [verification notes](PROGRESS.md).

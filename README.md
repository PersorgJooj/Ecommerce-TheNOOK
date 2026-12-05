# NOOK Thrift

NOOK is a pickup-only thrift shop demo. Customers browse and buy individual secondhand listings. The owner publishes garments, adjusts stock, approves simulated fulfillment, and verifies a one-time pickup code before handover. All demo orders remain unpaid.

## Run on Windows

Install Node.js 22.13+ in the 22 series or Node.js 24+, and PostgreSQL 17 or Docker Desktop. Follow [LOCAL_SETUP.md](LOCAL_SETUP.md) to configure a local database and fill in `.env`.

```powershell
.\scripts\setup.ps1
.\scripts\start.ps1
```

Open **http://localhost:3100** for the shop and **http://localhost:3100/owner** for the owner workspace. Use the owner and customer emails and passwords configured in your local `.env`. Public registration creates customer accounts.

Stop with `.\scripts\stop.ps1`. For a confirmed local reset, use `.\scripts\reset-demo.ps1`, then start again.

## Development

In two terminals, run `npm run api` and `npm run dev`. Set `APP_ORIGIN=http://localhost:5173` and use the Vite URL for browser and API requests during development. For the built demo, restore `APP_ORIGIN=http://localhost:3100`, run `npm run build`, and start with `npm start`.

The [local-demo contract](LOCAL_DEMO_CONTRACT.md) and [design direction](DESIGN.md) describe the active requirements. The [approved BPMD](docs/references/nook/images/BPMD-approved.png) and legacy reference files are preserved. See [PROGRESS.md](PROGRESS.md) for verification.

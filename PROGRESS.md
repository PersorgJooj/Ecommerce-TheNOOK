# NOOK implementation and verification

The active implementation uses React and Express over PostgreSQL. The approved BPMD and reference diagrams are preserved. The supplied tee uses independently cropped demo images. The other listings use labeled front/back illustrations. The installed anti-slop guidance was applied manually with DESIGN.md.

| Check | Outcome |
| --- | --- |
| Lint, TypeScript, and Vite production build | PASS in Cloud |
| Vitest quote, stock, and validation checks | PASS, 6 tests |
| PostgreSQL 17 migration and catalog/demo seeding | PASS in Cloud |
| Real PostgreSQL API integration | PASS, including role and ownership checks, typed uploads, authoritative prices, simultaneous checkout, retry, order cancellation, and one-time pickup |
| Responsive Playwright screenshots and overflow checks | PASS at 360, 390, 768, and 1440 px across eight routes |
| Playwright | PASS, 3 Chromium tests for the customer/owner journey, layout, and catalog filters with sold-out behavior |
| API restart with persisted session, inventory, and orders | PASS |
| Repeatable migrations, seed, and guarded reset | PASS on a separate disposable PostgreSQL 17 instance |
| Docker Compose configuration | PASS, configuration validation |
| Windows PowerShell execution | NOT RUN in Cloud Linux |

The first Playwright journey run timed out on a test locator for the category select. The locator was corrected and the final three-test run passed. Responsive review led to wider mobile header controls and storefront category links that only appear when published listings exist.

## Authentication, validation and visual refinement — 6 December 2026

| Check | Outcome |
| --- | --- |
| Built origin with an unset APP_ORIGIN | PASS after fix. Before fix a same-origin login request to the built port returned HTTP 403. |
| PostgreSQL idle connection loss and outage | PASS after fix. Terminating an isolated idle PostgreSQL backend killed the old API process with an unhandled `57P01`. The updated API kept running and recovered. An unreachable database returned actionable HTTP 503 responses for health and login. |
| Customer and owner browser journeys | PASS, 6 Playwright tests in Chromium on a fresh PostgreSQL instance. Covered login, incorrect password, unreachable transport, registration, cookies across reload, checkout sign-in redirect, owner authorization, logout, uploads and fulfillment. |
| Pickup and other form validation | PASS. Browser tests covered invalid contact blocking payment, preserved drafts, focus and a returned backend field error, plus owner listing, upload, stock, pickup code and report date feedback. Live API integration rejected a direct invalid-contact checkout and stored valid numbers in normalized form. |
| Lint, typecheck, build and Vitest | PASS, 15 unit tests. |
| Real PostgreSQL API integration and API restart | PASS. |
| Catalog refresh | PASS. Audited 32 distinct front/back WebPs for 16 seeded items. The refresh left existing product, account, order and upload checksums unchanged on the populated database. |
| Screenshot review | PASS. Reviewed 13 storefront, checkout, account and owner screens at 360, 390, 768 and 1440 px against DESIGN.md with anti-slop guidance. |
| Windows PowerShell CI | PASS on the Windows runner using PowerShell 5.1 and Node.js v24.12.0. The first run exposed multiple Node executables on PATH. The rerun passed after scripts selected the first executable in PATH order. |
| Sign-in on the reported Windows workstation | NOT RUN. The affected device, its browser console and its local PostgreSQL logs were unavailable. The Cloud reproductions establish defects with matching symptoms, while the exact trigger on that device remains unconfirmed. |

Assets are generated photographic-style samples and reconstructed backs. The supplied shop photographs informed the composition. Use the update procedure in LOCAL_SETUP.md to keep existing credentials, orders and files.

## SRS reservation and simulated payment workflow

- Baseline at `e10a477`: lint, typecheck, build, 15 unit tests, PostgreSQL API integration, restart and 6 Chromium tests passed before application changes.
- Compliance branch: lint, typecheck, production build, 15 unit tests, PostgreSQL integration, restart and 6 Chromium tests passed. The integration suite verified competing reservations, expiry/rejection/cancellation, owner-only confirmation, exactly-once deduction and sale, rollback after a forced sales-write failure, saved reports, and pickup redemption. The restart test verified persisted sessions, confirmed payment, inventory, history and a saved sales report.
- Migration `002.sql` passed on a fresh PostgreSQL 17 database and on a separate restored copy of the previous synthetic demo. The copied-data test compared existing rows, reapplied the migrator, verified no historical payment or sale backfill, and exercised legacy approval and cancellation without a second deduction. The original database and upload files were separate from these tests. The runtime role could reverse a sale but could not edit its amount, delete payments, or edit/delete report snapshots.
- Chromium checked page width at 360, 390, 768 and 1440 px and exercised the complete reserve → simulated QR → confirm → prepare → pickup flow. Reviewed checkout, pending order, storefront, inventory, report and owner screens using the design rules in DESIGN.md.
- See [SRS traceability](docs/SRS_COMPLIANCE.md) and [upgrade and rollback instructions](LOCAL_SETUP.md).

## Real NOOK photography

Reviewed eight supplied shop photographs. Accepted one real rack photo for the homepage and sign-in editorial areas. It is served locally from an existing optimized WebP. Acquired zero standalone product photographs, updated zero seeded products, and verified zero front/back pairs. The supplied photos show overlapping merchandise or one-sided shop views. The Cloud proxy denied requests to the external photography and license sources that were checked. [Asset credits and exclusions](docs/ASSET_CREDITS.md)

Lint, TypeScript, the production build, 15 unit tests, PostgreSQL integration, and six Chromium tests passed on the editorial change. A browser check decoded both editorial images at 1440 px and 390 px, confirmed local requests and no image errors, and captured the updated homepage at both sizes. The asset change requires no catalog or database write. The product photo replacement and updated product-gallery verification are still pending.

## Remove generated products from the storefront

Migration `003.sql` archives legacy seeded listings that still use either generated view. The running Cloud catalog went from 16 generated listings to zero. Total product rows, stock units, and orders were unchanged at 31, 16, and 32. A repeat catalog refresh did not restore any generated products. A fresh database had zero products after normal setup. Test fixtures were loaded only into a separate disposable database.

Lint, TypeScript, build, 15 unit tests, PostgreSQL integration, the restart check, and all six Chromium tests passed. Desktop and mobile captures confirmed the empty storefront and the real NOOK shop photograph.

## Wikimedia garment sourcing, 2026-12-06

Verified destination access to the Commons API and upload host. Reviewed per-file CC0 metadata and visually compared the downloaded front and back of two Met collection garments. Decoded all four local WebPs and recorded their sources in docs/ASSET_CREDITS.md. This asset-only change adds no listings or database writes.

## Hallmark storefront refinement and real garment demo, 2026-12-06

Added two independently photographed Smithsonian garment pairs and exposed them through the local academic catalog. Hairline category links, a simplified hero, high-contrast controls, consistent spacing and full-garment media frames retain the dark NOOK identity. Tested fresh migration and seed in a loopback PostgreSQL instance. Two catalog refreshes kept the same demo IDs and row count. A rollback-only refresh check preserved an owner-edited name, upload path and zero stock. Existing legacy identities remain separate from the two new photo SKUs.

ESLint, TypeScript, production build, 15 unit tests, PostgreSQL API integration, API restart and the six-test Chromium suite passed. Chromium switched both galleries, decoded all runtime images on the checked storefront routes and detected no horizontal overflow at 360, 390, 768 or 1440 px. The integration and workflow suites used a separate disposable database. See [storefront captures and audit](docs/storefront-review/README.md) and [photo provenance](docs/ASSET_CREDITS.md).

Rendered Hallmark before and after across the storefront. The baseline had 41 failures and 99 reflex findings. The final run had zero failures, two documented exceptions, five warnings and 30 notes. The exceptions cover the gallery's image-button dimensions and the checkout sign-in form. The kept check matched 17 links, one field, 26 handlers and two headings from the baseline. ESLint excludes the vendored Hallmark directory and Hallmark's own renderer ran separately.

The final browser sweep observed zero homepage layout shift at all four widths and a maximum observed score of 0.046 across the checked routes. Reserved loading space and a viewport-height storefront shell keep the footer stable through catalog loads and checkout sign-in redirects.

## Expand the authentic demo catalog to 30 garments

Added 28 new Smithsonian Open Access garment pairs to the two existing listings. The catalog contains 11 outerwear pieces, 10 bottoms, five vintage shirts, three graphic tees and one sports jersey. Each new listing has two distinct local WebP photographs, one initial unit and a stable SKU. The garment descriptions use visible details and collection records. Prices, condition grades and stock are academic demo values.

Ran `npm run db:catalog` twice on the existing loopback demo. It returned 30 active listings and 30 available units without a reset. A separate rollback-only test applied two refreshes over a sold-out owner-edited row with an upload path, an archived product and existing orders, live reservations, payments and sales. The database snapshots matched across both refreshes.

ESLint, TypeScript, production build, all 15 unit tests, PostgreSQL integration and restart, and all six Chromium workflow tests passed. The workflow database was separate from the 30-listing demo. Browser checks decoded all 60 catalog views, switched all 30 galleries, verified available purchase controls, category filters, reset and search, and measured no horizontal overflow at 360, 390, 768 and 1440 px. The populated desktop and mobile views are linked in the [storefront review](docs/storefront-review/README.md#expanded-30-listing-catalog).

Rendered Hallmark across home, shop, detail, bag and checkout. It produced 25 screenshots and reported zero failures, two image-density findings, six warnings and two existing exceptions. The image density reflects the expanded merchandise and the requested photo-led design. The frontend source and styles were preserved. [Image credits and sourcing limits](docs/ASSET_CREDITS.md#catalog-expansion-to-30-demo-garments)

## Strict single-piece inventory, 2026-12-07

Each listing now represents one garment. A new listing starts with stock 1, stock stays at zero or one, and every order line has quantity 1. The owner form no longer has a quantity input or identical-piece checkbox, and inventory adjustments cannot raise stock above one. The bag adds each listing once, has no quantity selector, and loads older saved bags as one piece per listing. Migration `004.sql` adds a `NOT VALID` single-piece check on new order lines and an insert trigger on new listings. Existing stock above one and recorded order quantities are unchanged. The API only lets legacy stock decrease, and cancelling a legacy order restores its full recorded quantity once. See [SRS traceability](docs/SRS_COMPLIANCE.md#single-piece-inventory-policy).

All checks ran on Windows 11 with Node.js v24.19.0 against a disposable loopback PostgreSQL 18.4 cluster. The cluster had a `nook` database built with `npm run db:migrate`, `npm run db:seed`, `node tests/seed-catalog.mjs` and `npm run db:examples`. A separate `nook_legacy` database held only `001.sql` and three legacy listings. The normal demo database and its uploads were not used.

| Check | Outcome |
| --- | --- |
| ESLint, TypeScript and Vite production build | PASS |
| Vitest | PASS, 23 tests. New cases cover initial stock, quantity-one lines and the adjustment cap. |
| PostgreSQL API integration | PASS, 2 tests. The new test rejects stock 0, 2 and 1000 on creation, a direct database insert with stock 2, an adjustment above one and quantity-two quotes and orders. It also races two overlapping two-item carts, checks concurrent cancellation and exactly-once restoration, keeps a completed sale sold out, refreshes the demo catalog twice without changes, and serves uploaded photos. |
| API restart | PASS |
| Legacy `001.sql` upgrade | PASS. A two-unit legacy line on a five-unit listing survived the upgrade unchanged. A new quantity-two line was rejected. One of two concurrent cancellations restored stock to five, and an increase above the legacy stock was rejected. |
| Playwright Chromium | PASS, 7 tests, using the installed Chromium 1243 build through `CHROMIUM_PATH`. The new test covers repeat adds to the bag, the absent quantity controls, migration of a saved three-unit bag, the add form and the inventory error. Overflow checks passed at 360, 390, 768 and 1440 px. |
| Hallmark `sloplint` static tier | 0 FAIL, 6 WARN, 1 rejected waiver and 13 notes on the detail and bag routes. All findings are on unchanged lines. The render tier did not run because `puppeteer-core` is not installed. |
| Windows PowerShell scripts | NOT RUN. No script changed. |

The first integration run failed because the new test's direct-insert query omitted the category parameter. The query was fixed and the rerun passed. The first Playwright run could not launch the browser version pinned by Playwright. The rerun used the installed Chromium build.

The requested requirement IDs FR-ORD-5 and FR-ORD-9 do not appear in the repository or its reference archives, so traceability continues by diagram element.

## Academic testing audit, 2026-12-14

At `ee62d5e`, lint, typecheck and build passed. A fresh Debian 13 run passed 23/23 unit, 2/2 API, 7/7 Chromium, 1/1 restart and 1/1 migration cases. PostgreSQL 19.0 ran in a disposable cluster with separate current and legacy databases and isolated uploads. See [results and limitations](docs/testing/TEST_RESULTS.md), [case mapping](docs/testing/TEST_CASES.md), [Windows commands](docs/testing/LOCAL_TESTING.md) and [presentation](docs/testing/PRESENTATION_SUMMARY.md). The Windows commands were reviewed only.

## Live testing scripts

[Windows commands](docs/testing/LOCAL_TESTING.md) now use a private source copy, PostgreSQL fixtures, uploads and timestamped evidence. The restart harness uses 127.0.0.1 for requests and server binding. Assertions are unchanged.

Verified on Debian 13 with PowerShell 7.4.19, Node 24.22.3 and PostgreSQL 19. All 34 cases passed. Repeated integration and migration passed. Headed Chromium on a virtual display and headless Chromium each passed 7/7 and saved 57 screenshots. Verified busy-port refusal, caller environment restoration, cross-shell shutdown and retained evidence. Lint, typecheck and build passed. Windows PowerShell 5.1 execution remains unverified.

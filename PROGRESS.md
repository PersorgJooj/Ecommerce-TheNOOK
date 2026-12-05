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

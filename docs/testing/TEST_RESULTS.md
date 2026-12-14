# NOOK testing and evaluation

**14 December 2026 · revision `ee62d5e` · 34 of 34 cases passed.** The strongest evidence comes from two buyers competing for one garment and a forced failure during sale confirmation. Both checks protected the stock record.

## Method and environment

I compared the [active contract](../../LOCAL_DEMO_CONTRACT.md) and [SRS diagram mapping](../SRS_COMPLIANCE.md) with the [package scripts](../../package.json), test assertions, [setup guide](../../LOCAL_SETUP.md) and [recorded results](../../PROGRESS.md). The [case register](TEST_CASES.md) links the rules to the checks.

The fresh run used Debian 13, Node 24.22.3, npm 11.19.1, PostgreSQL 19.0, Vitest 5.1.2 and Playwright 1.65.2 with system Chromium 156.0.8078.79 via `CHROMIUM_PATH`. The first install could not write to the default npm cache. Installation succeeded with a temporary cache before testing.

- Installed locked dependencies and built the app. Ran unit checks against domain functions and validation schemas.
- Started a disposable loopback PostgreSQL cluster on port 55494. Migrated and seeded `nook`, then loaded `tests/seed-catalog.mjs` and example orders. The catalog script supplies fixtures and counts as zero tests. In `nook_legacy`, loaded only 001, its migration record, two roles and three synthetic listings.
- Used a separate upload directory outside the checkout. Ran Node tests against PostgreSQL and the built API on port 33150. The restart case launched its own API on 33151. Playwright used one worker. The API and temporary cluster were stopped after testing.

## Fresh results

| Suite | Command | Passed / run | Failed | Rate |
|---|---|---:|---:|---:|
| Unit | `npm test` | 23/23 | 0 | 100% |
| API integration | `npm run test:integration` | 2/2 | 0 | 100% |
| Chromium | `npm run test:e2e` | 7/7 | 0 | 100% |
| API restart | `npm run test:restart` | 1/1 | 0 | 100% |
| Migration | `node --test tests/migration.test.mjs` | 1/1 | 0 | 100% |
| **Total** | | **34/34** | **0** | **100%** |

Pass rate = passed cases ÷ executed cases × 100. No cases were skipped. Each parameterized unit input counts once. Assertions, screenshots and viewport sizes do not add cases. ESLint, TypeScript and the Vite build also passed and are excluded from the denominator.

## Historical evidence

[PROGRESS.md](../../PROGRESS.md#strict-single-piece-inventory-2026-12-07) records a separate 7 December run on Windows 11, Node 24.19.0 and PostgreSQL 18.4. Final results were 23 unit, two API, seven Chromium, one restart and one migration pass (34/34, 100%). The first integration attempt omitted a category parameter in the fixture. The first browser launch failed with the pinned browser. Reruns passed after the query fix and selection of installed Chromium build 1243. Earlier SRS onboarding counts of 15 unit and six browser cases predate the single-piece changes. Historical counts are excluded from the fresh total.

## Evaluation

- **Stock and payment (I01–02).** One competing order succeeded and the other returned HTTP 409. When the test forced the sale write to fail, the order stayed pending with one physical garment reserved and zero available. Retrying confirmation created one simulated sale. Cancellation restored each eligible garment once.
- **Customer and owner workflow (B01–07).** The receipt appeared after owner confirmation. Pickup removed the code. Four widths across 14 routes passed the horizontal overflow check. Playwright produced 56 layout captures and one pending-order capture.
- **Persistence (R01, M01).** Both sessions and the saved report survived API restart. Running migrations twice preserved the old two-unit line. Concurrent cancellation restored stock from three to five exactly once.

## Limits and conclusion

These results support the local academic pickup demo. Payment remains simulated and unpaid. A 100% pass rate measures the executed cases only. The suite does not directly compare carts of 30 and 31 distinct listings. It forces expiry by changing the timestamp and simulates selected browser errors. It does not measure sustained load, real-device accessibility, other browser engines or stakeholder satisfaction. The [Windows procedure](LOCAL_TESTING.md) was reviewed on Linux and remains unverified on Windows.

No critical functional gap emerged from this audit. Keep the existing suites. If the cart limit becomes a focus, review the 30/31 boundary first.

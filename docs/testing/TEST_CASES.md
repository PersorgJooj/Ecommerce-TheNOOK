# NOOK automated test cases

Results from 14 December 2026 at `ee62d5e`. Each row is one runner case, in source order. Each Vitest data input gets its own ID. The two API cases each contain several checks. A pass means all assertions in that case succeeded. See [results](TEST_RESULTS.md) and [setup](LOCAL_TESTING.md).

## Requirement map

IDs below label tests for this audit. Requirement names follow the [SRS diagram mapping](../SRS_COMPLIANCE.md#implemented-traceability) and [active demo contract](../../LOCAL_DEMO_CONTRACT.md).

| Requirement or diagram element | Business rule | Cases |
|---|---|---|
| Use case and customer purchase sequence | Browse publicly, filter by availability, sign in for checkout and validate pickup details | U02–05, U17–23, I01, B03–05 |
| Collaboration 1–2 and user class | Keep customer and owner actions separate, preserve valid sessions | I01, B01, B04, R01 |
| Collaboration 3–4 and [inventory policy](../SRS_COMPLIANCE.md#single-piece-inventory-policy) | Require both photos, one garment per new listing and one unit per line | U06–14, I01–02, B01, B06–07 |
| Collaboration 6.1–6.8 and StockCheck | Recalculate prices in centavos, reject stale quotes and prevent double reservation | U01–05, I01–02, B01, B03 |
| Revised business process and collaboration 6.9–6.14 | Acknowledge simulated QR, confirm once before receipt, release holds or complete pickup once | I01–02, B01, B05–06 |
| Collaboration 5 and report classes | Record simulated sales and reversals, retain report snapshots | I01–02, B01, B06, R01 |
| ERD and [migration rules](../SRS_COMPLIANCE.md#order-and-migration-rules) | Preserve order history and legacy quantities without invented transactions | M01, R01 |
| Local contract and release checks | Respect local origins, fit small screens and retain state across restart | U15–16, B02, R01 |

## Unit — [domain.test.mjs](../../tests/domain.test.mjs)

Requires installed dependencies only. The product fixture is published with stock one unless changed. The draft fixture has all required listing fields.

| ID | Type | Feature | Preconditions | Steps and inputs | Expected result | Actual result | Status |
|---|---|---|---|---|---|---|---|
| U01 | Unit | Quote | Two products | Quote 12345 + 2345, reverse order, change first price to 12300 | Same quote on reorder only | Total 14690, only price change altered quote | Pass |
| U02 | Unit | Availability | ID 1 missing | Quote one unit | Reject missing item | Unavailable/stock error | Pass |
| U03 | Unit | Availability | Stock 0 | Quote one unit | Reject sold-out item | Unavailable/stock error | Pass |
| U04 | Unit | Availability | Archived | Quote one unit | Reject inactive item | Unavailable/stock error | Pass |
| U05 | Unit | Checkout | Valid contact and key | Omit consent by setting false, then repeat ID 1 with consent | Reject both | Both invalid | Pass |
| U06 | Unit | Initial stock | Draft | Leave stock undefined | Accept | Accepted | Pass |
| U07 | Unit | Initial stock | Draft | Set 1 | Accept | Accepted | Pass |
| U08 | Unit | Initial stock | Draft | Set string "1" | Accept | Accepted | Pass |
| U09 | Unit | Initial stock | Draft, identical=yes | Set 0 | Reject with stock feedback | One-garment error | Pass |
| U10 | Unit | Initial stock | Draft, identical=yes | Set 2 | Reject with stock feedback | One-garment error | Pass |
| U11 | Unit | Initial stock | Draft, identical=yes | Set string "2" | Reject with stock feedback | One-garment error | Pass |
| U12 | Unit | Initial stock | Draft, identical=yes | Set 1000 | Reject with stock feedback | One-garment error | Pass |
| U13 | Unit | Line quantity | IDs 1 and 2 | Parse one each, then ID 1 with 2 or 0 | Only distinct single units valid | Accepted pair, rejected 2 and 0 | Pass |
| U14 | Unit | Adjustment input | Schema only | Parse +1, −3, +2 | Allow first two only | +2 rejected, others valid | Pass |
| U15 | Unit | Local origin | Port 3110 | Compare matching loopback host, mismatched host, 5173, foreign and absent origins | Default localhost:3110, accept matching loopback only | Default and all host decisions matched | Pass |
| U16 | Unit | Development origin | HTTP | Set localhost:5173, compare 3100, request secure cookies on HTTP | Honor 5173 and require HTTPS for secure cookies | 3100 refused, HTTPS error raised | Pass |
| U17 | Unit | Pickup phone | Demo Buyer | Parse `09171234567` | Normalize to +639171234567 | +639171234567 | Pass |
| U18 | Unit | Pickup phone | Demo Buyer | Parse `+639171234567` | Normalize to +639171234567 | +639171234567 | Pass |
| U19 | Unit | Pickup phone | Demo Buyer | Parse `+63 917 123 4567` | Normalize to +639171234567 | +639171234567 | Pass |
| U20 | Unit | Pickup phone | Demo Buyer | Parse `12345` | Reject with field feedback | Philippine mobile number error | Pass |
| U21 | Unit | Pickup phone | Demo Buyer | Parse `+12025550123` | Reject with field feedback | Philippine mobile number error | Pass |
| U22 | Unit | Pickup phone | Demo Buyer | Parse `0917` | Reject with field feedback | Philippine mobile number error | Pass |
| U23 | Unit | Pickup phone | Demo Buyer | Parse `0987654321a` | Reject with field feedback | Philippine mobile number error | Pass |

U14 checks the input format. The API separately checks whether an adjustment is possible with the stock on hand.

## Integration — [integration.test.mjs](../../tests/integration.test.mjs)

Both require a running API, a fresh migrated database, seeded owner, isolated uploads and admin access for database checks.

| ID | Type | Feature | Preconditions | Steps and inputs | Expected result | Actual result | Status |
|---|---|---|---|---|---|---|---|
| I01 | Integration | Order lifecycle | Two buyers and owner | Register, edit account, test role limits and photo pairs. Try stale and competing orders, retry, acknowledge, force sale failure, then approve twice. Cancel, reject or expire holds. Race pickup against cancellation and reopen a report. | Only valid actions succeed. Reserve once, roll back failed confirmation, release unused holds, prevent code reuse and preserve saved totals. | Invalid photos rejected. One buyer won. Failed sale left 1 physical, 1 reserved, 0 available. Concurrent approvals and handover/cancel each returned 200 and 409. Saved report stayed unchanged after reversal. | Pass |
| I02 | Integration | Single-piece stock | Seed catalog and three test garments A–C | Try initial 0/2/1000, database insert of 2, excess adjustment and quantity 2. Race AB against BC, approve winner, cancel twice, complete C and refresh twice. | Enforce stock cap, accept one whole cart, restore once, retain completed sale and files | Invalid writes blocked. One cart succeeded, one conflicted. All three returned to 1 after cancellation. C stayed at 0 after completion. Catalog unchanged and photos served. | Pass |

## Browser — [journey.spec.ts](../../tests/journey.spec.ts)

Use Chromium, the built app, isolated uploads, both seeded roles, workflow catalog and example orders.

| ID | Type | Feature | Preconditions | Steps and inputs | Expected result | Actual result | Status |
|---|---|---|---|---|---|---|---|
| B01 | Browser | Sale to pickup | Separate owner, buyer and visitor | Publish two photos, search, register, reserve, acknowledge QR, confirm, prepare, verify code, complete, reopen report and archive | Block reserved item, delay receipt until confirmation, remove code after handover | Visitor blocked, unpaid receipt appeared after confirmation, code disappeared, report reopened and listing archived | Pass |
| B02 | Browser | Responsive layout | Guest, customer, owner and receipt | Open 14 routes at 360, 390, 768 and 1440 px | Content fits and sampled photos load | All 56 width checks and sampled images passed | Pass |
| B03 | Browser | Catalog | Sold-out Cherry Ringer Tee | Filter Graphic Tees by sold, set ₱250 maximum, reset and buy Concrete Graphic Tee | Block sold item, apply price filter, resume via login | Add disabled, Stone visible, Concrete returned on reset and led to login | Pass |
| B04 | Browser | Sign-in recovery | Guest starts Buy now | Try wrong password, abort login request, sign in correctly, reload and sign out | Show useful errors and preserve checkout until logout | Credential and health messages shown, checkout survived reload, account required login after logout | Pass |
| B05 | Browser | Pickup contact | Customer at checkout | Submit invalid fields, correct phone to 09171234567, review and edit, simulate HTTP 400 | Block progression on errors, retain details and focus phone | Sent +639171234567, notes retained and phone focused | Pass |
| B06 | Browser | Owner validation | Owner signed in | Submit blank listing and adjustment, code 0000 and start 10 Dec and end 1 Dec 2026 | Flag invalid fields inline | Photo, integer, code and date feedback shown with field focus | Pass |
| B07 | Browser | One-piece bag | In-stock garment | Add twice, reload saved quantity 3, inspect bag and owner controls, attempt extra stock | One line, no quantity choice or excess stock | Saved quantity became 1, duplicate blocked, controls absent and stock stayed 1 | Pass |

## Persistence and upgrade

| ID | Type | Feature | Preconditions | Steps and inputs | Expected result | Actual result | Status |
|---|---|---|---|---|---|---|---|
| [R01](../../tests/restart.test.mjs) | Restart | Persistence | Both accounts, ready order, free second port | Log in, capture catalog and orders, save report, restart API and reread using original sessions | Roles and saved data survive | Both sessions valid, orders, receipt with simulated confirmation, catalog and report matched | Pass |
| [M01](../../tests/migration.test.mjs) | Migration | Legacy history | Separate 001-only database, both roles and three published listings | Create old orders including 2 of 5 units, migrate twice, try new quantity 2, approve one order and race cancellations on another | Preserve rows, no fabricated history, restore legacy quantity once | Snapshots matched, no backfill, new 2 rejected, one sale recorded, stock returned to 5 once, increase refused and decrease to 4 allowed | Pass |

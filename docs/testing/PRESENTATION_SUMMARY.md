# Testing NOOK in five minutes

## 0:00–0:40 · What could go wrong?

NOOK is a local thrift shop demo. Each new listing represents one garment. Imagine two customers both pressing Reserve on the same shirt. The system must choose one buyer, keep the other informed and avoid selling the shirt twice. That risk guided the evaluation.

## 0:40–1:30 · How we tested

We matched the automated tests to the purchase sequence, inventory rules and reporting requirements. Vitest checked individual rules such as prices in centavos and valid phone numbers. Node tests sent requests to the API and checked PostgreSQL records. Playwright followed buyers and owners through Chromium. Two further tests restarted the API and upgraded an older database.

We used fictional records, disposable databases and a separate upload folder so the demo stayed intact.

## 1:30–2:10 · What passed?

Show the [results table](TEST_RESULTS.md#fresh-results). On 14 December 2026, all **34 cases passed** on Linux. That includes 23 unit cases, two API cases, seven browser journeys, one restart and one migration. Each API case checks several related actions. The earlier Windows run also passed after two setup and fixture issues were resolved. We counted only the fresh run in our result.

## 2:10–3:25 · Follow one garment

Use [I01 and I02](TEST_CASES.md#integration--integrationtestmjs). When two buyers competed, one reservation succeeded. The other received a conflict. At this point the shop still had one physical garment, but none available to another buyer.

The customer acknowledged a simulated QR step. The test then deliberately blocked the final sale record. The system rolled back the incomplete confirmation. The garment stayed reserved and the order stayed pending. When two confirmation requests arrived together, only one succeeded.

The browser journey showed why that matters to the customer. A printable receipt appeared only after owner confirmation. Physical handover came later, and the pickup code disappeared after completion. No real money changed hands.

## 3:25–4:15 · Could we trust the records?

The saved sales report, catalog, orders and signed-in sessions survived an API restart. The upgrade test started with an older garment listing holding five units. An old order had already taken two. After two migrations the database still showed three. Two cancellation attempts returned stock to five exactly once.

The browser also checked 14 pages at four widths from 360 to 1440 pixels. None overflowed horizontally.

## 4:15–5:00 · What can we conclude?

The evidence supports demonstrating one-piece stock, simulated confirmation, pickup and reporting locally. All executed tests passed, but that percentage cannot tell us whether every requirement has been tested. For example, the suite does not compare a 30-item cart with a 31-item cart. We also have no usability ratings or load-test results.

Our recommendation is to keep the existing tests and repeat them in isolation before the demonstration. The main takeaway is that NOOK protected the same garment through competing orders, failed confirmation and cancellation.

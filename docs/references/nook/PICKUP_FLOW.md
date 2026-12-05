# NOOK — Click and collect / pickup contract

## Day 1–3 scope
Single physical store, customer shops online and collects in person. No delivery, shipping charge, courier or customer address. Store address/hours are owner-confirmed configuration or clearly labeled placeholders. Customer contact name and phone required; optional notes. Use PHP centavos; subtotal = total. Payment is a non-scannable placeholder; no money collected. Owner explicitly approves DEMO fulfillment; actual payment_status remains unpaid. The order receipt is not proof of payment or an official tax receipt.

## Workflow and state gates
| State | Trigger | Customer display |
|---|---|---|
| pending | Atomic demo checkout; stock deducted once | Demo/unpaid, order confirmation |
| preparing | Owner clicks Approve demo order | Preparing |
| ready_for_pickup | Owner marks prepared order ready; issue code atomically | Ready, pickup code and receipt |
| completed | Owner confirms handover via valid code | Collected, date/time, code inactive |
| cancelled | Owner cancels pending/preparing/ready order | Cancelled, no active code |

Cancellation restores stock once and revokes any code. Completion does not deduct stock again. No backwards transitions, code reuse or direct completed status. The future live flow requires independently verified payment before preparation, code issuance and release; never reuse demo orders as live orders.

## Digital receipt
Show own order reference, creation time, contact name (minimal personal data), item names/variants/quantities, unit/line totals, total in PHP, free store pickup, store location/hours, order status and prominent DEMO / UNPAID label. Provide copy pickup code and Print / Save PDF using browser print. Before ready show waiting message instead of active code. After completion show collected time; after cancellation show cancelled. No actual payment receipt or fake barcode in demo. Order reference and pickup code are different.

## Code and owner verification
Use cryptographic database randomness, e.g. 16 uppercase hex characters from 8 random bytes (64 bits) grouped as NK-XXXX-XXXX-XXXX-XXXX. Enforce uniqueness and bounded collision retry. Keep separate protected pickup_codes table (see DATABASE_SECURITY); restrict own customer read to eligible ready state only, no client writes or owner bulk code listing. Do not put codes in URLs, logs, public data or browser persistence. Owner-only lookup by normalized exact code returns only necessary matching order details if eligible. Display items, contact name, reference and demo/payment status; owner explicitly confirms physical handover. Redemption RPC takes reviewed order ID and code, locks order then code, checks owner role, matching IDs, ready state, unconsumed/unrevoked code and appropriate mode/payment gate, atomically marks code used and order completed and writes actor/time/history. Lookup does not consume the code. Cancel and redeem use the same lock order. Reject stale, wrong, cancelled, used or cross-order attempts without disclosing unrelated records. Provide clear errors, safe retry after network failure, no arbitrary status writes. Implement trusted rate limiting or restrict demo access and mark live release blocked until verified.

## Tests and scheduling
Day 1: schema, constraints, grants and pickup contact model. Day 2: checkout, order confirmation, receipt layout. Day 3: demo approval, code generation, owner lookup and redemption, printable receipt and tests. Test own/customer/anon RLS and direct RPC, wrong/cancelled/used/not-ready codes, no code before ready, concurrent redemption (one success), cancel versus redemption (one legal outcome), duplicate checkout, no double stock change, receipt print/mobile, and payment still unpaid after demo handover. Prioritize these P0 features above dashboard extras.

## Future payment
Replace payment placeholder only in separately approved live mode with owner-approved merchant QR and manual verification against merchant records. A payment QR is not a pickup code. Live receipt may show verified payment after verification; pickup code appears only when paid and ready. No automated QR scanning or pickup barcode required for the three-day MVP.

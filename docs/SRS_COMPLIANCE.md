# NOOK SRS compliance

Baseline: `e10a477af4cce3b55c54a168541d0e358d6b070e`. The onboarding run verified lint, typecheck, build, 15 unit tests, PostgreSQL integration, API restart and six Chromium tests.

| Submitted diagram | Baseline assessment |
| --- | --- |
| Context | Customer and owner exchanges exist. Reports summarize demo orders and inventory. |
| Use case | Partial. Checkout deducts stock immediately and owner approval records fulfillment only. |
| Business process | Partial. The original and revised BPMD expect reservation, owner confirmation, inventory finalization and sale recording. The revised BPMD adds the QR step. |
| Customer purchase sequence | Partial. Availability is checked, but a receipt appears before owner approval and there is no separate reservation to finalize. |
| Collaboration | Partial. Separate payment, reservation, sale and report-record interactions are missing. |
| ERD | Partial. Shared users, catalog and orders exist. Stock is stored on products and payment is a fixed unpaid field on orders. |
| Class | Partial. Inventory finalization, payment confirmation and sales recording are not distinct service responsibilities. |

References: [submitted diagrams](references/nook/nooksrs.zip) and [approved revised BPMD](references/nook/images/BPMD-approved.png).

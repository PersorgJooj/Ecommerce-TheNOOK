# Project specification

## Scope
NOOK is a single-store clothing click-and-collect e-commerce demo (pickup only). Visitors browse before signing in; customers authenticate before checkout. Owner and admin are the same person/role. Public landing is the actual storefront (a proposed high-fidelity change from an empty login landing). Do not add staff or vendor accounts.

## Pages and functions
| Route | Access | Function |
|---|---|---|
| / | Public | Hero, categories, products, search entry |
| /products | Public | Search, filters, sorting, product cards |
| /products/:slug | Public | Gallery, description, size/color, stock, add to cart, buy now |
| /login, /register | Public | Email/password; customer registration only |
| /cart | Public | Local cart, quantity, remove, totals estimate, checkout |
| /checkout | Customer | Pickup contact form, store information, authoritative price summary, demo payment placeholder |
| /orders/:id | Customer | Own order confirmation, printable digital receipt and pickup code when ready |
| /orders | Customer | Own order history |
| /account | Customer | Own profile, logout |
| /owner | Owner | Dashboard: orders, low stock, product count, demo order value |
| /owner/products | Owner | Product/category/variant CRUD and images |
| /owner/inventory | Owner | Stock and low stock management |
| /owner/orders | Owner | Order queue, details, controlled status transitions and pickup verification |
| /owner/customers | Owner | Minimal list of registered customer profiles, read-only |

Owner login can use the same auth screen and role-based redirect. A route guard is UX only; the database enforces permissions. Owner role manually provisioned via privileged setup. Invalid/expired sessions and unauthorized routes must be handled.

## Purchase workflow
Browse/search > product detail > choose variant > check stock > add to cart or buy now > review cart > sign in if needed > checkout > verify pickup contact fields and review totals > acknowledge demo payment > place demo order > atomic database stock deduction and order record > confirmation/history > owner approves simulated payment and prepares order > owner marks ready > customer presents pickup receipt/code in store > owner verifies code and confirms handover. If stock/price changed, stop and show actionable message; customer reviews again. No real money moves.

## Owner workflow
Login > choose dashboard section > manage categories/products/variants/images and stock, view orders or customers > update eligible order state > logout. Active products and stock changes reflect on the customer side after refetch. Archived products disappear from catalog but existing orders remain readable.

## Order/payment rules
- Order lifecycle: pending -> preparing (explicit owner demo approval) -> ready_for_pickup -> completed (only via code redemption). Pending/preparing/ready_for_pickup -> cancelled; cancel once, invalidate any code and restore stock in the same transaction. Completed orders cannot be cancelled. No arbitrary status changes.
- Payment method `demo_placeholder`, payment status `unpaid`; both stay unchanged throughout demo fulfillment. UI explicitly labels all fulfillment and order-value figures as demo. Never show real paid sales/revenue. Owner demo approval is a fulfillment transition, not actual payment verification. No payment proof submission, payment QR scanning, payment reference capture or automatic verification yet.
- Pickup at the physical store only, no shipping, delivery address, courier, or pickup fee. Total equals merchandise subtotal. Require pickup customer name and contact number; optional pickup notes. Show owner-confirmed store address/hours or clearly labeled placeholders. Use synthetic test contacts.
- Stock is tracked per size/color variant. Quantity positive, max 20 per line, max 30 distinct variants/order for MVP. Checkout validates live quantities and prices. No oversell or negative stock. A repeated submission with the same idempotency key returns the same order for that customer and same request; changed payload with same key rejects.
- Catalog seed: 12–20 fictional products across Tops, Bottoms, Outerwear, Accessories; sizes and colors that make sense; at least one out-of-stock variant. Use own/licensed images or locally generated neutral placeholders. No fabricated ratings, discount claims or reviews.

## Priorities and exclusions
P0: auth + roles, catalog, variants, inventory, cart, atomic checkout, order history, owner product/order management, digital pickup receipt, one-time pickup code and redemption, deployment and security checks. P1: polished banners, dashboard summaries, customer list, category management UI, additional refinements. If time is tight, retain basic usable P1 screens where possible and report missing items. Out of scope: real payments, refunds, delivery and courier APIs, reviews, wishlist, chat, multi-vendor, recommendations, coupons, live inventory subscriptions, external analytics. SEO beyond basic metadata is deferred (SPA tradeoff).

## Pickup receipt
A confirmation is available immediately and labeled DEMO / UNPAID. At ready_for_pickup show a securely generated one-time pickup code on the customer-only receipt (copy and print/save PDF using browser print). Show order reference, date, items/variants, quantities, prices, total, store pickup details and order/payment status. No claim of actual payment or official tax receipt. Owner enters code, reviews eligible order and explicitly confirms handover. Completed or cancelled codes cannot be reused. See PICKUP_FLOW.md for contract.

# NOOK — Company Codex Project Transfer

**Handoff date:** December 3, 2026 (Asia/Manila)  
**Purpose:** Transfer project knowledge from personal ChatGPT to the company Codex workspace.  
**Status:** Planning/specification handoff, not evidence of completed implementation.

## 1. Read this first
NOOK is a single-vendor clothing store web application. The current goal is a polished, responsive, deployable MVP within three development days. Customers browse products, choose sizes/colors, order online, and collect paid orders at the physical store. There is no delivery. In the MVP, payment is explicitly simulated; no money is collected. An owner payment QR can be integrated later. The customer must have a digital receipt and a one-time pickup code; the owner verifies the code and confirms handover.

This file transfers project information only, not account memory, repository ownership, credentials, subscription entitlements or access permissions. Do not assume access to the personal account or any prior uploads. Keep JH Studios, academic research and other projects out of NOOK.

## 2. Decision history and authority
### Confirmed by the project requester
- Build NOOK within three days if feasible; high-fidelity, fully furnished shopping experience inspired by Shopee/Lazada.
- Checkout payment placeholder initially; later show the owner's payment QR.
- Customer pays then picks up the items physically. No shipping workflow.
- Provide a pickup code or receipt; the proposed implementation includes both.
- Two principal actors from earlier NOOK diagrams: Customer and Owner/Admin (same actor); no sales staff.
- Earlier diagram requirements: check stock before checkout; insufficient stock leads to notice and return to browsing or exit; owner inventory changes reflect on customer side; owner chooses a dashboard function; no settings in earlier context/BPMD scope.
- Earlier prototype design preference: solid black header, no gradient, category navigation, clothing placeholders during low-fidelity work; customer sees products and owner sees dashboard; logout available after login.

### Recommended design decisions (not independently confirmed by requester)
- React/TypeScript/Vite, Tailwind, shadcn/ui, React Router, Zustand, Supabase Auth/PostgreSQL/Storage, Zod, Cloudflare hosting, GitHub, Vitest and Playwright.
- Public storefront before authentication, authenticated checkout, free pickup, manual owner verification, printable receipt, separate secure pickup token.
- Demo fulfillment approval is not real payment approval; payment remains unpaid throughout the demo, including completed pickups.
- Sample categories, products, layout, code format, limits and database contracts below are proposed implementation defaults.
- Earlier prototype used HTML/CSS, Node.js and PostgreSQL and had an initial login/low-fidelity sprint. The latest three-day architecture replaces a separate Express backend with Supabase as a proposal, not a claim that previous code was migrated. Inspect actual repository before modifying anything.

### Source priority
1. Latest explicit requester instructions: pickup only, receipt/code, payment placeholder, future owner QR.
2. Latest pickup development kit (embedded below).
3. Actual repository and current source diagrams, to be inspected for conflicts. Do not silently discard working functionality or rewrite academic diagrams; report discrepancies and reconcile with the team.
4. Older prototype and delivery-based proposals are historical only. Remove delivery address, shipping fee and courier functionality from current scope.

Earlier project artifacts included context diagram, BPMD/BPMN, use case, sequence, activity, collaboration, class diagram, ERD and architecture. Their actual files are not embedded in this transfer and have not been revalidated. Obtain current copies from the company/team if needed. The earlier low-fidelity prototype was discussed, but its current code and implementation status are unverified.

## 3. Company account migration checklist
- Place this file in the NOOK repository root as `NOOK_PROJECT_TRANSFER.md`; optionally extract the separate pickup kit into the repository, preserving existing files and reviewing differences first.
- Use a company-authorized Git repository and company-owned Supabase/Cloudflare projects. Verify repository permissions, project ownership, deployment permissions and billing before use. If migrating an existing repo, preserve history and use authorized organization transfer or a company-approved clone/mirror process.
- Do not copy personal API keys, tokens, passwords, session cookies, `.env` files or customer data into this handoff. Configure new company-managed credentials through environment variables or secret stores; rotate any exposed credentials. Frontend gets only public project URL/publishable key; no service-role secret.
- Inspect `git status`, existing branches, dependencies, migrations, environment example and current build before starting. Do not overwrite unrelated or uncommitted work. Do not push, publish, transfer ownership or deploy to production without authorization.
- Confirm real store address, operating hours, branding assets, product data, owner account, company repo and hosting ownership. Use synthetic records until authorized. Actual free-tier quotas and commercial usage terms should be checked against current official documentation before deployment.
- No live payment QR, merchant credentials, customer records, repository URL or deployment URL is supplied here. Do not invent them. Real payment integration requires separate approval and merchant-side verification.

## 4. First prompt for the company Codex account
```text
Read NOOK_PROJECT_TRANSFER.md and inspect the existing repository. Treat the latest pickup-only requirements as authoritative. If the separate development kit is present, read AGENTS.md, docs/PROJECT_SPEC.md, docs/TECH_STACK.md, PROGRESS.md and sprints/DAY_1.md. If not, use the embedded copies in this transfer file and create the relevant project instruction files without overwriting existing work. Report discrepancies with existing code or diagrams, identify the first incomplete checkpoint, and implement that checkpoint only. Run actual checks, update PROGRESS.md with evidence and blockers, and stop. Preserve working code. No delivery, real payments, secrets in frontend, or unauthorized external actions.
```

Continuation prompt: `Read AGENTS.md and PROGRESS.md. Continue the next incomplete checkpoint from the active sprint. Consult only the relevant specification sections, run actual checks, update progress, and stop.`

## 5. Embedded development kit
The following sections reproduce all 13 Markdown files from the latest pickup kit, so this handoff can be used without the ZIP. Headings inside each section belong to the original file. The project status entries describe the planning kit, not verified repository status. Reconcile with actual code on arrival.


---

## Embedded file: `AGENTS.md`

# NOOK agent instructions

## Mission
Deliver a polished single-vendor clothing e-commerce demo in three days. Shopee/Lazada are usability references, not branding assets. Follow the original NOOK identity. Two roles only: customer and owner/admin (same actor). Public visitors can browse; no staff role.

## Workflow and token budget
- Inspect existing files, package scripts, git status and schema before editing; reuse functioning code. Never overwrite unrelated work.
- Read PROJECT_SPEC, TECH_STACK, PROGRESS and the active sprint. Read UI_UX for interface work and DATABASE_SECURITY for any data/auth change. Do not load all sprints or unrelated projects each turn.
- Work one checkpoint at a time. Prefer small patches and reusable components; avoid repeating full files in chat. Keep explanations short. Do not add dependencies without a clear need. Commit in small coherent units if git is available and authorized; never push without authorization.
- After each checkpoint run actual checks; update PROGRESS with files, checks, results, assumptions, and next checkpoint. Distinguish not run, failed and passed. Never fabricate test output or deploy status.
- If credentials or external access are missing, implement code and migration locally, document exact manual setup, and mark live verification blocked. Do not bypass auth/RLS or secretly substitute mock data for real integration.

## Engineering rules
- React/TypeScript/Vite, Tailwind, shadcn/ui, React Router, Zustand, Supabase JS, PostgreSQL, Zod; no separate Express server unless explicitly approved.
- Use feature modules, shared UI, typed interfaces and one Supabase client. Use real database for catalog, stock and orders. Only demo images, seeded records and payment are placeholders. Cart local storage is convenience, never authority.
- Use integer centavos for money, format PHP via Intl.NumberFormat. Database recalculates all prices; no client-trusted totals or user IDs. No floating-point financial calculations.
- Customer cannot choose owner role. Protect role at database level, not just routes. RLS and explicit privileges on all exposed tables. No service role key in frontend. Use controlled transactional functions for checkout and order transitions. See DATABASE_SECURITY.
- Use accessible forms, responsive navigation, clear loading/error/empty/success states, no dead buttons. Do not use unlicensed product photos, copied logos or fake reviews.
- Preserve inventory and historical order snapshots. No destructive migrations against live data. Keep demo and future live payment separate. Pickup only; no shipping/address collection. No real payment QR, payment-proof upload or paid status in this release. Implement demo approval, printable order receipt, one-time pickup code and protected owner redemption per PICKUP_FLOW.md.
- Use stable package versions compatible with the installed Node LTS; commit lockfile. Do not blindly upgrade dependencies.

## Definition of done
Relevant lint/typecheck/build/tests pass or are explicitly marked blocked; active acceptance criteria demonstrated; no secrets, privilege escalation, overselling, duplicate order creation, duplicate pickup redemption or false payment claims. Update progress before stopping. Do not mark full release ready if security or end-to-end checks fail.

---

## Embedded file: `README.md`

# NOOK — Three-day development kit

Goal: build a polished, responsive, single-owner clothing storefront with a working catalog, inventory, cart, demo checkout, digital pickup receipt, one-time pickup code and owner dashboard. Payment is deliberately simulated; real QR payments are a later feature. This kit contains instructions for an AI coding agent, not an implemented application.

## Start here
1. Copy this folder's contents into the root of the NOOK repository. If code already exists, inspect it first and preserve working features. Do not mix with other projects.
2. Read `AGENTS.md`, `docs/PROJECT_SPEC.md`, `docs/TECH_STACK.md` and the current sprint only. Open `docs/UI_UX.md` and `docs/DATABASE_SECURITY.md` when working on those areas.
3. Run Day 1, Day 2, then Day 3 prompts in order. Begin each in a fresh agent session if needed. Use `PROGRESS.md` as the handoff. Each sprint can be subdivided into its listed checkpoints; do not ask the agent to rewrite the entire project.
4. Set up a dedicated Supabase demo project and a Git repository. Never paste secrets into a prompt or commit them. Run the full acceptance checklist before sharing a link.

| File | Purpose |
|---|---|
| AGENTS.md | Persistent coding-agent rules |
| docs/PROJECT_SPEC.md | Scope, roles, routes and business rules |
| docs/TECH_STACK.md | Stack, setup and deployment |
| docs/UI_UX.md | Visual design and page specifications |
| docs/DATABASE_SECURITY.md | Schema, policies, safe checkout and testing |
| sprints/DAY_1.md | Foundation, authentication and storefront |
| sprints/DAY_2.md | Shopping, checkout and owner management |
| sprints/DAY_3.md | Orders, quality checks and deployment |
| docs/ACCEPTANCE.md | Release gate and demo walkthrough |
| docs/PICKUP_FLOW.md | Pickup lifecycle, receipt and secure redemption |
| docs/FUTURE_QR_PAYMENT.md | Future QR payment implementation plan |
| PROGRESS.md | Compact, editable agent handoff |

## Copy this prompt to your coding agent
> Read AGENTS.md, docs/PROJECT_SPEC.md, docs/TECH_STACK.md, PROGRESS.md and sprints/DAY_1.md. Inspect the repository first. Implement the first incomplete checkpoint only, using relevant design/security documents. Run relevant checks, update PROGRESS.md with evidence and stop at the checkpoint. Do not implement later sprints or real payment. Report actual results and blockers.

Repeat with the next incomplete checkpoint and sprint file. For the final checkpoint use `docs/ACCEPTANCE.md` as well.

## Three-day target
- Day 1: working auth, database migration and responsive catalog; verify deployed preview early.
- Day 2: real database-backed products, inventory, cart, atomic demo order creation and owner product management.
- Day 3: order lifecycle, pickup receipt and code verification, summaries, security regression, accessibility, responsive UI and final deployment.

Assumptions: one owner/admin, PHP currency, one store, free in-store pickup only, no delivery, no real payments, no production customer data. Three days is a target, not a guarantee. If behind schedule prioritize the working purchase flow and secure permissions over decorative features. Live commerce is outside this release.

---

## Embedded file: `PROGRESS.md`

# Progress / agent handoff

Initial state: planning kit only. No code, migrations, tests or deployment have been executed by the author of this kit. Replace entries as actual work occurs.

| Sprint | Checkpoint | Status |
|---|---|---|
| Day 1 | A setup/deploy preview | Not started |
| Day 1 | B schema/auth | Not started |
| Day 1 | C storefront | Not started |
| Day 1 | D verify | Not started |
| Day 2 | A cart/checkout UI | Not started |
| Day 2 | B atomic order | Not started |
| Day 2 | C owner products/stock | Not started |
| Day 2 | D verify | Not started |
| Day 3 | A owner order/account | Not started |
| Day 3 | B polish | Not started |
| Day 3 | C quality gate | Not started |
| Day 3 | D deploy/handoff | Not started |

## Current checkpoint
Day 1 A — inspect repository, scaffold if needed, configure build.

## Latest changes
Planning revised: pickup-only checkout, digital order receipt, one-time pickup code and owner handover verification. No application implementation yet.

## Checks (actual results only)
| Command/scenario | Status | Evidence or blocker |
|---|---|---|
| lint/typecheck/build/tests | Not run | No implementation yet |
| database/RLS and checkout | Not run | No implementation yet |
| deployed demo smoke | Not run | No deployment yet |

## Setup and decisions
Stack selected in TECH_STACK; one owner/customer, free in-store pickup only, non-scannable payment placeholder, no actual funds. Confirm actual branding/store address and hours and source diagrams with team if different. No production customer data. Deployment URL: not created. Supabase project: not configured in this kit.

## Next prompt
Read AGENTS.md, docs/PROJECT_SPEC.md, docs/TECH_STACK.md, PROGRESS.md and sprints/DAY_1.md. Implement Day 1 checkpoint A only. Run checks, update this file, report blockers and stop.

Keep handoff concise: latest checkpoint, changed file paths, test evidence, pending issues, next checkpoint. No passwords or secrets.

---

## Embedded file: `docs/PROJECT_SPEC.md`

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

---

## Embedded file: `docs/TECH_STACK.md`

# Tech stack and setup

## Stack
React + TypeScript + Vite, Tailwind CSS + shadcn/ui, Lucide React, React Router, Zustand (cart), Zod, Supabase JS (Auth, REST/RPC, Storage), PostgreSQL, Cloudflare Workers Static Assets, Git/GitHub, Vitest and Playwright. Use current stable compatible releases and lock exact resolved versions. No additional Node/Express backend needed for this demo; transactional logic is implemented in SQL functions and permissions.

## Setup (new repo only)
Use an active Node LTS compatible with the current Vite version. Check node -v and npm -v. Scaffold in an empty repository only:
```sh
npm create vite@latest . -- --template react-ts
npm install
npm install @supabase/supabase-js react-router-dom zustand zod lucide-react
npm install tailwindcss @tailwindcss/vite
npm install -D vitest @playwright/test wrangler
```
Configure Tailwind using its Vite plugin and CSS import for current version; set path aliases in TS and Vite before using current shadcn CLI instructions. Add only needed shadcn components. Install Playwright browser(s) as needed. Adapt scripts for `dev`, `lint`, `typecheck`, `test`, `test:e2e`, `build`, `preview`, `deploy`; run `npm ci` in CI. Add `.env.example`, ignore `.env*` except example, and ignore test outputs/build artifacts.

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```
Only browser-safe publishable/anon credentials may use VITE_ prefix. Do not use a secret or service_role key there. Add fail-fast config validation with a safe error message. Supabase project setup: apply versioned SQL migrations; enable email/password; configure exact Site URL and auth redirect URLs for localhost and final preview; configure email confirmation and reset flows as supported. Supabase default email service has restrictions: use approved test accounts/addresses or configure custom SMTP for real signup email delivery, and explicitly test it. Never silently disable verification for public production signup.

## Folder structure
```text
src/
  app/             # router and providers
  components/      # shared UI
  features/        # auth, catalog, cart, checkout, orders, owner
  lib/             # Supabase client, validation, money helpers
  types/           # generated database types and domain types
  styles/
public/            # permitted local assets
supabase/
  migrations/      # ordered versioned SQL
  seed.sql         # fictional products only
  tests/           # authorization, transaction checks
tests/            # end-to-end tests (root)
```
Use `supabase gen types typescript` for the configured project/local instance when CLI access is available. Never claim generated types if handwritten.

## Deployment
Cloudflare Workers static assets: build Vite to `dist`; create `wrangler.jsonc` with a unique Worker name, tested compatibility date, and `assets: { "directory": "./dist", "not_found_handling": "single-page-application" }`. No Worker entrypoint is required for a static-only SPA. Set build-time public Supabase variables in your build environment. `npm run build` then `npx wrangler deploy` (requires authorized Cloudflare account). If using Git integration, use npm ci/build and equivalent deploy command; do not commit secrets. Use generated workers.dev HTTPS URL; custom domain optional. Verify direct URL reload on nested routes, auth redirect and sign-out, then repeat smoke test on actual deployed URL. Use strict security headers suitable for static assets (test CSP against exact Supabase origins, images, fonts; deny framing, nosniff, appropriate referrer policy). No credentials in deployment logs.

Free-tier assumptions verified Dec 3, 2026: Supabase Free includes 500 MB DB, 1 GB file storage and 50k MAU, with inactivity pausing after one week; quotas and terms can change. Cloudflare static hosting avoids a separate API host. Vercel Hobby is noncommercial; do not use it for real commercial operation. No custom domain, paid SMTP or production SLA included. Use synthetic data; export database/schema separately because free-tier managed backup coverage is limited.

## Official references
- https://vite.dev/guide/static-deploy.html
- https://tailwindcss.com/docs/installation/using-vite
- https://ui.shadcn.com/docs/installation/vite
- https://supabase.com/pricing
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/database/functions
- https://supabase.com/docs/guides/api/securing-your-api
- https://developers.cloudflare.com/workers/static-assets/
- https://developers.cloudflare.com/workers/vite-plugin/tutorial/
- https://vercel.com/docs/plans/hobby

---

## Embedded file: `docs/UI_UX.md`

# UI/UX specification

## Direction
High-fidelity shopping experience inspired by marketplace navigation and product grids, with NOOK's original black/white fashion identity. No Shopee/Lazada logos, exact visual replicas, fake flash sales or fake reviews. Proposed palette: near-black #171717, white #FFFFFF, canvas #F6F6F6, border #E5E5E5, text #202020, muted #626262. Use dark charcoal primary buttons; green for confirmed success, red for errors, amber for low stock with text. No gradients in header. Use system/locally available sans serif, consistent 4/8px spacing, modest 8px radii, restrained shadows.

## Storefront
- Desktop max content width ~1280px, header with NOOK logo, prominent search, account/login and cart count. After login replace login/register with account and logout; owner sees dashboard link. Category navigation below header. Mobile header wraps search below logo/actions; avoid overflow.
- Home: fashion hero with real navigation CTA, category tiles, new arrivals and product grid (4–5 desktop, 2 mobile). Product cards: consistent 4:5 images, name, PHP price, stock or availability, meaningful links. No dead banner buttons. Footer: store identity, working links to actual pages, clear demo notice.
- Catalog: search query in URL, category and size/color filters as available, sort by newest/price, reset filters, pagination or load more; searchable empty state. Skeletons while loading. Keep actual filters based on live data.
- Details: large image, thumbnail selection if multiple, name/price/description, size/color selection, inventory and quantity controls, add to cart/buy now; disabled if unavailable. Related products optional. Use variant ID as selected item; no confusing size/color combinations.
- Cart: image, variant, quantity, remove, estimated totals; accessible +/- buttons; checkout CTA. Empty-cart browse link. Live stock refreshed on return and before checkout. Never persist pickup contact information or pickup codes in local storage.
- Checkout: desktop two columns (pickup + items, summary on right); mobile stacked. Name, phone, optional pickup notes; store address/hours, pickup-only notice, no shipping fees or address input. Order summary with centavo-formatted totals; a neutral QR-shaped placeholder that is not scannable; message 'Demo only — no real payment collected'; acknowledgement; button 'Place demo order'. Clear retry/price-change/stock error state. Do not show a success screen until DB returns order ID.
- Account: profile, order history, detail and status timeline; demo/unpaid badges with textual labels. Add printable digital order receipt with item details, total, order reference, pickup location and one-time code only when ready; copy code and print/save PDF actions. After completion show collected and hide active code. Logout. Empty and loading states.

## Owner dashboard
Separate sidebar shell; mobile collapsible. Overview tiles: active products, low stock, pending orders, total demo order value (not revenue). Recent orders table. Products table with search, image thumbnail, active state, stock by variant, add/edit/archive. Use category management within products screen. Inventory view: variant SKU/size/color, quantity and low stock; validate nonnegative integer adjustments. Orders: list/filter, details, pickup contact, items, permitted status transitions, Verify Pickup (manual code entry, order preview, explicit handover confirmation) and cancellation confirmation. Customers: minimal read-only profile list. Destructive actions confirm, toasts announce success/error. Prefer working tables over decorative graphs.

## Quality gate
Test at 360, 390, 768 and 1440 CSS pixels. No horizontal scrolling except intentional data-table containers. Text contrast aim WCAG AA (4.5:1 normal text), visible focus, keyboard navigation, semantic headings, labelled fields and meaningful alt text. Error messages linked to fields, live status announcements, no color-only communication, minimum comfortable touch targets ~44px. Add 404 route and route loading/error handling. Product images compressed; use explicit dimensions and lazy loading below fold. Use own or licensed assets; neutral placeholder images are allowed but do not misrepresent real products.

## Receipt presentation
Use a simple NOOK-branded receipt layout suitable for mobile and browser printing. Clearly distinguish demo/unpaid order receipt from future verified payment receipt. Never add decorative scannable-looking codes; manual text code is sufficient. Hide navigation in print, retain demo label and necessary pickup details. Use accessible copy and print controls.

---

## Embedded file: `docs/DATABASE_SECURITY.md`

# Database and security contract

## Data model (implement via versioned SQL)
Use UUID PKs unless noted, UTC timestamptz, foreign keys and indexes. Store monetary amounts as integer centavos (bigint with safe bounded domain; API conversions checked). Use strict CHECK constraints and sensible length limits.

| Table | Key fields / constraints |
|---|---|
| profiles | id FK auth.users PK, display_name, phone nullable, created_at; no editable role field |
| user_roles | user_id FK auth.users PK, role customer/owner; default customer via trusted signup trigger; no client write |
| categories | id, name unique, slug unique, active |
| products | id, category_id, name, slug unique, description, active, created_at, updated_at |
| product_images | id, product_id, storage_path, alt_text, sort_order |
| product_variants | id, product_id, sku unique, size, color, price_centavos >=0, stock >=0, active; unique product/size/color |
| store_settings | singleton id, store_display_name, pickup_address, pickup_hours (owner-confirmed or labeled placeholder); no real QR field exposed yet |
| orders | id, customer_id, idempotency_key, request_hash, order_status, payment_method fixed demo_placeholder, payment_status fixed unpaid, subtotal/total centavos (equal), pickup contact and store information snapshots, created_at; unique customer/idempotency_key |
| order_items | id, order_id, variant_id, product_name/sku/size/color snapshots, unit_price_centavos, quantity >0, line_total_centavos |
| order_status_history | id, order_id, from_status nullable, to_status, changed_by, created_at |

Archive products and variants instead of deleting order references. Prevent hard deletion of ordered variants, products and customers if it would break history (define later retention/anonymization procedure). Index order customer/date, status/date, variants product, image product and item order. Normalize live catalog; snapshots deliberately preserve historical order prices/labels. Use unique and check constraints to enforce invariants. Trigger creates profile + customer role atomically on signup; user metadata is not a role source. Bootstrap owner using approved admin/SQL operation for one known account, never via signup/UI. No public default owner password.

## RLS / grants
Enable RLS on every exposed table and explicitly grant only required operations. Default deny. Roles cannot be edited by clients, including their own profile changes. Use non-recursive private owner-check helper based on auth.uid(), not editable JWT metadata. Pin function search_path, qualify table names. Grant only necessary execution; keep internal helpers out of exposed schemas where possible. Verify both anon and authenticated database access, not only route guards.

| Data | Public/anon | Customer | Owner |
|---|---|---|---|
| Active categories/products/variants/images | Read only, filter inactive parents | Same | Read/manage |
| Profiles | None | Own read, own allowed fields update | Read minimum necessary |
| User roles | None | Own read only | Own read only; no client writes |
| Settings | None | Read non-sensitive store pickup details | Read; change deferred unless approved |
| Orders/items/history | None | Own read only | Read all demo orders |
| Checkout/status writes | None | Checkout RPC only | Status and pickup RPCs only |

Catalog policy must exclude variants/images of inactive products or categories for shoppers. Owner policies allow management only with verified role. Use column-level privileges or validated RPC for sensitive updates as needed. No direct client writes to orders, order_items or status history. Stock changes from checkout/cancel and owner adjustments must lock/update same variant rows; owner adjustment is an owner-only RPC with validated delta or expected previous version to avoid stale overwrite. Do not grant direct client UPDATE of stock even to owner. Product/variant metadata edits limited to non-stock fields. Verify no broad grants enable direct mutations. Storage: public read bucket for catalog images only; owner-only upload/update/delete with bucket/path policies, content type/size limits (e.g. JPEG/PNG/WebP <= 2 MB); no personal data or SVG uploads. Future payment proofs belong in private bucket, not this one.

## Atomic checkout RPC
Expose `place_demo_order(items, pickup_contact, expected_totals, idempotency_key)` to authenticated users only; use SECURITY DEFINER only where necessary with empty search_path, qualified references and explicit role/identity checks. Revoke execute from PUBLIC/anon, explicitly grant authenticated for this RPC; test rejected owner/customer paths. Never accept customer_id, payment state, or authoritative unit price from client. Pseudocode:
1. Verify authenticated customer role, bounded payload, allowed pickup contact fields, positive integer quantities, max 30 distinct variants and max 20 per variant. Reject duplicate variant IDs or aggregate then validate. Validate phone/text lengths. Compute canonical request hash from normalized payload including expected totals; reject same key with different hash.
2. Serialize same-customer/key requests (e.g. transaction advisory lock using stable hash, plus unique constraint). If existing order matches request hash, return its ID immediately; do not deduct again. Generate order ID on database side.
3. Lock variant rows in deterministic ID order using SELECT FOR UPDATE; also lock/check parent product/category/settings as appropriate so active state and current prices cannot change during validation (consistent lock strategy for owner edits). Validate availability and stock. Recompute all prices from DB (no shipping or pickup fee), compare to expected quote; reject changed totals with actionable error and require customer review. Never use client price for persistence.
4. Insert order with demo/unpaid values, snapshots and calculated totals. Deduct stock via guarded UPDATE and check affected row counts. Insert initial status history. All within one transaction; any exception rolls everything back. Return order ID and authoritative totals only. Do not return other customers' data.
5. UI disables submit while in flight, preserves same random idempotency key across uncertain retries (persist only key/cart fingerprint, not contact details); new deliberate attempt after confirmed rejection or changed request uses new key. Clear cart only after confirmed success, then navigate to own order details.

## Owner transition RPC
`transition_demo_order(order_id, target_status)` validates owner role, locks order row, validates legal transition and uses same deterministic variant locks for cancellation; restores quantities exactly once if cancellation permitted. Reject invalid/repeated cancellation (or return already-cancelled without restoring again). Write history in transaction. Payment remains unpaid. Explicit demo approval moves pending to preparing; preparing to ready_for_pickup generates a code in the same transaction; cancellation invalidates it. Completion is forbidden through this generic RPC and allowed only through pickup redemption. See PICKUP_FLOW.md. Do not expose arbitrary setters. Secure and grant only as checkout above with role-specific checks. Owner inventory adjustment RPC likewise validates authorization, SKU/variant, quantity and stale version; check stock cannot go negative.

## Threat tests / operations
- Anonymous cannot read profiles/orders or execute checkout; customer A cannot read B's orders/items/history or change B/profile role; owner access only after manual provisioning. Try direct REST/RPC as well as UI. Customer cannot mutate products/stock or status; owner cannot set payment paid; pickup authorization and replay resistance are tested; client-supplied prices/customer IDs rejected/ignored by design.
- Two independent customers buying last stock concurrently: one succeeds, other fails with no partial writes. Duplicate checkout with same key creates one order and one decrement. Changed payload with same key rejects. Cancellation restores once; invalid transition fails. Test rollback for invalid second item. Test archived product/variant and price changes.
- Test storage uploads as customer and owner, size/type constraints, direct URL refresh, reset/verification flows if supported. Avoid raw DB error leaks, PII in console/logs and persistent browser storage. Validate inputs client + database. Use HTTPS and secure headers; no secrets in repo/build. Apply auth rate limits and avoid public live use until security review, abuse controls, backup/restore, privacy notice and operational monitoring are ready.
- Use test project/local Supabase and fictional data only. Export schema and test data backups safely; never commit auth or PII dumps. If hosted verification is blocked, mark it unverified; never claim release-ready.

## Pickup security additions
Add pickup_codes (order_id PK/FK, code unique, issued_at, used_at nullable, invalidated_at nullable) with secure database-generated random code (at least 60 bits entropy), bounded retry on collision, RLS and explicit grants. Only owning customer may read their eligible active code; no anon reads, owner bulk reads or client writes. Owner-only lookup and redeem RPCs normalize and validate code, enforce ready status and unused/unrevoked code, and expose minimum necessary order data. Bind redemption to reviewed order ID and code; lock order then code in consistent order with cancellation, recheck eligibility, set used_at and completed/history atomically. Rate-limit lookup/redemption at trusted boundary; never log codes. If throttling is not verified, keep demo restricted and disclose blocker before live use. See PICKUP_FLOW.md for required negative and concurrency tests.

---

## Embedded file: `docs/PICKUP_FLOW.md`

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

---

## Embedded file: `docs/FUTURE_QR_PAYMENT.md`

# Future sprint — owner QR payments (do not implement in the three-day demo)

## Proposed flow
Use a merchant-approved static QR image (e.g. supported GCash/Maya/QR Ph merchant account) after the owner confirms provider terms and operating rules. It is not a payment gateway and scanning alone cannot verify receipt or exact amount. A static QR may require customers to enter the amount themselves. Do not collect PINs, OTPs or wallet credentials.

1. Owner uploads QR image using a restricted owner-only operation; configure merchant display name and active status. Verify QR destination before activation and restrict replacement to owner. Audit QR changes. Display only active merchant payment details to eligible checkout users.
2. Customer reviews authoritative order total and creates pending-payment order (separate from demo flow). Present actual merchant QR and amount; customer pays through own wallet. Provide optional controlled proof/reference submission if approved. Store receipts privately with scoped permissions, size/type limits and retention/deletion rules; do not expose them in public product bucket.
3. Payment remains awaiting review until owner independently verifies receipt, amount, account and reference against merchant transaction records; screenshot/reference alone is not proof. Reject mismatches and duplicate references. Audit reviewer, time and reason. Only verified payments can move to paid and enter preparation; only paid, ready-for-pickup live orders can receive a pickup code or be handed over. Never allow client to mark itself paid.
4. Define inventory reservation duration, expiry/cancellation, reconciliation, duplicate/late/partial/overpayments, refund handling and pickup fulfillment rules before launch. Add transactional reservation release and concurrency tests. Do not recycle or relabel historical demo orders as live orders.

## Suggested schema migration
Add protected payment_settings (merchant display, QR object path, active/version, audit timestamps); payment_attempts (order, method, amount, reference, private proof path, state, submitted_at, reviewed_by/at, reason); unique constraints for confirmed provider/reference as appropriate; payment_history. Extend order payment status via additive migration to support awaiting_payment, submitted, verified/paid, rejected, expired/refunded only as needed. Retain demo_placeholder/unpaid records intact and segregate demo vs live mode. Restrict status changes to verified backend operations. Keep pickup code issuance and redemption gated on verified payment for live orders; historical demo codes cannot redeem live orders. Generate a verified digital receipt including payment reference (masked if appropriate), order total and pickup code when ready. Automatic provider confirmation requires official API integration and authenticated webhooks, not the QR image alone.

## Acceptance before live use
Merchant authorization, owner verified destination, sandbox/test transfer if permitted, explicit amount, manual verification and duplicate handling, cancellation/stock expiry tests, protected receipts, privacy notice/retention, abuse controls, HTTPS, operational backups, monitoring and recovery. Review hosting plan terms and capacity. Real payment must be separately approved and enabled only after testing and operational review.

Live pickup: awaiting_payment -> awaiting_verification -> verified payment / preparing -> ready_for_pickup -> completed via one-time code. Handle rejected/expired payment and cancellation/refunds via separately approved rules; never hand over an unpaid live order. The payment QR is for sending money, not for pickup verification.

---

## Embedded file: `sprints/DAY_1.md`

# Sprint 1 — Day 1: foundation and storefront

Read AGENTS, PROJECT_SPEC, TECH_STACK, PROGRESS, UI_UX and DATABASE_SECURITY for the active checkpoint. Target: 8 working hours (adjust for team size). Complete one checkpoint per agent turn. Keep Day 2/3 work out of scope except shared scaffolding.

## A. Setup and early deployment (1.5 h)
- Inspect repo and existing diagrams if available. Scaffold only if empty. Initialize stack, shared layouts, routing, Supabase client, env example and scripts. Set up Git and a deployable static build. Add placeholders for not-yet-built routes with explicit development labels (remove by Day 3).
- Verify lint/typecheck/build; create early preview if authorized, otherwise document missing account access. Direct nested route refresh should work.

## B. Schema/auth (2.5 h)
- Create versioned migrations for full core schema including pickup codes and pickup-only order snapshots and default-deny grants/RLS; seed fictional catalog. Add signup trigger, provision demo owner via documented admin process; no embedded passwords. Implement login, register, logout, session loading and route guards; role read only from protected table. Configure auth URLs and email flow. Test unauthorized access via API; checkout RPC can wait until Day 2.
- Confirm seeded catalog is readable anonymously; inactive products and private data are hidden. Verify customer signup cannot grant owner role. If no Supabase access, implement migrations and show exact steps but mark integration unverified.

## C. Storefront (3 h)
- Build high-fidelity header/search, category navigation, hero, product grid, footer, catalog filters/sort and product details using database queries. Use actual variant availability and locally permitted imagery. Responsive 2-column mobile, 4–5 desktop. Add loading, empty and error states.
- Add cart entry points and basic shared cart state (full cart tomorrow). Update nav after login/logout. Ensure actual links, no broken placeholders on completed screens.

## D. Checkpoint and handoff (1 h)
- Verify home/catalog/detail, auth and role redirect, mobile widths, direct refresh, lint/typecheck/build and relevant tests. Log actual outcomes in PROGRESS and commit if appropriate. Stop.

## Exit gate
A user can browse seeded clothing, search/filter, see variant availability, log in/out, and reach correct role shell. Auth, catalog and role policies verified or clearly blocked; no service secret in frontend. Document what remains. Do not claim payment or checkout complete.

---

## Embedded file: `sprints/DAY_2.md`

# Sprint 2 — Day 2: purchase flow and owner management

Read AGENTS, PROJECT_SPEC, TECH_STACK, PROGRESS and relevant UI_UX/DATABASE_SECURITY sections. Continue from Day 1; fix broken dependencies first. Target: 8–9 working hours, one checkpoint per agent turn.

## A. Cart and checkout UI (2 h)
- Implement cart with variant IDs, quantities, remove, estimated totals, persistence and reconciliation after login. Buy now routes into checkout with selected item; do not silently remove existing cart items. Preserve guest cart on sign in; clear on logout if account-specific context was attached. No stored PII.
- Checkout requires customer auth, live quote and pickup contact form with Zod validation. Render items, totals, free store pickup information, non-scannable QR placeholder and explicit demo acknowledgement. Block out-of-stock selection; disable double submit.

## B. Atomic order placement (2.5 h)
- Implement place_demo_order RPC using DATABASE_SECURITY contract, idempotency, locks, server-owned calculations, snapshots and constrained unpaid payment state. Add explicit execution grants, rollback behavior and error mapping. Integrate UI with actual database. Display confirmation only on persisted ID and implement customer history/detail and printable demo order confirmation (code appears on Day 3 when ready). Test duplicate, concurrent and stale-price requests and rollback.

## C. Owner catalog and stock (2.5 h)
- Implement owner shell/navigation and overview; product/category create/edit/archive, variant size/color/SKU/price, stock adjustment RPC, image upload with validated storage policies. Inventory list and low-stock indicator (proposed threshold <= 5). Refetch data after mutations; public customer catalog reflects actual stock. Confirm destructive actions and error states.
- Basic owner orders list/detail can start here; full transitions tomorrow. Avoid direct stock writes and client-assigned roles.

## D. Checkpoint (1 h)
- Test shopping journey against real demo DB from login to order confirmation. Verify stock decrement and persistent order. Verify owner updates reflect for customers; test customer denial at API level. Run lint/typecheck/build and relevant tests. Update PROGRESS, document failures/blockers, stop.

## Exit gate
A customer places a demo order through a working checkout, DB stock is decremented exactly once, owner can manage inventory/products, and cross-role access is denied. No actual payments. If atomicity or security checks fail, fix before cosmetic work.

---

## Embedded file: `sprints/DAY_3.md`

# Sprint 3 — Day 3: completion, verification and deployment

Read AGENTS, PROJECT_SPEC, PROGRESS, ACCEPTANCE, relevant UI_UX/DATABASE_SECURITY and TECH_STACK. Target: 8–9 hours. Fix any P0 carryover first. Do not add future QR functionality.

## A. Complete owner order workflows and account and pickup redemption (3 h)
- Implement protected transition RPC and cancellation with exactly-once restoration; order history updates and owner order queue/detail/status filters. Demo payment stays unpaid; explicit owner demo approval enables preparing. Implement ready-for-pickup code issuance, customer printable receipt/copy code, owner code lookup and atomic single-use handover per PICKUP_FLOW.md. Dashboard values explicitly distinguish demo order value from revenue. Add minimal read-only owner customer list and customer account/logout. Finish category management if not complete.

## B. Polish and usability (1 h)
- Replace remaining development-only page placeholders (except intentional payment placeholder); use consistent header/sidebar, product imagery, accessible feedback, confirmation dialogs, responsive layout and 404. Review every navigation link. Test mobile and desktop. No fake sales or copied platform logos.

## C. Security and quality gate (2.5 h)
- Execute ACCEPTANCE checks including role escalation, direct API authorization, RLS/storage restrictions, idempotency and concurrency, rollback/cancel, pickup code authorization, replay and concurrent redemption/cancel, price tampering, invalid input and session handling. Check no secrets/PII in bundle/logs and no production customer records. Run lint/typecheck/unit/e2e/build. Do not weaken policies to pass a test. Record pass/fail/not run for each critical scenario.

## D. Deploy and handoff (1.5 h)
- Apply migrations to authorized demo project, seed safely, build and deploy using Cloudflare static assets. Configure Supabase auth URLs and test nested routes, authentication and end-to-end order on deployed site with synthetic data. Record actual URL if verified. Export schema and demo backup, document restore instructions and setup without credentials. Update PROGRESS with completed/incomplete features, tests and outstanding work. Commit if authorized.
- If deployment or security is blocked, provide reproducible local run steps and mark release unverified; do not fabricate a URL or declare success. Provide final release notes and FUTURE_QR_PAYMENT as separate next-phase work.

## Exit gate
P0 acceptance checks pass on deployed demo, no critical security defects, clear payment placeholder, usable mobile/desktop experience, reproducible setup and clean handoff. If any gate fails, mark not release-ready; if P1 features remain, report them explicitly. Demo launch does not equal commercial launch.

---

## Embedded file: `docs/ACCEPTANCE.md`

# Acceptance checklist — demo release gate

Record actual results in PROGRESS: PASS / FAIL / NOT RUN, with command or evidence. A checked box means observed, not planned. P0 failures block release-ready status. P1 failures must be disclosed. Test on synthetic accounts and test database only.

## P0 functional
- [ ] Public home/catalog/details load from DB; filters/search/sort and inactive exclusion work.
- [ ] Correct size/color, stock and price; out-of-stock cannot buy; quantity limits enforced.
- [ ] Registration/login/logout and role redirect work; authenticated account and order details are correct; verification/reset tested if enabled (blocked status disclosed).
- [ ] Add/remove/change quantity, guest cart survives login, checkout protected, live quote and pickup contact validation and no shipping fees work.
- [ ] Successful checkout creates one order with snapshots, authoritative PHP totals, stock deduction and history; payment stays unpaid/demo. Cart clears only after confirmed success.
- [ ] Stock/price changes require review; concurrent last-stock attempt has one winner; bad second line rolls back entire order; duplicate request returns same order; same key/different request rejects.
- [ ] Owner creates/edits/archives product and variants, adjusts stock via protected RPC; public view reflects changes. Existing history intact.
- [ ] Owner can view orders and make legal transitions; invalid transitions denied; cancellation restores inventory exactly once. Customer sees only own order and history.

## P0 security
- [ ] Anon/customer cannot access private data or owner API; customer A cannot view customer B through direct REST or RPC. Owner role cannot be self-assigned through signup/profile metadata or direct writes.
- [ ] No direct unauthorized writes to product, variant stock, orders, items, history or roles; owner cannot set payment paid. RPC execution restrictions and internal helpers checked.
- [ ] Client-supplied price/user/status fields cannot change authoritative values. Negative/oversized quantities, invalid pickup contact values and duplicate variants rejected. Owner stale inventory adjustments handled.
- [ ] Customer cannot upload/delete product images; owner upload type/size/path validated; no service-role key, test passwords, sensitive logs or personal data in repo or built assets.
- [ ] Session expiry/unauthenticated routes handled, HTTPS, security headers and direct nested-route refresh tested. Production enablement explicitly disabled/deferred.

## P0 build and delivery
- [ ] npm ci, lint, typecheck, test, build, relevant Playwright tests actually run and results recorded. Check runtime console for errors.
- [ ] Supabase migrations applied to clean demo DB, seed reproducible, backup/schema export and restore steps documented.
- [ ] Deployed URL tested with owner and customer (separate sessions) through purchase/pickup/cancel. No actual QR/payment collection. Public preview contains synthetic records only.
- [ ] Mobile 360/390px and desktop 768/1440px navigation/checkout usable; keyboard flow, labels, focus, contrast, errors tested; no unintended overflow.

## P1 polish
- [ ] Working category management, customer list, dashboard demo metrics, low-stock badges, accessible empty/loading/error states, consistent original design and usable product imagery. No dead links, fake reviews, fake sales or external brand assets.

## Demo script (5–7 min)
1. Browse as visitor, search a product, choose size/color and add to cart. Show unavailable variant.
2. Log in as test customer; review cart, checkout and visible demo QR placeholder; place demo order. Show confirmation/history.
3. Log in separately as owner. Show reduced stock, manage one product, open order and approve demo preparation, mark ready, verify the pickup code and confirm handover. Try the same code again; separately cancel an eligible order and show stock restoration.
4. Return to customer and show receipt and updated order status. Attempt forbidden route as customer and show denial; do not confuse UI guard with actual security verification.
5. Explain that live merchant QR, verification and live pickup readiness and production readiness are future work.

## P0 pickup acceptance
- [ ] Checkout has no shipping fields or fees; total equals merchandise subtotal; pickup address/hours are confirmed or explicitly placeholders.
- [ ] Receipt is printable/copyable, clearly DEMO / UNPAID; code appears only on ready orders and is visible to owning customer only.
- [ ] Owner approval does not change actual payment status; owner lookup previews correct ready order; explicit redemption completes once with timestamp and audit history.
- [ ] Wrong, revoked, consumed, not-ready or cross-order codes rejected; customer/anon cannot lookup or redeem; direct completion rejected. Concurrent redemption and cancellation serialize; no stock deduction at handover. See PICKUP_FLOW.md.

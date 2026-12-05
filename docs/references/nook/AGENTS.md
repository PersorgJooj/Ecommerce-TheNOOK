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

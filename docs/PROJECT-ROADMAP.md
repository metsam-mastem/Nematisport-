# Nematisport Project Roadmap and Definition of Done

## Product definition

Nematisport is a Persian-first, bilingual commerce and operations platform for sportswear and combat-sports apparel, custom production, textile decoration, and commercial printing. It connects retail, wholesale and made-to-order enquiries with catalogue, quotation, production, quality control, fulfilment and customer follow-up.

The platform must distinguish services performed in-house from outsourced services. No capability, certification, price, stock, lead time or production capacity is publishable without an owner-approved source record.

## Product territories

1. Brand and storefront: Persian RTL / English LTR, responsive PWA, content, SEO and accessibility.
2. Product catalogue: products, variants, sizes, colors, SKUs, materials, media rights and publication state.
3. Commerce: cart, purchase request, quotation, order acceptance, payment, refund and cancellation.
4. Manufacturing: custom specifications, BOM/materials, work orders, capacity, routing and production stages.
5. Printing: DTF, sublimation, screen, digital/offset, banner and prepress service definitions; in-house/outsourced capability must be explicit.
6. Customer operations: enquiries, CRM, communication consent, follow-ups and after-sales.
7. Administration: identity, RBAC, audit trail, approvals and operational dashboards.
8. Platform operations: SQLite, backup, restore, observability, security, CI/CD and Android local runtime.
9. AI Studio: optional local assistant with bounded context; it must never invent live price, inventory or production facts.

## Delivery phases

| Phase | Scope | Exit evidence |
|---|---|---|
| P0 — Foundation | Project charter, architecture boundaries, data ownership, threat model, CI and branch policy | Approved architecture decisions and green baseline CI |
| P1 — Storefront | Responsive Persian/English pages, navigation, product/collection pages, PWA and accessibility | Real-device RTL/LTR journey tests and content review |
| P2 — Catalogue | Admin-managed product/variant records, media provenance, import review, price and stock validation | Approved catalogue dataset; no unverified item is purchasable |
| P3 — Lead & quotation | Enquiries, custom order briefs, quote drafts, customer follow-up and status tracking | End-to-end enquiry-to-approved-quote test |
| P4 — Commerce core | Cart, purchase requests, order acceptance, inventory reservation, expiry/release and cancellation | Transactional state-machine tests; no orphaned reservation |
| P5 — Identity & admin | Secure login, session lifecycle, RBAC, CSRF/origin controls, audit events and recovery | Unauthorized-access tests and role matrix pass |
| P6 — Payments & fulfilment | Gateway sandbox, callback signature verification, idempotent settlement, shipping, refunds and notifications | End-to-end sandbox and failure/replay tests |
| P7 — Manufacturing & print operations | BOM, job cards, work routing, subcontractor status, QC, packaging and delivery | One representative apparel order and one print job traced end-to-end |
| P8 — Operations hardening | Backup/restore drills, integrity checks, observability, dependency governance, load/security testing | Recovery objective met; no open critical/high release blockers |
| P9 — Release & learn | Versioned release, migration/rollback, support process, analytics and feedback loop | Signed release evidence and post-release review |

## Architecture guardrails

- Keep the current local-first SQLite profile single-host. Do not horizontally scale multiple app instances against a shared SQLite file.
- Treat PWA installation as a web app runtime, not as a native APK.
- Keep the AI model optional and local; business-critical operations must work without it.
- Never treat browser localStorage as authoritative business data.
- Use explicit state machines for enquiry, quote, order, reservation, payment, production and fulfilment.
- Every state transition needs authorization, validation, an audit event and an idempotency strategy where retries are possible.
- Keep imported Telegram content as source evidence. Product publication requires manual verification of identity, variant, current price, stock and media rights.
- Keep payment disabled until callback verification and settlement reconciliation are complete.

## Definition of Done — project completion

The project reaches its initial complete/releasable state only when all of the following are true:

1. All critical user journeys work in Persian RTL and English LTR on target mobile devices and desktop.
2. Every published product/service has an owner, current price policy, availability state, variant/specification data and media provenance.
3. Enquiry → quotation → approval → order → payment (or explicitly offline payment) → production/fulfilment → after-sales is traceable.
4. Inventory reservation, expiry, cancellation and release are atomic and tested under retries and concurrent requests.
5. Admin access is authenticated, role-limited, session-protected and audited.
6. Payment callbacks are authenticated, replay-safe and reconciled; otherwise the product is explicitly released as enquiry-only with payment disabled.
7. Backup and restore have been demonstrated from a clean environment with documented recovery steps.
8. CI runs deterministic dependency installation, tests, typecheck, lint, build, dependency/security checks and artifact provenance.
9. No open critical/high defects; medium/low defects have owners, accepted risk and target dates.
10. Privacy, terms, returns, delivery, contact and data-retention policies are approved for the actual operating jurisdiction.
11. Release, rollback, monitoring, support ownership and customer incident handling are documented and rehearsed.

## What is not the finish line

A green build, a populated homepage, a PWA install button, merged PRs or a connected payment SDK do not by themselves mean the project is complete. Completion is an evidenced business workflow, not a code-volume milestone.

## Current baseline and immediate priorities

- Checkout request path exists; payment and stock reservation lifecycle are not complete.
- Admin/order management is not safely available.
- Catalogue records need reconciliation and approval; historical Telegram data is not live inventory.
- Lockfile, backup/restore drills, trusted proxy configuration and release-branch policy remain open.
- First next milestone: secure catalogue/admin foundation and verified product data, followed by the order state machine.

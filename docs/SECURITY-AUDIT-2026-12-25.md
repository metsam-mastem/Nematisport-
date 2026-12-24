# Security and Reliability Audit — 2026-12-25

## Scope and evidence

Reviewed the GitHub default branch main at commit 35fc43b05b2ed75372f142333819aff604fa6330, including checkout routes, SQLite data layer, local AI Studio route, CI and release workflows, package manifest, environment example, README and commerce operations docs. This is a static code/configuration review plus targeted regression tests added in this branch. It is not a penetration test, production deployment review or proof of zero defects.

## Findings

| ID | Severity | Finding | Disposition |
|---|---|---|---|
| SEC-01 | High | Legacy /api/checkout/orders decremented stock and created pending-payment orders, but the public lifecycle for payment, expiry, cancellation and stock release was not complete. | Disabled route with HTTP 410. |
| SEC-02 | High | Checkout JSON bodies were parsed without an application-level size limit. | Added incremental 32 KiB stream reader and tests for oversized and malformed bodies. |
| SEC-03 | High | Admin/order management is not safely available. The uploaded admin package used a client-visible shared code and an optional server-side check. | Admin UI/API intentionally not imported; authenticated RBAC remains a release blocker. |
| SEC-04 | High | Rate limiting trusts forwarded client-IP headers. This is safe only when a trusted reverse proxy overwrites them. | Documented deployment requirement; direct public exposure is not approved. |
| REL-01 | High | No tracked package-lock.json exists in the inspected tree; workflows use npm install. | Reproducible dependency installation remains open; generate and commit a reviewed lockfile before switching CI to npm ci. |
| REL-02 | Medium | Release workflow also runs on feat/local-first-sqlite-android, and that branch had a release job in progress at audit time. | Review branch intent and remove feature-branch release triggers after outstanding work is reconciled. |
| DATA-01 | High | Telegram source data is not equivalent to verified product, price or inventory data. | Keep unverified entries non-purchasable; reconcile Issue #22 before catalogue activation. |
| OPS-01 | High | Backup/restore, integrity checks and recovery drills are not yet demonstrated. | Required before production sign-off. |
| PAY-01 | High | Payment adapters/callbacks are disabled in local-only mode. | Correctly fail closed; gateway activation requires public HTTPS callback, signature verification, idempotent reconciliation and sandbox evidence. |

## Positive controls observed

- Checkout totals and item snapshots are derived from SQLite, not browser-supplied prices.
- SQLite transactions use BEGIN IMMEDIATE for order/request mutations.
- Idempotency keys are unique in the database.
- Cart purchase requests do not reserve or decrement stock.
- External payment routes fail closed in local-only mode.
- Studio model URL is restricted to loopback hosts.
- Studio request text has a size bound and access-code comparison uses timing-safe equality when configured.

## Remaining risk

The Studio route now fails closed in production when STUDIO_ACCESS_CODE is missing, validates a supplied code with timing-safe comparison, applies a 32 KiB streaming request-body limit, checks supplied Origin headers, and uses a persistent SQLite per-instance rate limit that does not trust forwarded IP headers. Development remains open when no code is configured. Production deployments must set a long random STUDIO_ACCESS_CODE. The SQLite database is a single-host persistence model; multi-instance cloud deployment would need a different concurrency and storage design.

## Release gate

Do not declare production-ready until authenticated administration, verified catalogue import, reservation lifecycle, backup/restore drills, deployment-boundary security, payment decision and real-device RTL/LTR acceptance are evidenced.


Origin headers are checked when present; their absence is accepted for non-browser clients and must not be treated as authentication. Production access is enforced by STUDIO_ACCESS_CODE.

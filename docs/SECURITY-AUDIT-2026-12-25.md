# Security and Reliability Audit — Legacy Implementation Snapshot

**Audit date:** 2026-12-25  
**Status:** Historical snapshot; not a security approval for the target online platform.

## Scope and evidence

This audit reviewed the legacy repository implementation at the time, including checkout routes, SQLite data layer, local AI Studio route, CI and release workflows, package manifest, environment example and commerce operations docs. It was a static code/configuration review plus targeted regression tests. It was not a penetration test, production deployment review or proof of zero defects.

## Findings and disposition

| ID | Severity | Legacy finding | Disposition / target requirement |
|---|---|---|---|
| SEC-01 | High | Legacy stock-reserving checkout existed without a complete payment/expiry/cancellation/release lifecycle. | Route disabled with HTTP 410; implement and test the complete online order state machine before activation. |
| SEC-02 | High | Checkout JSON bodies lacked an application-level size limit. | Bounded streaming reader and regression tests added. Retain equivalent limits in hosted APIs. |
| SEC-03 | High | Admin/order management lacked safe authenticated RBAC. | Admin remains a release blocker; implement server-enforced identity, role and resource-level checks. |
| SEC-04 | High | Forwarded client-IP headers require a trusted proxy boundary. | Configure trusted proxy behavior and edge/API rate limits; do not trust arbitrary client headers. |
| REL-01 | High | No tracked package-lock.json was present in the inspected tree. | Commit a reviewed lockfile and use deterministic CI installation. |
| DATA-01 | High | Historical Telegram source data is not verified current product, price or inventory data. | Keep unverified records unpublished until reviewed and approved. |
| PAY-01 | High | Payment callbacks were disabled in the legacy local runtime. | Implement public HTTPS callback verification, replay protection, idempotency and reconciliation before payment activation. |
| CLOUD-01 | Critical | Legacy SQLite/local-model architecture is not a suitable authoritative multi-user online platform. | Migrate persistence to hosted relational storage and remove local-model runtime from product deployment. |
| AND-01 | High | Existing PWA was mistaken for a native Android deliverable. | Build a native Android client and verify it against the shared API. |

## Positive controls observed in the legacy snapshot

- Checkout totals and item snapshots were derived server-side, not trusted from browser totals.
- SQLite transactions and unique idempotency keys protected selected legacy mutations.
- Public cart requests did not reserve or decrement stock.
- The legacy Studio route restricted its model URL to loopback and bounded request size.

These controls do not establish production readiness for the target online architecture.

## Target online release gates

Do not declare production-ready until hosted persistence, authenticated administration, customer isolation, verified catalogue ingestion, order/inventory/payment state machines, trusted proxy/rate-limit configuration, backup/restore drills, monitoring and web + Android E2E acceptance are evidenced.

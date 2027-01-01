# Catalogue Decision Ledger

**Status:** Implemented in PR #158; not merged or production-verified.

## Purpose

Persist the human decisions required before a source-derived catalogue candidate can become publishable. The ledger is separate from the existing read-only source audit and from checkout-request review.

## Decision contract

| Field | Contract |
|---|---|
| candidateId | Stable source/candidate key, 1–160 characters |
| stage | `commercial`, `inventory`, `media_rights`, or `catalog` |
| status | `approved` or `rejected` |
| actorId | Derived server-side from the verified identity session |
| evidenceRef | Required for an approval; reference to evidence, not proof by itself |
| note | Optional, at most 1,000 characters |
| revision | Monotonically increasing per candidate and stage |
| createdAt | Server-generated timestamp |

## API

- `GET /api/admin/catalog/{candidateId}/decisions` — requires `catalog:read:any`.
- `POST /api/admin/catalog/{candidateId}/decisions` — requires `catalog:update:any`, same-origin request and a verified session.

Example request body:

```json
{
  "stage": "commercial",
  "status": "approved",
  "evidenceRef": "supplier-confirmation-2027-01-01",
  "note": "Seller confirmed current price and currency."
}
```

The actor is never accepted from the request body.

## Persistence and integrity

- SQLite and PostgreSQL have matching `catalog_decisions` table fields and revision uniqueness.
- A transaction appends the decision and its `audit_events` entry together.
- SQLite triggers and a PostgreSQL trigger reject UPDATE and DELETE.
- PostgreSQL serializes revisions per candidate/stage with a transaction-scoped advisory lock.
- A later decision does not overwrite the previous decision; it creates a new revision.

## Safety boundary

This ledger does **not** publish products or modify product variants, prices, stock, media files or payment state. An evidence reference is not independently verified by the ledger. A future publication workflow must load the complete candidate, evaluate all four latest decisions, validate fresh seller/inventory/media evidence, and publish atomically with a separate audit event.

## Validation

Automated tests cover SQLite revisioning, evidence requirements, append-only enforcement, audit insertion and PostgreSQL transaction/query orchestration. The pull request must still pass repository CI, migration preflight, schema parity, route integration and deployment preview before merge or production use.

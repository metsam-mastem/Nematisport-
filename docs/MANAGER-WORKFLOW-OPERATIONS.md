# Manager Workflow Operations

**Status:** Merged to `main` via PR #74 (`15b64b7`). Repository implementation is present; production activation remains blocked on the payment, hosting, route-level security-test and operational gates below.

## Purpose

This module lets a manager operate only on records and order lines belonging to the manager's persisted business scopes. It separates request review, inquiry handling and production progress from payment settlement.

## Workflow states

| Domain | Allowed transitions |
|---|---|
| Checkout request line | `pending → accepted` or `pending → rejected` |
| Inquiry | `pending → in_review/rejected → quoted → accepted/rejected → completed` |
| Production line | `pending → queued → in_production → quality_check → ready → dispatched` |

Transitions are one-way and validated by the database layer inside an immediate SQLite transaction. Invalid or repeated transitions are rejected.

## Access and data boundaries

- A manager's actor identity is taken from the server-resolved, persisted identity session.
- Scope IDs are derived from active manager role bindings; the browser cannot submit an actor ID or scope.
- Every mutation verifies that the target row's persisted scope belongs to the actor.
- Same-origin checks are mandatory for manager mutation routes.
- Manager list responses expose only the fields needed by the current workspace.
- Mixed-scope checkout request status is calculated separately for each manager scope. The global aggregate is not returned to a scoped manager.
- Every successful mutation records an audit event with actor, target, transition and scope.
- Notes are trimmed and limited to 1,000 characters.

## Endpoints

| Method | Endpoint | Required capability |
|---|---|---|
| POST | `/api/manager/requests/{requestId}/items/{itemId}/review` | `orders:update:scope` |
| POST | `/api/manager/inquiries/{inquiryId}/status` | `inquiries:update:scope` |
| POST | `/api/manager/orders/{orderId}/items/{itemId}/production` | `production:update:scope` |

All endpoints require an authenticated active session, valid Origin, a valid UUID target, a valid JSON body and scope membership.

## Payment boundary

Production transitions require the parent commerce order to have status `paid`. The current Zarinpal request and callback routes remain disabled/fail-closed. Therefore production cannot be started through this workflow until payment verification, replay protection, idempotency and reconciliation are implemented and tested. A manager must never mark an order paid.

## Operator rules

### Must
- Assign managers only the business scopes they actually operate.
- Review each line independently; mixed-scope carts must not reveal other scopes' progress.
- Use audit events to trace every transition.
- Keep payment settlement separate from production state.
- Test backup/restore and migrations before production rollout.

### Must not
- Trust scope IDs, actor IDs or status values supplied by the browser.
- Skip a state or repeat a completed transition.
- Treat a request acceptance as a payment or stock reservation.
- Start production before server-verified payment.
- Expose customer address/email fields to managers unless a documented operational need requires them.

## Verification

The merged implementation adds database-level tests for:
- scope isolation on request review, inquiry updates and production updates;
- legal and illegal state transitions;
- scope-local status aggregation for mixed-scope requests;
- blocking production until the order is paid;
- schema migration of pre-existing SQLite databases.

Route-level tests for HTTP 401/403 and invalid-Origin behavior remain a follow-up quality task. Production readiness also requires a real identity-provider staging test, trusted ingress/rate-limit design and payment verification evidence.

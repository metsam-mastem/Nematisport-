# End-to-End Testing Strategy

**Status:** Required quality contract; tooling and suites are not yet fully implemented.

## 1. Objective

Prove that real user journeys work across the online backend, website and native Android app. E2E tests are release evidence, not merely UI smoke tests.

## 2. Test layers

| Layer | Scope | Recommended tooling |
|---|---|---|
| Unit | Domain rules, validators, pricing, state transitions | Vitest or Node test runner |
| API integration | Auth, permissions, persistence, idempotency, callbacks | API test client + disposable test database |
| Web E2E | Browser journeys, RTL/LTR, accessibility, responsive layouts | Playwright |
| Android E2E | Native navigation, forms, session, network failures, deep links | Maestro; Android instrumentation tests for critical native behavior |
| Cross-client contract | Same business behavior and API schema from web and Android | OpenAPI schema checks + shared fixtures |
| Release smoke | Production-like deployment and critical customer journeys | Playwright + Maestro against staging |

Tool choices are recommendations until dependency and CI adoption is approved.

## 3. Mandatory critical journeys

1. Public visitor browses categories and product details in Persian and English.
2. Customer registers/signs in, recovers access and signs out.
3. Customer submits apparel customization, wholesale and print-job enquiries.
4. Staff reviews an enquiry, creates/revises a quote and records approval.
5. Customer accepts a quote and creates an order exactly once despite retries.
6. Authorized staff updates order status; unauthorized roles are rejected.
7. Inventory reservation, expiry, cancellation and release remain consistent.
8. Payment initiation, verified callback, replay rejection and reconciliation work in sandbox.
9. Production work order and print job move through permitted operations and QC.
10. Customer views only their own orders, documents and status.
11. Media/artwork upload enforces type, size, ownership and access rules.
12. Web and Android show consistent state after refresh, retry and cross-device use.

## 4. Required negative and resilience cases

- Invalid/expired/revoked session and insufficient role.
- Cross-customer object access (IDOR).
- Duplicate requests and idempotency-key replay.
- Concurrent stock/order mutations.
- Timeout, offline network, retry and partial failure.
- Malformed and oversized payloads.
- Payment callback signature failure, duplicate callback and out-of-order callback.
- Upload spoofing, oversize files and unauthorized download.
- AI provider timeout, invalid output, prompt injection and denied tool call.
- Database unavailable and recovery from backup.

## 5. Test data and safety

- Use isolated ephemeral test environments and synthetic customer/product data.
- Never run destructive E2E tests against production.
- No real payment capture; use provider sandbox or deterministic callback fixtures.
- Reset test data between runs; preserve test artifacts, traces and screenshots on failure.
- Do not store secrets, personal customer data or payment credentials in test artifacts.

## 6. CI and release gates

- Pull request: unit + API integration + web E2E smoke + contract checks.
- Android changes: build, static checks, unit/instrumentation tests and Maestro smoke.
- Pre-release: full critical journey suite against staging, accessibility/RTL/LTR checks, security smoke and migration verification.
- Production: post-deploy health checks and non-destructive smoke only.

A release is blocked by any critical journey failure, authorization leak, data-integrity defect or unverified migration.

## 7. Evidence record

For each E2E run record commit SHA, environment, app/browser version, test suite/version, result, duration, failed step, trace/screenshot reference and issue link. Never report E2E as passed unless the run actually executed.

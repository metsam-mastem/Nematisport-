# Integration & Connectivity Register
**Review date:** 2027-01-01  
**Target branch:** feat/responsive-commerce-experience  
**Status:** Verified inventory + target integration contract

## 1. Purpose

This register prevents existing service connections from being lost while workforce, finance and audit modules are implemented. It distinguishes verified runtime connections from code-level integrations, disabled providers and future adapters. A configuration field, test or dependency is not proof that a live connection is enabled.

## 2. Current connection inventory

| Connection | Direction | Observed state | Evidence / boundary | Next action |
|---|---|---|---|---|
| GitHub repository ↔ Vercel project | Source push / deployment status | Connected; Vercel bot has reported READY preview deployments on PR #153 | PR deployment comment and prior verified Production deployment; deployment readiness is environment-specific | Keep preview deployment checks attached to PR; verify Production separately after approved release |
| OIDC identity provider ↔ Nematisport server | Inbound authentication | Implemented in server code; runtime depends on issuer/client/redirect configuration | openid-client discovery, state, nonce, PKCE, verified external identity mapping; no account linking by email | Keep provider credentials server-side; add per-client OIDC policy and session revocation tests |
| Telegram public channel ↔ media mirror ↔ product catalog | Inbound public media | Implemented with constrained CDN fetch and local asset manifest | @nemati_sport; HTTPS host/path allowlist, redirect validation, byte cap, image signature validation, SHA-256 integrity | Preserve draft/review state; never auto-publish imported price, stock or product claims |
| Zarinpal ↔ checkout/payment API | Outbound payment request + inbound callback | Adapter and unit tests exist; API routes are explicitly disabled and return HTTP 503 in local-only mode | app/api/payments/zarinpal request and callback routes; lib/payments/zarinpal.mjs; callback success is only a candidate until server verification | Enable only with merchant secret, public HTTPS callback, server-side verification, idempotency and reconciliation tests |
| SQLite local persistence | Internal server storage | Active default persistence path | NEMATISPORT_DB_PATH, WAL; single-host boundary | Keep live database unchanged; backup/restore and migration tests before schema rollout |
| PostgreSQL | Server persistence | Runtime/configuration/migrations exist; production route adoption is not proven by migration presence | PostgreSQL runtime and schema parity tests exist | Do not switch production until runtime routes, concurrency, idempotency and restore gates pass |
| Android native client ↔ server API | Bidirectional application API | Approved architecture; not verified as released/connected in this branch | Earlier delivery decision: Kotlin client connects to central server | Implement OIDC Authorization Code + PKCE, scoped API tokens/session lifecycle, TLS, versioned API and offline-safe retry |
| Windows native client ↔ server API | Bidirectional application API | Approved architecture; not verified as released/connected in this branch | Earlier delivery decision: independent Windows client connects to central server | Implement same API/identity contract; Windows credential storage and signed release pipeline |
| Bank data ↔ finance ledger | Inbound statement / reconciliation | Not connected | No live bank connector or reconciliation workflow verified | Start with controlled CSV/OFX import, preserve original bank references, duplicate detection and manual matching; add bank APIs only per institution |
| Email / SMS / WhatsApp notifications | Outbound messages | Not verified as connected | No provider integration established by inspected routes | Define provider adapters and notification outbox; do not claim delivery before provider receipt |
| Accounting / ERP export | Bidirectional data exchange | Not connected | ERPNext/Odoo are research references, not installed runtime dependencies | Use documented export/import contracts; dedicated least-privilege service identities; no broad administrator API keys |

## 3. Target connectivity architecture

All clients (Web/PWA, Android Kotlin and Windows) connect to one versioned HTTPS API. The API validates the OIDC-backed identity and evaluates server-side role, action, resource and scope permissions. Domain services (Commerce, Workforce, Finance) use the configured persistence adapter and write audit events. Outbound provider work is dispatched through a transactional outbox; inbound provider callbacks enter a signature-verified webhook inbox before changing business state. Provider adapters isolate Zarinpal, notifications, bank imports and future ERP exports. GitHub Actions and Vercel remain the build/deployment path, not runtime business-data connectors.

Provider-specific credentials never ship to browsers or native clients. Integration workers use dedicated identities and minimum permissions.

## 4. Integration contract

Each integration must have a registry record with:

- Stable integration_id, provider, adapter version and owning domain.
- Environment state: not_configured, configured, healthy, degraded or disabled.
- Direction and supported events/resources.
- Secret reference (never the secret value), credential rotation timestamp and expiry.
- Health-check method, timeout, retry policy and circuit-breaker state.
- Idempotency strategy and external reference mapping.
- Webhook signature algorithm, timestamp tolerance, replay protection and event ID uniqueness where inbound webhooks exist.
- Data classification, retention, permitted scopes and audit event types.
- Last successful sync, last failure, retry count and operator-visible diagnostic code.

Never expose raw provider credentials, authorization headers, full webhook payloads containing personal data, or connection strings in the manager UI or audit exports.

## 5. Reliability and security requirements

1. Dedicated integration identity: one service identity per provider/connector; never reuse the global administrator account.
2. Least privilege: integration permissions are independent of employee roles and scoped to the minimum resource/action set.
3. Transactional outbox: commit the business change and outbound event atomically; deliver asynchronously with bounded retries.
4. Webhook inbox: verify signatures against the raw request body, validate timestamp/replay window, and enforce unique provider event IDs before applying state changes.
5. Idempotency: retrying a request/event must not create duplicate orders, payments, invoices or ledger postings.
6. Reconciliation: provider status is not the accounting ledger. Match external settlements to internal payment records and bank statement lines before posting.
7. Secret handling: server-side secret manager/environment injection, redaction, rotation and revocation; no credentials in Git, client bundles, logs or exported reports.
8. Failure visibility: expose health, last successful sync, pending retries and actionable error codes; do not silently mark a failed integration healthy.
9. Environment isolation: sandbox and production credentials, callback URLs and event stores remain separate.
10. Human approval: imported catalog data stays draft; sensitive financial posting, refunds, write-offs and period reopening remain approval-gated.

## 6. Finance and employee module connection map

- Employee lifecycle events (invite, activation, suspension, role grant/revoke, session revoke) flow into the access audit stream.
- Finance source documents create journal postings only through validated posting services.
- Payment provider callbacks update payment state only after provider-side verification; posting and invoice allocation remain idempotent.
- Bank statement imports preserve source file hash, account reference, statement period and original transaction identifiers.
- Reconciliation links an existing payment/voucher to a bank line; it must not create a second cash movement merely to force a match.
- Auditor exports are read-only, scoped, logged and generated from a consistent date/period snapshot.
- Native clients do not connect directly to SQLite/PostgreSQL or third-party secrets; all operations pass through the same HTTPS API.

## 7. Open-source references and implementation implications

- ERPNext integration guide: standard REST resources, dedicated integration users, webhooks, external IDs, asynchronous jobs and idempotent retries.
  https://docs.frappe.io/erpnext/integrating-erpnext-with-other-applications
- ERPNext banking guide: separate bank statement transactions from payment/journal vouchers; preserve original identifiers and reconcile before creating missing entries.
  https://docs.frappe.io/erpnext/banking-in-erpnext
- ERPNext payment reconciliation: allocation changes must not create another bank movement.
  https://docs.frappe.io/erpnext/payment-reconciliation
- Odoo External JSON-2 API: dedicated bot users and standard access-right enforcement for integration operations.
  https://www.odoo.com/documentation/20.0/developer/reference/external_api.html
- OWASP Webhook Security Cheat Sheet: authenticate raw request bodies, event IDs and timestamps; validate signatures and plan secret rotation.
  https://cheatsheetseries.owasp.org/cheatsheets/Webhook_Security_Cheat_Sheet.html

These are domain and security references only. No ERPNext/Odoo package, bank connector, email provider or SMS provider is being installed or represented as active by this document.

## 8. Execution order

- [x] Inventory verified connections and disabled/not-configured integrations.
- [x] Record web research and open-source integration patterns.
- [ ] Verify every admin/manager route and map its authorization requirement.
- [ ] Complete employee lifecycle APIs and UI, preserving OIDC identity.
- [ ] Introduce a versioned integration registry and health view.
- [ ] Implement transactional outbox/inbox and webhook idempotency primitives.
- [ ] Enable Zarinpal only after HTTPS callback, merchant configuration and verification tests.
- [ ] Add bank statement import and reconciliation before any live bank API connector.
- [ ] Add notification adapters (email/SMS) with delivery status and retry visibility.
- [ ] Implement Android and Windows clients against the shared API contract.
- [ ] Verify PostgreSQL runtime before multi-instance operation.
- [ ] Run security, integration, recovery and release tests before Production rollout.

## 9. Current safety boundary

This register does not change production configuration, payment activation, credentials, database selection, client releases, or deployment targets. It does not merge PR #153. It is an evidence-based connectivity baseline to guide additive implementation.

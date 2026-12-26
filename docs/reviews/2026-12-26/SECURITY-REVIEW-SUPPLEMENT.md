# OIDC / OWASP review supplement — 2026-12-26

**Source:** `Nematisport-OIDC-OWASP-Security-Review.zip`  
**Assessment type:** static code and documentation review. The source does not establish a live penetration test, production deployment, or live OIDC provider qualification.

## Executive result

The review finds a sound OIDC foundation in code: Authorization Code + PKCE, state and nonce, issuer/redirect validation, opaque revocable sessions, deny-by-default authorization, identity linking by exact issuer + provider subject, and server-side customer ownership / manager scope checks.

The review does **not** consider the platform production-ready for privileged or high-trust operations while the release blockers below remain open.

## OWASP Top 10 (2021) assessment recorded by source

| Area | Source status | Key qualification |
|---|---|---|
| A01 Broken Access Control | PARTIAL | Full protected route-adapter integration coverage remains incomplete |
| A02 Cryptographic Failures | PARTIAL | Session-secret lifecycle / rotation evidence and TLS termination need operational review |
| A03 Injection | PASS (observed) | Parameterized SQLite and bounded input handling observed in reviewed paths |
| A04 Insecure Design | PARTIAL | Single-instance global rate-limit bucket; ingress contract unresolved |
| A05 Security Misconfiguration | PARTIAL | Missing Origin accepted on public intake by design; ingress and production secret policy still operational |
| A06 Vulnerable Components | PARTIAL | Lockfile, npm ci, Dependabot and CodeQL exist; maintenance remains ongoing |
| A07 Authentication Failures | PARTIAL | OIDC foundation present; MFA, recovery and live staging are missing |
| A08 Software / Data Integrity | PARTIAL | Idempotency and CI controls exist; Telegram provenance and release evidence remain |
| A09 Logging / Monitoring | PARTIAL | Audit events exist; retention, export, alerting and independent backup remain |
| A10 SSRF | N/A / LOW | No user-controlled URL fetching observed in reviewed auth/checkout paths |

These statuses are the assessment's findings, not a claim that every control has been independently tested in production.

## Actionable findings

1. **SEC-02 — trusted ingress and distributed rate limiting (High).** Public intake currently uses a coarse single-instance global bucket. Forwarded headers are not trusted, which avoids spoofing but does not provide per-client protection. Select the real ingress, block direct-origin bypass, define the trusted proxy contract, implement edge/shared limits, and test forged headers, concurrency and multi-instance behavior. Tracked by issue #83.
2. **SEC-03 — MFA, step-up, recovery and staging (High).** Add privileged-action step-up, account recovery, full protected API route integration coverage, and real provider staging qualification. Tracked by issue #101.
3. **Live OIDC qualification (High operational).** Provider registration, exact redirect URI, production secret review and end-to-end login/logout are not established by static code review.
4. **CSP (Medium).** No Content-Security-Policy was observed in the reviewed snapshot. Inventory script/style/worker sources before adopting a restrictive policy; the WebGL scene needs compatibility review.
5. **Session secret lifecycle (Low–Medium).** The legacy secret remains referenced for compatibility; verify it is not used for new production sessions and plan retirement/rotation.
6. **Origin handling (Medium).** Mismatched Origin is rejected; missing Origin is accepted on public intake. Preserve the distinction between public intake and privileged mutations.
7. **Operational evidence.** Backup/restore drill, payment lifecycle verification, legal approvals and catalog provenance remain separate gates.

## Positive controls noted

- No account linking by email; external identity is keyed by issuer + provider subject.
- Raw session tokens are not stored; only digests are persisted.
- Role changes and suspension revoke sessions.
- Ordinary role assignment cannot grant admin.
- Customer ownership is derived from the server session.
- Manager data is scope-filtered.
- Payments and stock-reserving behavior remain fail-closed.
- Audit events cover identity and key workflow transitions.

## Evidence boundary and reconciliation

The source review includes historical PR/run references that predate later repository work. Treat those references as historical, not current mainline state. Current issue/PR records and merged source are authoritative for progress.

Do not close SEC-02 or SEC-03 based on a documentation update, static test, or green CI alone. Close only when the stated acceptance evidence is produced and reviewed.

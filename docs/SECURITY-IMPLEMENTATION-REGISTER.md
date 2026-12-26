# Security Implementation Register

**Baseline:** 2026-12-26  
**Status:** Active; evidence-based; not a certification.

This register distinguishes design, repository implementation, automated test evidence and deployed operational verification. A green CI run does not prove production security.

## Verified controls in the integration branch
- JSON request bodies are restricted to JSON media types and bounded while streaming.
- Cross-origin requests with a mismatched Origin are rejected.
- Caller-controlled forwarding headers are not used to derive rate-limit identity.
- Telegram media redirects are validated before following; response size and image signatures are bounded and checked.
- Security workflow runs CodeQL and dependency advisory checks.
- Dependency update proposals are configured for npm and GitHub Actions.
- Security headers are configured in the web response layer.

## Residual risks
| ID | Risk | Required verification | Status |
|---|---|---|---|
| SEC-02 | Shared SQLite rate-limit buckets can be exhausted by one caller | Replace with trusted edge/per-client limiting after hosting proxy verification | BLOCKED |
| SEC-03 | Identity foundation is not a complete production login lifecycle | OIDC callback, persistent role store, revocation, logout, recovery/MFA and resource-level guards | NOT RUN |
| SEC-04 | CSP is not yet enforced | Report-only inventory, resolve violations, then enforce | NOT RUN |
| SEC-05 | Direct-origin bypass and trusted proxy behavior are deployment-specific | Verify ingress configuration and spoofed-header behavior in staging | NOT RUN |
| OPS-01 | Hosted recovery has not been exercised | Perform and record restore drill | NOT RUN |

## Acceptance rule
Do not enable administrative operations or public production traffic based only on repository-level tests. Require staging verification, threat-model review and owner approval.

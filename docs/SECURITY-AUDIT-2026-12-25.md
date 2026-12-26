# Security Audit — Nematisport — 2026-12-25

## Audit boundary
Reviewed repository source, workflows, configuration, branches and pull-request metadata. This is not a penetration test, production deployment review or proof of zero defects.

## Findings
| ID | Severity | Finding | Required control |
|---|---|---|---|
| SEC-01 | High | Administrative operations require authenticated, server-side authorization. | Complete identity lifecycle and resource-level guards. |
| SEC-02 | High | Forwarded IP headers are untrusted unless overwritten by a controlled proxy. | Enforce trusted proxy policy and block direct-origin bypass. |
| SEC-03 | High | Persistent role provisioning and session revocation are incomplete. | Implement identity provider callback, role store, revocation and audit. |
| SEC-04 | Medium | Content Security Policy requires staged inventory and runtime validation. | Deploy report-only policy, resolve violations, then enforce. |
| REL-02 | Medium | Release workflow must be restricted to approved refs. | Retain main/tag gating and deterministic install. |

## Positive controls
- Request body parsing is bounded.
- JSON endpoints validate content type.
- Media redirects and response size are constrained.
- Security workflow runs CodeQL and dependency advisory checks.
- Sensitive runtime configuration is not returned by health metadata.

## Residual limitations
- Trusted proxy behavior and direct-origin protection require deployment-specific verification.
- Shared global rate-limit buckets can create cross-user quota exhaustion.
- CSP and production response headers require hosted verification.
- Production identity and administrative authorization remain incomplete.

No penetration test, production release or hosted security acceptance is claimed.

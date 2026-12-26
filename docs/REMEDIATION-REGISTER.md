# Remediation Register — Nematisport

| ID | Severity | Finding / gap | Required action | Acceptance evidence | Status |
|---|---|---|---|---|---|
| SEC-02 | High | Forwarded IP headers may be spoofed | Enforce trusted proxy and block direct-origin bypass | Spoofed-header integration tests | NOT RUN |
| COM-01 | High | An existing idempotency key could be reused with a different order payload | Bind each idempotency key to a canonical SHA-256 request fingerprint; reject mismatches and unverifiable legacy records | RED in CI 227; GREEN in CI 235; additive migration and regression tests | PASS |
| SEC-03 | High | Production identity lifecycle and API-level authorization are incomplete | Implement OIDC callback, persistent role bindings, revocation, logout, recovery/MFA and resource-level guards | Identity lifecycle and permission-boundary tests | NOT RUN |
| REL-01 | High | Deterministic dependency installation required | Commit reviewed lockfile and use npm ci | CI run 273 passed on PR #35 head with npm ci | PASS |
| REL-02 | Medium | Release workflow must be restricted to approved refs | Restrict packaging to main or version tags; require deterministic dependency installation | Static workflow review and CI evidence | PASS |
| DATA-01 | High | Telegram data is not verified commercial data | Add provenance and human approval workflow | Approved product sample set | NOT RUN |
| OPS-01 | High | Hosted backup/restore drill not evidenced | Execute and record a restore drill on the intended hosting target | Integrity report and RPO/RTO evidence | NOT RUN |
| PAY-01 | High | Payment lifecycle is incomplete | Keep disabled until signed callbacks and reconciliation pass | Provider sandbox evidence | BLOCKED |
| QA-01 | Medium | Complete browser E2E coverage not evidenced | Add critical Playwright journeys and RTL/LTR acceptance | CI browser reports and device evidence | NOT RUN |
| PROD-01 | High | Manufacturing/print work orders not fully traceable | Implement BOM, routing, QC and subcontracting | Apparel and print traceability tests | NOT RUN |
| LEGAL-01 | High | Jurisdiction-specific customer policies need approval | Approve privacy, terms, returns, shipping and retention | Owner/legal approval | NOT RUN |

## Severity definitions
- Critical: immediate compromise, irreversible data loss or direct financial harm.
- High: release-blocking security, data-integrity or commercial workflow failure.
- Medium: material reliability, usability or maintainability gap.
- Low: limited impact with a documented workaround.

## Closure rules
A finding is closed only when its acceptance evidence is linked and independently reviewed. A code change alone does not close a finding. Do not convert NOT RUN to PASS based on static inspection.

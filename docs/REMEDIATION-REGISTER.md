# Remediation Register — Nematisport

| ID | Severity | Finding / gap | Required action | Acceptance evidence | Status |
|---|---|---|---|---|---|
| ARC-01 | Medium | Hybrid deployment direction selected, but active providers and responsibility boundaries remain unverified | Maintain provider-portable profiles; record actual ingress/runtime/data providers before production activation | Approved hybrid decision record; verified provider topology and staging evidence | IN PROGRESS |
| SEC-02 | High | Trusted ingress and distributed per-client rate limiting are not verified; public handlers currently use a coarse `single-instance` global bucket and do not trust forwarded headers | Select ingress, block direct-origin bypass, use edge-managed/shared distributed limits, and verify spoofed-header behavior across instances | Staging evidence for forged `X-Forwarded-For`/`Forwarded`/`X-Real-IP`, direct-origin denial, concurrency and multi-instance consistency; tracked in issue #83 | OPEN — RELEASE BLOCKER |
| COM-01 | High | An existing idempotency key could be reused with a different order payload | Bind each idempotency key to a canonical SHA-256 request fingerprint; reject mismatches and unverifiable legacy records | RED in CI 227; GREEN in CI 235; additive migration and regression tests | PASS |
| SEC-03 | High | Identity foundation and scoped manager APIs are implemented; all 13 protected customer/manager/admin route adapters now have passing production-build HTTP integration coverage, but live OIDC staging, MFA/step-up, recovery and Android-native authentication remain incomplete | Configure and qualify a real OIDC provider in staging; implement and test MFA/step-up and replay-resistant recovery; qualify Android-native sign-in; preserve the route integration suite as a release gate | PR #112 established the production-server/isolated-SQLite harness; PR #157 merged as `220055e2fcb5c5d3a54df106129a8f69f40c4103` and passed 13/13 protected route adapters plus unit/typecheck/lint/audit/build/Docker/CodeQL checks; live provider and assurance evidence remain outstanding | PARTIAL — RELEASE BLOCKER |
| REL-01 | High | Deterministic dependency installation required | Commit reviewed lockfile and use npm ci | CI run 273 passed on PR #35 head with npm ci | PASS |
| REL-02 | Medium | Release workflow must be restricted to approved refs | Restrict packaging to main or version tags; require deterministic dependency installation | Static workflow review and CI evidence | PASS |
| DATA-01 | High | Telegram data is not verified commercial data | Add provenance and human approval workflow | Approved product sample set | NOT RUN |
| OPS-01 | High | Hosted backup/restore drill not evidenced | Execute and record a restore drill on the intended hosting target | Integrity report and RPO/RTO evidence | NOT RUN |
| PAY-01 | High | Payment lifecycle is incomplete | Keep disabled until signed callbacks and reconciliation pass | Provider sandbox evidence | BLOCKED |
| QA-01 | Medium | Complete browser E2E coverage not evidenced | Add critical Playwright journeys and RTL/LTR acceptance | CI browser reports and device evidence | NOT RUN |
| PROD-01 | High | Manufacturing/print work orders not fully traceable | Implement BOM, routing, QC and subcontracting | Apparel and print traceability tests | NOT RUN |
| LEGAL-01 | High | Jurisdiction-specific customer policies need approval | Approve privacy, terms, returns, shipping and retention | Owner/legal approval | NOT RUN |

| AI-01 | Medium | Domain-specific AI receptionist, knowledge governance and support reporting are not yet qualified in production | Complete CI, provider configuration, source approval controls, privacy/retention review, route authorization and customer-flow verification | Exact-head CI evidence, approved model configuration, retrieval evaluation, privacy review and staging acceptance | NOT RUN |

## Severity definitions
- Critical: immediate compromise, irreversible data loss or direct financial harm.
- High: release-blocking security, data-integrity or commercial workflow failure.
- Medium: material reliability, usability or maintainability gap.
- Low: limited impact with a documented workaround.

## Closure rules
A finding is closed only when its acceptance evidence is linked and independently reviewed. A code change alone does not close a finding. Do not convert NOT RUN to PASS based on static inspection.

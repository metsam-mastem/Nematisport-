# Conversation and Decision Record — Nematisport — 2026-12-26

## Purpose
This record captures the decisions, findings and implementation proposals from the current Nematisport audit conversation. It is a structured engineering record, not a verbatim export of the chat transport.

## User direction
1. Perform a very strict repository audit and establish a multi-domain review commission.
2. Identify defects, gaps and corrective options using repository and external engineering references.
3. Remove the AI-related subsystem because the current implementation is considered disorganized and risky.
4. Store audit findings, conversation decisions, corrective recommendations and a managed commercial execution strategy in the repository.
5. Make the documentation explicit and machine-readable enough for coding agents to discover and execute safely.
6. Preserve owner control over destructive changes, merge and release.

## Repository baseline discovered
- Repository: metsam-mastem/Nematisport-
- Default branch: main
- Baseline commit inspected: 0ec86cba593f062e2d9247197722f8c568abbf3e
- 192 tree entries were reported by GitHub's recursive tree response.
- Two open PRs were observed at inspection time: #34 (online web/native Android scope) and #28 (catalogue import audit).
- Open issue #22 concerns Telegram post-to-product reconciliation.
- Existing branches include AI-specific historical development branches; this cleanup does not delete them.

## Audit commission
- AUD-01 Architecture
- AUD-02 Application security
- AUD-03 Code quality and dependency governance
- AUD-04 Data and commerce integrity
- AUD-05 Infrastructure and operational recovery
- AUD-06 Product and UX quality

## Findings and recommendations communicated
- SEC-01: shared Studio rate-limit key could be exhausted by unauthenticated attempts. Remove the Studio API rather than retaining this unneeded surface.
- SEC-02: forwarded IP headers are untrusted unless overwritten by a controlled proxy; harden proxy trust and block direct-origin bypass.
- SEC-03: secure admin authentication and server-side RBAC are not implemented; treat as a release blocker.
- REL-01: package-lock.json is absent; create and review a real lockfile, then use npm ci.
- REL-02: release workflow included a feature branch trigger; restrict release to approved refs.
- DATA-01: Telegram source content does not prove current product identity, price, inventory or media rights; require review and approval.
- PAY-01: keep payment disabled until order/reservation state machine, signed callbacks, replay protection and settlement reconciliation are proven.
- OPS-01: execute actual target-device backup/restore drills and document recovery objectives.
- QA-01: add Playwright critical user journeys and RTL/LTR acceptance.
- Product execution strategy: stabilize repository and remove AI first; then catalogue integrity and RBAC; then enquiry/quotation, order/inventory, manufacturing/print, payment, customer operations, reliability and release.

## AI removal scope
Remove active Studio routes and UI, AI API, prompt/context/tool code, AI-specific access helpers/tests, local model setup and start scripts, model environment variables, service-worker route caching, landing navigation and AI-specific runtime/research documentation. Preserve unrelated commerce components and media assets. Do not delete historical Git branches or commits as part of this cleanup; they preserve provenance and rollback options.

## Agent execution contract
All coding agents must read AGENTS.md first, then the commercial execution plan, remediation register, audit report and roadmap. No direct main commits, no merge/release without explicit owner approval, no unsupported PASS claims, and no AI subsystem reintroduction without a separately approved architecture decision.

## Verification status
Repository inspection is static. Local execution, full tests, build, penetration tests, real-device tests and restore drills are NOT RUN unless the cleanup PR's CI or later evidence explicitly proves them. This record must not be used to claim production readiness.

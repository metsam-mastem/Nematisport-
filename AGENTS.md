# Agent Instructions — Nematisport

Mandatory repository-level execution contract for every coding agent, automation and human contributor. Read before changing code. Then read in order: docs/COMMERCIAL-EXECUTION-PLAN.md, docs/REMEDIATION-REGISTER.md, docs/AUDIT-REPORT-2026-12-26.md, docs/PROJECT-ROADMAP.md, then relevant domain documents.

## Product scope
Nematisport is a Persian-first bilingual commerce and operations platform for sports/combat apparel, custom manufacturing and commercial printing.

**AI-free repository policy:** Do not add, restore, enable or depend on AI/LLM/model/agent/inference features, model weights, prompt frameworks, cloud AI providers, local inference servers or AI-specific API routes. Any exception requires a separate written architecture decision approved by the repository owner before implementation.

## Change control
- Work on a dedicated branch from latest main; never commit directly to main.
- Never merge, publish a release, delete a branch or modify production data without explicit owner approval.
- Preserve existing artifacts and data. Prefer additive migrations and reversible changes.
- Inspect current file contents and all references before modifying a file.
- Do not overwrite reviewed implementations with archive snapshots.
- Every behavior change requires a failing regression test first, then minimal fix, then focused and full-suite verification.
- Run `npm run check:ai-free` on every change set; the check scans active runtime paths and excludes historical audit records.
- Never claim PASS without command output or equivalent inspectable evidence.
- Use only statuses PASS, FAIL, NOT RUN, BLOCKED.
- Record every material action: branch, base commit, paths, diff, tests, results and unresolved risks.
- If a task is ambiguous or destructive beyond explicit scope, stop and request owner clarification.

## Engineering sequence
1. Inspect latest branch, working tree, open PRs/issues, workflows and current product baseline.
2. Read requirements and acceptance criteria.
3. Write tests before changing behavior (RED → GREEN → REFACTOR).
4. Implement the smallest cohesive change.
5. Run `npm run check:ai-free`, focused tests, then full suite, typecheck, lint, build and dependency/security checks.
6. Inspect diff for unrelated changes, secrets, generated files, stale references and migration hazards.
7. Update docs, remediation status and evidence.
8. Open a PR; do not merge without approval.

## Business-data integrity
- Browser-submitted prices, stock, discounts, totals and order states are untrusted.
- Telegram posts and media are source evidence, not proof of current price, stock, product identity or commercial rights.
- No product may be purchasable until identity, variants, price policy, stock and media rights are reviewed.
- Do not invent prices, capacity, lead times, certifications, suppliers or in-house capabilities.
- Keep checkout in purchase-request mode until reservation, expiry, cancellation, release and payment transitions are complete and tested.

## Security and operations
- Enforce authorization on the server for every administrative operation.
- Treat forwarded IP headers as untrusted unless a controlled proxy overwrites them and direct-origin access is blocked.
- Keep secrets out of Git and logs.
- Keep SQLite single-host; do not run multiple app instances against one shared SQLite file.
- Require backup and restore evidence before production approval.
- External payment stays disabled until callback signature verification, replay resistance and reconciliation pass.
- Do not expose local services publicly without an explicit threat model and owner approval.

## Required PR evidence
Every PR must state objective, scope, paths changed, risks, migration/rollback, test commands and exact results, UI screenshots where applicable, data provenance, remaining NOT RUN/BLOCKED items and acceptance criteria. A green build alone is not commercial readiness.

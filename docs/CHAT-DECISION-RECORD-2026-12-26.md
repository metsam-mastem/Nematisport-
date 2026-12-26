# Engineering Decision Record — Nematisport — 2026-12-26

## Purpose
Record the current product, architecture and execution decisions required to continue repository work.

## Product direction
1. Deliver a Persian-first bilingual commerce and operations platform for sports/combat apparel, custom production and commercial printing.
2. Prioritize a hosted web application with managed ingress and persistent storage.
3. Treat the native Android application as a separate deliverable with its own implementation and release pipeline.
4. Keep product, price, inventory and media claims evidence-based.
5. Preserve payment fail-closed behavior until callback verification and reconciliation are complete.
6. Preserve owner control over integration, release and production data.

## Repository baseline
- Repository: metsam-mastem/Nematisport-
- Default branch: main
- Baseline commit inspected: 0ec86cba593f062e2d9247197722f8c568abbf3e

## Review domains
- AUD-01 Architecture
- AUD-02 Application security
- AUD-03 Code quality and dependency governance
- AUD-04 Data and commerce integrity
- AUD-05 Infrastructure and operational recovery
- AUD-06 Product and UX quality

## Active engineering priorities
- Reconcile open pull requests and their overlapping files.
- Verify security changes against the selected hosting topology.
- Complete identity lifecycle and resource-level authorization before enabling administrative operations.
- Preserve catalogue provenance and human approval.
- Complete enquiry, quotation, order, inventory and payment state transitions.
- Add browser E2E, RTL/LTR acceptance and hosted recovery drills.

## Integration control
No branch is considered integrated until its exact head is reviewed, all conflicts are resolved, required CI checks pass and the resulting default-branch state is verified. Historical commits remain part of Git provenance; this cleanup changes the current tracked project state, not the historical commit graph.

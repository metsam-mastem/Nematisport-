# Attached review and platform bundle intake — 2026-12-26

## Intake record

Three user-supplied ZIP files were inspected. ZIP integrity and file listings were readable.

| Package | Size | SHA-256 | Contents |
|---|---:|---|---|
| Nematisport-OIDC-OWASP-Security-Review.zip | 24,852 bytes | 625636ae56c9d6161a0ba320471f9e231719520368ad1b6a326af6ae51e4b260 | 9 Markdown security, OIDC, OWASP and agent-guidance documents |
| Nematisport-Platform-Bundle.zip | 1,860,079 bytes | a0c7e879bb155d23579a7001d1404ed551578613adf412384072146d0869be38 | 280 ZIP entries: a full source snapshot, tests, docs, workflows, assets and configuration |
| Nematisport-UI-Auth-Dashboard-Review.zip | 13,148 bytes | 59428c9195684d5e662801abd252a03db7a3b8ba6b20a22b837886736a77841e | 7 Markdown/code review artifacts |

## Reconciliation policy

- The Platform Bundle is a point-in-time source snapshot, not an instruction to replace current `main`. Its files overlap substantially with the live repository and may predate merged fixes. It is retained as a reviewed input by hash and inventory; no bulk overwrite was performed.
- Security documents that duplicate current canonical documents are treated as supporting review copies, not replacements.
- UI audit and enhancement specifications are supplemental evidence. Their findings are candidates for focused implementation PRs, not proof of current live-browser behavior.
- Proposed code is not merged merely because it appears in a review ZIP. It must be checked against current source, tested and delivered through a normal PR.
- The review explicitly labels browser/device QA as NOT RUN; static source inspection must not be described as live acceptance.
- Original uploaded ZIP binaries are not embedded in this commit. This repository record preserves their exact filenames, sizes and SHA-256 fingerprints. The original uploads remain the source artifacts in this conversation.

## Package contents

### Security review
- `AI-AGENT-SECURITY-CHECKLIST.md`
- `API-SECURITY-INVENTORY-2026-12-26.md`
- `EXECUTIVE-SUMMARY-FA.md`
- `OIDC-AND-OWASP-SECURITY-ASSESSMENT.md`
- `POST-MERGE-SECURITY-REVIEW-2026-12-26.md`
- `REMEDIATION-REGISTER.md`
- `SECURITY-IDENTITY-ARCHITECTURE.md`
- `SECURITY-THREAT-MODEL.md`
- `SECURITY.md`

### UI / auth review
- `AI-AGENT-UI-CHECKLIST.md`
- `EXECUTIVE-SUMMARY-UI-FA.md`
- `UI-AUTH-DASHBOARD-AUDIT.md`
- `UI-ENHANCEMENT-SPECS.md`
- `proposed-code/README.md`
- `proposed-code/status-labels.mjs`
- `proposed-code/status-labels.test.mjs`

### Platform bundle
280 entries; includes application routes, components, libraries, tests, public assets, docs, workflows, Docker/Railway configuration, package manifests and agent guidance.

## Reconciliation follow-up

1. Compare snapshot source only where a specific current issue or regression requires it.
2. Keep security release blockers open until acceptance evidence is produced.
3. Prioritize UI P0 correctness work: status labels, login return-path consistency, and locale-aware document direction.
4. Keep production and deployment claims tied to actual provider/runtime evidence.

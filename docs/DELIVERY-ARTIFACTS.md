# Delivery and artifact engineering

## Scope
The release pipeline separates source changes, verification evidence and packaged artifacts. A successful build is not equivalent to a production release or a completed business workflow.

## Delivery states
- `PASS`: the exact check completed and evidence is available.
- `FAIL`: the check ran and failed.
- `NOT RUN`: no execution evidence exists.
- `BLOCKED`: execution cannot proceed because a prerequisite is missing.

Do not infer payment readiness, inventory accuracy, production capacity or delivery dates from a successful software build.

## Artifact set
The `Release delivery` workflow produces:
| Artifact | Path | Purpose |
|---|---|---|
| ARM64 app runtime | `nematisport-local-runtime-linux-arm64.tar.gz` | Standalone Next.js runtime for Debian proot on Android ARM64 |\n| Source snapshot | `source.tar.gz` | Immutable Git archive of the release commit |
| Software bill of materials | `sbom.cdx.json` | CycloneDX dependency inventory |
| Delivery manifest | `delivery-manifest.json` | Release identity, verification results and deployment limitations |
| Checksums | `SHA256SUMS` | SHA-256 integrity verification |

Artifacts are built on the `ubuntu-24.04-arm` runner and uploaded to the GitHub Actions run for 90 days. The runtime archive targets ARM64 Linux with glibc and runs inside Debian proot on Android; it is not an APK or a native Termux/Bionic binary. A version tag (`v*`) also publishes a GitHub Release. Manual runs package evidence without publishing a version release.

## Current local-first baseline
| Area | State | Evidence / limitation |
|---|---|---|
| GitHub source and CI | PASS | Source branch and automated tests are available |
| SQLite persistence | PASS | Inquiry, catalogue, order, stock, rate-limit and audit tables are implemented; CI tests cover core transactions |
| Local AI adapter | PASS | Studio calls loopback llama.cpp OpenAI-compatible endpoint |
| Qwen3 model installed on target phone | NOT RUN | Installer is committed; physical-device download and inference have not been executed |
| PWA manifest and service worker | PASS | Installable PWA shell is included; runtime server remains required |
| Native Android APK | NOT RUN | Not produced by this PWA package |
| External payments | BLOCKED | Disabled in local-only mode because public gateway callbacks cannot reach localhost |
| Active product catalogue | NOT RUN | Historical Telegram prices and stock remain unverified and are not imported as live products |
| Product administration | NOT RUN | Local product/variant management UI is still required |
| Backup/restore exercise | NOT RUN | Database backup and restore are not yet acceptance-tested |

## Release procedure
1. Review and merge the change set.
2. Confirm CI passes: unit tests, TypeScript validation and production build.
3. Create a semantic version tag only for an approved release.
4. Run the `Release delivery` workflow.
5. Download the artifact bundle and verify checksums with `sha256sum -c SHA256SUMS`.
6. Inspect the delivery manifest and SBOM.
7. Install the PWA from the local browser while the Termux/Proot runtime is active.
8. Record device, Android version, model checksum, database path and smoke-test results.

## Operational requirements
- Never commit API keys, merchant secrets, private keys, model weights, SQLite files or real customer data.
- Keep the model endpoint bound to loopback.
- Back up SQLite before updates or device migration.
- Keep payment disabled until a public callback runtime and end-to-end sandbox verification exist.
- Do not use fabricated stock, prices, lead times, certifications or in-house capacity.
- Preserve the last known-good source revision and database backup before schema changes.

## Known delivery gaps
- No package lockfile is currently committed; CI and release packaging use `npm install`.
- No complete Playwright acceptance suite is present.
- No verified database backup/restore exercise is recorded.
- No native Android APK has been generated.
- No production checkout/payment acceptance or shipping integration is recorded.

## Change control
Every release candidate must identify source commit and tag, test run and result, artifact names and SHA-256 checksums, target device/runtime, smoke-test evidence, unresolved risks and rollback target.

# Release Engineering — Nematisport

**Document ID:** NMS-REL-ENG-001  
**Status:** Web/server release path exists; Android and Windows native build pipelines are configured. All published client packages remain unsigned until signing credentials are configured.

## 1. Release contract

Every release is bound to an immutable Git commit and version tag. A release is publishable only when required checks pass and the artifact manifest, SBOM and checksums are generated from that same commit.

Required evidence states: PASS, FAIL, NOT RUN, BLOCKED. A missing run or provider credential is never reported as PASS.

## 2. Artifact targets

| Target | Artifact | Build path | Current status |
|---|---|---|---|
| Web runtime | Standalone Node.js archive | Next.js output tracing | IMPLEMENTED in existing release workflow |
| Server installation | Complete source + Docker + Compose + install/update/backup scripts | Server installation bundle | IMPLEMENTED in repository; release artifact publication pending |
| Source | Immutable source archive | Git archive | IMPLEMENTED in existing release workflow |
| SBOM | CycloneDX JSON | npm SBOM | IMPLEMENTED in existing release workflow |
| Android | APK + AAB | Kotlin / Jetpack Compose / Gradle | Build configured; unsigned artifacts; signing and device verification pending |
| Windows | Self-contained EXE bundle (ZIP) | .NET 8 WPF / win-x64 | Build configured; unsigned artifacts; Authenticode and MSI pending |

## 3. Server package design

The server installation bundle contains the application source snapshot, Dockerfile, Compose configuration, environment example, database migration assets, operational scripts and runbooks. It must not contain production secrets or a live database.

The installer performs preflight checks, validates Compose configuration, builds the production container, starts one application instance, and waits for the HTTP health endpoint. Updates must create and verify a SQLite backup before replacing the running application.

TLS ingress, DNS, firewall policy, production secrets and off-host backup destinations remain explicit host-operator configuration because they depend on the target server and domain.

## 4. Client package architecture

APK and EXE are client distributions, not alternate formats of the server bundle. They must use the same versioned API and must not contain server credentials or database files.

The current target architecture specifies a native Kotlin/Jetpack Compose Android client. A desktop shell (for example Tauri) is a separate architecture decision and must be validated against authentication, deep links, file uploads, notifications, update strategy and code-signing requirements before being treated as a supported installer.

The Android client uses Kotlin/Jetpack Compose; the Windows client uses .NET 8 WPF. Both connect to the same remote API and do not embed a webview or server runtime.

## 5. Release acceptance

- Exact source commit and version are recorded.
- Unit tests, typecheck, lint, dependency audit and production build pass.
- Docker image builds and container health smoke test passes.
- Server archive contains the complete installable source tree and no secrets.
- SHA-256 checksums verify every published artifact.
- SBOM and delivery manifest match the release commit.
- Backup and restore evidence is recorded for the target persistence mode.
- Android APK/AAB and Windows EXE build jobs pass on the release commit; unsigned status is explicit until protected signing is configured.
- Physical-device installation, Windows clean-machine installation and authenticated workflow tests are separate acceptance gates.
- Production deployment is recorded separately from artifact publication.

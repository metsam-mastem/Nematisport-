# Native Client Release Pipeline

**Document ID:** NMS-CLIENT-REL-001  
**Status:** Pipeline configured; successful current-head builds and signed distribution are release gates.

## 1. Workflow topology

| Workflow | Trigger | Jobs | Output |
|---|---|---|---|
| `.github/workflows/native-client-ci.yml` | Pull request changes to clients/contracts; push to main | Android tests + debug APK; Windows tests + self-contained publish | PR validation artifacts |
| `.github/workflows/release-delivery.yml` | Push to main or `v*` tag | Web/server package, Android APK/AAB, Windows EXE/ZIP | Versioned build artifacts |
| Release publish job | `v*` tag only | Waits for all three platform jobs | GitHub Release with checksums and manifest |

The Android and Windows jobs build independently. A failed platform job prevents the tagged release publish job from running.

## 2. Version policy

Use immutable semantic version tags: `vMAJOR.MINOR.PATCH`. The tag is the release identity and is propagated to Android `versionName`, Windows assembly/file version and release manifest. CI builds from branches receive a CI suffix and are not production releases.

## 3. Expected release assets

- `nematisport-node-runtime.tar.gz`: standalone web runtime.
- `nematisport-server-install.tar.gz`: complete server source installation bundle.
- `nematisport-android-<version>-unsigned.apk`: direct Android installation package.
- `nematisport-android-<version>-unsigned.aab`: Android App Bundle for Play distribution.
- `nematisport-windows-<version>-win-x64.exe`: portable Windows executable.
- `nematisport-windows-<version>-win-x64.zip`: Windows portable distribution bundle.
- `sbom.cdx.json`, `delivery-manifest.json`, `release-manifest.json`, `SHA256SUMS`: provenance and integrity evidence.

APK/AAB and EXE are unsigned until protected signing is implemented. An AAB is not directly sideloadable; use the APK for direct installation. The EXE is a portable application, not an MSI installation wizard.

## 4. Signing gates

### Android
Future protected repository secrets:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

The keystore must be stored outside Git, protected by restricted CI environments and backed up securely. Validate signing certificate continuity before replacing an upload key. Do not expose signing values in logs or build artifacts.

### Windows
Future protected repository secrets:
- `WINDOWS_CERTIFICATE_BASE64`
- `WINDOWS_CERTIFICATE_PASSWORD`

Use an organization-controlled Authenticode certificate, timestamped signing and certificate expiry monitoring. Signing must happen after publish and before checksum generation.

No signing secret is currently configured or consumed by the workflow.

## 5. Installation and connection

### Android
Install the APK on Android 8.0 or later. Open Nematisport, enter the HTTPS origin of the deployed server and run the health check. The app does not yet support account sign-in or authenticated commerce workflows.

### Windows
Extract the ZIP if using the bundle, or run the standalone EXE on Windows x64. Enter the HTTPS server origin and run the health check. HTTP is accepted only for loopback development.

### Server
Use the server installation archive and follow `deploy/server/README.md` and `docs/SELF-HOSTED-VPS.md`. The client packages do not contain or deploy the backend.

## 6. Release acceptance checklist

- [ ] CI and security checks pass for the exact tag commit.
- [ ] Android unit tests and release APK/AAB builds pass.
- [ ] Windows unit tests and self-contained publish pass.
- [ ] Web tests, typecheck, lint, dependency audit and production build pass.
- [ ] Server bundle includes Docker, Compose, installer, backup and restore runbooks.
- [ ] SHA-256 checksums verify every artifact.
- [ ] Combined release manifest identifies source commit and unsigned/signed state.
- [ ] APK install is verified on a physical Android device.
- [ ] EXE startup is verified on a clean Windows x64 machine.
- [ ] Native authentication remains disabled until its backend compatibility gate is closed.
- [ ] Production server deployment and restore drill are recorded separately.

A workflow artifact is build evidence only. It is not proof of installation on a physical device, public server deployment or successful authenticated user journeys.

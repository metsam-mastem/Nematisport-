# Nematisport — Termux runtime

## Prerequisites
- Android 16 / ARM64
- Termux from a maintained source
- At least 3 GB free storage for build tools, model and app data
- Internet for first installation only

## Install runtimes
Clone the repository into `~/projects/Nematisport-`, then run:
```bash
cd ~/projects/Nematisport-
bash scripts/termux/install-local-ai.sh
bash scripts/termux/install-local-app-runtime.sh
```
The AI installer builds llama.cpp natively in Termux and downloads Qwen3 0.6B Q4_K_M (approximately 484 MB). The app runtime installer provisions Debian proot and Node.js 22. Debian proot is used because Next.js native SWC binaries target glibc Linux, not Android's Bionic libc.

## Install the CI-built application
Download the `nematisport-local-runtime-linux-arm64.tar.gz` file from the GitHub Actions artifact bundle, extract the outer artifact ZIP, then run:
```bash
bash scripts/termux/install-runtime-artifact.sh ~/storage/downloads/nematisport-local-runtime-linux-arm64.tar.gz
```
The installer extracts the standalone Next.js runtime to `~/.local/share/nematisport/runtime`.

## Build locally instead
If the CI artifact is unavailable:
```bash
bash scripts/termux/build-local-app.sh
```
This runs tests, TypeScript validation and a production build inside ARM64 Debian proot. It stores the runtime under `~/.local/share/nematisport/runtime` and creates a tarball plus SHA-256 file under `~/.local/share/nematisport/artifacts/`.

## Start
Use two Termux sessions.

Session 1 — native Termux inference:
```bash
bash scripts/termux/start-local-ai.sh
```

Session 2 — production app server:
```bash
bash scripts/termux/start-local-production.sh
```
For hot reload during development, use `bash scripts/termux/start-local-app.sh` instead.

Open `http://127.0.0.1:3000` on the same device. The AI API binds to 127.0.0.1:8081; do not expose it publicly.

## Offline behavior
After the model and dependencies have been downloaded and built, local inference and SQLite persistence do not require internet. Keep Next.js and llama.cpp running while using the installed PWA. The service worker caches the app shell and static assets; it does not replace the local application server.

## Data and limitations
- SQLite: `~/.local/share/nematisport/nematisport.sqlite`
- Back up the database before device migration or updates.
- Qwen3 0.6B is a compact assistant, not a high-capability coding model.
- External payment callbacks are disabled in local-only mode.
- Product variants must be reviewed and entered into SQLite before checkout.
- Historical Telegram prices are not imported as live prices.
- The PWA is installable; the generated runtime archive is not a standalone native APK.

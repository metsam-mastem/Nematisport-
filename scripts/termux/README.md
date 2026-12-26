# Nematisport — Termux runtime

## Prerequisites
- Android / ARM64
- Termux from a maintained source
- At least 3 GB free storage for build tools and app data
- Internet for first installation and dependency setup

## Install runtime
Clone the repository into `~/projects/Nematisport-`, then run:
```bash
cd ~/projects/Nematisport-
bash scripts/termux/install-local-app-runtime.sh
```
The app runtime installer provisions Debian proot and Node.js 22. Debian proot is used because Next.js native SWC binaries target glibc Linux, not Android's Bionic libc.

## Install the CI-built application
Download the `nematisport-local-runtime-linux-arm64.tar.gz` file from the GitHub Actions artifact bundle, extract the outer artifact ZIP, then run:
```bash
bash scripts/termux/install-runtime-artifact.sh ~/storage/downloads/nematisport-local-runtime-linux-arm64.tar.gz
```

## Build locally instead
```bash
bash scripts/termux/build-local-app.sh
```
This runs tests, TypeScript validation and a production build inside ARM64 Debian proot.

## Start
```bash
bash scripts/termux/start-local-production.sh
```
For hot reload during development, use `bash scripts/termux/start-local-app.sh`.

Open `http://127.0.0.1:3000` on the same device.

## Offline behavior
After dependencies have been downloaded and built, SQLite persistence and the application runtime can operate locally. Keep the Next.js server running while using the installed PWA. The service worker caches the app shell and static assets; it does not replace the local application server.

## Data and limitations
- SQLite: `~/.local/share/nematisport/nematisport.sqlite`
- Back up the database before device migration or updates.
- External payment callbacks are disabled in local-only mode.
- Product variants must be reviewed and entered into SQLite before checkout.
- Historical Telegram prices are not imported as live prices.
- The PWA is installable; the generated runtime archive is not a standalone native APK.
- The repository intentionally contains no AI model, inference server or AI installer.

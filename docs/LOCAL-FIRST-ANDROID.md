# Nematisport Local-first Android Runtime

## Target architecture
- Next.js 15 / React 19 / TypeScript
- Node.js 22 inside Debian proot on Android Termux (ARM64)
- SQLite using Node.js built-in `node:sqlite`
- Installable PWA for Android
- Private Termux storage outside the Git working tree

## Runtime compatibility
Android uses Bionic libc. Next.js native SWC packages target glibc Linux, so the application runtime is provisioned inside Debian proot.

## Data behavior
SQLite initializes its schema automatically. It contains enquiries, products, variants, orders, immutable order-item snapshots, payment ledger, rate limits and audit events. Order/request mutations use explicit transactions. Browser-supplied prices are never trusted.

The Telegram catalogue draft is not auto-imported: historical prices and inventory are unverified. Product activation requires commercial review.

## PWA
The PWA manifest and service worker provide an installable app shell and static-asset caching. Build the ARM64 standalone Next.js runtime using `bash scripts/termux/build-local-app.sh` or the GitHub Actions delivery workflow. The runtime archive is not a self-contained native APK. Next.js must remain running in Termux/proot.

## Payments
External payment initiation and callbacks remain disabled in local-only mode. Re-enable payment only after a public HTTPS callback endpoint, durable storage and sandbox verification are designed and tested.

## Backups
Back up `~/.local/share/nematisport/nematisport.sqlite`. Never commit SQLite files, environment files or credentials.

## Validation
```bash
npm test
npm run typecheck
npm run lint
npm run build
```

## Telegram product media
The repository-owned media sync workflow validates HTTPS Telegram CDN sources, verifies image signatures and writes SHA-256 metadata into the catalogue manifest. Media records are references only: they do not establish current price, availability or a purchasable SQLite variant.

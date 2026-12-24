# Nematisport Local-first Android Runtime

## Target architecture
- Next.js 15 / React 19 / TypeScript
- Node.js 22 inside Debian proot on Android Termux (ARM64)
- SQLite using Node.js built-in `node:sqlite`
- llama.cpp native Termux inference at 127.0.0.1:8081
- Qwen3 0.6B Q4_K_M GGUF, approximately 484 MB
- Installable PWA for Android
- Private Termux storage outside the Git working tree

## Runtime compatibility
Android uses Bionic libc. Next.js native SWC packages target glibc Linux, so the application runtime is provisioned inside Debian proot. llama.cpp is compiled natively in Termux. The proot app process reaches the native inference server through the shared loopback network.

## Removed runtime dependencies
Supabase persistence and Vercel-specific metadata are removed from the application runtime. Inquiry submission, catalogue reads, checkout and rate limiting use SQLite. Gemini/Firebase AI Studio inference is replaced by the local llama.cpp adapter.

## Database behavior
SQLite initializes its schema automatically. It contains enquiries, products, variants, orders, immutable order-item snapshots, payment ledger, rate limits and audit events. Order creation reserves stock and writes item snapshots in one `BEGIN IMMEDIATE` transaction. Browser-supplied prices are never trusted.

The Telegram catalogue draft is not auto-imported: historical prices and inventory are unverified. Product activation requires commercial review.

## Local AI
The Studio calls the OpenAI-compatible `/v1/chat/completions` endpoint on llama.cpp. The default endpoint is `http://127.0.0.1:8081/v1`. Non-loopback model endpoints are rejected. Inference works without internet after initial model/runtime setup.

## PWA
The PWA manifest and service worker provide an installable app shell and static-asset caching. Run `bash scripts/termux/build-local-app.sh` to execute tests, build the ARM64 standalone Next.js runtime and package it locally. The GitHub Release delivery workflow also builds `nematisport-local-runtime-linux-arm64.tar.gz` on an ARM64 runner and publishes it as a 90-day Actions artifact. Use `bash scripts/termux/install-runtime-artifact.sh` after downloading the archive to extract it into Termux private storage. Next.js and llama.cpp must remain running in Termux/proot. This is not a self-contained native APK.

## Payments
External payment initiation and callbacks return a controlled 503 in local-only mode. A payment gateway cannot call a loopback address. Re-enable payment only after a public HTTPS callback endpoint, durable storage and sandbox verification are designed and tested.

## Backups
Back up `~/.local/share/nematisport/nematisport.sqlite` and the model directory separately. Never commit SQLite files, model weights, environment files or credentials.

## Validation
```bash
npm test
npm run typecheck
npm run lint
npm run build
```

## Telegram product media

The repository-owned media sync workflow validates HTTPS Telegram CDN sources, verifies image signatures and writes SHA-256 metadata into the catalogue manifest. Verified files are stored under public/media/products/telegram and referenced through each item's localAssets array. Original CDN URLs remain in the manifest for provenance. Product media records are references only: they do not establish current price, availability or a purchasable SQLite variant.


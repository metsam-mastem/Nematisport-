# Nematisport Platform

Persian-first bilingual commerce and operations platform for sports/combat apparel manufacturing and commercial printing.

## Runtime architecture
- Next.js 15, React 19 and TypeScript
- Node.js 22 inside Debian proot on Android Termux (ARM64)
- SQLite through Node.js built-in `node:sqlite`
- llama.cpp native Termux inference with Qwen3 0.6B Q4_K_M
- Installable Android PWA
- Persian RTL and English LTR

## Local-first features
- Local enquiry and purchase-request persistence
- Local product and variant catalogue
- Transactional purchase-request records; public checkout does not reserve or decrement stock
- Persistent rate-limit counters and audit events
- Local AI Studio without Gemini/Firebase inference
- No required Vercel or Supabase runtime

## Android / Termux
See [Local-first Android Runtime](docs/LOCAL-FIRST-ANDROID.md) and [Termux scripts](scripts/termux/README.md).

```bash
bash scripts/termux/install-local-ai.sh
bash scripts/termux/install-local-app-runtime.sh
bash scripts/termux/install-runtime-artifact.sh ~/storage/downloads/nematisport-local-runtime-linux-arm64.tar.gz
# Or build locally: bash scripts/termux/build-local-app.sh
# Session 1:
bash scripts/termux/start-local-ai.sh
# Session 2:
bash scripts/termux/start-local-production.sh
```

Open `http://127.0.0.1:3000` on the device and install Nematisport from the browser's Install app menu.

## Operational limits
- Historical Telegram prices and stock are unverified and are not imported as live catalogue data.
- Checkout requires reviewed active product variants in SQLite and creates a purchase request only.
- The legacy stock-reserving `/api/checkout/orders` route is disabled (HTTP 410) until reservation, expiry, cancellation and stock-release transitions are implemented and tested.
- External payment callbacks are disabled in local-only mode.
- PWA is installable but is not a self-contained native APK; Termux and Debian proot provide its runtime.
- Back up `~/.local/share/nematisport/nematisport.sqlite` separately.
- See [Project Roadmap](docs/PROJECT-ROADMAP.md), [Security Audit](docs/SECURITY-AUDIT-2026-12-25.md), and [Google AI Studio / Flow / GitHub Research](docs/RESEARCH-GOOGLE-AI-STUDIO-FLOW-GITHUB.md).

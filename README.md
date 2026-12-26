# Nematisport Platform

Persian-first bilingual commerce and operations platform for sports/combat apparel manufacturing, custom production and commercial printing.

## Runtime architecture
- Next.js 15, React 19 and TypeScript
- Node.js 22 inside Debian proot on Android Termux (ARM64)
- SQLite through Node.js built-in `node:sqlite`
- Installable Android PWA
- Persian RTL and English LTR
- No embedded AI, LLM, agent, inference or model runtime

## Local-first features
- Local enquiry and purchase-request persistence
- Local product and variant catalogue
- Transactional purchase-request records; public checkout does not reserve or decrement stock
- Persistent rate-limit counters and audit events
- No required Vercel or Supabase runtime

## Android / Termux
See [Local-first Android Runtime](docs/LOCAL-FIRST-ANDROID.md) and [Termux scripts](scripts/termux/README.md).

```bash
bash scripts/termux/install-local-app-runtime.sh
bash scripts/termux/install-runtime-artifact.sh ~/storage/downloads/nematisport-local-runtime-linux-arm64.tar.gz
# Or build locally: bash scripts/termux/build-local-app.sh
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
- Read [Agent execution instructions](AGENTS.md), [Commercial execution plan](docs/COMMERCIAL-EXECUTION-PLAN.md), [Audit report](docs/AUDIT-REPORT-2026-12-26.md), [Remediation register](docs/REMEDIATION-REGISTER.md), and [Project roadmap](docs/PROJECT-ROADMAP.md) before making changes.

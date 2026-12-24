# Telegram catalogue media recovery

This utility retrieves original media for audited Nematisport catalogue posts through Telegram's official MTProto client (Telethon). Use it only with an account authorized to access the channel.

## Why this path

The public Telegram embed extractor returned captions but no per-post image URLs; direct CDN fetching was unreliable. Telethon retrieves each message object and its media directly. Reference implementations reviewed: [Dineshkarthik/telegram_media_downloader](https://github.com/Dineshkarthik/telegram_media_downloader) (incremental download and pacing) and [edanbrodskiy/telegram-bulk-media-downloader](https://github.com/edanbrodskiy/telegram-bulk-media-downloader) (Telethon channel access and local storage). This implementation narrows that approach to an allow-list, caption verification and SHA-256 provenance.

## Allow-listed posts

| Code | Brand | Message IDs |
|---|---|---|
| 36 | Twins | 141, 145 |
| 41 | Fairtex | 176, 177 |
| 42 | Fairtex | 178 |

The script requires the Telegram caption to contain the exact catalog code and expected brand. It does not infer a mapping from image appearance.

## Setup

Python 3.10+:

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install "telethon>=1.40,<2"
```

Create Telegram API credentials at https://my.telegram.org/apps. Set them in the local shell only; never commit them or paste them into chat.

Linux/macOS/Termux:
```bash
export TELEGRAM_API_ID="YOUR_NUMERIC_API_ID"
export TELEGRAM_API_HASH="YOUR_API_HASH"
```

PowerShell:
```powershell
$env:TELEGRAM_API_ID="YOUR_NUMERIC_API_ID"
$env:TELEGRAM_API_HASH="YOUR_API_HASH"
```

## Execute

First validate message captions without downloading:
```bash
python scripts/telegram_catalog_media_recovery.py
```

Then download verified media:
```bash
python scripts/telegram_catalog_media_recovery.py --download
```

Limit execution to one code:
```bash
python scripts/telegram_catalog_media_recovery.py --codes 36 --download
```

First authentication may request your phone number, Telegram login code and 2FA password in the local terminal. The session file is sensitive and must remain local.

## Output

- `public/media/products/{code}/telegram-{message_id}.{ext}`
- `artifacts/telegram-media-recovery-report.json` with caption validation, message URL, byte size and SHA-256.

The utility does **not** edit `data/catalog/telegram-media-manifest.json`. Review downloaded images and hashes before a separate manifest update. Do not commit the Telethon session, API credentials or downloaded media until provenance and redistribution rights are confirmed.

## Safety

- Only codes 36, 41 and 42 and their five audited message IDs are allow-listed.
- Two-second pacing is the default. Respect Telegram FloodWait responses; do not restart repeatedly to bypass them.
- No login bypass, private-channel enumeration or access-control circumvention is attempted.

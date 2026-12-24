#!/usr/bin/env python3
"""Download verified Nematisport catalogue photos from Telegram using the official MTProto API."""
from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import os
import re
import sys
import time
from pathlib import Path
from typing import Any

try:
    from telethon import TelegramClient
except ImportError:
    TelegramClient = None  # type: ignore[assignment]

CHANNEL = "nemati_sport"
OUTPUT_ROOT = Path("public/media/products")
REPORT_PATH = Path("artifacts/telegram-media-recovery-report.json")
TARGETS: dict[int, dict[str, Any]] = {
    36: {"brand": "Twins", "message_ids": [141, 145]},
    41: {"brand": "Fairtex", "message_ids": [176, 177]},
    42: {"brand": "Fairtex", "message_ids": [178]},
}
BRAND_ALIASES = {"twins": ("twins",), "fairtex": ("fairtex",)}


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def validate_caption(text: str, code: int, brand: str) -> tuple[bool, str]:
    code_match = re.search(r"\bCode\s*:\s*0*(\d+)\b", text or "", re.I)
    if not code_match or int(code_match.group(1)) != code:
        return False, "caption_code_mismatch"
    aliases = BRAND_ALIASES.get(brand.lower(), (brand.lower(),))
    normalized = (text or "").lower()
    if not any(re.search(rf"\b{re.escape(alias)}\b", normalized) for alias in aliases):
        return False, "caption_brand_mismatch"
    return True, "verified"


def safe_extension(message: Any) -> str:
    ext = getattr(getattr(message, "file", None), "ext", None)
    if ext and re.fullmatch(r"\.[A-Za-z0-9]{1,8}", ext):
        return ext.lower()
    return ".jpg" if getattr(message, "photo", None) else ".bin"


async def run(args: argparse.Namespace) -> int:
    if TelegramClient is None:
        print("Missing dependency. Install: python -m pip install 'telethon>=1.40,<2'", file=sys.stderr)
        return 2
    api_id_raw, api_hash = os.getenv("TELEGRAM_API_ID"), os.getenv("TELEGRAM_API_HASH")
    if not api_id_raw or not api_hash:
        print("Set TELEGRAM_API_ID and TELEGRAM_API_HASH in your local shell.", file=sys.stderr)
        return 2
    try:
        api_id = int(api_id_raw)
    except ValueError:
        print("TELEGRAM_API_ID must be an integer.", file=sys.stderr)
        return 2

    selected = TARGETS
    if args.codes:
        requested = {int(value) for value in args.codes}
        selected = {code: value for code, value in TARGETS.items() if code in requested}

    report: dict[str, Any] = {
        "schemaVersion": "1.0.0",
        "channel": f"https://t.me/{CHANNEL}",
        "mode": "download" if args.download else "dry-run",
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "items": [],
        "warnings": ["Catalogue manifest is never modified by this utility.",
                     "Only allow-listed messages with matching Code and Brand captions are accepted."],
    }
    client = TelegramClient(args.session, api_id, api_hash)
    await client.start()
    try:
        entity = await client.get_entity(CHANNEL)
        for code, config in selected.items():
            for message_id in config["message_ids"]:
                item: dict[str, Any] = {
                    "code": str(code), "brand": config["brand"], "messageId": message_id,
                    "post": f"https://t.me/{CHANNEL}/{message_id}", "status": "NOT_RUN",
                }
                try:
                    message = await client.get_messages(entity, ids=message_id)
                    if not message:
                        item.update(status="FAIL", reason="message_not_found")
                    else:
                        valid, reason = validate_caption(message.message or "", code, config["brand"])
                        item["captionValidation"] = reason
                        item["hasMedia"] = bool(message.media)
                        if not valid:
                            item.update(status="FAIL", reason=reason)
                        elif not message.media:
                            item.update(status="FAIL", reason="verified_message_has_no_media")
                        elif not args.download:
                            item.update(status="PASS", reason="metadata_verified_download_not_requested")
                        else:
                            target_dir = OUTPUT_ROOT / str(code)
                            target_dir.mkdir(parents=True, exist_ok=True)
                            destination = target_dir / f"telegram-{message_id}{safe_extension(message)}"
                            if destination.exists() and destination.stat().st_size:
                                saved = destination
                            else:
                                temp = destination.with_suffix(destination.suffix + ".part")
                                saved_result = await client.download_media(message, file=str(temp))
                                if not saved_result or not temp.exists() or not temp.stat().st_size:
                                    temp.unlink(missing_ok=True)
                                    item.update(status="FAIL", reason="download_empty_or_failed")
                                    report["items"].append(item)
                                    await asyncio.sleep(args.delay)
                                    continue
                                temp.replace(destination)
                                saved = destination
                            item.update(status="PASS", localPath=saved.as_posix(),
                                        sizeBytes=saved.stat().st_size, sha256=sha256_file(saved))
                except Exception as exc:
                    item.update(status="FAIL", reason=type(exc).__name__, detail=str(exc)[:300])
                report["items"].append(item)
                print(f"[{item['status']}] code={code} message={message_id} "
                      f"{item.get('reason', item.get('localPath', ''))}")
                await asyncio.sleep(args.delay)
    finally:
        await client.disconnect()

    REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    REPORT_PATH.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    passed = sum(entry["status"] == "PASS" for entry in report["items"])
    failed = sum(entry["status"] == "FAIL" for entry in report["items"])
    print(f"Report: {REPORT_PATH} | PASS={passed} FAIL={failed}")
    return 1 if failed else 0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", help="Download media; otherwise validate captions only.")
    parser.add_argument("--codes", nargs="+", choices=["36", "41", "42"], help="Catalog codes (default: all).")
    parser.add_argument("--session", default="nematisport_telegram_media",
                        help="Local Telethon session name; keep its session file private.")
    parser.add_argument("--delay", type=float, default=2.0, help="Delay between message requests in seconds.")
    args = parser.parse_args()
    if args.delay < 0:
        parser.error("--delay must be >= 0")
    return args


if __name__ == "__main__":
    raise SystemExit(asyncio.run(run(parse_args())))

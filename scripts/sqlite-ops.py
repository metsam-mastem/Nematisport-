#!/usr/bin/env python3
"""Small, standard-library-only SQLite backup and integrity helper."""
import sqlite3
import sys
from pathlib import Path


def connect_readonly(path: str) -> sqlite3.Connection:
    uri = Path(path).resolve().as_uri() + "?mode=ro"
    return sqlite3.connect(uri, uri=True, timeout=30)


def check(path: str) -> None:
    connection = connect_readonly(path)
    try:
        result = connection.execute("PRAGMA integrity_check").fetchone()
        if not result or result[0] != "ok":
            raise RuntimeError(f"SQLite integrity check failed: {result!r}")
    finally:
        connection.close()


def backup(source_path: str, destination_path: str) -> None:
    source = connect_readonly(source_path)
    destination = sqlite3.connect(destination_path, timeout=30)
    try:
        source.backup(destination)
        result = destination.execute("PRAGMA integrity_check").fetchone()
        if not result or result[0] != "ok":
            raise RuntimeError(f"SQLite backup integrity check failed: {result!r}")
    finally:
        destination.close()
        source.close()


def main() -> int:
    if len(sys.argv) == 3 and sys.argv[1] == "check":
        check(sys.argv[2])
        print("ok")
        return 0
    if len(sys.argv) == 4 and sys.argv[1] == "backup":
        backup(sys.argv[2], sys.argv[3])
        print("backup verified")
        return 0
    print("Usage: sqlite-ops.py check <database> | backup <source> <destination>", file=sys.stderr)
    return 2


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"ERROR: {error}", file=sys.stderr)
        raise SystemExit(1)

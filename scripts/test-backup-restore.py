#!/usr/bin/env python3
"""Disposable integration test for the local SQLite backup/restore scripts."""
import os
import sqlite3
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKUP_SCRIPT = ROOT / "scripts" / "backup-local-db.sh"
RESTORE_SCRIPT = ROOT / "scripts" / "restore-local-db.sh"


def run(command, env, expected=0):
    result = subprocess.run(command, cwd=ROOT, env=env, text=True, capture_output=True)
    if result.returncode != expected:
        raise AssertionError(
            f"Command {command!r} returned {result.returncode}, expected {expected}.\n"
            f"stdout:\n{result.stdout}\nstderr:\n{result.stderr}"
        )
    return result


with tempfile.TemporaryDirectory(prefix="nematisport-ops-") as directory:
    root = Path(directory)
    database = root / "live.sqlite"
    backups = root / "backups"
    connection = sqlite3.connect(database)
    connection.execute("PRAGMA journal_mode=WAL")
    connection.execute("CREATE TABLE probe (value TEXT NOT NULL)")
    connection.execute("INSERT INTO probe VALUES ('before-backup')")
    connection.commit()
    connection.close()

    env = os.environ.copy()
    env.update({
        "NEMATISPORT_DB_PATH": str(database),
        "NEMATISPORT_SQLITE_BACKUP_BACKEND": "python",
    })
    run(["bash", str(BACKUP_SCRIPT), str(backups)], env)
    backup_files = list(backups.glob("*.sqlite"))
    assert len(backup_files) == 1, backup_files
    backup_file = backup_files[0]
    assert Path(str(backup_file) + ".sha256").is_file()

    connection = sqlite3.connect(database)
    connection.execute("INSERT INTO probe VALUES ('after-backup')")
    connection.commit()
    connection.close()

    # Restore is fail-closed unless the operator explicitly confirms downtime.
    run(["bash", str(RESTORE_SCRIPT), str(backup_file)], env, expected=1)
    env["NEMATISPORT_APP_STOPPED"] = "1"
    run(["bash", str(RESTORE_SCRIPT), str(backup_file)], env)

    connection = sqlite3.connect(database)
    values = [row[0] for row in connection.execute("SELECT value FROM probe ORDER BY rowid")]
    integrity = connection.execute("PRAGMA integrity_check").fetchone()[0]
    connection.close()
    assert values == ["before-backup"], values
    assert integrity == "ok", integrity
    assert list(root.glob("live.sqlite.pre-restore.*")), "pre-restore safety backup missing"

print("SQLite backup/restore integration: PASS")

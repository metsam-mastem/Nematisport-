#!/usr/bin/env node
import pg from "pg";
import { runMigrationImport } from "../lib/postgres-migration-import.mjs";

function argument(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
}

function has(name) {
  return process.argv.includes(name);
}

async function main() {
  if (!has("--apply") || !has("--allow-disposable-target")) {
    process.stderr.write(
      "Refusing to write. This rehearsal importer requires --apply and --allow-disposable-target.\n"
    );
    process.exitCode = 2;
    return;
  }

  const snapshotPath = argument("--snapshot");
  const manifestPath = argument("--manifest");
  const runId = argument("--run-id");
  const batchSize = Number(argument("--batch-size") || 250);
  if (!snapshotPath || !manifestPath || !runId) {
    process.stderr.write(
      "Usage: node scripts/postgres-migration-import.mjs --snapshot <file> --manifest <file> --run-id <id> --apply --allow-disposable-target [--batch-size 250]\n"
    );
    process.exitCode = 2;
    return;
  }
  if (!process.env.DATABASE_URL) throw new Error("database_url_required");

  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
  try {
    const result = await runMigrationImport({
      pool, snapshotPath, manifestPath, runId, batchSize
    });
    process.stdout.write(JSON.stringify(result) + "\n");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  process.stderr.write(JSON.stringify({
    status: "FAIL",
    error_code: /^[a-z0-9_]+$/.test(error.message) ? error.message : "migration_import_failed"
  }) + "\n");
  process.exitCode = 1;
});

import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { closeLocalDatabase, openLocalDatabase } from "../lib/local-db.mjs";
import { initializeAiReceptionistSchema } from "../lib/ai-receptionist/store.mjs";
import { closePostgresPool, getPostgresPool } from "../lib/postgres-runtime.mjs";
import { compareSchemaInventories } from "../lib/persistence-schema-parity.mjs";

const allowedTargetOnlyColumns = [
  "commerce_order_items.line_position",
  "cart_checkout_request_items.line_position"
];
const temporaryDirectory = mkdtempSync(join(tmpdir(), "nematisport-schema-parity-"));
const sqlitePath = join(temporaryDirectory, "source.sqlite");
const runtime = {};
const pool = getPostgresPool({ runtime, onIdleError: () => {} });

function quoteIdentifier(value) {
  return '"' + String(value).replaceAll('"', '""') + '"';
}

function sqliteInventory(db) {
  const tables = db.prepare(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  ).all();
  return {
    tables: tables.map(({ name }) => {
      const identifier = quoteIdentifier(name);
      const columns = db.prepare("PRAGMA table_info(" + identifier + ")").all().map((column) => ({
        name: column.name,
        type: String(column.type || "").toUpperCase()
      }));
      const foreignKeyRows = db.prepare("PRAGMA foreign_key_list(" + identifier + ")").all();
      const foreignKeys = foreignKeyRows.map((key) => ({
        column: key.from,
        referencedTable: key.table,
        referencedColumn: key.to,
        onDelete: String(key.on_delete).toUpperCase()
      }));
      const indexes = db.prepare("PRAGMA index_list(" + identifier + ")").all()
        .filter((index) => index.origin === "c")
        .map((index) => ({
          name: index.name,
          unique: Boolean(index.unique),
          columns: db.prepare("PRAGMA index_info(" + quoteIdentifier(index.name) + ")").all()
            .sort((a, b) => a.seqno - b.seqno)
            .map((column) => column.name)
        }));
      return { name, columns, foreignKeys, indexes };
    })
  };
}

function postgresType(columnName, sqliteType) {
  if (columnName === "reset_at" || columnName.endsWith("_toman") || columnName.endsWith("_minor_units")) return "bigint";
  if (columnName.endsWith("_at")) return "timestamp with time zone";
  if (columnName === "payload_json") return "jsonb";
  if (columnName === "is_active") return "boolean";
  if (sqliteType === "INTEGER") return "integer";
  if (sqliteType === "TEXT") return "text";
  return sqliteType.toLowerCase();
}

async function postgresInventory(client, source) {
  const tableNames = source.tables.map((table) => table.name);
  const [columnsResult, foreignKeysResult, indexesResult] = await Promise.all([
    client.query(
      "SELECT table_name,column_name,data_type FROM information_schema.columns WHERE table_schema='public' AND table_name = ANY($1::text[]) ORDER BY table_name,ordinal_position",
      [tableNames]
    ),
    client.query(
      `SELECT kcu.table_name,kcu.column_name,ccu.table_name AS referenced_table,
        ccu.column_name AS referenced_column,rc.delete_rule
       FROM information_schema.table_constraints tc
       JOIN information_schema.key_column_usage kcu
         ON tc.constraint_schema=kcu.constraint_schema AND tc.constraint_name=kcu.constraint_name AND tc.table_name=kcu.table_name
       JOIN information_schema.constraint_column_usage ccu
         ON tc.constraint_schema=ccu.constraint_schema AND tc.constraint_name=ccu.constraint_name
       JOIN information_schema.referential_constraints rc
         ON tc.constraint_schema=rc.constraint_schema AND tc.constraint_name=rc.constraint_name
       WHERE tc.constraint_schema='public' AND tc.constraint_type='FOREIGN KEY'
         AND tc.table_name = ANY($1::text[])
       ORDER BY kcu.table_name,kcu.column_name`,
      [tableNames]
    ),
    client.query(
      `SELECT t.relname AS table_name,i.relname AS index_name,ix.indisunique AS is_unique,
        array_agg(a.attname::text ORDER BY key_column.ordinality) AS columns
       FROM pg_class t
       JOIN pg_namespace n ON n.oid=t.relnamespace
       JOIN pg_index ix ON ix.indrelid=t.oid
       JOIN pg_class i ON i.oid=ix.indexrelid
       CROSS JOIN LATERAL unnest(ix.indkey) WITH ORDINALITY AS key_column(attnum,ordinality)
       JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum=key_column.attnum
       WHERE n.nspname='public' AND t.relname = ANY($1::text[])
         AND NOT ix.indisprimary
         AND NOT EXISTS (SELECT 1 FROM pg_constraint c WHERE c.conindid=i.oid AND c.contype='u')
       GROUP BY t.relname,i.relname,ix.indisunique
       ORDER BY t.relname,i.relname`,
      [tableNames]
    )
  ]);

  const targetTables = new Map();
  for (const table of source.tables) {
    targetTables.set(table.name, { name: table.name, columns: [], foreignKeys: [], indexes: [] });
  }
  for (const column of columnsResult.rows) {
    targetTables.get(column.table_name)?.columns.push({
      name: column.column_name,
      type: column.data_type
    });
  }
  for (const key of foreignKeysResult.rows) {
    targetTables.get(key.table_name)?.foreignKeys.push({
      column: key.column_name,
      referencedTable: key.referenced_table,
      referencedColumn: key.referenced_column,
      onDelete: String(key.delete_rule).toUpperCase()
    });
  }
  for (const index of indexesResult.rows) {
    targetTables.get(index.table_name)?.indexes.push({
      name: index.index_name,
      unique: Boolean(index.is_unique),
      columns: index.columns
    });
  }
  return { tables: [...targetTables.values()] };
}

try {
  const sqlite = openLocalDatabase(sqlitePath);
  initializeAiReceptionistSchema(sqlite);
  const source = sqliteInventory(sqlite);
  const target = await postgresInventory(pool, source);
  for (const table of source.tables) {
    for (const column of table.columns) column.type = postgresType(column.name, column.type);
  }
  const comparison = compareSchemaInventories(source, target, { allowedTargetOnlyColumns });
  assert.equal(
    comparison.compatible,
    true,
    "SQLite/PostgreSQL schema parity failed: " + JSON.stringify(comparison.differences, null, 2)
  );
  process.stdout.write(JSON.stringify({
    status: "PASS",
    sourceTableCount: source.tables.length,
    sourceColumnCount: source.tables.reduce((count, table) => count + table.columns.length, 0),
    foreignKeyCount: source.tables.reduce((count, table) => count + table.foreignKeys.length, 0),
    explicitIndexCount: source.tables.reduce((count, table) => count + table.indexes.length, 0),
    approvedTargetOnlyColumns: allowedTargetOnlyColumns
  }) + "\n");
} finally {
  closeLocalDatabase(sqlitePath);
  await closePostgresPool(runtime);
  rmSync(temporaryDirectory, { recursive: true, force: true });
}

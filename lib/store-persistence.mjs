import { listActiveProducts } from "./local-db.mjs";
import { getPostgresPool } from "./postgres-runtime.mjs";
import { listActiveProducts as listPostgresActiveProducts } from "./postgres-catalog-repository.mjs";

/**
 * Explicit storefront persistence selector.
 * PostgreSQL failures never fall back to SQLite.
 */
export async function readStoreProducts(options = {}) {
  const env = options.env ?? process.env;
  const mode = env.NEMATISPORT_PERSISTENCE ?? "sqlite";
  const sqliteReader = options.sqliteReader ?? listActiveProducts;

  if (mode === "sqlite") return await sqliteReader();
  if (mode !== "postgres") throw new Error("persistence_mode_invalid");
  if (typeof env.DATABASE_URL !== "string" || env.DATABASE_URL.trim() === "") {
    throw new Error("postgres_persistence_requires_database_url");
  }

  if (typeof options.postgresReader === "function") return await options.postgresReader();
  const pool = getPostgresPool({ env, onIdleError: (metadata) => console.error("postgres_idle_client_error", metadata) });
  return await listPostgresActiveProducts(pool);
}

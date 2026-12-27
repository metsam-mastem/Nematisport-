import { resolvePostgresConfig } from "./postgres-config.mjs";

const POOL_SLOT = Symbol.for("nematisport.postgres.pool.v1");

function invalid(code) {
  throw new Error(code);
}

function isRuntimeObject(value) {
  return value !== null && (typeof value === "object" || typeof value === "function");
}

/**
 * Create one bounded PostgreSQL pool per Node.js process/runtime object.
 * PoolConstructor is injected so lifecycle behavior can be tested without a database.
 */
export function createPostgresPool(PoolConstructor, options = {}) {
  if (typeof PoolConstructor !== "function") invalid("postgres_pool_constructor_invalid");

  const runtime = options.runtime ?? globalThis;
  if (!isRuntimeObject(runtime)) invalid("postgres_runtime_invalid");

  const existing = runtime[POOL_SLOT];
  if (existing) return existing;

  if (typeof options.onIdleError !== "function") {
    invalid("postgres_idle_error_handler_required");
  }

  const config = resolvePostgresConfig(options.env ?? process.env);
  const pool = new PoolConstructor(config);

  if (!pool || typeof pool.on !== "function" || typeof pool.end !== "function") {
    invalid("postgres_pool_instance_invalid");
  }

  pool.on("error", (error) => {
    const metadata = Object.freeze({
      code: typeof error?.code === "string" ? error.code : "unknown",
      name: typeof error?.name === "string" ? error.name : "Error"
    });
    options.onIdleError(metadata);
  });

  Object.defineProperty(runtime, POOL_SLOT, {
    value: pool,
    configurable: true,
    enumerable: false,
    writable: true
  });

  return pool;
}

/**
 * Drain and remove the process-scoped pool.
 * If pool.end() fails, retain the pool reference so shutdown can be retried.
 */
export async function closePostgresPool(runtime = globalThis) {
  if (!isRuntimeObject(runtime)) invalid("postgres_runtime_invalid");
  const pool = runtime[POOL_SLOT];
  if (!pool) return false;

  await pool.end();
  delete runtime[POOL_SLOT];
  return true;
}

/**
 * Return bounded, non-sensitive pool pressure counters.
 */
export function getPostgresPoolStats(pool) {
  const readCounter = (key) => {
    const value = pool?.[key];
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  };

  return {
    totalCount: readCounter("totalCount"),
    idleCount: readCounter("idleCount"),
    waitingCount: readCounter("waitingCount")
  };
}

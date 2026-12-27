const DEFAULT_POOL_MAX = 5;
const DEFAULT_IDLE_TIMEOUT_MS = 30_000;
const DEFAULT_CONNECTION_TIMEOUT_MS = 5_000;

const POOL_MAX_BOUNDS = Object.freeze({ min: 1, max: 20 });
const IDLE_TIMEOUT_BOUNDS = Object.freeze({ min: 1_000, max: 120_000 });
const CONNECTION_TIMEOUT_BOUNDS = Object.freeze({ min: 500, max: 30_000 });
const TLS_QUERY_PARAMETERS = new Set([
  "sslmode",
  "sslcert",
  "sslkey",
  "sslrootcert",
  "sslpassword"
]);

function invalid(code) {
  throw new Error(code);
}

function parseBoundedInteger(env, key, fallback, bounds, errorCode) {
  const raw = env[key];
  if (raw === undefined || raw === null || raw === "") return fallback;
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) invalid(errorCode);
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < bounds.min || value > bounds.max) {
    invalid(errorCode);
  }
  return value;
}

function isLoopback(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

function parseDatabaseUrl(raw) {
  if (typeof raw !== "string" || raw.trim() === "") invalid("database_url_required");
  let url;
  try {
    url = new URL(raw);
  } catch {
    invalid("database_url_invalid");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname) {
    invalid("database_url_invalid");
  }
  let databaseName;
  try {
    databaseName = decodeURIComponent(url.pathname.slice(1)).trim();
  } catch {
    invalid("database_url_invalid");
  }
  if (url.pathname.length <= 1 || databaseName === "") invalid("database_name_required");
  for (const key of url.searchParams.keys()) {
    if (TLS_QUERY_PARAMETERS.has(key.toLowerCase())) {
      invalid("database_url_tls_parameter_forbidden");
    }
  }
  return url;
}

/**
 * Resolve and validate server-side PostgreSQL pool configuration.
 * The returned connection string contains credentials and must never be logged.
 */
export function resolvePostgresConfig(env = process.env) {
  if (!env || typeof env !== "object" || Array.isArray(env)) {
    invalid("postgres_environment_invalid");
  }

  const url = parseDatabaseUrl(env.DATABASE_URL);
  const production = env.NODE_ENV === "production";
  if (production && (!url.username || !url.password)) {
    invalid("production_database_password_required");
  }

  const local = isLoopback(url.hostname);
  const requestedTlsMode = env.PG_SSL_MODE;
  const tlsMode = requestedTlsMode || (production || !local ? "verify-full" : "disable");
  if (!["disable", "require", "verify-full"].includes(tlsMode)) {
    invalid("pg_ssl_mode_invalid");
  }
  if (production && tlsMode !== "verify-full") {
    invalid("production_requires_verified_tls");
  }
  if (!local && tlsMode === "disable") {
    invalid("remote_database_requires_tls");
  }

  const max = parseBoundedInteger(env, "PG_POOL_MAX", DEFAULT_POOL_MAX, POOL_MAX_BOUNDS, "pg_pool_max_invalid");
  const idleTimeoutMillis = parseBoundedInteger(
    env,
    "PG_IDLE_TIMEOUT_MS",
    DEFAULT_IDLE_TIMEOUT_MS,
    IDLE_TIMEOUT_BOUNDS,
    "pg_idle_timeout_invalid"
  );
  const connectionTimeoutMillis = parseBoundedInteger(
    env,
    "PG_CONNECTION_TIMEOUT_MS",
    DEFAULT_CONNECTION_TIMEOUT_MS,
    CONNECTION_TIMEOUT_BOUNDS,
    "pg_connection_timeout_invalid"
  );

  const ssl = tlsMode === "disable"
    ? false
    : { rejectUnauthorized: tlsMode === "verify-full" };

  return {
    connectionString: env.DATABASE_URL.trim(),
    max,
    idleTimeoutMillis,
    connectionTimeoutMillis,
    ssl
  };
}

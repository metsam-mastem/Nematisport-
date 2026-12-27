import test from "node:test";
import assert from "node:assert/strict";
import { resolvePostgresConfig } from "./postgres-config.mjs";

const baseEnv = {
  NODE_ENV: "development",
  DATABASE_URL: "postgresql://nemati:secret@127.0.0.1:5432/nematisport"
};

test("uses a bounded pool and disables TLS only for a local development database", () => {
  const config = resolvePostgresConfig(baseEnv);
  assert.equal(config.max, 5);
  assert.equal(config.idleTimeoutMillis, 30000);
  assert.equal(config.connectionTimeoutMillis, 5000);
  assert.equal(config.ssl, false);
  assert.equal(config.connectionString, baseEnv.DATABASE_URL);
});

test("defaults remote database connections to verified TLS", () => {
  const config = resolvePostgresConfig({
    ...baseEnv,
    DATABASE_URL: "postgres://nemati:secret@db.example.net:5432/nematisport"
  });
  assert.deepEqual(config.ssl, { rejectUnauthorized: true });
});

test("requires verified TLS for production connections", () => {
  const config = resolvePostgresConfig({
    ...baseEnv,
    NODE_ENV: "production",
    DATABASE_URL: "postgres://nemati:secret@db.example.net:5432/nematisport"
  });
  assert.deepEqual(config.ssl, { rejectUnauthorized: true });
});

test("rejects insecure TLS modes in production", () => {
  assert.throws(() => resolvePostgresConfig({
    ...baseEnv,
    NODE_ENV: "production",
    PG_SSL_MODE: "disable"
  }), /production_requires_verified_tls/);
  assert.throws(() => resolvePostgresConfig({
    ...baseEnv,
    NODE_ENV: "production",
    PG_SSL_MODE: "require"
  }), /production_requires_verified_tls/);
});

test("rejects missing database URL", () => {
  assert.throws(() => resolvePostgresConfig({ NODE_ENV: "test" }), /database_url_required/);
});

test("rejects unsupported protocols and missing database names", () => {
  assert.throws(() => resolvePostgresConfig({ ...baseEnv, DATABASE_URL: "https://db.example.net/nematisport" }), /database_url_invalid/);
  assert.throws(() => resolvePostgresConfig({ ...baseEnv, DATABASE_URL: "postgres://db.example.net/" }), /database_name_required/);
});

test("rejects malformed percent encoding in the database name", () => {
  assert.throws(() => resolvePostgresConfig({ ...baseEnv, DATABASE_URL: "postgres://db.example.net/nemati%ZZ" }), /database_url_invalid/);
});

test("rejects connection strings that override the explicit TLS policy", () => {
  assert.throws(() => resolvePostgresConfig({
    ...baseEnv,
    DATABASE_URL: "postgres://nemati:secret@db.example.net/nematisport?sslmode=disable"
  }), /database_url_tls_parameter_forbidden/);
});

test("rejects invalid pool bounds and non-integer configuration", () => {
  assert.throws(() => resolvePostgresConfig({ ...baseEnv, PG_POOL_MAX: "0" }), /pg_pool_max_invalid/);
  assert.throws(() => resolvePostgresConfig({ ...baseEnv, PG_POOL_MAX: "21" }), /pg_pool_max_invalid/);
  assert.throws(() => resolvePostgresConfig({ ...baseEnv, PG_POOL_MAX: "2.5" }), /pg_pool_max_invalid/);
});

test("rejects unsafe timeout values", () => {
  assert.throws(() => resolvePostgresConfig({ ...baseEnv, PG_IDLE_TIMEOUT_MS: "50" }), /pg_idle_timeout_invalid/);
  assert.throws(() => resolvePostgresConfig({ ...baseEnv, PG_CONNECTION_TIMEOUT_MS: "999999" }), /pg_connection_timeout_invalid/);
});

test("rejects unknown TLS modes and non-loopback insecure remote TLS", () => {
  assert.throws(() => resolvePostgresConfig({ ...baseEnv, PG_SSL_MODE: "off" }), /pg_ssl_mode_invalid/);
  assert.throws(() => resolvePostgresConfig({
    ...baseEnv,
    DATABASE_URL: "postgres://nemati:secret@db.example.net/nematisport",
    PG_SSL_MODE: "disable"
  }), /remote_database_requires_tls/);
});

test("requires a password for production database connections", () => {
  assert.throws(() => resolvePostgresConfig({
    ...baseEnv,
    NODE_ENV: "production",
    DATABASE_URL: "postgres://nemati@db.example.net/nematisport"
  }), /production_database_password_required/);
});

import pg from "pg";
import {
  createPostgresPool,
  closePostgresPool,
  getPostgresPoolStats
} from "./postgres-pool.mjs";

/**
 * Server-only composition root for the real node-postgres Pool.
 * The pool is created lazily and remains process-scoped.
 */
export function getPostgresPool(options = {}) {
  return createPostgresPool(pg.Pool, options);
}

export { closePostgresPool, getPostgresPoolStats };

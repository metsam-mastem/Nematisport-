import type {
  PostgresPoolInstance,
  PostgresPoolOptions
} from "./postgres-pool.mjs";

export function getPostgresPool(options: PostgresPoolOptions): PostgresPoolInstance;
export function closePostgresPool(runtime?: Record<PropertyKey, unknown>): Promise<boolean>;
export function getPostgresPoolStats(pool: Partial<PostgresPoolInstance> | null | undefined): {
  totalCount: number;
  idleCount: number;
  waitingCount: number;
};

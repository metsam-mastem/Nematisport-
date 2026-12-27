import type { PostgresPoolConfiguration } from "./postgres-config.mjs";

export interface PostgresPoolErrorMetadata {
  code: string;
  name: string;
}

export interface PostgresPoolInstance {
  on(event: "error", listener: (error: Error & { code?: string }) => void): this;
  end(): Promise<void>;
  totalCount?: number;
  idleCount?: number;
  waitingCount?: number;
}

export interface PostgresPoolOptions {
  env?: Record<string, string | undefined>;
  runtime?: Record<PropertyKey, unknown>;
  onIdleError: (metadata: PostgresPoolErrorMetadata) => void;
}

export interface PostgresPoolConstructor {
  new (configuration: PostgresPoolConfiguration): PostgresPoolInstance;
}

export function createPostgresPool(
  PoolConstructor: PostgresPoolConstructor,
  options: PostgresPoolOptions
): PostgresPoolInstance;

export function closePostgresPool(runtime?: Record<PropertyKey, unknown>): Promise<boolean>;

export function getPostgresPoolStats(pool: Partial<PostgresPoolInstance> | null | undefined): {
  totalCount: number;
  idleCount: number;
  waitingCount: number;
};

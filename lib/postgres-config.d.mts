export interface PostgresPoolConfiguration {
  /** Secret-bearing value; never log or expose to client-side code. */
  connectionString: string;
  max: number;
  idleTimeoutMillis: number;
  connectionTimeoutMillis: number;
  ssl: false | { rejectUnauthorized: boolean };
}

/**
 * Resolve fail-closed PostgreSQL connection settings from server environment variables.
 * Production requires verified TLS and an explicit username/password.
 */
export function resolvePostgresConfig(
  env?: Record<string, string | undefined>
): PostgresPoolConfiguration;

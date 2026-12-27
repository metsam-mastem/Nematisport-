export interface PostgresTransactionClient {
  query(text: string, values?: readonly unknown[]): Promise<unknown>;
  release(): void;
}

export interface PostgresTransactionPool {
  connect(): Promise<PostgresTransactionClient>;
}

/**
 * Run all callback statements on one checked-out client.
 * Rolls back when the operation or commit fails and always releases the client.
 */
export function withPostgresTransaction<T>(
  pool: PostgresTransactionPool,
  operation: (client: PostgresTransactionClient) => Promise<T> | T
): Promise<T>;

/**
 * Execute a callback within one PostgreSQL transaction.
 * All callback queries use the same checked-out client; the client is always released.
 */
export async function withPostgresTransaction(pool, operation) {
  if (!pool || typeof pool.connect !== "function") {
    throw new Error("postgres_pool_invalid");
  }
  if (typeof operation !== "function") {
    throw new Error("postgres_transaction_operation_invalid");
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const result = await operation(client);

    await client.query("COMMIT");
    transactionStarted = false;
    return result;
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        throw new AggregateError(
          [error, rollbackError],
          "postgres_transaction_rollback_failed",
          { cause: error }
        );
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

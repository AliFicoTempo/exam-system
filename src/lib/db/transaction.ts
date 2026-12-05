import type { PoolClient, QueryResult, QueryResultRow } from "pg";
import { pool } from "./pool";

export async function withTransaction<T>(
  operation: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("PostgreSQL transaction rollback failed.", rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function selectForUpdate<Row extends QueryResultRow>(
  client: PoolClient,
  sql: string,
  values: readonly unknown[] = [],
): Promise<QueryResult<Row>> {
  if (!/^\s*SELECT\b/i.test(sql) || !/\bFOR\s+UPDATE\s*;?\s*$/i.test(sql)) {
    throw new Error("selectForUpdate requires a SELECT statement ending in FOR UPDATE.");
  }

  return client.query<Row>(sql, [...values]);
}

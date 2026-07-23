import { Pool, type PoolClient, type PoolConfig, type QueryResultRow } from 'pg';

export interface Transaction {
  query<T extends QueryResultRow>(text: string, values?: readonly unknown[]): Promise<readonly T[]>;
}

export interface TransactionManager {
  inTransaction<T>(work: (transaction: Transaction) => Promise<T>): Promise<T>;
}

export function createPostgresPool(config: PoolConfig): Pool {
  return new Pool({
    max: 20,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
    statement_timeout: 15_000,
    ...config,
  });
}

function transactionFor(client: PoolClient): Transaction {
  return {
    async query<T extends QueryResultRow>(
      text: string,
      values: readonly unknown[] = [],
    ): Promise<readonly T[]> {
      const result = await client.query<T>(text, [...values]);
      return result.rows;
    },
  };
}

export class PostgresTransactionManager implements TransactionManager {
  constructor(private readonly pool: Pool) {}

  async inTransaction<T>(work: (transaction: Transaction) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(transactionFor(client));
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

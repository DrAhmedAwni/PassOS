import type { QueryResultRow } from 'pg';

import type { Transaction } from './database.js';

export interface PersistedTenantRecord extends QueryResultRow {
  readonly id: string;
  readonly tenant_id: string;
  readonly version: number;
}

const safeSqlIdentifier = /^[a-z][a-z0-9_]*$/u;

export abstract class TenantRepositoryBase<T extends PersistedTenantRecord> {
  constructor(protected readonly tableName: string) {
    if (!safeSqlIdentifier.test(tableName)) {
      throw new Error('INVALID_TABLE_NAME');
    }
  }

  async findById(transaction: Transaction, tenantId: string, id: string): Promise<T | undefined> {
    const rows = await transaction.query<T>(
      `SELECT * FROM ${this.tableName} WHERE tenant_id = $1 AND id = $2 LIMIT 1`,
      [tenantId, id],
    );
    return rows[0];
  }

  async list(transaction: Transaction, tenantId: string, limit = 100): Promise<readonly T[]> {
    const boundedLimit = Math.min(Math.max(Math.floor(limit), 1), 100);
    return transaction.query<T>(
      `SELECT * FROM ${this.tableName} WHERE tenant_id = $1 ORDER BY id LIMIT $2`,
      [tenantId, boundedLimit],
    );
  }

  async updateWithVersion(
    transaction: Transaction,
    tenantId: string,
    id: string,
    expectedVersion: number,
    changes: Readonly<Record<string, unknown>>,
  ): Promise<T> {
    const entries = Object.entries(changes);
    if (entries.length === 0) throw new Error('EMPTY_UPDATE');
    if (entries.some(([column]) => !safeSqlIdentifier.test(column))) {
      throw new Error('INVALID_COLUMN_NAME');
    }
    const assignments = entries
      .map(([column], index) => `${column} = $${String(index + 4)}`)
      .join(', ');
    const values = entries.map(([, value]) => value);
    const rows = await transaction.query<T>(
      `UPDATE ${this.tableName}
          SET ${assignments}, version = version + 1, updated_at = now()
        WHERE tenant_id = $1 AND id = $2 AND version = $3
        RETURNING *`,
      [tenantId, id, expectedVersion, ...values],
    );
    if (rows[0] === undefined) throw new Error('VERSION_CONFLICT');
    return rows[0];
  }
}

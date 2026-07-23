import type { PoolClient } from 'pg';

/**
 * Production adapters execute this inside the same transaction that writes the
 * attempt, decision, optional reservation, audit evidence, and outbox record.
 * Locking the credential serializes usage-limit decisions across API replicas.
 */
export const credentialUsageLockSql = `
  SELECT id, usage_limit, usage_count, status
  FROM qr_credentials
  WHERE tenant_id = $1 AND id = $2
  FOR UPDATE
` as const;

export async function lockCredentialUsage(
  client: PoolClient,
  tenantId: string,
  credentialId: string,
): Promise<void> {
  const result = await client.query(credentialUsageLockSql, [tenantId, credentialId]);
  if (result.rowCount !== 1) throw new Error('CREDENTIAL_NOT_FOUND');
}

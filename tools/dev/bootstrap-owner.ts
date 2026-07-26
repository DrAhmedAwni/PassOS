import { randomUUID } from 'node:crypto';

import { createPostgresPool } from '../../apps/api/src/adapters/postgresql/database.js';

async function main(): Promise<void> {
  const tenantId = required('PASSOS_OWNER_TENANT_ID');
  const oidcSubject = required('PASSOS_OWNER_OIDC_SUBJECT');
  const environment = process.env.PASSOS_ENVIRONMENT ?? 'local';
  if (
    !['local', 'test'].includes(environment) &&
    process.env.PASSOS_ALLOW_OWNER_BOOTSTRAP !== 'true'
  ) {
    throw new Error('OWNER_BOOTSTRAP_NOT_AUTHORIZED_FOR_ENVIRONMENT');
  }
  const pool = createPostgresPool({
    connectionString:
      process.env.PASSOS_DATABASE_URL ??
      'postgresql://passos_local:local_only_change_me@localhost:5432/passos',
  });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const tenant = await client.query(`SELECT id FROM tenants WHERE id=$1 FOR UPDATE`, [tenantId]);
    if (tenant.rowCount !== 1) throw new Error('OWNER_TENANT_NOT_FOUND');
    await client.query(
      `INSERT INTO role_definitions
        (tenant_id,code,name_en,name_ar,permissions,system_role,lifecycle)
       VALUES ($1,'owner','Owner','المالك',ARRAY['*'],true,'active')
       ON CONFLICT (tenant_id,code) DO NOTHING`,
      [tenantId],
    );
    const account = await client.query<{ id: string }>(
      `INSERT INTO accounts(id,tenant_id,oidc_subject,lifecycle)
       VALUES ($1,$2,$3,'active')
       ON CONFLICT (tenant_id,oidc_subject)
       DO UPDATE SET lifecycle='active',version=accounts.version+1
       RETURNING id`,
      [randomUUID(), tenantId, oidcSubject],
    );
    const accountId = account.rows[0]?.id;
    if (accountId === undefined) throw new Error('OWNER_ACCOUNT_CREATE_FAILED');
    const existing = await client.query(
      `SELECT id FROM account_role_assignments
       WHERE tenant_id=$1 AND account_id=$2 AND role_code='owner'
         AND lifecycle='active'`,
      [tenantId, accountId],
    );
    if (existing.rowCount === 0) {
      await client.query(
        `INSERT INTO account_role_assignments
          (id,tenant_id,account_id,role_code,organization_ids,valid_from,
           lifecycle,assigned_by,reason,correlation_id)
         VALUES ($1,$2,$3,'owner','{}',now(),'active','bootstrap',
                 'Initial owner bootstrap',$4)`,
        [randomUUID(), tenantId, accountId, randomUUID()],
      );
    }
    await client.query('COMMIT');
    process.stdout.write(`${JSON.stringify({ bootstrapped: true, tenantId, accountId })}\n`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (value === undefined || value.length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

void main();

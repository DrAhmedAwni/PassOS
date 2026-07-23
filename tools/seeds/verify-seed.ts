import { createPostgresPool } from '../../apps/api/src/adapters/postgresql/database.js';
import { tenantAlphaId, tenantBetaId } from '../../packages/testing/src/index.js';

async function main(): Promise<void> {
  const pool = createPostgresPool({
    connectionString:
      process.env.PASSOS_DATABASE_URL ??
      'postgresql://passos_local:local_only_change_me@localhost:5432/passos',
  });
  try {
    const summary = await pool.query<{
      tenant_id: string;
      organizations: string;
      sites: string;
      access_points: string;
      identities: string;
    }>(
      `SELECT t.id tenant_id,
        count(DISTINCT o.id)::text organizations,
        count(DISTINCT s.id)::text sites,
        count(DISTINCT ap.id)::text access_points,
        count(DISTINCT i.id)::text identities
       FROM tenants t
       JOIN organizations o ON o.tenant_id=t.id
       JOIN sites s ON s.tenant_id=t.id
       JOIN access_points ap ON ap.tenant_id=t.id
       JOIN identities i ON i.tenant_id=t.id
       WHERE t.id=ANY($1::uuid[])
       GROUP BY t.id ORDER BY t.id`,
      [[tenantAlphaId, tenantBetaId]],
    );
    if (
      summary.rows.length !== 2 ||
      summary.rows.some(
        (row) =>
          Number(row.organizations) !== 1 ||
          Number(row.sites) !== 1 ||
          Number(row.access_points) !== 1 ||
          Number(row.identities) !== 8,
      )
    )
      throw new Error('SYNTHETIC_SEED_INCOMPLETE');
    const isolation = await pool.query<{ leaked: string }>(
      `SELECT count(*)::text leaked FROM identities
       WHERE tenant_id=$1 AND id IN (SELECT id FROM identities WHERE tenant_id=$2)`,
      [tenantAlphaId, tenantBetaId],
    );
    if (isolation.rows[0]?.leaked !== '0') throw new Error('SYNTHETIC_SEED_TENANT_COLLISION');
    process.stdout.write(`${JSON.stringify({ verified: true, tenants: summary.rows })}\n`);
  } finally {
    await pool.end();
  }
}

void main();

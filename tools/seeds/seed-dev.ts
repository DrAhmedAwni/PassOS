import { createPostgresPool } from '../../apps/api/src/adapters/postgresql/database.js';
import {
  createSyntheticPersonas,
  createTwoTenantFixtures,
} from '../../packages/testing/src/index.js';

const tenants = createTwoTenantFixtures();
const personas = createSyntheticPersonas();

function scopedId(tenantIndex: number, kind: number, item = 1): string {
  return `${tenantIndex}${kind}000000-0000-4000-8000-${String(item).padStart(12, '0')}`;
}

async function main(): Promise<void> {
  const pool = createPostgresPool({
    connectionString:
      process.env.PASSOS_DATABASE_URL ??
      'postgresql://passos_local:local_only_change_me@localhost:5432/passos',
  });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const [index, tenant] of tenants.entries()) {
      const scope = index + 1;
      const organizationId = scopedId(scope, 1);
      const siteId = scopedId(scope, 2);
      const accessPointId = scopedId(scope, 3);
      await client.query(
        `INSERT INTO tenants (id,reference,name,lifecycle)
         VALUES ($1,$2,$3,'active')
         ON CONFLICT (id) DO UPDATE SET name=excluded.name,lifecycle='active',updated_at=now()`,
        [tenant.tenantId, `synthetic-tenant-${scope}`, `Synthetic Tenant ${scope}`],
      );
      await client.query(
        `INSERT INTO organizations
          (id,tenant_id,reference,name,timezone,languages,lifecycle,readiness)
         VALUES ($1,$2,$3,$4,'Africa/Cairo',ARRAY['en','ar'],'active','ready')
         ON CONFLICT (id,tenant_id) DO UPDATE
           SET name=excluded.name,lifecycle='active',readiness='ready',updated_at=now()`,
        [
          organizationId,
          tenant.tenantId,
          tenant.organizationReference,
          `Synthetic Community ${scope}`,
        ],
      );
      await client.query(
        `INSERT INTO sites
          (id,tenant_id,organization_id,reference,name,timezone,lifecycle)
         VALUES ($1,$2,$3,$4,$5,'Africa/Cairo','active')
         ON CONFLICT (id,tenant_id) DO UPDATE SET name=excluded.name,lifecycle='active'`,
        [siteId, tenant.tenantId, organizationId, tenant.siteReference, `Synthetic Site ${scope}`],
      );
      await client.query(
        `INSERT INTO access_points
          (id,tenant_id,site_id,reference,name,directions,lifecycle)
         VALUES ($1,$2,$3,'main-gate',$4,ARRAY['entry','exit'],'active')
         ON CONFLICT (id,tenant_id) DO UPDATE SET name=excluded.name,lifecycle='active'`,
        [accessPointId, tenant.tenantId, siteId, `Synthetic Main Gate ${scope}`],
      );
      for (const [personaIndex, persona] of personas.entries()) {
        const identityId = scopedId(scope, 4, personaIndex + 1);
        await client.query(
          `INSERT INTO identities
            (id,tenant_id,kind,display_name,contact,contact_classification,
             account_required,lifecycle)
           VALUES ($1,$2,'person',$3,$4::jsonb,'confidential',$5,'active')
           ON CONFLICT (id,tenant_id) DO UPDATE
             SET display_name=excluded.display_name,contact=excluded.contact,lifecycle='active'`,
          [
            identityId,
            tenant.tenantId,
            `${persona.displayName} T${scope}`,
            JSON.stringify(persona.email ? { email: persona.email } : { phone: '+201000000000' }),
            persona.role !== 'visitor',
          ],
        );
        if (persona.role === 'host' || persona.role === 'visitor') {
          await client.query(
            `INSERT INTO relationships
              (id,tenant_id,organization_id,identity_id,type_code,site_ids,
               verification,valid_from,lifecycle)
             VALUES ($1,$2,$3,$4,$5,ARRAY[$6::uuid],'synthetic-seed',
                     '2026-01-01T00:00:00Z','active')
             ON CONFLICT (id,tenant_id) DO UPDATE SET lifecycle='active'`,
            [
              scopedId(scope, 5, personaIndex + 1),
              tenant.tenantId,
              organizationId,
              identityId,
              persona.role === 'host' ? 'AUTHORIZED_HOST' : 'VISITOR',
              siteId,
            ],
          );
        }
        if (persona.role === 'host') {
          await client.query(
            `INSERT INTO host_allowances
              (tenant_id,host_identity_id,allowance_key,allowance_limit,consumed)
             VALUES ($1,$2,'visitor-invitation',100,0)
             ON CONFLICT (tenant_id,host_identity_id,allowance_key)
             DO UPDATE SET allowance_limit=100,consumed=0`,
            [tenant.tenantId, identityId],
          );
        }
      }
    }
    await client.query('COMMIT');
    process.stdout.write(
      `${JSON.stringify({ seeded: true, tenants: tenants.length, personasPerTenant: personas.length })}\n`,
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

void main();

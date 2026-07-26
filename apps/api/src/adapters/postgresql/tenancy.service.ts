import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { readinessRequirements } from '@passos/application';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

interface TenantRow extends QueryResultRow {
  id: string;
  reference: string;
  name: string;
  lifecycle: 'active' | 'limited' | 'suspended';
  version: number;
}

interface ReadinessRow extends QueryResultRow {
  ready: boolean;
  blockers: string[];
  evidence: Record<string, unknown>;
  checked_at: Date;
  checked_by: string;
  correlation_id: string;
}

export interface PlatformAuthority {
  actorId: string;
  permissions: readonly string[];
}

export interface ProvisionTenantInput {
  reference: string;
  name: string;
  administratorSubject: string;
  compound: { reference: string; name: string };
  site: { reference: string; name: string };
  gate: { reference: string; name: string };
  timezone: string;
}

export interface TenantAuthority extends PlatformAuthority {
  tenantId: string;
  organizationIds: readonly string[];
}

const reviewRequirements = new Set([
  'SECURITY_REVIEW_COMPLETE',
  'PRIVACY_REVIEW_COMPLETE',
  'UAT_EVIDENCE_COMPLETE',
]);

@Injectable()
export class PostgresTenancyService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async listTenants(authority: PlatformAuthority) {
    requireOwner(authority);
    const result = await this.pool.query<TenantRow>(
      `SELECT tenant.id,tenant.reference,tenant.name,tenant.lifecycle,tenant.version
       FROM tenants tenant
       WHERE NOT EXISTS (
         SELECT 1
         FROM account_role_assignments assignment
         WHERE assignment.tenant_id=tenant.id
           AND assignment.role_code='owner'
           AND assignment.lifecycle='active'
       )
       ORDER BY tenant.name,tenant.id`,
    );
    return result.rows.map(mapTenant);
  }

  async getTenant(authority: PlatformAuthority, id: string) {
    requireOwner(authority);
    const result = await this.pool.query<TenantRow>(
      `SELECT id,reference,name,lifecycle,version FROM tenants WHERE id=$1`,
      [id],
    );
    const row = result.rows[0];
    if (row === undefined) throw new Error('TENANT_NOT_FOUND');
    return mapTenant(row);
  }

  async provisionTenant(authority: PlatformAuthority, input: ProvisionTenantInput) {
    requireOwner(authority);
    const reference = input.reference.trim().toLowerCase();
    const name = input.name.trim();
    const administratorSubject = input.administratorSubject.trim();
    const compoundReference = validReference(input.compound.reference);
    const compoundName = validName(input.compound.name);
    const siteReference = validReference(input.site.reference);
    const siteName = validName(input.site.name);
    const gateReference = validReference(input.gate.reference);
    const gateName = validName(input.gate.name);
    if (
      !/^[a-z0-9][a-z0-9-]{2,47}$/u.test(reference) ||
      name.length < 2 ||
      name.length > 120 ||
      administratorSubject.length < 3 ||
      administratorSubject.length > 255 ||
      !/^[A-Za-z0-9._:@/+~-]+$/u.test(administratorSubject) ||
      !validTimezone(input.timezone)
    ) {
      throw new Error('TENANT_INPUT_INVALID');
    }
    const id = randomUUID();
    const administratorAccountId = randomUUID();
    const organizationId = randomUUID();
    const siteId = randomUUID();
    const accessPointId = randomUUID();
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query<TenantRow>(
        `INSERT INTO tenants (id,reference,name,lifecycle)
         VALUES ($1,$2,$3,'active')
         RETURNING id,reference,name,lifecycle,version`,
        [id, reference, name],
      );
      await client.query(
        `INSERT INTO role_definitions
          (tenant_id,code,name_en,name_ar,permissions,system_role,lifecycle)
         SELECT $1,code,name_en,name_ar,permissions,system_role,lifecycle
         FROM system_role_templates
         WHERE code <> 'owner'
         ON CONFLICT (tenant_id,code) DO NOTHING`,
        [id],
      );
      await client.query(
        `INSERT INTO organizations
          (id,tenant_id,reference,name,timezone,languages,lifecycle,readiness)
         VALUES ($1,$2,$3,$4,$5,ARRAY['en','ar'],'active','draft')`,
        [organizationId, id, compoundReference, compoundName, input.timezone],
      );
      await client.query(
        `INSERT INTO sites
          (id,tenant_id,organization_id,reference,name,timezone,lifecycle)
         VALUES ($1,$2,$3,$4,$5,$6,'active')`,
        [siteId, id, organizationId, siteReference, siteName, input.timezone],
      );
      await client.query(
        `INSERT INTO access_points
          (id,tenant_id,site_id,reference,name,directions,lifecycle)
         VALUES ($1,$2,$3,$4,$5,ARRAY['entry','exit'],'active')`,
        [accessPointId, id, siteId, gateReference, gateName],
      );
      await client.query(
        `INSERT INTO accounts(id,tenant_id,oidc_subject,lifecycle)
         VALUES ($1,$2,$3,'active')`,
        [administratorAccountId, id, administratorSubject],
      );
      await client.query(
        `INSERT INTO account_role_assignments
          (id,tenant_id,account_id,role_code,organization_ids,valid_from,
           lifecycle,assigned_by,reason,correlation_id)
         VALUES ($1,$2,$3,'client-admin',ARRAY[$6::uuid],now(),'active',$4,
                 'Initial client administrator provisioned with subscription',$5)`,
        [randomUUID(), id, administratorAccountId, authority.actorId, randomUUID(), organizationId],
      );
      await tenancyEvidence(client, id, authority.actorId, 'tenant.provisioned', `tenant:${id}`, {
        reference,
        name,
        administratorAccountId,
        organizationId,
        siteId,
        accessPointId,
      });
      await client.query('COMMIT');
      const row = result.rows[0];
      if (row === undefined) throw new Error('TENANT_CREATE_FAILED');
      return {
        ...mapTenant(row),
        administrator: {
          accountId: administratorAccountId,
          oidcSubject: administratorSubject,
          roleCode: 'client-admin',
        },
        structure: {
          organizationId,
          siteId,
          accessPointId,
          timezone: input.timezone,
        },
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async updateTenantLifecycle(
    authority: PlatformAuthority,
    id: string,
    expectedVersion: number,
    lifecycle: TenantRow['lifecycle'],
  ) {
    requireOwner(authority);
    if (!['active', 'limited', 'suspended'].includes(lifecycle)) {
      throw new Error('TENANT_LIFECYCLE_INVALID');
    }
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const before = await client.query<TenantRow>(
        `SELECT id,reference,name,lifecycle,version FROM tenants WHERE id=$1 FOR UPDATE`,
        [id],
      );
      const current = before.rows[0];
      if (current === undefined) throw new Error('TENANT_NOT_FOUND');
      if (current.version !== expectedVersion) throw new Error('VERSION_CONFLICT');
      const result = await client.query<TenantRow>(
        `UPDATE tenants
         SET lifecycle=$2,version=version+1,updated_at=now()
         WHERE id=$1
         RETURNING id,reference,name,lifecycle,version`,
        [id, lifecycle],
      );
      await client.query(
        `INSERT INTO tenant_lifecycle (tenant_id,state,reason_code,effective_at,changed_by)
         VALUES ($1,$2,'owner-governed-change',now(),$3)
         ON CONFLICT (tenant_id) DO UPDATE
         SET state=excluded.state,reason_code=excluded.reason_code,
             effective_at=excluded.effective_at,changed_by=excluded.changed_by`,
        [id, lifecycle, authority.actorId],
      );
      await tenancyEvidence(
        client,
        id,
        authority.actorId,
        'tenant.lifecycle-changed',
        `tenant:${id}`,
        { before: current.lifecycle, after: lifecycle },
      );
      await client.query('COMMIT');
      const row = result.rows[0];
      if (row === undefined) throw new Error('TENANT_UPDATE_FAILED');
      return mapTenant(row);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getReadiness(authority: TenantAuthority, organizationId: string) {
    authorizeOrganization(authority, organizationId);
    await this.requireOrganization(authority.tenantId, organizationId);
    const stored = await this.pool.query<ReadinessRow>(
      `SELECT ready,blockers,evidence,checked_at,checked_by,correlation_id
       FROM organization_readiness WHERE tenant_id=$1 AND organization_id=$2`,
      [authority.tenantId, organizationId],
    );
    const evidence = stored.rows[0]?.evidence ?? {};
    return this.evaluateReadiness(authority, organizationId, evidence, false);
  }

  async requestGoLive(
    authority: TenantAuthority,
    organizationId: string,
    satisfied: readonly string[],
  ) {
    authorizeOrganization(authority, organizationId);
    requirePermission(authority, 'configuration:publish');
    await this.requireOrganization(authority.tenantId, organizationId);
    const invalid = satisfied.filter((item) => !reviewRequirements.has(item));
    if (invalid.length > 0) throw new Error('READINESS_EVIDENCE_INVALID');
    const evidence = Object.fromEntries(
      [...reviewRequirements].map((requirement) => [
        requirement,
        satisfied.includes(requirement)
          ? { satisfied: true, assertedBy: authority.actorId, assertedAt: new Date().toISOString() }
          : { satisfied: false },
      ]),
    );
    return this.evaluateReadiness(authority, organizationId, evidence, true);
  }

  private async evaluateReadiness(
    authority: TenantAuthority,
    organizationId: string,
    reviewEvidence: Record<string, unknown>,
    persist: boolean,
  ) {
    const facts = await this.pool.query<{
      organization_active: boolean;
      timezone_configured: boolean;
      site_configured: boolean;
      access_point_configured: boolean;
      relationship_authority_configured: boolean;
      entitlement_active: boolean;
      configuration_published: boolean;
    }>(
      `SELECT
        organization.lifecycle='active' organization_active,
        length(trim(organization.timezone))>0 timezone_configured,
        EXISTS(SELECT 1 FROM sites
          WHERE tenant_id=$1 AND organization_id=$2 AND lifecycle='active') site_configured,
        EXISTS(SELECT 1 FROM access_points access_point
          JOIN sites site ON site.tenant_id=access_point.tenant_id AND site.id=access_point.site_id
          WHERE access_point.tenant_id=$1 AND site.organization_id=$2
            AND access_point.lifecycle='active' AND site.lifecycle='active') access_point_configured,
        EXISTS(SELECT 1 FROM relationships
          WHERE tenant_id=$1 AND organization_id=$2 AND lifecycle='active'
            AND valid_from<=now() AND (valid_until IS NULL OR valid_until>now()))
          relationship_authority_configured,
        EXISTS(SELECT 1 FROM entitlements
          WHERE tenant_id=$1 AND quantity>0 AND effective_from<=now()
            AND (effective_to IS NULL OR effective_to>now())) entitlement_active,
        EXISTS(SELECT 1 FROM configuration_versions
          WHERE tenant_id=$1 AND status='published'
            AND ((scope_kind='organization' AND scope_id=$2)
              OR (scope_kind='tenant' AND scope_id=$1))) configuration_published
       FROM organizations organization
       WHERE organization.tenant_id=$1 AND organization.id=$2`,
      [authority.tenantId, organizationId],
    );
    const row = facts.rows[0];
    if (row === undefined) throw new Error('ORGANIZATION_NOT_FOUND');
    const satisfied = new Set<string>();
    if (row.organization_active) satisfied.add('ORGANIZATION_ACTIVE');
    if (row.timezone_configured) satisfied.add('TIMEZONE_CONFIGURED');
    if (row.site_configured) satisfied.add('SITE_CONFIGURED');
    if (row.access_point_configured) satisfied.add('ACCESS_POINT_CONFIGURED');
    if (row.relationship_authority_configured) {
      satisfied.add('RELATIONSHIP_AUTHORITY_CONFIGURED');
    }
    if (row.entitlement_active) satisfied.add('ENTITLEMENT_ACTIVE');
    if (row.configuration_published) satisfied.add('CONFIGURATION_PUBLISHED');
    for (const requirement of reviewRequirements) {
      const item = reviewEvidence[requirement];
      if (
        typeof item === 'object' &&
        item !== null &&
        'satisfied' in item &&
        item.satisfied === true
      ) {
        satisfied.add(requirement);
      }
    }
    const blockers = readinessRequirements
      .filter((requirement) => !satisfied.has(requirement))
      .map((requirement) => `READINESS_${requirement}`);
    const result = {
      tenantId: authority.tenantId,
      organizationId,
      ready: blockers.length === 0,
      blockers,
      evidence: reviewEvidence,
      checkedAt: new Date().toISOString(),
      checkedBy: authority.actorId,
    };
    if (!persist) return result;

    const correlationId = randomUUID();
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO organization_readiness
          (organization_id,tenant_id,blockers,ready,evidence,checked_at,checked_by,correlation_id)
         VALUES ($1,$2,$3::jsonb,$4,$5::jsonb,$6,$7,$8)
         ON CONFLICT (organization_id,tenant_id) DO UPDATE
         SET blockers=excluded.blockers,ready=excluded.ready,evidence=excluded.evidence,
             checked_at=excluded.checked_at,checked_by=excluded.checked_by,
             correlation_id=excluded.correlation_id`,
        [
          organizationId,
          authority.tenantId,
          JSON.stringify(blockers),
          result.ready,
          JSON.stringify(reviewEvidence),
          result.checkedAt,
          authority.actorId,
          correlationId,
        ],
      );
      await client.query(
        `UPDATE organizations SET readiness=$3,version=version+1,updated_at=now()
         WHERE tenant_id=$1 AND id=$2`,
        [authority.tenantId, organizationId, result.ready ? 'ready' : 'not-ready'],
      );
      await tenancyEvidence(
        client,
        authority.tenantId,
        authority.actorId,
        result.ready ? 'organization.readiness-approved' : 'organization.readiness-blocked',
        `organization:${organizationId}`,
        { blockers, reviewEvidence },
        correlationId,
      );
      await client.query('COMMIT');
      return { ...result, correlationId };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  private async requireOrganization(tenantId: string, organizationId: string): Promise<void> {
    const result = await this.pool.query(
      `SELECT 1 FROM organizations WHERE tenant_id=$1 AND id=$2`,
      [tenantId, organizationId],
    );
    if (result.rowCount !== 1) throw new Error('ORGANIZATION_NOT_FOUND');
  }
}

function validReference(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{2,47}$/u.test(normalized)) {
    throw new Error('TENANT_INPUT_INVALID');
  }
  return normalized;
}

function validName(value: string): string {
  const normalized = value.trim();
  if (normalized.length < 2 || normalized.length > 120) {
    throw new Error('TENANT_INPUT_INVALID');
  }
  return normalized;
}

function validTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

function mapTenant(row: TenantRow) {
  return {
    id: row.id,
    reference: row.reference,
    name: row.name,
    lifecycle: row.lifecycle,
    version: row.version,
  };
}

function requireOwner(authority: PlatformAuthority): void {
  if (!authority.permissions.includes('*')) throw new Error('PLATFORM_AUTHORITY_REQUIRED');
}

function requirePermission(authority: PlatformAuthority, permission: string): void {
  if (!authority.permissions.includes('*') && !authority.permissions.includes(permission)) {
    throw new Error('READINESS_AUTHORITY_REQUIRED');
  }
}

function authorizeOrganization(authority: TenantAuthority, organizationId: string): void {
  if (!authority.permissions.includes('*') && !authority.organizationIds.includes(organizationId)) {
    throw new Error('ORGANIZATION_CONTEXT_FORBIDDEN');
  }
}

async function tenancyEvidence(
  client: Pick<PoolClient, 'query'>,
  tenantId: string,
  actorId: string,
  action: string,
  target: string,
  payload: Record<string, unknown>,
  correlationId = randomUUID(),
): Promise<void> {
  const now = new Date().toISOString();
  await client.query(
    `WITH audit AS (
       INSERT INTO audit_events
        (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
         correlation_id,outcome,occurred_at,recorded_at,after_snapshot)
       VALUES ($1::uuid,$2,'platform-owner',$1::uuid::text,'api',$3,$4,$3,$5,
               'success',$6,$6,$7::jsonb)
     )
     INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($8,$1::uuid,$3,1,$5,$9,$6,$7::jsonb)`,
    [
      tenantId,
      actorId,
      action,
      target,
      correlationId,
      now,
      JSON.stringify(payload),
      randomUUID(),
      `${action}:${target}:${correlationId}`,
    ],
  );
}

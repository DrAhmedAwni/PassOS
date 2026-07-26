import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

interface OrganizationRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  reference: string;
  name: string;
  timezone: string;
  languages: ('ar' | 'en')[];
  lifecycle: string;
  readiness: string;
  version: number;
}

interface SiteRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  organization_id: string;
  reference: string;
  name: string;
  timezone: string;
  lifecycle: string;
  version: number;
}

interface AccessPointRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  site_id: string;
  reference: string;
  name: string;
  directions: ('entry' | 'exit')[];
  lifecycle: string;
  version: number;
}

interface IdentityRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  display_name: string;
  account_required: boolean;
  lifecycle: string;
  relationship_types: string[];
  organization_ids: string[];
  site_ids: string[];
}

export interface DirectoryAuthority {
  tenantId: string;
  actorId: string;
  permissions: readonly string[];
  organizationIds: readonly string[];
}

@Injectable()
export class PostgresDirectoryService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async organizations(tenantId: string, authorizedOrganizationIds: readonly string[]) {
    const scoped = authorizedOrganizationIds.filter((id) => id !== '*');
    const result = await this.pool.query<OrganizationRow>(
      `SELECT * FROM organizations
       WHERE tenant_id=$1
         AND (cardinality($2::uuid[])=0 OR id=ANY($2::uuid[]))
       ORDER BY name,id`,
      [tenantId, scoped],
    );
    return result.rows.map((row) => ({
      id: row.id,
      tenantId: row.tenant_id,
      reference: row.reference,
      name: row.name,
      timezone: row.timezone,
      languages: row.languages,
      lifecycle: row.lifecycle,
      readiness: row.readiness,
      version: row.version,
    }));
  }

  async sites(tenantId: string, organizationId?: string) {
    const result = await this.pool.query<SiteRow>(
      `SELECT * FROM sites
       WHERE tenant_id=$1 AND ($2::uuid IS NULL OR organization_id=$2)
       ORDER BY name,id`,
      [tenantId, organizationId ?? null],
    );
    return result.rows.map((row) => ({
      id: row.id,
      tenantId: row.tenant_id,
      organizationId: row.organization_id,
      reference: row.reference,
      name: row.name,
      timezone: row.timezone,
      lifecycle: row.lifecycle,
      version: row.version,
    }));
  }

  async accessPoints(tenantId: string, siteId: string) {
    const result = await this.pool.query<AccessPointRow>(
      `SELECT * FROM access_points
       WHERE tenant_id=$1 AND site_id=$2
       ORDER BY name,id`,
      [tenantId, siteId],
    );
    return result.rows.map((row) => ({
      id: row.id,
      tenantId: row.tenant_id,
      siteId: row.site_id,
      reference: row.reference,
      name: row.name,
      directions: row.directions,
      lifecycle: row.lifecycle,
      version: row.version,
    }));
  }

  async identities(tenantId: string, search: string) {
    const normalized = search.trim().slice(0, 100);
    const result = await this.pool.query<IdentityRow>(
      `SELECT
         identity.id,identity.tenant_id,identity.display_name,
         identity.account_required,identity.lifecycle,
         COALESCE(array_agg(DISTINCT relationship.type_code)
           FILTER (WHERE relationship.id IS NOT NULL),'{}') relationship_types,
         COALESCE(array_agg(DISTINCT relationship.organization_id)
           FILTER (WHERE relationship.id IS NOT NULL),'{}') organization_ids,
         COALESCE(array_agg(DISTINCT site_id)
           FILTER (WHERE site_id IS NOT NULL),'{}') site_ids
       FROM identities identity
       LEFT JOIN relationships relationship
         ON relationship.tenant_id=identity.tenant_id
        AND relationship.identity_id=identity.id
        AND relationship.lifecycle='active'
       LEFT JOIN LATERAL unnest(relationship.site_ids) site_id ON true
       WHERE identity.tenant_id=$1
         AND identity.lifecycle='active'
         AND ($2='' OR identity.display_name ILIKE '%' || $2 || '%')
       GROUP BY identity.id
       ORDER BY identity.display_name,identity.id
       LIMIT 100`,
      [tenantId, normalized],
    );
    return result.rows.map((row) => ({
      id: row.id,
      tenantId: row.tenant_id,
      displayName: row.display_name,
      accountRequired: row.account_required,
      lifecycle: row.lifecycle,
      relationshipTypes: row.relationship_types,
      organizationIds: row.organization_ids,
      siteIds: row.site_ids,
    }));
  }

  async createOrganization(
    authority: DirectoryAuthority,
    input: {
      reference: string;
      name: string;
      timezone: string;
      languages: readonly ('ar' | 'en')[];
    },
  ) {
    authorizeConfiguration(authority);
    const reference = input.reference.trim().toLowerCase();
    const name = input.name.trim();
    if (
      !/^[a-z0-9][a-z0-9-]{2,47}$/u.test(reference) ||
      name.length < 2 ||
      name.length > 120 ||
      !validTimezone(input.timezone) ||
      input.languages.length === 0
    ) {
      throw new Error('ORGANIZATION_INPUT_INVALID');
    }
    const id = randomUUID();
    await this.pool.query<OrganizationRow>(
      `INSERT INTO organizations
        (id,tenant_id,reference,name,timezone,languages,lifecycle,readiness)
       VALUES ($1,$2,$3,$4,$5,$6,'active','draft')
       RETURNING *`,
      [id, authority.tenantId, reference, name, input.timezone, [...new Set(input.languages)]],
    );
    await evidence(this.pool, authority, 'organization.created', `organization:${id}`);
    return this.organizations(authority.tenantId, []).then((items) =>
      items.find((item) => item.id === id),
    );
  }

  async setupClient(
    authority: DirectoryAuthority,
    input: {
      clientReference: string;
      clientName: string;
      siteReference: string;
      siteName: string;
      gateReference: string;
      gateName: string;
      hostName: string;
      hostEmail: string;
      timezone: string;
    },
  ) {
    authorizeConfiguration(authority);
    const normalized = {
      clientReference: validReference(input.clientReference),
      clientName: validName(input.clientName),
      siteReference: validReference(input.siteReference),
      siteName: validName(input.siteName),
      gateReference: validReference(input.gateReference),
      gateName: validName(input.gateName),
      hostName: validName(input.hostName),
      hostEmail: input.hostEmail.trim().toLowerCase(),
      timezone: input.timezone,
    };
    if (
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/u.test(normalized.hostEmail) ||
      !validTimezone(normalized.timezone)
    ) {
      throw new Error('CLIENT_SETUP_INPUT_INVALID');
    }
    const organizationId = randomUUID();
    const siteId = randomUUID();
    const accessPointId = randomUUID();
    const hostIdentityId = randomUUID();
    const relationshipId = randomUUID();
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO organizations
          (id,tenant_id,reference,name,timezone,languages,lifecycle,readiness)
         VALUES ($1,$2,$3,$4,$5,ARRAY['en','ar'],'active','draft')`,
        [
          organizationId,
          authority.tenantId,
          normalized.clientReference,
          normalized.clientName,
          normalized.timezone,
        ],
      );
      await client.query(
        `INSERT INTO sites
          (id,tenant_id,organization_id,reference,name,timezone,lifecycle)
         VALUES ($1,$2,$3,$4,$5,$6,'active')`,
        [
          siteId,
          authority.tenantId,
          organizationId,
          normalized.siteReference,
          normalized.siteName,
          normalized.timezone,
        ],
      );
      await client.query(
        `INSERT INTO access_points
          (id,tenant_id,site_id,reference,name,directions,lifecycle)
         VALUES ($1,$2,$3,$4,$5,ARRAY['entry','exit'],'active')`,
        [accessPointId, authority.tenantId, siteId, normalized.gateReference, normalized.gateName],
      );
      await client.query(
        `INSERT INTO identities
          (id,tenant_id,kind,display_name,contact,contact_classification,
           account_required,lifecycle)
         VALUES ($1,$2,'person',$3,$4::jsonb,'confidential',false,'active')`,
        [
          hostIdentityId,
          authority.tenantId,
          normalized.hostName,
          JSON.stringify({ email: normalized.hostEmail }),
        ],
      );
      await client.query(
        `INSERT INTO relationships
          (id,tenant_id,organization_id,identity_id,type_code,site_ids,
           verification,valid_from,lifecycle)
         VALUES ($1,$2,$3,$4,'AUTHORIZED_HOST',ARRAY[$5::uuid],
                 'owner-admin-web',now(),'active')`,
        [relationshipId, authority.tenantId, organizationId, hostIdentityId, siteId],
      );
      await client.query(
        `INSERT INTO host_allowances
          (tenant_id,host_identity_id,allowance_key,allowance_limit,consumed)
         VALUES ($1,$2,'visitor-invitation',100,0)`,
        [authority.tenantId, hostIdentityId],
      );
      await evidence(client, authority, 'client.setup-created', `organization:${organizationId}`);
      await client.query('COMMIT');
      return {
        organizationId,
        siteId,
        accessPointId,
        hostIdentityId,
        relationshipId,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async createSite(
    authority: DirectoryAuthority,
    input: {
      organizationId: string;
      reference: string;
      name: string;
      timezone: string;
    },
  ) {
    authorizeConfiguration(authority);
    authorizeOrganization(authority, input.organizationId);
    const reference = input.reference.trim().toLowerCase();
    const name = input.name.trim();
    if (
      !/^[a-z0-9][a-z0-9-]{2,47}$/u.test(reference) ||
      name.length < 2 ||
      name.length > 120 ||
      !validTimezone(input.timezone)
    ) {
      throw new Error('SITE_INPUT_INVALID');
    }
    const id = randomUUID();
    const result = await this.pool.query<SiteRow>(
      `INSERT INTO sites
        (id,tenant_id,organization_id,reference,name,timezone,lifecycle)
       SELECT $1,$2,$3,$4,$5,$6,'active'
       WHERE EXISTS(
         SELECT 1 FROM organizations
         WHERE tenant_id=$2 AND id=$3 AND lifecycle='active'
       )
       RETURNING *`,
      [id, authority.tenantId, input.organizationId, reference, name, input.timezone],
    );
    const row = result.rows[0];
    if (row === undefined) throw new Error('ORGANIZATION_NOT_AVAILABLE');
    await evidence(this.pool, authority, 'site.created', `site:${id}`);
    return {
      id: row.id,
      tenantId: row.tenant_id,
      organizationId: row.organization_id,
      reference: row.reference,
      name: row.name,
      timezone: row.timezone,
      lifecycle: row.lifecycle,
      version: row.version,
    };
  }

  async createAccessPoint(
    authority: DirectoryAuthority,
    input: {
      siteId: string;
      reference: string;
      name: string;
      directions: readonly ('entry' | 'exit')[];
    },
  ) {
    authorizeConfiguration(authority);
    const site = await this.pool.query<{ organization_id: string }>(
      `SELECT organization_id FROM sites WHERE tenant_id=$1 AND id=$2 AND lifecycle='active'`,
      [authority.tenantId, input.siteId],
    );
    const organizationId = site.rows[0]?.organization_id;
    if (organizationId === undefined) throw new Error('SITE_NOT_AVAILABLE');
    authorizeOrganization(authority, organizationId);
    const reference = input.reference.trim().toLowerCase();
    const name = input.name.trim();
    const directions = [...new Set(input.directions)];
    if (
      !/^[a-z0-9][a-z0-9-]{2,47}$/u.test(reference) ||
      name.length < 2 ||
      name.length > 120 ||
      directions.length === 0
    ) {
      throw new Error('ACCESS_POINT_INPUT_INVALID');
    }
    const id = randomUUID();
    const result = await this.pool.query<AccessPointRow>(
      `INSERT INTO access_points
        (id,tenant_id,site_id,reference,name,directions,lifecycle)
       VALUES ($1,$2,$3,$4,$5,$6,'active') RETURNING *`,
      [id, authority.tenantId, input.siteId, reference, name, directions],
    );
    const row = result.rows[0];
    if (row === undefined) throw new Error('ACCESS_POINT_CREATE_FAILED');
    await evidence(this.pool, authority, 'access-point.created', `access-point:${id}`);
    return {
      id: row.id,
      tenantId: row.tenant_id,
      siteId: row.site_id,
      reference: row.reference,
      name: row.name,
      directions: row.directions,
      lifecycle: row.lifecycle,
      version: row.version,
    };
  }

  async captureIdentity(
    authority: DirectoryAuthority,
    input: {
      displayName: string;
      contact: { email?: string; phone?: string };
    },
  ) {
    authorizeDirectory(authority);
    const displayName = input.displayName.trim();
    const email = input.contact.email?.trim().toLowerCase();
    const phone = input.contact.phone?.trim();
    if (
      displayName.length < 2 ||
      displayName.length > 120 ||
      (email === undefined && phone === undefined) ||
      (email !== undefined && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/u.test(email)) ||
      (phone !== undefined && !/^\+[1-9][0-9]{7,14}$/u.test(phone))
    ) {
      throw new Error('IDENTITY_INPUT_INVALID');
    }
    const id = randomUUID();
    await this.pool.query(
      `INSERT INTO identities
        (id,tenant_id,kind,display_name,contact,contact_classification,
         account_required,lifecycle)
       VALUES ($1,$2,'person',$3,$4::jsonb,'confidential',false,'active')`,
      [
        id,
        authority.tenantId,
        displayName,
        JSON.stringify({ ...(email ? { email } : {}), ...(phone ? { phone } : {}) }),
      ],
    );
    await evidence(this.pool, authority, 'identity.created', `identity:${id}`);
    return {
      id,
      tenantId: authority.tenantId,
      displayName,
      contact: { ...(email ? { email } : {}), ...(phone ? { phone } : {}) },
      accountRequired: false,
      lifecycle: 'active',
    };
  }

  async createHostRelationship(
    authority: DirectoryAuthority,
    identityId: string,
    input: {
      organizationId: string;
      siteIds: readonly string[];
      validFrom: string;
      validUntil?: string;
      invitationLimit: number;
    },
  ) {
    authorizeOrganization(authority, input.organizationId);
    const validFrom = new Date(input.validFrom);
    const validUntil = input.validUntil === undefined ? undefined : new Date(input.validUntil);
    if (
      input.siteIds.length === 0 ||
      !Number.isFinite(validFrom.getTime()) ||
      (validUntil !== undefined && validUntil <= validFrom) ||
      !Number.isSafeInteger(input.invitationLimit) ||
      input.invitationLimit < 1 ||
      input.invitationLimit > 10_000
    ) {
      throw new Error('RELATIONSHIP_INPUT_INVALID');
    }
    const scope = await this.pool.query(
      `SELECT
         EXISTS(SELECT 1 FROM identities
           WHERE tenant_id=$1 AND id=$2 AND lifecycle='active') identity_valid,
         (SELECT count(*)::int FROM sites
           WHERE tenant_id=$1 AND organization_id=$3
             AND id=ANY($4::uuid[]) AND lifecycle='active') site_count`,
      [authority.tenantId, identityId, input.organizationId, [...new Set(input.siteIds)]],
    );
    const row = scope.rows[0] as { identity_valid: boolean; site_count: number } | undefined;
    if (row?.identity_valid !== true || row.site_count !== new Set(input.siteIds).size) {
      throw new Error('RELATIONSHIP_SCOPE_INVALID');
    }
    const id = randomUUID();
    await this.pool.query(
      `INSERT INTO relationships
        (id,tenant_id,organization_id,identity_id,type_code,site_ids,
         verification,valid_from,valid_until,lifecycle)
       VALUES ($1,$2,$3,$4,'AUTHORIZED_HOST',$5,'owner-admin-web',$6,$7,'active')`,
      [
        id,
        authority.tenantId,
        input.organizationId,
        identityId,
        [...new Set(input.siteIds)],
        validFrom,
        validUntil ?? null,
      ],
    );
    await this.pool.query(
      `INSERT INTO host_allowances
        (tenant_id,host_identity_id,allowance_key,allowance_limit,consumed)
       VALUES ($1,$2,'visitor-invitation',$3,0)
       ON CONFLICT (tenant_id,host_identity_id,allowance_key)
       DO UPDATE SET allowance_limit=excluded.allowance_limit`,
      [authority.tenantId, identityId, input.invitationLimit],
    );
    await evidence(this.pool, authority, 'host-relationship.created', `relationship:${id}`);
    return {
      id,
      tenantId: authority.tenantId,
      organizationId: input.organizationId,
      identityId,
      typeCode: 'AUTHORIZED_HOST',
      siteIds: [...new Set(input.siteIds)],
      validFrom: validFrom.toISOString(),
      ...(validUntil === undefined ? {} : { validUntil: validUntil.toISOString() }),
      lifecycle: 'active',
    };
  }

  async relationships(tenantId: string, identityId: string) {
    const result = await this.pool.query<{
      id: string;
      tenant_id: string;
      organization_id: string;
      identity_id: string;
      type_code: string;
      site_ids: string[];
      valid_from: Date;
      valid_until: Date | null;
      lifecycle: string;
    }>(
      `SELECT id,tenant_id,organization_id,identity_id,type_code,site_ids,
              valid_from,valid_until,lifecycle
       FROM relationships
       WHERE tenant_id=$1 AND identity_id=$2
       ORDER BY valid_from DESC,id`,
      [tenantId, identityId],
    );
    return result.rows.map((row) => ({
      id: row.id,
      tenantId: row.tenant_id,
      organizationId: row.organization_id,
      identityId: row.identity_id,
      typeCode: row.type_code,
      siteIds: row.site_ids,
      validFrom: row.valid_from.toISOString(),
      ...(row.valid_until === null ? {} : { validUntil: row.valid_until.toISOString() }),
      lifecycle: row.lifecycle,
    }));
  }
}

function authorizeDirectory(authority: DirectoryAuthority): void {
  if (
    !authority.permissions.includes('*') &&
    !authority.permissions.includes('clients:manage') &&
    !authority.permissions.includes('invitations:manage')
  ) {
    throw new Error('DIRECTORY_AUTHORITY_REQUIRED');
  }
}

function authorizeOrganization(authority: DirectoryAuthority, organizationId: string): void {
  authorizeDirectory(authority);
  if (!authority.permissions.includes('*') && !authority.organizationIds.includes(organizationId)) {
    throw new Error('ORGANIZATION_CONTEXT_FORBIDDEN');
  }
}

function authorizeConfiguration(authority: DirectoryAuthority): void {
  if (
    !authority.permissions.includes('*') &&
    !authority.permissions.includes('configuration:manage')
  ) {
    throw new Error('PROPERTY_CONFIGURATION_AUTHORITY_REQUIRED');
  }
}

function validTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

function validReference(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{2,47}$/u.test(normalized)) {
    throw new Error('CLIENT_SETUP_INPUT_INVALID');
  }
  return normalized;
}

function validName(value: string): string {
  const normalized = value.trim();
  if (normalized.length < 2 || normalized.length > 120) {
    throw new Error('CLIENT_SETUP_INPUT_INVALID');
  }
  return normalized;
}

async function evidence(
  pool: Pick<Pool, 'query'> | Pick<PoolClient, 'query'>,
  authority: DirectoryAuthority,
  action: string,
  target: string,
): Promise<void> {
  const now = new Date().toISOString();
  const correlationId = randomUUID();
  await pool.query(
    `WITH audit AS (
       INSERT INTO audit_events
        (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
         correlation_id,outcome,occurred_at,recorded_at)
       VALUES ($1::uuid,$2,'directory.manage',$1::text,'api',$3,$4,$3,$5,
               'success',$6,$6)
     )
     INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($7,$1,$3,1,$5,$8,$6,$9::jsonb)`,
    [
      authority.tenantId,
      authority.actorId,
      action,
      target,
      correlationId,
      now,
      randomUUID(),
      `${action}:${target}`,
      JSON.stringify({ target }),
    ],
  );
}

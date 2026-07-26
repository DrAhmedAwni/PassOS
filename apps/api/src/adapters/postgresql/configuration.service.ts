import { BadRequestException, ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { ConfigurationScope } from '@passos/domain';
import { createHash, randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

export interface ConfigurationAuthority {
  tenantId: string;
  actorId: string;
  permissions: readonly string[];
  organizationIds: readonly string[];
}

interface ConfigurationRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  scope_kind: ConfigurationScope['kind'];
  scope_id: string;
  schema_id: string;
  schema_version: number;
  payload: Readonly<Record<string, unknown>>;
  payload_hash: string;
  status: 'draft' | 'validated' | 'review' | 'approved' | 'published' | 'archived';
  version: number;
  validation_blockers: string[];
  published_at: Date | null;
  rollback_of: string | null;
  created_at: Date;
  approvals: {
    actorId: string;
    authority: string;
    approvedAt: string;
  }[];
}

interface SchemaRow extends QueryResultRow {
  schema_id: string;
  schema_version: number;
  security_floors: Readonly<Record<string, unknown>>;
  max_payload_bytes: number;
  lifecycle: string;
}

@Injectable()
export class PostgresConfigurationService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async list(authority: ConfigurationAuthority) {
    authorize(authority, 'configuration:view', 'configuration:publish');
    const result = await this.pool.query<ConfigurationRow>(
      `${configurationSelect}
       WHERE configuration.tenant_id=$1
       ORDER BY configuration.created_at DESC,configuration.id DESC`,
      [authority.tenantId],
    );
    return result.rows.map(configurationFrom);
  }

  async createDraft(
    authority: ConfigurationAuthority,
    input: {
      scope: ConfigurationScope;
      schemaId: string;
      schemaVersion: number;
      payload: Readonly<Record<string, unknown>>;
      expectedParentVersion: number;
      correlationId: string;
    },
  ) {
    authorize(authority, 'configuration:publish');
    return this.transaction(async (client) => {
      await validateScope(client, authority, input.scope);
      const schema = await requiredSchema(client, input.schemaId, input.schemaVersion);
      const payloadBytes = Buffer.byteLength(JSON.stringify(input.payload), 'utf8');
      if (payloadBytes > schema.max_payload_bytes) {
        throw new BadRequestException('CONFIGURATION_PAYLOAD_TOO_LARGE');
      }
      await client.query(`SELECT pg_advisory_xact_lock(hashtextextended($1,0))`, [
        [authority.tenantId, input.scope.kind, input.scope.id, input.schemaId].join(':'),
      ]);
      const current = await one<{ version: number }>(
        client,
        `SELECT version FROM configuration_versions
         WHERE tenant_id=$1 AND scope_kind=$2 AND scope_id=$3 AND schema_id=$4
         ORDER BY version DESC LIMIT 1 FOR UPDATE`,
        [authority.tenantId, input.scope.kind, input.scope.id, input.schemaId],
      );
      const parentVersion = current?.version ?? 0;
      if (parentVersion !== input.expectedParentVersion) {
        throw new Error('VERSION_CONFLICT');
      }
      const id = randomUUID();
      await client.query(
        `INSERT INTO configuration_versions
          (id,tenant_id,scope_kind,scope_id,schema_id,schema_version,payload,
           payload_hash,status,version,validation_blockers)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,'draft',$9,'[]'::jsonb)`,
        [
          id,
          authority.tenantId,
          input.scope.kind,
          input.scope.id,
          input.schemaId,
          input.schemaVersion,
          JSON.stringify(input.payload),
          hashPayload(input.payload),
          parentVersion + 1,
        ],
      );
      await recordEvidence(client, {
        authority,
        id,
        action: 'configuration.draft.created',
        correlationId: input.correlationId,
      });
      return configurationFrom(await requiredConfiguration(client, authority.tenantId, id));
    });
  }

  async simulate(authority: ConfigurationAuthority, id: string) {
    authorize(authority, 'configuration:view', 'configuration:publish');
    const configuration = await requiredConfiguration(this.pool, authority.tenantId, id);
    await validateScope(this.pool, authority, {
      kind: configuration.scope_kind,
      id: configuration.scope_id,
    });
    const schema = await requiredSchema(
      this.pool,
      configuration.schema_id,
      configuration.schema_version,
    );
    const blockers = blockersFor(configuration.payload, schema.security_floors);
    return { eligible: blockers.length === 0, blockers };
  }

  async publish(authority: ConfigurationAuthority, id: string, correlationId: string) {
    authorize(authority, 'configuration:publish');
    const result = await this.transaction(async (client) => {
      const configuration = await requiredConfiguration(client, authority.tenantId, id, true);
      await validateScope(client, authority, {
        kind: configuration.scope_kind,
        id: configuration.scope_id,
      });
      if (configuration.status === 'published') {
        return { configuration: configurationFrom(configuration) };
      }
      if (configuration.status !== 'draft') {
        throw new Error('CONFIGURATION_NOT_PUBLISHABLE');
      }
      const schema = await requiredSchema(
        client,
        configuration.schema_id,
        configuration.schema_version,
      );
      const blockers = blockersFor(configuration.payload, schema.security_floors);
      if (blockers.length > 0) {
        await client.query(
          `UPDATE configuration_versions
           SET validation_blockers=$3::jsonb,updated_at=now()
           WHERE tenant_id=$1 AND id=$2`,
          [authority.tenantId, id, JSON.stringify(blockers)],
        );
        return { blockers };
      }
      const now = new Date().toISOString();
      await client.query(
        `UPDATE configuration_versions
         SET status='archived',updated_at=$6
         WHERE tenant_id=$1 AND scope_kind=$2 AND scope_id=$3 AND schema_id=$4
           AND status='published' AND id<>$5`,
        [
          authority.tenantId,
          configuration.scope_kind,
          configuration.scope_id,
          configuration.schema_id,
          id,
          now,
        ],
      );
      await client.query(
        `INSERT INTO configuration_approvals
          (id,tenant_id,configuration_version_id,actor_id,authority,approved_at,
           correlation_id)
         VALUES ($1,$2,$3,$4,'configuration.publish',$5,$6)`,
        [randomUUID(), authority.tenantId, id, authority.actorId, now, correlationId],
      );
      await client.query(
        `UPDATE configuration_versions
         SET status='published',validation_blockers='[]'::jsonb,
             published_at=$3,updated_at=$3
         WHERE tenant_id=$1 AND id=$2`,
        [authority.tenantId, id, now],
      );
      await recordEvidence(client, {
        authority,
        id,
        action: 'configuration.published',
        correlationId,
      });
      return {
        configuration: configurationFrom(
          await requiredConfiguration(client, authority.tenantId, id),
        ),
      };
    });
    if ('blockers' in result) {
      throw new BadRequestException({
        code: 'CONFIGURATION_BLOCKED',
        blockers: result.blockers,
      });
    }
    return result.configuration;
  }

  private async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const value = await work(client);
      await client.query('COMMIT');
      return value;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

const configurationSelect = `
  SELECT configuration.*,
    coalesce(
      (
        SELECT jsonb_agg(jsonb_build_object(
          'actorId',approval.actor_id,
          'authority',approval.authority,
          'approvedAt',approval.approved_at
        ) ORDER BY approval.approved_at,approval.id)
        FROM configuration_approvals approval
        WHERE approval.tenant_id=configuration.tenant_id
          AND approval.configuration_version_id=configuration.id
      ),
      '[]'::jsonb
    ) approvals
  FROM configuration_versions configuration`;

async function requiredConfiguration(
  queryable: Pick<Pool, 'query'> | Pick<PoolClient, 'query'>,
  tenantId: string,
  id: string,
  lock = false,
): Promise<ConfigurationRow> {
  const row = await one<ConfigurationRow>(
    queryable,
    `${configurationSelect}
     WHERE configuration.tenant_id=$1 AND configuration.id=$2
     ${lock ? 'FOR UPDATE OF configuration' : ''}`,
    [tenantId, id],
  );
  if (row === undefined) throw new Error('CONFIGURATION_NOT_FOUND');
  return row;
}

async function requiredSchema(
  queryable: Pick<Pool, 'query'> | Pick<PoolClient, 'query'>,
  schemaId: string,
  schemaVersion: number,
): Promise<SchemaRow> {
  const row = await one<SchemaRow>(
    queryable,
    `SELECT schema_id,schema_version,security_floors,max_payload_bytes,lifecycle
     FROM configuration_schemas
     WHERE schema_id=$1 AND schema_version=$2 AND lifecycle='active'`,
    [schemaId, schemaVersion],
  );
  if (row === undefined) throw new BadRequestException('CONFIGURATION_SCHEMA_NOT_FOUND');
  return row;
}

async function validateScope(
  queryable: Pick<Pool, 'query'> | Pick<PoolClient, 'query'>,
  authority: ConfigurationAuthority,
  scope: ConfigurationScope,
): Promise<void> {
  if (scope.kind === 'platform' || scope.kind === 'tenant') {
    if (scope.id !== authority.tenantId && !authority.permissions.includes('*')) {
      throw new ForbiddenException('CONFIGURATION_SCOPE_DENIED');
    }
    return;
  }
  const organizations = authority.organizationIds.includes('*') ? [] : authority.organizationIds;
  const scopeQuery =
    scope.kind === 'organization'
      ? `SELECT id FROM organizations
         WHERE tenant_id=$1 AND id=$2
           AND (cardinality($3::uuid[])=0 OR id=ANY($3::uuid[]))`
      : scope.kind === 'site'
        ? `SELECT id FROM sites
           WHERE tenant_id=$1 AND id=$2
             AND (cardinality($3::uuid[])=0 OR organization_id=ANY($3::uuid[]))`
        : `SELECT access.id FROM access_points access
           JOIN sites site ON site.tenant_id=access.tenant_id AND site.id=access.site_id
           WHERE access.tenant_id=$1 AND access.id=$2
             AND (cardinality($3::uuid[])=0 OR site.organization_id=ANY($3::uuid[]))`;
  if (
    (await one(queryable, scopeQuery, [authority.tenantId, scope.id, organizations])) === undefined
  ) {
    throw new ForbiddenException('CONFIGURATION_SCOPE_DENIED');
  }
}

function blockersFor(
  payload: Readonly<Record<string, unknown>>,
  floors: Readonly<Record<string, unknown>>,
): string[] {
  return Object.entries(floors)
    .filter(([key, floor]) => floor === true && payload[key] !== true)
    .map(([key]) => `SECURITY_FLOOR_${key.replaceAll(/([a-z])([A-Z])/gu, '$1_$2').toUpperCase()}`);
}

function configurationFrom(row: ConfigurationRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    scope: { kind: row.scope_kind, id: row.scope_id },
    schemaId: row.schema_id,
    schemaVersion: row.schema_version,
    payload: row.payload,
    payloadHash: row.payload_hash,
    status: row.status,
    version: row.version,
    validationBlockers: row.validation_blockers,
    approvals: row.approvals.map((approval) => ({
      ...approval,
      approvedAt: new Date(approval.approvedAt).toISOString(),
    })),
    createdAt: row.created_at.toISOString(),
    ...(row.published_at === null ? {} : { publishedAt: row.published_at.toISOString() }),
    ...(row.rollback_of === null ? {} : { rollbackOf: row.rollback_of }),
  };
}

function authorize(authority: ConfigurationAuthority, ...accepted: readonly string[]): void {
  if (
    !authority.permissions.includes('*') &&
    !accepted.some((permission) => authority.permissions.includes(permission))
  ) {
    throw new ForbiddenException('CONFIGURATION_AUTHORITY_REQUIRED');
  }
}

function hashPayload(payload: Readonly<Record<string, unknown>>): string {
  return createHash('sha256').update(stableJson(payload)).digest('hex');
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => `${JSON.stringify(key)}:${stableJson(child)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

async function recordEvidence(
  client: PoolClient,
  input: {
    authority: ConfigurationAuthority;
    id: string;
    action: string;
    correlationId: string;
  },
): Promise<void> {
  const now = new Date().toISOString();
  await client.query(
    `INSERT INTO audit_events
      (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
       correlation_id,outcome,occurred_at)
     VALUES ($1,$2,'configuration.publish','tenant','admin-web',$3,$4,
       'owner-governed-change',$5,'success',$6)`,
    [
      input.authority.tenantId,
      input.authority.actorId,
      input.action,
      `configuration:${input.id}`,
      input.correlationId,
      now,
    ],
  );
  await client.query(
    `INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($1,$2,$3,1,$4,$5,$6,$7::jsonb)`,
    [
      randomUUID(),
      input.authority.tenantId,
      input.action,
      input.correlationId,
      `${input.action}:${input.id}`,
      now,
      JSON.stringify({ configurationVersionId: input.id }),
    ],
  );
}

async function one<T extends QueryResultRow = QueryResultRow>(
  queryable: Pick<Pool, 'query'> | Pick<PoolClient, 'query'>,
  sql: string,
  values: readonly unknown[],
): Promise<T | undefined> {
  const result = await queryable.query<T>(sql, [...values]);
  return result.rows[0];
}

import { Inject, Injectable } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

export interface InvitationAuthority {
  readonly tenantId: string;
  readonly actorId: string;
  readonly permissions: readonly string[];
  readonly organizationIds: readonly string[];
}

interface InvitationRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  organization_id: string;
  host_identity_id: string;
  visitor_identity_id: string;
  visitor_display_name: string;
  site_id: string;
  access_point_id: string | null;
  valid_from: Date;
  valid_until: Date;
  purpose: string;
  details: Readonly<Record<string, unknown>>;
  status: string;
  approval_route: string | null;
  version: number;
  submitted_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

@Injectable()
export class PostgresInvitationService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async list(authority: InvitationAuthority, organizationId?: string) {
    authorize(authority);
    const result = await this.pool.query<InvitationRow>(
      `${invitationSelect}
       WHERE invitation.tenant_id=$1
         AND ($2::uuid IS NULL OR invitation.organization_id=$2)
       ORDER BY invitation.created_at DESC,invitation.id DESC
       LIMIT 500`,
      [authority.tenantId, organizationId ?? null],
    );
    return result.rows.map(invitationFrom);
  }

  async createDraft(
    authority: InvitationAuthority,
    input: {
      organizationId: string;
      hostIdentityId: string;
      visitor: {
        identityId?: string;
        displayName?: string;
        email?: string;
        phone?: string;
      };
      siteId: string;
      accessPointId?: string;
      validFrom: string;
      validUntil: string;
      purpose: string;
      details: Readonly<Record<string, unknown>>;
      idempotencyKey: string;
      correlationId: string;
    },
  ) {
    authorize(authority, input.organizationId);
    const normalized = normalizeCreate(input);
    const requestHash = digest(JSON.stringify(normalized));
    return this.transaction(async (client) => {
      const prior = await one<{ invitation_id: string; request_hash: string }>(
        client,
        `SELECT invitation_id,request_hash FROM invitation_idempotency
         WHERE tenant_id=$1 AND operation='create' AND idempotency_key=$2`,
        [authority.tenantId, input.idempotencyKey],
      );
      if (prior !== undefined) {
        if (prior.request_hash !== requestHash) throw new Error('IDEMPOTENCY_CONFLICT');
        return invitationFrom(
          await requiredInvitation(client, authority.tenantId, prior.invitation_id),
        );
      }
      await validateScope(client, authority.tenantId, normalized);
      const visitorIdentityId =
        normalized.visitor.identityId ??
        (await captureVisitor(client, authority.tenantId, normalized.visitor));
      const invitationId = randomUUID();
      await client.query(
        `INSERT INTO invitations
          (id,tenant_id,organization_id,host_identity_id,visitor_identity_id,
           site_id,access_point_id,valid_from,valid_until,purpose,details,status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,'draft')`,
        [
          invitationId,
          authority.tenantId,
          normalized.organizationId,
          normalized.hostIdentityId,
          visitorIdentityId,
          normalized.siteId,
          normalized.accessPointId ?? null,
          normalized.validFrom,
          normalized.validUntil,
          normalized.purpose,
          JSON.stringify(normalized.details),
        ],
      );
      await client.query(
        `INSERT INTO invitation_idempotency
          (tenant_id,operation,idempotency_key,invitation_id,request_hash)
         VALUES ($1,'create',$2,$3,$4)`,
        [authority.tenantId, input.idempotencyKey, invitationId, requestHash],
      );
      await evidence(client, {
        authority,
        invitationId,
        action: 'invitation.created',
        afterStatus: 'draft',
        correlationId: input.correlationId,
      });
      return invitationFrom(await requiredInvitation(client, authority.tenantId, invitationId));
    });
  }

  async submit(
    authority: InvitationAuthority,
    input: {
      invitationId: string;
      expectedVersion: number;
      idempotencyKey: string;
      correlationId: string;
    },
  ) {
    authorize(authority);
    return this.transaction(async (client) => {
      const prior = await one<{ invitation_id: string }>(
        client,
        `SELECT invitation_id FROM invitation_idempotency
         WHERE tenant_id=$1 AND operation='submit' AND idempotency_key=$2`,
        [authority.tenantId, input.idempotencyKey],
      );
      if (prior !== undefined) {
        return invitationFrom(
          await requiredInvitation(client, authority.tenantId, prior.invitation_id),
        );
      }
      const invitation = await requiredInvitation(
        client,
        authority.tenantId,
        input.invitationId,
        true,
      );
      authorize(authority, invitation.organization_id);
      if (invitation.status !== 'draft') throw new Error('INVITATION_NOT_SUBMITTABLE');
      if (invitation.version !== input.expectedVersion) throw new Error('VERSION_CONFLICT');
      if (invitation.valid_until.getTime() <= Date.now()) {
        throw new Error('INVITATION_WINDOW_EXPIRED');
      }
      await validateHostEligibility(client, invitation);
      const result = await client.query<InvitationRow>(
        `${invitationUpdatePrefix}
         UPDATE invitations
         SET status='authorized',approval_route='owner-authorized',
             submitted_at=now(),version=version+1,updated_at=now()
         WHERE tenant_id=$1 AND id=$2
         RETURNING *`,
        [authority.tenantId, invitation.id],
      );
      await client.query(
        `INSERT INTO invitation_idempotency
          (tenant_id,operation,idempotency_key,invitation_id,request_hash)
         VALUES ($1,'submit',$2,$3,$4)`,
        [
          authority.tenantId,
          input.idempotencyKey,
          invitation.id,
          digest(`${invitation.id}:${input.expectedVersion}`),
        ],
      );
      await evidence(client, {
        authority,
        invitationId: invitation.id,
        action: 'invitation.authorized',
        beforeStatus: 'draft',
        afterStatus: 'authorized',
        correlationId: input.correlationId,
      });
      const row = result.rows[0];
      if (row === undefined) throw new Error('INVITATION_SUBMIT_FAILED');
      return invitationFrom({ ...row, visitor_display_name: invitation.visitor_display_name });
    });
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

const invitationSelect = `
  SELECT invitation.*,visitor.display_name visitor_display_name
  FROM invitations invitation
  JOIN identities visitor
    ON visitor.tenant_id=invitation.tenant_id
   AND visitor.id=invitation.visitor_identity_id`;

// PostgreSQL cannot directly join inside UPDATE ... RETURNING. The visitor name
// is retained from the row locked immediately before this statement.
const invitationUpdatePrefix = '';

async function requiredInvitation(
  client: PoolClient,
  tenantId: string,
  invitationId: string,
  lock = false,
): Promise<InvitationRow> {
  const row = await one<InvitationRow>(
    client,
    `${invitationSelect}
     WHERE invitation.tenant_id=$1 AND invitation.id=$2
     ${lock ? 'FOR UPDATE OF invitation' : ''}`,
    [tenantId, invitationId],
  );
  if (row === undefined) throw new Error('INVITATION_NOT_AVAILABLE');
  return row;
}

async function validateScope(
  client: PoolClient,
  tenantId: string,
  input: ReturnType<typeof normalizeCreate>,
): Promise<void> {
  const row = await one<{
    organization_active: boolean;
    site_active: boolean;
    access_active: boolean;
    host_active: boolean;
    visitor_active: boolean;
  }>(
    client,
    `SELECT
       EXISTS(SELECT 1 FROM organizations
         WHERE tenant_id=$1 AND id=$2 AND lifecycle='active') organization_active,
       EXISTS(SELECT 1 FROM sites
         WHERE tenant_id=$1 AND id=$3 AND organization_id=$2 AND lifecycle='active') site_active,
       ($4::uuid IS NULL OR EXISTS(SELECT 1 FROM access_points
         WHERE tenant_id=$1 AND id=$4 AND site_id=$3 AND lifecycle='active')) access_active,
       EXISTS(SELECT 1 FROM identities
         WHERE tenant_id=$1 AND id=$5 AND lifecycle='active') host_active,
       ($6::uuid IS NULL OR EXISTS(SELECT 1 FROM identities
         WHERE tenant_id=$1 AND id=$6 AND lifecycle='active')) visitor_active`,
    [
      tenantId,
      input.organizationId,
      input.siteId,
      input.accessPointId ?? null,
      input.hostIdentityId,
      input.visitor.identityId ?? null,
    ],
  );
  if (
    row === undefined ||
    !row.organization_active ||
    !row.site_active ||
    !row.access_active ||
    !row.host_active ||
    !row.visitor_active
  ) {
    throw new Error('INVITATION_SCOPE_INVALID');
  }
}

async function validateHostEligibility(
  client: PoolClient,
  invitation: InvitationRow,
): Promise<void> {
  const eligible = await one<{ eligible: boolean }>(
    client,
    `SELECT EXISTS(
       SELECT 1
       FROM relationships relationship
       WHERE relationship.tenant_id=$1
         AND relationship.organization_id=$2
         AND relationship.identity_id=$3
         AND relationship.lifecycle='active'
         AND relationship.valid_from<=now()
         AND (relationship.valid_until IS NULL OR relationship.valid_until>now())
         AND $4=ANY(relationship.site_ids)
     ) eligible`,
    [
      invitation.tenant_id,
      invitation.organization_id,
      invitation.host_identity_id,
      invitation.site_id,
    ],
  );
  if (eligible?.eligible !== true) throw new Error('HOST_NOT_ELIGIBLE');
}

async function captureVisitor(
  client: PoolClient,
  tenantId: string,
  visitor: {
    identityId?: string;
    displayName?: string;
    email?: string;
    phone?: string;
  },
): Promise<string> {
  const displayName = visitor.displayName?.trim() ?? '';
  const email = visitor.email?.trim().toLowerCase();
  const phone = visitor.phone?.trim();
  if (
    displayName.length < 2 ||
    displayName.length > 120 ||
    (email === undefined && phone === undefined) ||
    (email !== undefined && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/u.test(email)) ||
    (phone !== undefined && !/^\+[1-9][0-9]{7,14}$/u.test(phone))
  ) {
    throw new Error('VISITOR_IDENTITY_INVALID');
  }
  const id = randomUUID();
  await client.query(
    `INSERT INTO identities
      (id,tenant_id,kind,display_name,contact,contact_classification,
       account_required,lifecycle)
     VALUES ($1,$2,'person',$3,$4::jsonb,'confidential',false,'active')`,
    [
      id,
      tenantId,
      displayName,
      JSON.stringify({ ...(email ? { email } : {}), ...(phone ? { phone } : {}) }),
    ],
  );
  return id;
}

function normalizeCreate(input: {
  organizationId: string;
  hostIdentityId: string;
  visitor: {
    identityId?: string;
    displayName?: string;
    email?: string;
    phone?: string;
  };
  siteId: string;
  accessPointId?: string;
  validFrom: string;
  validUntil: string;
  purpose: string;
  details: Readonly<Record<string, unknown>>;
  idempotencyKey: string;
  correlationId: string;
}) {
  const validFrom = new Date(input.validFrom);
  const validUntil = new Date(input.validUntil);
  const purpose = input.purpose.trim();
  if (
    !Number.isFinite(validFrom.getTime()) ||
    !Number.isFinite(validUntil.getTime()) ||
    validUntil <= validFrom ||
    purpose.length < 2 ||
    purpose.length > 500
  ) {
    throw new Error('INVITATION_INPUT_INVALID');
  }
  return {
    organizationId: input.organizationId,
    hostIdentityId: input.hostIdentityId,
    visitor: { ...input.visitor },
    siteId: input.siteId,
    ...(input.accessPointId === undefined ? {} : { accessPointId: input.accessPointId }),
    validFrom: validFrom.toISOString(),
    validUntil: validUntil.toISOString(),
    purpose,
    details: input.details,
  };
}

function authorize(authority: InvitationAuthority, organizationId?: string): void {
  if (
    !authority.permissions.includes('*') &&
    !authority.permissions.includes('invitations:manage')
  ) {
    throw new Error('INVITATION_AUTHORITY_REQUIRED');
  }
  if (
    organizationId !== undefined &&
    !authority.permissions.includes('*') &&
    !authority.organizationIds.includes(organizationId)
  ) {
    throw new Error('INVITATION_ORGANIZATION_FORBIDDEN');
  }
}

async function evidence(
  client: PoolClient,
  input: {
    authority: InvitationAuthority;
    invitationId: string;
    action: string;
    beforeStatus?: string;
    afterStatus: string;
    correlationId: string;
  },
): Promise<void> {
  const now = new Date().toISOString();
  await client.query(
    `INSERT INTO invitation_audit_evidence
      (tenant_id,invitation_id,action,actor_id,effective_authority,
       correlation_id,before_status,after_status,occurred_at)
     VALUES ($1,$2,$3,$4,'invitation.manage',$5,$6,$7,$8)`,
    [
      input.authority.tenantId,
      input.invitationId,
      input.action,
      input.authority.actorId,
      input.correlationId,
      input.beforeStatus ?? null,
      input.afterStatus,
      now,
    ],
  );
  await client.query(
    `INSERT INTO audit_events
      (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
       correlation_id,outcome,occurred_at,recorded_at)
     VALUES ($1::uuid,$2,'invitation.manage',$1::text,'api',$3,$4,$3,$5,
             'success',$6,$6)`,
    [
      input.authority.tenantId,
      input.authority.actorId,
      input.action,
      `invitation:${input.invitationId}`,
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
      `${input.action}:${input.invitationId}`,
      now,
      JSON.stringify({ invitationId: input.invitationId }),
    ],
  );
}

function invitationFrom(row: InvitationRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    organizationId: row.organization_id,
    hostIdentityId: row.host_identity_id,
    visitorIdentityId: row.visitor_identity_id,
    visitorDisplayName: row.visitor_display_name,
    siteId: row.site_id,
    ...(row.access_point_id === null ? {} : { accessPointId: row.access_point_id }),
    validFrom: row.valid_from.toISOString(),
    validUntil: row.valid_until.toISOString(),
    purpose: row.purpose,
    details: row.details,
    status: row.status,
    ...(row.approval_route === null ? {} : { approvalRoute: row.approval_route }),
    version: row.version,
    ...(row.submitted_at === null ? {} : { submittedAt: row.submitted_at.toISOString() }),
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

function digest(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

async function one<T extends QueryResultRow>(
  client: PoolClient,
  sql: string,
  values: readonly unknown[],
): Promise<T | undefined> {
  const result = await client.query<T>(sql, [...values]);
  return result.rows[0];
}

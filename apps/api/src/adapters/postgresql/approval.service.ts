import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { ApprovalOutcome } from '@passos/domain';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

interface ApprovalRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  invitation_id: string;
  organization_id: string;
  site_id: string;
  assigned_approver_ids: string[];
  status: 'pending' | 'escalated' | 'decided' | 'expired';
  risk: 'standard' | 'elevated';
  step_up_required: boolean;
  request_change_allowed: boolean;
  expires_at: Date;
  version: number;
  valid_from: Date;
  valid_until: Date;
  purpose: string;
  visitor_identity_id: string;
}

interface DecisionRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  approval_request_id: string;
  invitation_id: string;
  approver_id: string;
  outcome: ApprovalOutcome;
  reason: string;
  effective_authority: string;
  organization_id: string;
  site_id: string;
  step_up_method: string | null;
  idempotency_key: string;
  correlation_id: string;
  decided_at: Date;
}

export interface ApprovalAuthority {
  tenantId: string;
  organizationId?: string;
  actorId: string;
  permissions: readonly string[];
  organizationIds: readonly string[];
  stepUpAt?: string;
}

@Injectable()
export class PostgresApprovalService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async queue(authority: ApprovalAuthority) {
    authorize(authority);
    const scopedOrganizations = authority.permissions.includes('*')
      ? authority.organizationId === undefined
        ? []
        : [authority.organizationId]
      : authority.organizationIds;
    const result = await this.pool.query<ApprovalRow>(
      `${approvalSelect}
       WHERE request.tenant_id=$1
         AND request.status IN ('pending','escalated')
         AND request.expires_at>now()
         AND $2=ANY(request.assigned_approver_ids)
         AND (cardinality($3::uuid[])=0 OR request.organization_id=ANY($3::uuid[]))
       ORDER BY request.expires_at,request.id`,
      [authority.tenantId, authority.actorId, scopedOrganizations],
    );
    return result.rows.map(queueItem);
  }

  async requestApproval(
    authority: ApprovalAuthority,
    input: {
      invitationId: string;
      expectedVersion: number;
      idempotencyKey: string;
      correlationId: string;
    },
  ) {
    if (
      !authority.permissions.includes('*') &&
      !authority.permissions.includes('invitations:manage')
    ) {
      throw new Error('INVITATION_AUTHORITY_REQUIRED');
    }
    return this.transaction(async (client) => {
      const invitation = await client.query<{
        id: string;
        organization_id: string;
        site_id: string;
        valid_until: Date;
        status: string;
        version: number;
      }>(
        `SELECT id,organization_id,site_id,valid_until,status,version
         FROM invitations WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
        [authority.tenantId, input.invitationId],
      );
      const row = invitation.rows[0];
      if (row === undefined) throw new Error('INVITATION_NOT_AVAILABLE');
      authorizeOrganization(authority, row.organization_id);
      const existing = await client.query<ApprovalRow>(
        `${approvalSelect}
         WHERE request.tenant_id=$1 AND request.invitation_id=$2
           AND request.status IN ('pending','escalated')`,
        [authority.tenantId, row.id],
      );
      if (existing.rows[0] !== undefined) return queueItem(existing.rows[0]);
      if (row.status !== 'draft') throw new Error('INVITATION_NOT_SUBMITTABLE');
      if (row.version !== input.expectedVersion) throw new Error('VERSION_CONFLICT');
      if (row.valid_until <= new Date()) throw new Error('INVITATION_WINDOW_EXPIRED');
      const approvers = await client.query<{ account_id: string }>(
        `SELECT DISTINCT assignment.account_id::text account_id
         FROM account_role_assignments assignment
         JOIN role_definitions role
           ON role.tenant_id=assignment.tenant_id AND role.code=assignment.role_code
         WHERE assignment.tenant_id=$1
           AND assignment.lifecycle='active'
           AND assignment.valid_from<=now()
           AND (assignment.valid_until IS NULL OR assignment.valid_until>now())
           AND role.lifecycle='active'
           AND ('*'=ANY(role.permissions) OR 'invitations:approve'=ANY(role.permissions))
           AND (cardinality(assignment.organization_ids)=0 OR $2=ANY(assignment.organization_ids))`,
        [authority.tenantId, row.organization_id],
      );
      const assignedApproverIds = approvers.rows.map((item) => item.account_id);
      if (assignedApproverIds.length === 0) throw new Error('APPROVER_ESCALATION_REQUIRED');
      const approvalId = randomUUID();
      await client.query(
        `INSERT INTO approval_requests
          (id,tenant_id,invitation_id,organization_id,site_id,assigned_approver_ids,
           status,risk,step_up_required,request_change_allowed,expires_at)
         VALUES ($1,$2,$3,$4,$5,$6,'pending','standard',false,true,$7)`,
        [
          approvalId,
          authority.tenantId,
          row.id,
          row.organization_id,
          row.site_id,
          assignedApproverIds,
          row.valid_until,
        ],
      );
      await client.query(
        `UPDATE invitations
         SET status='pending-approval',approval_route='governed-approval',
             submitted_at=now(),version=version+1,updated_at=now()
         WHERE tenant_id=$1 AND id=$2`,
        [authority.tenantId, row.id],
      );
      await evidence(
        client,
        authority,
        'approval.requested',
        `approval:${approvalId}`,
        {
          invitationId: row.id,
          assignedApproverIds,
        },
        input.correlationId,
      );
      const created = await client.query<ApprovalRow>(
        `${approvalSelect} WHERE request.tenant_id=$1 AND request.id=$2`,
        [authority.tenantId, approvalId],
      );
      const createdRow = created.rows[0];
      if (createdRow === undefined) throw new Error('APPROVAL_CREATE_FAILED');
      return queueItem(createdRow);
    });
  }

  async decide(
    authority: ApprovalAuthority,
    input: {
      approvalRequestId: string;
      expectedVersion: number;
      idempotencyKey: string;
      outcome: ApprovalOutcome;
      reason: string;
      correlationId: string;
    },
  ) {
    authorize(authority);
    const reason = input.reason.trim();
    if (reason.length === 0 || reason.length > 500) throw new Error('APPROVAL_REASON_REQUIRED');
    if (!['approve', 'reject', 'request-change'].includes(input.outcome)) {
      throw new Error('APPROVAL_OUTCOME_NOT_ALLOWED');
    }
    return this.transaction(async (client) => {
      const replay = await client.query<DecisionRow>(
        `SELECT * FROM approval_decisions WHERE tenant_id=$1 AND idempotency_key=$2`,
        [authority.tenantId, input.idempotencyKey],
      );
      if (replay.rows[0] !== undefined) return decisionFrom(replay.rows[0]);
      const requestResult = await client.query<ApprovalRow>(
        `${approvalSelect}
         WHERE request.tenant_id=$1 AND request.id=$2
         FOR UPDATE OF request,invitation`,
        [authority.tenantId, input.approvalRequestId],
      );
      const request = requestResult.rows[0];
      if (request === undefined) throw new Error('APPROVAL_NOT_AVAILABLE');
      authorizeOrganization(authority, request.organization_id);
      if (!request.assigned_approver_ids.includes(authority.actorId)) {
        throw new Error('APPROVAL_NOT_AVAILABLE');
      }
      if (request.version !== input.expectedVersion) throw new Error('VERSION_CONFLICT');
      if (request.status !== 'pending' && request.status !== 'escalated') {
        throw new Error('APPROVAL_ALREADY_DECIDED');
      }
      if (request.expires_at <= new Date() || request.valid_until <= new Date()) {
        await client.query(
          `UPDATE approval_requests SET status='expired',version=version+1,updated_at=now()
           WHERE tenant_id=$1 AND id=$2`,
          [authority.tenantId, request.id],
        );
        await client.query(
          `UPDATE invitations SET status='expired',version=version+1,updated_at=now()
           WHERE tenant_id=$1 AND id=$2`,
          [authority.tenantId, request.invitation_id],
        );
        throw new Error('APPROVAL_WINDOW_EXPIRED');
      }
      if (request.step_up_required && !recentStepUp(authority.stepUpAt)) {
        throw new Error('STEP_UP_REQUIRED');
      }
      if (input.outcome === 'request-change' && !request.request_change_allowed) {
        throw new Error('APPROVAL_OUTCOME_NOT_ALLOWED');
      }
      const decisionId = randomUUID();
      const decidedAt = new Date();
      const stepUpMethod = recentStepUp(authority.stepUpAt) ? 'oidc-mfa' : null;
      const decision = await client.query<DecisionRow>(
        `INSERT INTO approval_decisions
          (id,tenant_id,approval_request_id,invitation_id,approver_id,outcome,reason,
           effective_authority,organization_id,site_id,step_up_method,idempotency_key,
           correlation_id,decided_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'invitation.approve',$8,$9,$10,$11,$12,$13)
         RETURNING *`,
        [
          decisionId,
          authority.tenantId,
          request.id,
          request.invitation_id,
          authority.actorId,
          input.outcome,
          reason,
          request.organization_id,
          request.site_id,
          stepUpMethod,
          input.idempotencyKey,
          input.correlationId,
          decidedAt,
        ],
      );
      const invitationStatus =
        input.outcome === 'approve'
          ? 'authorized'
          : input.outcome === 'reject'
            ? 'rejected'
            : 'draft';
      await client.query(
        `UPDATE approval_requests
         SET status='decided',version=version+1,updated_at=$3
         WHERE tenant_id=$1 AND id=$2`,
        [authority.tenantId, request.id, decidedAt],
      );
      await client.query(
        `UPDATE invitations
         SET status=$3,version=version+1,updated_at=$4
         WHERE tenant_id=$1 AND id=$2`,
        [authority.tenantId, request.invitation_id, invitationStatus, decidedAt],
      );
      await evidence(
        client,
        authority,
        `approval.${input.outcome}`,
        `approval:${request.id}`,
        { invitationId: request.invitation_id, reason },
        input.correlationId,
      );
      const row = decision.rows[0];
      if (row === undefined) throw new Error('APPROVAL_DECISION_FAILED');
      return decisionFrom(row);
    });
  }

  private async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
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

const approvalSelect = `
  SELECT request.*,invitation.valid_from,invitation.valid_until,
         invitation.purpose,invitation.visitor_identity_id
  FROM approval_requests request
  JOIN invitations invitation
    ON invitation.tenant_id=request.tenant_id AND invitation.id=request.invitation_id`;

function queueItem(row: ApprovalRow) {
  return {
    id: row.id,
    invitationId: row.invitation_id,
    organizationId: row.organization_id,
    siteId: row.site_id,
    visitWindow: {
      validFrom: row.valid_from.toISOString(),
      validUntil: row.valid_until.toISOString(),
    },
    purpose: row.purpose,
    visitorReference: `visitor-${row.visitor_identity_id.slice(-6)}`,
    risk: row.risk,
    expiresAt: row.expires_at.toISOString(),
    version: row.version,
  };
}

function decisionFrom(row: DecisionRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    approvalRequestId: row.approval_request_id,
    invitationId: row.invitation_id,
    approverId: row.approver_id,
    outcome: row.outcome,
    reason: row.reason,
    effectiveAuthority: row.effective_authority,
    organizationId: row.organization_id,
    siteId: row.site_id,
    ...(row.step_up_method === null ? {} : { stepUpMethod: row.step_up_method }),
    idempotencyKey: row.idempotency_key,
    correlationId: row.correlation_id,
    decidedAt: row.decided_at.toISOString(),
  };
}

function authorize(authority: ApprovalAuthority): void {
  if (
    !authority.permissions.includes('*') &&
    !authority.permissions.includes('invitations:approve')
  ) {
    throw new Error('APPROVAL_NOT_AVAILABLE');
  }
}

function authorizeOrganization(authority: ApprovalAuthority, organizationId: string): void {
  if (authority.organizationId !== undefined && authority.organizationId !== organizationId) {
    throw new Error('APPROVAL_NOT_AVAILABLE');
  }
  if (!authority.permissions.includes('*') && !authority.organizationIds.includes(organizationId)) {
    throw new Error('APPROVAL_NOT_AVAILABLE');
  }
}

function recentStepUp(value?: string): boolean {
  if (value === undefined) return false;
  const timestamp = Date.parse(value);
  return (
    Number.isFinite(timestamp) && Date.now() - timestamp >= 0 && Date.now() - timestamp <= 300_000
  );
}

async function evidence(
  client: PoolClient,
  authority: ApprovalAuthority,
  action: string,
  target: string,
  payload: Record<string, unknown>,
  correlationId: string,
): Promise<void> {
  const now = new Date().toISOString();
  await client.query(
    `WITH audit AS (
       INSERT INTO audit_events
        (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
         correlation_id,outcome,occurred_at,recorded_at,after_snapshot)
       VALUES ($1::uuid,$2,'invitation.approve',$1::uuid::text,'api',$3,$4,$3,$5,
               'success',$6,$6,$7::jsonb)
     )
     INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($8,$1::uuid,$3,1,$5,$9,$6,$7::jsonb)`,
    [
      authority.tenantId,
      authority.actorId,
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

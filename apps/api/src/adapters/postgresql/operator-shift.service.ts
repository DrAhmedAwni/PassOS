import { Inject, Injectable } from '@nestjs/common';
import {
  freezeOperatorAssignment,
  freezeOperatorShift,
  type OperatorShift,
  type ScannerOperatorAssignment,
  type ShiftContext,
} from '@passos/domain';
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

interface OperatorSession {
  readonly tenantId: string;
  readonly operatorId: string;
  readonly authenticatedAt: string;
  readonly expiresAt: string;
  readonly permissions: readonly string[];
}

export interface AssignmentAdminAuthority {
  readonly tenantId: string;
  readonly actorId: string;
  readonly permissions: readonly string[];
  readonly siteIds: readonly string[];
  readonly stepUpAt: string;
}

interface AssignmentRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  operator_id: string;
  device_ids: string[];
  organization_id: string;
  site_id: string;
  access_point_ids: string[];
  directions: ('entry' | 'exit')[];
  effective_at: Date;
  expires_at: Date;
  status: ScannerOperatorAssignment['status'];
}

interface ShiftRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  device_id: string;
  operator_id: string;
  assignment_id: string;
  organization_id: string;
  site_id: string;
  access_point_id: string;
  direction: 'entry' | 'exit';
  network_state: 'online' | 'offline';
  bundle_id: string | null;
  queue_depth_at_start: number;
  status: OperatorShift['status'];
  started_at: Date;
  session_expires_at: Date;
  last_reauthenticated_at: Date;
  ended_at: Date | null;
  receiving_shift_id: string | null;
  prior_shift_id: string | null;
  unresolved_queue_references: string[];
  unresolved_incident_references: string[];
  summary: OperatorShift['summary'] | null;
  version: number;
}

interface DeviceReadinessRow extends QueryResultRow {
  lifecycle: string;
  health_state: string;
  organization_id: string;
  site_id: string;
  access_point_ids: string[];
  directions: ('entry' | 'exit')[];
}

@Injectable()
export class PostgresOperatorShiftService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async listAssignments(
    authority: AssignmentAdminAuthority,
  ): Promise<readonly ScannerOperatorAssignment[]> {
    authorizePermission(authority);
    const result = await this.pool.query<AssignmentRow>(
      `SELECT * FROM scanner_operator_assignments
       WHERE tenant_id=$1
       ORDER BY effective_at DESC,id DESC
       LIMIT 200`,
      [authority.tenantId],
    );
    return Object.freeze(result.rows.map(assignmentFrom));
  }

  async createAssignment(
    authority: AssignmentAdminAuthority,
    input: Omit<ScannerOperatorAssignment, 'id' | 'tenantId' | 'status'>,
  ): Promise<ScannerOperatorAssignment> {
    authorizeAdmin(authority, input.siteId);
    if (
      Date.parse(input.expiresAt) <= Date.parse(input.effectiveAt) ||
      input.deviceIds.length === 0 ||
      input.accessPointIds.length === 0 ||
      input.directions.length === 0
    ) {
      throw new Error('OPERATOR_ASSIGNMENT_INVALID');
    }
    const assignment: ScannerOperatorAssignment = {
      id: randomUUID(),
      tenantId: authority.tenantId,
      ...input,
      deviceIds: [...new Set(input.deviceIds)],
      accessPointIds: [...new Set(input.accessPointIds)],
      directions: [...new Set(input.directions)],
      status: 'active',
    };
    await this.transaction(async (client) => {
      const devices = await client.query<DeviceReadinessRow>(
        `SELECT lifecycle,health_state,organization_id,site_id,access_point_ids,directions
         FROM scanner_devices
         WHERE tenant_id=$1 AND id=ANY($2::uuid[])`,
        [authority.tenantId, assignment.deviceIds],
      );
      if (
        devices.rowCount !== assignment.deviceIds.length ||
        devices.rows.some(
          (device) =>
            device.lifecycle !== 'approved' ||
            device.health_state !== 'healthy' ||
            device.organization_id !== assignment.organizationId ||
            device.site_id !== assignment.siteId ||
            !assignment.accessPointIds.every((id) => device.access_point_ids.includes(id)) ||
            !assignment.directions.every((direction) => device.directions.includes(direction)),
        )
      ) {
        throw new Error('OPERATOR_ASSIGNMENT_DEVICE_SCOPE_INVALID');
      }
      await client.query(
        `INSERT INTO scanner_operator_assignments
          (id,tenant_id,operator_id,device_ids,organization_id,site_id,
           access_point_ids,directions,effective_at,expires_at,status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'active')`,
        [
          assignment.id,
          assignment.tenantId,
          assignment.operatorId,
          assignment.deviceIds,
          assignment.organizationId,
          assignment.siteId,
          assignment.accessPointIds,
          assignment.directions,
          assignment.effectiveAt,
          assignment.expiresAt,
        ],
      );
      await evidence(client, {
        tenantId: authority.tenantId,
        actorId: authority.actorId,
        action: 'operator.assignment.created',
        targetId: assignment.id,
        occurredAt: new Date().toISOString(),
      });
    });
    return freezeOperatorAssignment(assignment);
  }

  async start(input: {
    readonly session: OperatorSession;
    readonly assignmentId: string;
    readonly deviceId: string;
    readonly context: ShiftContext;
    readonly now: string;
    readonly unresolvedQueueReferences?: readonly string[];
    readonly unresolvedIncidentReferences?: readonly string[];
  }): Promise<OperatorShift> {
    assertSession(input.session, input.now);
    if (input.context.networkState !== 'online') {
      throw new Error('SHIFT_OFFLINE_BUNDLE_REQUIRED');
    }
    return this.transaction(async (client) => {
      const assignmentRow = await one<AssignmentRow>(
        client,
        `SELECT * FROM scanner_operator_assignments
         WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
        [input.session.tenantId, input.assignmentId],
      );
      if (assignmentRow === undefined) throw new Error('OPERATOR_ASSIGNMENT_NOT_AVAILABLE');
      const assignment = assignmentFrom(assignmentRow);
      assertAssignment(
        assignment,
        input.session.operatorId,
        input.deviceId,
        input.context,
        input.now,
      );
      await assertDeviceReady(client, input.session.tenantId, input.deviceId, input.context);
      const active = await one(
        client,
        `SELECT id FROM operator_shifts
         WHERE tenant_id=$1 AND status='active'
           AND (device_id=$2 OR operator_id=$3)
         FOR UPDATE`,
        [input.session.tenantId, input.deviceId, input.session.operatorId],
      );
      if (active !== undefined) throw new Error('SHIFT_ALREADY_ACTIVE');
      const id = randomUUID();
      const row = await one<ShiftRow>(
        client,
        `INSERT INTO operator_shifts
          (id,tenant_id,device_id,operator_id,assignment_id,organization_id,site_id,
           access_point_id,direction,network_state,bundle_id,queue_depth_at_start,
           status,started_at,session_expires_at,last_reauthenticated_at,
           unresolved_queue_references,unresolved_incident_references,version)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'active',$13,$14,$15,$16,$17,1)
         RETURNING *`,
        [
          id,
          input.session.tenantId,
          input.deviceId,
          input.session.operatorId,
          assignment.id,
          input.context.organizationId,
          input.context.siteId,
          input.context.accessPointId,
          input.context.direction,
          input.context.networkState,
          input.context.bundleId ?? null,
          input.context.queueDepth,
          input.now,
          input.session.expiresAt,
          input.session.authenticatedAt,
          input.unresolvedQueueReferences ?? [],
          input.unresolvedIncidentReferences ?? [],
        ],
      );
      if (row === undefined) throw new Error('SHIFT_START_FAILED');
      await evidence(client, {
        tenantId: input.session.tenantId,
        actorId: input.session.operatorId,
        action: 'operator.shift.started',
        targetId: id,
        occurredAt: input.now,
      });
      return shiftFrom(row);
    });
  }

  async assertActiveContext(input: {
    readonly tenantId: string;
    readonly shiftId: string;
    readonly deviceId: string;
    readonly operatorId: string;
    readonly accessPointId: string;
    readonly direction: 'entry' | 'exit';
    readonly now: string;
  }): Promise<OperatorShift> {
    return this.transaction(async (client) => {
      const row = await one<ShiftRow>(
        client,
        `SELECT * FROM operator_shifts WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
        [input.tenantId, input.shiftId],
      );
      if (row === undefined) throw new Error('OPERATOR_SHIFT_NOT_AVAILABLE');
      if (row.status !== 'active') throw new Error('SHIFT_NOT_ACTIVE');
      if (row.session_expires_at.getTime() <= Date.parse(input.now)) {
        await client.query(
          `UPDATE operator_shifts
           SET status='expired',ended_at=$3,version=version+1
           WHERE tenant_id=$1 AND id=$2`,
          [input.tenantId, input.shiftId, input.now],
        );
        throw new Error('SHIFT_SESSION_EXPIRED');
      }
      if (row.device_id !== input.deviceId || row.operator_id !== input.operatorId) {
        throw new Error('SHIFT_IDENTITY_MISMATCH');
      }
      if (row.access_point_id !== input.accessPointId || row.direction !== input.direction) {
        throw new Error('SHIFT_CONTEXT_MISMATCH');
      }
      return shiftFrom(row);
    });
  }

  async handoff(input: {
    readonly session: OperatorSession;
    readonly outgoingShiftId: string;
    readonly receivingAssignmentId: string;
    readonly deviceId: string;
    readonly context: ShiftContext;
    readonly now: string;
  }): Promise<{ outgoing: OperatorShift; receiving: OperatorShift }> {
    assertSession(input.session, input.now);
    if (input.context.networkState !== 'online') {
      throw new Error('SHIFT_HANDOFF_REQUIRES_ONLINE');
    }
    return this.transaction(async (client) => {
      const outgoing = await one<ShiftRow>(
        client,
        `SELECT * FROM operator_shifts WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
        [input.session.tenantId, input.outgoingShiftId],
      );
      if (outgoing === undefined || outgoing.status !== 'active') {
        throw new Error('SHIFT_NOT_ACTIVE');
      }
      if (
        outgoing.device_id !== input.deviceId ||
        outgoing.organization_id !== input.context.organizationId ||
        outgoing.site_id !== input.context.siteId ||
        outgoing.access_point_id !== input.context.accessPointId ||
        outgoing.direction !== input.context.direction
      ) {
        throw new Error('SHIFT_HANDOFF_CONTEXT_MISMATCH');
      }
      const assignmentRow = await one<AssignmentRow>(
        client,
        `SELECT * FROM scanner_operator_assignments
         WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
        [input.session.tenantId, input.receivingAssignmentId],
      );
      if (assignmentRow === undefined) throw new Error('OPERATOR_ASSIGNMENT_NOT_AVAILABLE');
      const assignment = assignmentFrom(assignmentRow);
      assertAssignment(
        assignment,
        input.session.operatorId,
        input.deviceId,
        input.context,
        input.now,
      );
      await assertDeviceReady(client, input.session.tenantId, input.deviceId, input.context);
      const receivingActive = await one(
        client,
        `SELECT id FROM operator_shifts
         WHERE tenant_id=$1 AND operator_id=$2 AND status='active'
         FOR UPDATE`,
        [input.session.tenantId, input.session.operatorId],
      );
      if (receivingActive !== undefined) throw new Error('SHIFT_ALREADY_ACTIVE');
      const receivingId = randomUUID();
      const closed = await one<ShiftRow>(
        client,
        `UPDATE operator_shifts
         SET status='handed-off',ended_at=$3,receiving_shift_id=$4,version=version+1
         WHERE tenant_id=$1 AND id=$2 RETURNING *`,
        [input.session.tenantId, outgoing.id, input.now, receivingId],
      );
      const receiving = await one<ShiftRow>(
        client,
        `INSERT INTO operator_shifts
          (id,tenant_id,device_id,operator_id,assignment_id,organization_id,site_id,
           access_point_id,direction,network_state,bundle_id,queue_depth_at_start,
           status,started_at,session_expires_at,last_reauthenticated_at,prior_shift_id,
           unresolved_queue_references,unresolved_incident_references,version)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'online',NULL,$10,'active',$11,$12,$13,
                 $14,$15,$16,1)
         RETURNING *`,
        [
          receivingId,
          input.session.tenantId,
          input.deviceId,
          input.session.operatorId,
          assignment.id,
          input.context.organizationId,
          input.context.siteId,
          input.context.accessPointId,
          input.context.direction,
          input.context.queueDepth,
          input.now,
          input.session.expiresAt,
          input.session.authenticatedAt,
          outgoing.id,
          outgoing.unresolved_queue_references,
          outgoing.unresolved_incident_references,
        ],
      );
      if (closed === undefined || receiving === undefined) {
        throw new Error('SHIFT_HANDOFF_FAILED');
      }
      await evidence(client, {
        tenantId: input.session.tenantId,
        actorId: input.session.operatorId,
        action: 'operator.shift.handed-off',
        targetId: outgoing.id,
        occurredAt: input.now,
      });
      await evidence(client, {
        tenantId: input.session.tenantId,
        actorId: input.session.operatorId,
        action: 'operator.shift.received',
        targetId: receiving.id,
        occurredAt: input.now,
      });
      return { outgoing: shiftFrom(closed), receiving: shiftFrom(receiving) };
    });
  }

  async end(input: {
    readonly tenantId: string;
    readonly shiftId: string;
    readonly actorId: string;
    readonly permissions: readonly string[];
    readonly force: boolean;
    readonly reason: string;
    readonly scanCount: number;
    readonly movementCount: number;
    readonly now: string;
  }): Promise<OperatorShift> {
    return this.transaction(async (client) => {
      const row = await one<ShiftRow>(
        client,
        `SELECT * FROM operator_shifts WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
        [input.tenantId, input.shiftId],
      );
      if (row === undefined || row.status !== 'active') throw new Error('SHIFT_NOT_ACTIVE');
      if (
        input.actorId !== row.operator_id &&
        !input.permissions.includes('*') &&
        !input.permissions.includes('operator-shifts:force-close')
      ) {
        throw new Error('SHIFT_CLOSE_AUTHORITY_REQUIRED');
      }
      if (input.force && input.reason.trim().length < 8) {
        throw new Error('SHIFT_FORCE_CLOSE_REASON_REQUIRED');
      }
      const summary = {
        scanCount: input.scanCount,
        movementCount: input.movementCount,
        pendingQueueCount: row.unresolved_queue_references.length,
        incidentCount: row.unresolved_incident_references.length,
        closeReason: input.reason.trim(),
      };
      const updated = await one<ShiftRow>(
        client,
        `UPDATE operator_shifts
         SET status=$3,ended_at=$4,summary=$5::jsonb,version=version+1
         WHERE tenant_id=$1 AND id=$2 RETURNING *`,
        [
          input.tenantId,
          input.shiftId,
          input.force ? 'force-closed' : 'ended',
          input.now,
          JSON.stringify(summary),
        ],
      );
      if (updated === undefined) throw new Error('SHIFT_CLOSE_FAILED');
      await evidence(client, {
        tenantId: input.tenantId,
        actorId: input.actorId,
        action: input.force ? 'operator.shift.force-closed' : 'operator.shift.ended',
        targetId: input.shiftId,
        occurredAt: input.now,
      });
      return shiftFrom(updated);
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

async function assertDeviceReady(
  client: PoolClient,
  tenantId: string,
  deviceId: string,
  context: ShiftContext,
): Promise<void> {
  const row = await one<DeviceReadinessRow>(
    client,
    `SELECT lifecycle,health_state,organization_id,site_id,access_point_ids,directions
     FROM scanner_devices WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
    [tenantId, deviceId],
  );
  if (
    row === undefined ||
    row.lifecycle !== 'approved' ||
    row.health_state !== 'healthy' ||
    row.organization_id !== context.organizationId ||
    row.site_id !== context.siteId ||
    !row.access_point_ids.includes(context.accessPointId) ||
    !row.directions.includes(context.direction)
  ) {
    throw new Error('SHIFT_DEVICE_NOT_READY');
  }
}

function assertAssignment(
  assignment: ScannerOperatorAssignment,
  operatorId: string,
  deviceId: string,
  context: ShiftContext,
  now: string,
): void {
  if (
    assignment.status !== 'active' ||
    Date.parse(assignment.effectiveAt) > Date.parse(now) ||
    Date.parse(assignment.expiresAt) <= Date.parse(now) ||
    assignment.operatorId !== operatorId ||
    !assignment.deviceIds.includes(deviceId) ||
    assignment.organizationId !== context.organizationId ||
    assignment.siteId !== context.siteId ||
    !assignment.accessPointIds.includes(context.accessPointId) ||
    !assignment.directions.includes(context.direction)
  ) {
    throw new Error('OPERATOR_ASSIGNMENT_SCOPE_DENIED');
  }
}

function assertSession(session: OperatorSession, now: string): void {
  if (
    (!session.permissions.includes('*') && !session.permissions.includes('scanner:operate')) ||
    Date.parse(session.expiresAt) <= Date.parse(now) ||
    Date.parse(session.authenticatedAt) > Date.parse(now)
  ) {
    throw new Error('OPERATOR_SESSION_INVALID');
  }
}

function authorizeAdmin(authority: AssignmentAdminAuthority, siteId: string): void {
  if (
    !hasAdminPermission(authority) ||
    (!authority.siteIds.includes('*') && !authority.siteIds.includes(siteId)) ||
    !Number.isFinite(Date.parse(authority.stepUpAt)) ||
    Date.now() - Date.parse(authority.stepUpAt) > 10 * 60_000
  ) {
    throw new Error('OPERATOR_ASSIGNMENT_AUTHORITY_REQUIRED');
  }
}

function authorizePermission(authority: AssignmentAdminAuthority): void {
  if (!hasAdminPermission(authority)) {
    throw new Error('OPERATOR_ASSIGNMENT_AUTHORITY_REQUIRED');
  }
}

function hasAdminPermission(authority: AssignmentAdminAuthority): boolean {
  return (
    authority.permissions.includes('*') ||
    authority.permissions.includes('operator-assignments:manage')
  );
}

async function evidence(
  client: PoolClient,
  input: {
    tenantId: string;
    actorId: string;
    action: string;
    targetId: string;
    occurredAt: string;
  },
): Promise<void> {
  const correlationId = randomUUID();
  await client.query(
    `INSERT INTO audit_events
      (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
       correlation_id,outcome,occurred_at,recorded_at)
     VALUES ($1,$2,'operator-shifts:manage',$3,'api',$4,$5,$4,$6,'success',$7,$7)`,
    [
      input.tenantId,
      input.actorId,
      input.tenantId,
      input.action,
      `operator-shift:${input.targetId}`,
      correlationId,
      input.occurredAt,
    ],
  );
  await client.query(
    `INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($1,$2,$3,1,$4,$5,$6,$7::jsonb)`,
    [
      randomUUID(),
      input.tenantId,
      input.action,
      correlationId,
      `${input.action}:${input.targetId}:${input.occurredAt}`,
      input.occurredAt,
      JSON.stringify({ targetId: input.targetId }),
    ],
  );
}

async function one<T extends QueryResultRow>(
  queryable: Pick<Pool, 'query'> | Pick<PoolClient, 'query'>,
  sql: string,
  values: readonly unknown[],
): Promise<T | undefined> {
  const result = await queryable.query<T>(sql, [...values]);
  return result.rows[0];
}

function assignmentFrom(row: AssignmentRow): ScannerOperatorAssignment {
  return freezeOperatorAssignment({
    id: row.id,
    tenantId: row.tenant_id,
    operatorId: row.operator_id,
    deviceIds: row.device_ids,
    organizationId: row.organization_id,
    siteId: row.site_id,
    accessPointIds: row.access_point_ids,
    directions: row.directions,
    effectiveAt: row.effective_at.toISOString(),
    expiresAt: row.expires_at.toISOString(),
    status: row.status,
  });
}

function shiftFrom(row: ShiftRow): OperatorShift {
  return freezeOperatorShift({
    id: row.id,
    tenantId: row.tenant_id,
    deviceId: row.device_id,
    operatorId: row.operator_id,
    assignmentId: row.assignment_id,
    context: {
      organizationId: row.organization_id,
      siteId: row.site_id,
      accessPointId: row.access_point_id,
      direction: row.direction,
      networkState: row.network_state,
      queueDepth: row.queue_depth_at_start,
      ...(row.bundle_id === null ? {} : { bundleId: row.bundle_id }),
    },
    status: row.status,
    startedAt: row.started_at.toISOString(),
    sessionExpiresAt: row.session_expires_at.toISOString(),
    lastReauthenticatedAt: row.last_reauthenticated_at.toISOString(),
    unresolvedQueueReferences: row.unresolved_queue_references,
    unresolvedIncidentReferences: row.unresolved_incident_references,
    version: row.version,
    ...(row.ended_at === null ? {} : { endedAt: row.ended_at.toISOString() }),
    ...(row.receiving_shift_id === null ? {} : { receivingShiftId: row.receiving_shift_id }),
    ...(row.prior_shift_id === null ? {} : { priorShiftId: row.prior_shift_id }),
    ...(row.summary === null ? {} : { summary: row.summary }),
  });
}

import { randomUUID } from 'node:crypto';

import {
  freezeOperatorAssignment,
  freezeOperatorShift,
  type OperatorShift,
  type ScannerOperatorAssignment,
  type ShiftContext,
} from '@passos/domain';

interface OperatorSession {
  readonly tenantId: string;
  readonly operatorId: string;
  readonly authenticatedAt: string;
  readonly expiresAt: string;
  readonly permissions: readonly string[];
}

export class InMemoryOperatorShiftRepository {
  readonly #assignments = new Map<string, ScannerOperatorAssignment>();
  readonly #shifts = new Map<string, OperatorShift>();
  readonly #audit: Readonly<Record<string, unknown>>[] = [];

  saveAssignment(value: ScannerOperatorAssignment): ScannerOperatorAssignment {
    const frozen = freezeOperatorAssignment(value);
    this.#assignments.set(frozen.id, frozen);
    return frozen;
  }

  assignment(tenantId: string, assignmentId: string): ScannerOperatorAssignment {
    const value = this.#assignments.get(assignmentId);
    if (value?.tenantId !== tenantId) throw new Error('OPERATOR_ASSIGNMENT_NOT_AVAILABLE');
    return value;
  }

  saveShift(value: OperatorShift): OperatorShift {
    const frozen = freezeOperatorShift(value);
    this.#shifts.set(frozen.id, frozen);
    return frozen;
  }

  shift(tenantId: string, shiftId: string): OperatorShift {
    const value = this.#shifts.get(shiftId);
    if (value?.tenantId !== tenantId) throw new Error('OPERATOR_SHIFT_NOT_AVAILABLE');
    return value;
  }

  activeForDevice(tenantId: string, deviceId: string): OperatorShift | undefined {
    return [...this.#shifts.values()].find(
      (item) =>
        item.tenantId === tenantId && item.deviceId === deviceId && item.status === 'active',
    );
  }

  activeForOperator(tenantId: string, operatorId: string): OperatorShift | undefined {
    return [...this.#shifts.values()].find(
      (item) =>
        item.tenantId === tenantId && item.operatorId === operatorId && item.status === 'active',
    );
  }

  appendAudit(value: Readonly<Record<string, unknown>>): void {
    this.#audit.push(Object.freeze({ ...value }));
  }

  auditEvents(): readonly Readonly<Record<string, unknown>>[] {
    return Object.freeze([...this.#audit]);
  }
}

export class OperatorShiftService {
  constructor(private readonly repository: InMemoryOperatorShiftRepository) {}

  createAssignment(input: Omit<ScannerOperatorAssignment, 'id'>): ScannerOperatorAssignment {
    if (Date.parse(input.expiresAt) <= Date.parse(input.effectiveAt)) {
      throw new Error('OPERATOR_ASSIGNMENT_WINDOW_INVALID');
    }
    return this.repository.saveAssignment({ id: randomUUID(), ...input });
  }

  start(input: {
    readonly session: OperatorSession;
    readonly assignmentId: string;
    readonly deviceId: string;
    readonly context: ShiftContext;
    readonly deviceApproved: boolean;
    readonly deviceUpdateBlocked: boolean;
    readonly bundleValid: boolean;
    readonly now: string;
    readonly unresolvedQueueReferences?: readonly string[];
    readonly unresolvedIncidentReferences?: readonly string[];
  }): OperatorShift {
    this.assertSession(input.session, input.now);
    if (!input.deviceApproved) throw new Error('SHIFT_DEVICE_NOT_APPROVED');
    if (input.deviceUpdateBlocked) throw new Error('SHIFT_DEVICE_UPDATE_BLOCKED');
    if (input.context.networkState === 'offline' && !input.bundleValid) {
      throw new Error('SHIFT_OFFLINE_BUNDLE_REQUIRED');
    }
    const assignment = this.repository.assignment(input.session.tenantId, input.assignmentId);
    this.assertAssignment(
      assignment,
      input.session.operatorId,
      input.deviceId,
      input.context,
      input.now,
    );
    if (
      this.repository.activeForDevice(input.session.tenantId, input.deviceId) !== undefined ||
      this.repository.activeForOperator(input.session.tenantId, input.session.operatorId) !==
        undefined
    ) {
      throw new Error('SHIFT_ALREADY_ACTIVE');
    }
    const shift = this.repository.saveShift({
      id: randomUUID(),
      tenantId: input.session.tenantId,
      deviceId: input.deviceId,
      operatorId: input.session.operatorId,
      assignmentId: assignment.id,
      context: input.context,
      status: 'active',
      startedAt: input.now,
      sessionExpiresAt: input.session.expiresAt,
      lastReauthenticatedAt: input.session.authenticatedAt,
      unresolvedQueueReferences: input.unresolvedQueueReferences ?? [],
      unresolvedIncidentReferences: input.unresolvedIncidentReferences ?? [],
      version: 1,
    });
    this.audit('operator-shift.started', shift, input.session.operatorId, input.now);
    return shift;
  }

  assertActiveContext(input: {
    readonly tenantId: string;
    readonly shiftId: string;
    readonly deviceId: string;
    readonly operatorId: string;
    readonly accessPointId: string;
    readonly direction: 'entry' | 'exit';
    readonly now: string;
  }): OperatorShift {
    const shift = this.repository.shift(input.tenantId, input.shiftId);
    if (shift.status !== 'active') throw new Error('SHIFT_NOT_ACTIVE');
    if (Date.parse(shift.sessionExpiresAt) <= Date.parse(input.now)) {
      this.repository.saveShift({
        ...shift,
        status: 'expired',
        endedAt: input.now,
        version: shift.version + 1,
      });
      throw new Error('SHIFT_SESSION_EXPIRED');
    }
    if (shift.deviceId !== input.deviceId || shift.operatorId !== input.operatorId) {
      throw new Error('SHIFT_IDENTITY_MISMATCH');
    }
    if (
      shift.context.accessPointId !== input.accessPointId ||
      shift.context.direction !== input.direction
    ) {
      throw new Error('SHIFT_CONTEXT_MISMATCH');
    }
    return shift;
  }

  reauthenticate(session: OperatorSession, shiftId: string, now: string): OperatorShift {
    this.assertSession(session, now);
    const shift = this.repository.shift(session.tenantId, shiftId);
    if (shift.operatorId !== session.operatorId || shift.status !== 'active') {
      throw new Error('SHIFT_REAUTHENTICATION_DENIED');
    }
    return this.repository.saveShift({
      ...shift,
      sessionExpiresAt: session.expiresAt,
      lastReauthenticatedAt: session.authenticatedAt,
      version: shift.version + 1,
    });
  }

  handoff(input: {
    readonly tenantId: string;
    readonly shiftId: string;
    readonly receivingSession: OperatorSession;
    readonly receivingAssignmentId: string;
    readonly now: string;
  }): { readonly closed: OperatorShift; readonly opened: OperatorShift } {
    const shift = this.repository.shift(input.tenantId, input.shiftId);
    if (shift.status !== 'active') throw new Error('SHIFT_NOT_ACTIVE');
    if (shift.operatorId === input.receivingSession.operatorId) {
      throw new Error('SHIFT_HANDOFF_DISTINCT_OPERATOR_REQUIRED');
    }
    const closed = this.repository.saveShift({
      ...shift,
      status: 'handed-off',
      endedAt: input.now,
      version: shift.version + 1,
    });
    const openedBase = this.start({
      session: input.receivingSession,
      assignmentId: input.receivingAssignmentId,
      deviceId: shift.deviceId,
      context: shift.context,
      deviceApproved: true,
      deviceUpdateBlocked: false,
      bundleValid: shift.context.networkState === 'online' || shift.context.bundleId !== undefined,
      now: input.now,
      unresolvedQueueReferences: shift.unresolvedQueueReferences,
      unresolvedIncidentReferences: shift.unresolvedIncidentReferences,
    });
    const opened = this.repository.saveShift({ ...openedBase, priorShiftId: shift.id });
    this.repository.saveShift({ ...closed, receivingShiftId: opened.id });
    this.audit('operator-shift.handed-off', opened, input.receivingSession.operatorId, input.now);
    return Object.freeze({ closed: this.repository.shift(input.tenantId, shift.id), opened });
  }

  end(input: {
    readonly tenantId: string;
    readonly shiftId: string;
    readonly actorId: string;
    readonly permissions: readonly string[];
    readonly force: boolean;
    readonly reason: string;
    readonly scanCount: number;
    readonly movementCount: number;
    readonly now: string;
  }): OperatorShift {
    const shift = this.repository.shift(input.tenantId, input.shiftId);
    if (shift.status !== 'active' && shift.status !== 'expired') {
      throw new Error('SHIFT_NOT_CLOSABLE');
    }
    if (input.force && !input.permissions.includes('operator-shifts:force-close')) {
      throw new Error('SHIFT_FORCE_CLOSE_AUTHORITY_REQUIRED');
    }
    if (
      !input.force &&
      (shift.unresolvedQueueReferences.length > 0 || shift.unresolvedIncidentReferences.length > 0)
    ) {
      throw new Error('SHIFT_UNRESOLVED_EVIDENCE_REQUIRES_HANDOFF_OR_FORCE_CLOSE');
    }
    if (input.reason.trim().length < 8) throw new Error('SHIFT_CLOSE_REASON_REQUIRED');
    const ended = this.repository.saveShift({
      ...shift,
      status: input.force ? 'force-closed' : 'ended',
      endedAt: input.now,
      summary: {
        scanCount: input.scanCount,
        movementCount: input.movementCount,
        pendingQueueCount: shift.unresolvedQueueReferences.length,
        incidentCount: shift.unresolvedIncidentReferences.length,
        closeReason: input.reason.trim(),
      },
      version: shift.version + 1,
    });
    this.audit(
      input.force ? 'operator-shift.force-closed' : 'operator-shift.ended',
      ended,
      input.actorId,
      input.now,
    );
    return ended;
  }

  private assertSession(session: OperatorSession, now: string): void {
    if (session.tenantId.length === 0 || session.operatorId.length === 0) {
      throw new Error('SHIFT_OPERATOR_AUTHENTICATION_REQUIRED');
    }
    if (Date.parse(session.expiresAt) <= Date.parse(now)) {
      throw new Error('SHIFT_OPERATOR_SESSION_EXPIRED');
    }
    if (!session.permissions.includes('scanner:operate')) {
      throw new Error('SHIFT_OPERATOR_AUTHORITY_REQUIRED');
    }
  }

  private assertAssignment(
    assignment: ScannerOperatorAssignment,
    operatorId: string,
    deviceId: string,
    context: ShiftContext,
    now: string,
  ): void {
    if (
      assignment.status !== 'active' ||
      Date.parse(assignment.effectiveAt) > Date.parse(now) ||
      Date.parse(assignment.expiresAt) <= Date.parse(now)
    ) {
      throw new Error('SHIFT_ASSIGNMENT_INACTIVE');
    }
    if (assignment.operatorId !== operatorId || !assignment.deviceIds.includes(deviceId)) {
      throw new Error('SHIFT_ASSIGNMENT_IDENTITY_MISMATCH');
    }
    if (
      assignment.organizationId !== context.organizationId ||
      assignment.siteId !== context.siteId ||
      !assignment.accessPointIds.includes(context.accessPointId) ||
      !assignment.directions.includes(context.direction)
    ) {
      throw new Error('SHIFT_ASSIGNMENT_SCOPE_MISMATCH');
    }
  }

  private audit(action: string, shift: OperatorShift, actorId: string, occurredAt: string) {
    this.repository.appendAudit({
      action,
      tenantId: shift.tenantId,
      shiftId: shift.id,
      deviceId: shift.deviceId,
      operatorId: shift.operatorId,
      actorId,
      occurredAt,
    });
  }
}

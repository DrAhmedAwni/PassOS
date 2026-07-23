import { describe, expect, it } from 'vitest';

import { InMemoryOperatorShiftRepository, OperatorShiftService } from '@passos/application';

export function shiftFixture() {
  const repository = new InMemoryOperatorShiftRepository();
  const service = new OperatorShiftService(repository);
  const assignment = service.createAssignment({
    tenantId: 'tenant-1',
    operatorId: 'operator-1',
    deviceIds: ['device-1'],
    organizationId: 'org-1',
    siteId: 'site-1',
    accessPointIds: ['access-1'],
    directions: ['entry'],
    effectiveAt: '2026-08-01T09:00:00.000Z',
    expiresAt: '2026-08-01T18:00:00.000Z',
    status: 'active',
  });
  const session = {
    tenantId: 'tenant-1',
    operatorId: 'operator-1',
    authenticatedAt: '2026-08-01T09:55:00.000Z',
    expiresAt: '2026-08-01T12:00:00.000Z',
    permissions: ['scanner:operate'],
  };
  const context = {
    organizationId: 'org-1',
    siteId: 'site-1',
    accessPointId: 'access-1',
    direction: 'entry' as const,
    networkState: 'online' as const,
    queueDepth: 1,
  };
  return { repository, service, assignment, session, context };
}

describe('US11 operator shift lifecycle', () => {
  it('starts in exact scope, reauthenticates, and ends with a summary', () => {
    const { service, assignment, session, context } = shiftFixture();
    const shift = service.start({
      session,
      assignmentId: assignment.id,
      deviceId: 'device-1',
      context,
      deviceApproved: true,
      deviceUpdateBlocked: false,
      bundleValid: true,
      now: '2026-08-01T10:00:00.000Z',
    });
    expect(
      service.assertActiveContext({
        tenantId: 'tenant-1',
        shiftId: shift.id,
        deviceId: 'device-1',
        operatorId: 'operator-1',
        accessPointId: 'access-1',
        direction: 'entry',
        now: '2026-08-01T10:01:00.000Z',
      }),
    ).toMatchObject({ status: 'active' });
    service.reauthenticate(
      {
        ...session,
        authenticatedAt: '2026-08-01T10:30:00.000Z',
        expiresAt: '2026-08-01T13:00:00.000Z',
      },
      shift.id,
      '2026-08-01T10:30:00.000Z',
    );
    expect(
      service.end({
        tenantId: 'tenant-1',
        shiftId: shift.id,
        actorId: 'operator-1',
        permissions: ['scanner:operate'],
        force: false,
        reason: 'Normal scheduled shift completion.',
        scanCount: 10,
        movementCount: 7,
        now: '2026-08-01T11:00:00.000Z',
      }),
    ).toMatchObject({ status: 'ended', summary: { scanCount: 10, movementCount: 7 } });
  });

  it('handoff creates a distinct shift and preserves unresolved evidence', () => {
    const { service, assignment, session, context } = shiftFixture();
    const first = service.start({
      session,
      assignmentId: assignment.id,
      deviceId: 'device-1',
      context,
      deviceApproved: true,
      deviceUpdateBlocked: false,
      bundleValid: true,
      now: '2026-08-01T10:00:00.000Z',
      unresolvedQueueReferences: ['queue-1'],
      unresolvedIncidentReferences: ['incident-1'],
    });
    const receiving = service.createAssignment({
      ...assignment,
      id: undefined as never,
      operatorId: 'operator-2',
    });
    const result = service.handoff({
      tenantId: 'tenant-1',
      shiftId: first.id,
      receivingSession: {
        ...session,
        operatorId: 'operator-2',
        authenticatedAt: '2026-08-01T10:59:00.000Z',
      },
      receivingAssignmentId: receiving.id,
      now: '2026-08-01T11:00:00.000Z',
    });
    expect(result.closed).toMatchObject({
      status: 'handed-off',
      receivingShiftId: result.opened.id,
    });
    expect(result.opened).toMatchObject({
      priorShiftId: first.id,
      unresolvedQueueReferences: ['queue-1'],
      unresolvedIncidentReferences: ['incident-1'],
    });
  });

  it('expires sessions and requires supervised force-close for unresolved evidence', () => {
    const { service, assignment, session, context } = shiftFixture();
    const shift = service.start({
      session: { ...session, expiresAt: '2026-08-01T10:05:00.000Z' },
      assignmentId: assignment.id,
      deviceId: 'device-1',
      context,
      deviceApproved: true,
      deviceUpdateBlocked: false,
      bundleValid: true,
      now: '2026-08-01T10:00:00.000Z',
      unresolvedQueueReferences: ['queue-1'],
    });
    expect(() =>
      service.assertActiveContext({
        tenantId: 'tenant-1',
        shiftId: shift.id,
        deviceId: 'device-1',
        operatorId: 'operator-1',
        accessPointId: 'access-1',
        direction: 'entry',
        now: '2026-08-01T10:06:00.000Z',
      }),
    ).toThrow('SHIFT_SESSION_EXPIRED');
    expect(
      service.end({
        tenantId: 'tenant-1',
        shiftId: shift.id,
        actorId: 'supervisor-1',
        permissions: ['operator-shifts:force-close'],
        force: true,
        reason: 'Supervisor closed expired shift.',
        scanCount: 2,
        movementCount: 1,
        now: '2026-08-01T10:07:00.000Z',
      }),
    ).toMatchObject({ status: 'force-closed', summary: { pendingQueueCount: 1 } });
  });
});

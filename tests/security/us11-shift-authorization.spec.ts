import { describe, expect, it } from 'vitest';

import { shiftFixture } from '../integration/us11-operator-shift.integration.spec.js';

describe('US11 shift authorization', () => {
  it.each([
    [{ deviceId: 'device-other' }, 'SHIFT_ASSIGNMENT_IDENTITY_MISMATCH'],
    [{ context: { accessPointId: 'access-other' } }, 'SHIFT_ASSIGNMENT_SCOPE_MISMATCH'],
    [{ context: { direction: 'exit' as const } }, 'SHIFT_ASSIGNMENT_SCOPE_MISMATCH'],
  ])('separates identity and exact scope %j', (override, code) => {
    const { service, assignment, session, context } = shiftFixture();
    expect(() =>
      service.start({
        session,
        assignmentId: assignment.id,
        deviceId: override.deviceId ?? 'device-1',
        context: { ...context, ...override.context },
        deviceApproved: true,
        deviceUpdateBlocked: false,
        bundleValid: true,
        now: '2026-08-01T10:00:00.000Z',
      }),
    ).toThrow(code);
  });

  it('blocks expired assignment, same-operator handoff, and unauthorized force-close', () => {
    const { service, assignment, session, context } = shiftFixture();
    expect(() =>
      service.start({
        session,
        assignmentId: assignment.id,
        deviceId: 'device-1',
        context,
        deviceApproved: true,
        deviceUpdateBlocked: false,
        bundleValid: true,
        now: '2026-08-02T10:00:00.000Z',
      }),
    ).toThrow();
    const shift = service.start({
      session,
      assignmentId: assignment.id,
      deviceId: 'device-1',
      context,
      deviceApproved: true,
      deviceUpdateBlocked: false,
      bundleValid: true,
      now: '2026-08-01T10:00:00.000Z',
      unresolvedIncidentReferences: ['incident-1'],
    });
    expect(() =>
      service.handoff({
        tenantId: 'tenant-1',
        shiftId: shift.id,
        receivingSession: session,
        receivingAssignmentId: assignment.id,
        now: '2026-08-01T11:00:00.000Z',
      }),
    ).toThrow('SHIFT_HANDOFF_DISTINCT_OPERATOR_REQUIRED');
    expect(() =>
      service.end({
        tenantId: 'tenant-1',
        shiftId: shift.id,
        actorId: 'operator-1',
        permissions: [],
        force: true,
        reason: 'Attempted unauthorized closure.',
        scanCount: 0,
        movementCount: 0,
        now: '2026-08-01T11:00:00.000Z',
      }),
    ).toThrow('SHIFT_FORCE_CLOSE_AUTHORITY_REQUIRED');
  });
});

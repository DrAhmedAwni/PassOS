import { describe, expect, it } from 'vitest';
import { ExceptionManagementService, InMemoryExceptionRepository } from '@passos/application';

const supervisor = {
  tenantId: 'tenant-1',
  actorId: 'supervisor-1',
  permissions: ['restrictions:manage', 'reviews:decide', 'incidents:create'],
  siteIds: ['site-1'],
  stepUpAt: '2026-08-01T09:59:00.000Z',
};

function fixture() {
  const repository = new InMemoryExceptionRepository();
  const service = new ExceptionManagementService(repository);
  const restriction = service.createRestriction(supervisor, {
    organizationId: 'org-1',
    siteId: 'site-1',
    subjectDigest: 'subject-digest',
    effect: 'review',
    reasonCode: 'SUPERVISOR_REVIEW',
    operatorMessageKey: 'scan.review.required',
    sensitiveDetail: 'Private restriction detail',
    allowOverride: true,
    overrideApprovalRequired: false,
    effectiveAt: '2026-08-01T09:00:00.000Z',
    status: 'active',
  });
  return { repository, service, restriction };
}

describe('US12 governed exceptions', () => {
  it('applies deny precedence and masks sensitive detail', () => {
    const { service } = fixture();
    service.createRestriction(supervisor, {
      organizationId: 'org-1',
      siteId: 'site-1',
      subjectDigest: 'subject-digest',
      effect: 'deny',
      reasonCode: 'ACCESS_RESTRICTED',
      operatorMessageKey: 'scan.access.restricted',
      sensitiveDetail: 'Never expose to operator',
      allowOverride: false,
      overrideApprovalRequired: false,
      effectiveAt: '2026-08-01T09:00:00.000Z',
      status: 'active',
    });
    const result = service.evaluate({
      tenantId: 'tenant-1',
      siteId: 'site-1',
      subjectDigest: 'subject-digest',
      now: '2026-08-01T10:00:00.000Z',
      canViewSensitive: false,
    });
    expect(result).toMatchObject({ outcome: 'DENY', reasonCode: 'ACCESS_RESTRICTED' });
    expect(JSON.stringify(result)).not.toContain('Never expose');
  });

  it('routes review, appends bounded override, warning acknowledgment, and audit', () => {
    const { service, repository, restriction } = fixture();
    const review = service.openReview({
      tenantId: 'tenant-1',
      organizationId: 'org-1',
      siteId: 'site-1',
      decisionId: 'decision-1',
      restrictionIds: [restriction.id],
      supervisorAvailable: true,
      now: '2026-08-01T10:00:00.000Z',
    });
    const result = service.decideReview(supervisor, {
      reviewCaseId: review.id,
      action: 'allow-once',
      reason: 'Verified exception with host.',
      now: '2026-08-01T10:01:00.000Z',
    });
    expect(result).toMatchObject({
      review: { status: 'approved' },
      override: { action: 'allow-once' },
    });
    expect(Date.parse(result.override.expiresAt) - Date.parse(result.override.effectiveAt)).toBe(
      300_000,
    );
    const warning = service.acknowledgeWarning({
      tenantId: 'tenant-1',
      restrictionId: restriction.id,
      decisionId: 'decision-2',
      operatorId: 'operator-1',
      idempotencyKey: 'warning-idempotency-0001',
      now: '2026-08-01T10:02:00.000Z',
    });
    expect(
      service.acknowledgeWarning({
        tenantId: 'tenant-1',
        restrictionId: restriction.id,
        decisionId: 'decision-2',
        operatorId: 'operator-1',
        idempotencyKey: 'warning-idempotency-0001',
        now: '2026-08-01T10:03:00.000Z',
      }),
    ).toEqual(warning);
    expect(repository.auditEvents()).toHaveLength(1);
  });

  it('captures minimum-data incidents and escalates critical severity', () => {
    const { service, repository } = fixture();
    const incident = service.captureIncident(supervisor, {
      organizationId: 'org-1',
      siteId: 'site-1',
      accessPointId: 'access-1',
      deviceId: 'device-1',
      shiftId: 'shift-1',
      operatorId: 'operator-1',
      category: 'safety',
      severity: 'critical',
      summary: 'Barrier malfunction observed.',
      evidence: [
        { id: 'e1', kind: 'device', reference: 'device-1', capturedAt: '2026-08-01T10:00:00Z' },
      ],
      now: '2026-08-01T10:00:00Z',
    });
    expect(incident.status).toBe('escalated');
    expect(repository.incidents('tenant-1')).toHaveLength(1);
  });
});

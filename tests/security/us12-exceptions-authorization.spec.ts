import { describe, expect, it } from 'vitest';
import { ExceptionManagementService, InMemoryExceptionRepository } from '@passos/application';

describe('US12 exception least privilege', () => {
  it('denies absent supervisor, prohibited override, cross-site and stale step-up', () => {
    const service = new ExceptionManagementService(new InMemoryExceptionRepository());
    const authority = {
      tenantId: 'tenant-1',
      actorId: 'supervisor-1',
      permissions: ['restrictions:manage', 'reviews:decide'],
      siteIds: ['site-1'],
      stepUpAt: '2026-08-01T09:00:00.000Z',
    };
    const restriction = service.createRestriction(authority, {
      organizationId: 'org-1',
      siteId: 'site-1',
      subjectDigest: 'digest',
      effect: 'deny',
      reasonCode: 'DENY',
      operatorMessageKey: 'deny',
      sensitiveDetail: 'masked',
      allowOverride: false,
      overrideApprovalRequired: false,
      effectiveAt: '2026-08-01T09:00:00Z',
      status: 'active',
    });
    const unavailable = service.openReview({
      tenantId: 'tenant-1',
      organizationId: 'org-1',
      siteId: 'site-1',
      decisionId: 'd0',
      restrictionIds: [restriction.id],
      supervisorAvailable: false,
      now: '2026-08-01T10:00:00Z',
    });
    expect(unavailable.status).toBe('escalated');
    const review = service.openReview({
      tenantId: 'tenant-1',
      organizationId: 'org-1',
      siteId: 'site-1',
      decisionId: 'd1',
      restrictionIds: [restriction.id],
      supervisorAvailable: true,
      now: '2026-08-01T10:00:00Z',
    });
    expect(() =>
      service.decideReview(authority, {
        reviewCaseId: review.id,
        action: 'allow-once',
        reason: 'Unsafe attempt.',
        now: '2026-08-01T10:01:00Z',
      }),
    ).toThrow('EXCEPTION_STEP_UP_REQUIRED');
    expect(() =>
      service.createRestriction(
        { ...authority, siteIds: ['site-2'] },
        {
          organizationId: 'org-1',
          siteId: 'site-1',
          subjectDigest: 'x',
          effect: 'warning',
          reasonCode: 'X',
          operatorMessageKey: 'x',
          allowOverride: true,
          overrideApprovalRequired: false,
          effectiveAt: '2026-08-01T09:00:00Z',
          status: 'active',
        },
      ),
    ).toThrow('EXCEPTION_SITE_SCOPE_DENIED');
  });

  it('never returns sensitive detail without permission and rejects raw presentations', () => {
    const service = new ExceptionManagementService(new InMemoryExceptionRepository());
    const authority = {
      tenantId: 'tenant-1',
      actorId: 'supervisor',
      permissions: ['incidents:create'],
      siteIds: ['site-1'],
      stepUpAt: new Date().toISOString(),
    };
    expect(() =>
      service.captureIncident(authority, {
        organizationId: 'org-1',
        siteId: 'site-1',
        accessPointId: 'a',
        deviceId: 'd',
        shiftId: 's',
        operatorId: 'o',
        category: 'security',
        severity: 'high',
        summary: 'Suspicious credential presentation.',
        evidence: [
          {
            id: 'e',
            kind: 'operator-note',
            reference: 'raw-presentation',
            capturedAt: new Date().toISOString(),
          },
        ],
        now: new Date().toISOString(),
      }),
    ).toThrow('INCIDENT_SENSITIVE_EVIDENCE_PROHIBITED');
  });
});

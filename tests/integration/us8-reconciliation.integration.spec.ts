import { describe, expect, it } from 'vitest';

import { InMemoryReconciliationRepository, ReconciliationService } from '@passos/application';

const authority = {
  tenantId: 'tenant-1',
  actorId: 'supervisor-1',
  siteIds: ['site-1'],
  permissions: ['reconciliation:correct'],
  stepUpAt: '2026-08-01T09:59:00.000Z',
};

describe('US8 append-only reconciliation', () => {
  it('detects governed discrepancy classes and preserves source evidence', () => {
    const repository = new InMemoryReconciliationRepository();
    const service = new ReconciliationService(repository);
    const cases = service.detect({
      tenantId: 'tenant-1',
      organizationId: 'org-1',
      siteId: 'site-1',
      detectedAt: '2026-08-01T10:00:00.000Z',
      evidence: [
        { id: 'movement-entry', kind: 'movement', direction: 'ENTRY', passId: 'pass-a' },
        { id: 'movement-exit', kind: 'movement', direction: 'EXIT', passId: 'pass-b' },
        { id: 'offline-late', kind: 'offline-sync', late: true, passId: 'pass-c' },
        { id: 'duplicate', kind: 'decision', duplicateAccepted: true, passId: 'pass-d' },
        { id: 'clock', kind: 'device', clockInvalid: true, passId: 'pass-e' },
      ],
    });
    expect(cases.map((item) => item.discrepancyType)).toEqual(
      expect.arrayContaining([
        'missing-exit',
        'exit-without-entry',
        'late-offline-sync',
        'duplicate-acceptance',
        'clock-integrity',
      ]),
    );
    expect(repository.evidence('tenant-1')).toHaveLength(5);
  });

  it('previews impact and appends one idempotent correction without mutating facts', () => {
    const repository = new InMemoryReconciliationRepository();
    const service = new ReconciliationService(repository);
    const [caseRecord] = service.detect({
      tenantId: 'tenant-1',
      organizationId: 'org-1',
      siteId: 'site-1',
      detectedAt: '2026-08-01T10:00:00.000Z',
      evidence: [{ id: 'exit-only', kind: 'movement', direction: 'EXIT', passId: 'pass-1' }],
    });
    const preview = service.preview(authority, caseRecord!.id, 'append-entry');
    const first = service.correct(authority, {
      caseId: caseRecord!.id,
      action: 'append-entry',
      reasonCode: 'VERIFIED_GATE_LOG',
      rationale: 'Supervisor verified signed gate register.',
      previewVersion: preview.previewVersion,
      idempotencyKey: 'correction-idempotency-0001',
      occurredAt: '2026-08-01T09:55:00.000Z',
      now: '2026-08-01T10:01:00.000Z',
    });
    const duplicate = service.correct(authority, {
      caseId: caseRecord!.id,
      action: 'append-entry',
      reasonCode: 'VERIFIED_GATE_LOG',
      rationale: 'Supervisor verified signed gate register.',
      previewVersion: preview.previewVersion,
      idempotencyKey: 'correction-idempotency-0001',
      occurredAt: '2026-08-01T09:55:00.000Z',
      now: '2026-08-01T10:01:01.000Z',
    });
    expect(duplicate).toEqual(first);
    expect(Object.isFrozen(first.correction)).toBe(true);
    expect(repository.evidence('tenant-1')).toEqual([expect.objectContaining({ id: 'exit-only' })]);
    expect(repository.occupancy('tenant-1', 'site-1')).toMatchObject({
      freshnessAt: '2026-08-01T10:01:00.000Z',
      confidence: 'reconciled',
    });
    expect(repository.auditEvents()).toHaveLength(1);
  });
});

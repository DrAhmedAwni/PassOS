import { describe, expect, it } from 'vitest';
import { InMemoryPrivacyRepository, PrivacyLifecycleService } from '@passos/application';

describe('TM-12/TM-19 privacy lifecycle', () => {
  it('masks exports, requires authority and step-up, and scopes by tenant', () => {
    const service = new PrivacyLifecycleService(new InMemoryPrivacyRepository());
    service.save({
      id: 'visitor-a',
      tenantId: 'tenant-a',
      dataClass: 'visitor-contact',
      classification: 'confidential-personal',
      subjectReference: 'person-a',
      fields: { name: 'Visitor One', email: 'visitor@example.test', phone: '201234567890' },
      createdAt: '2026-01-01T00:00:00Z',
      expiresAt: '2026-07-01T00:00:00Z',
    });
    const authority = {
      actorId: 'privacy-a',
      tenantId: 'tenant-a',
      permissions: ['privacy:export', 'privacy:hold'],
      stepUpAt: '2026-08-01T10:00:00Z',
    };
    const result = service.export(authority, ['visitor-a'], '2026-08-01T10:00:00Z');
    expect(result.records[0]?.fields).toEqual({
      name: '***',
      email: '***@example.test',
      phone: '********7890',
    });
    expect(() =>
      service.export({ ...authority, tenantId: 'tenant-b' }, ['visitor-a'], '2026-08-01T10:00:00Z'),
    ).toThrow('PRIVACY_RECORD_NOT_FOUND');
  });

  it('holds narrowly and deletes or anonymizes due records idempotently', () => {
    const repository = new InMemoryPrivacyRepository();
    const service = new PrivacyLifecycleService(repository);
    for (const [id, dataClass] of [
      ['contact', 'visitor-contact'],
      ['movement', 'movement-evidence'],
    ]) {
      service.save({
        id,
        tenantId: 'tenant-a',
        dataClass,
        classification: 'confidential-personal',
        subjectReference: 'person-a',
        fields: { name: 'Visitor One' },
        createdAt: '2026-01-01T00:00:00Z',
        expiresAt: '2026-07-01T00:00:00Z',
      });
    }
    const authority = {
      actorId: 'privacy-a',
      tenantId: 'tenant-a',
      permissions: ['privacy:hold'],
      stepUpAt: '2026-08-01T10:00:00Z',
    };
    const hold = service.createHold(
      authority,
      {
        caseReference: 'CASE-1',
        dataClasses: [],
        recordIds: ['contact'],
        purpose: 'Active dispute',
        reviewAt: '2026-09-01T00:00:00Z',
      },
      '2026-08-01T10:00:00Z',
    );
    expect(service.disposeDue('tenant-a', '2026-08-01T10:00:00Z')).toHaveLength(1);
    expect(repository.records.get('movement')?.anonymizedAt).toBeDefined();
    service.releaseHold(authority, hold.id, '2026-08-01T10:00:00Z');
    expect(service.disposeDue('tenant-a', '2026-08-01T10:00:00Z')[0]?.deletedAt).toBeDefined();
    expect(service.disposeDue('tenant-a', '2026-08-01T10:00:00Z')).toEqual([]);
  });
});

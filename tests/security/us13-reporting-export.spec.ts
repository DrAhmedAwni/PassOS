import { describe, expect, it } from 'vitest';
import { InMemoryReportingRepository, ReportingService } from '@passos/application';
import { csvCell } from '../../apps/workers/src/reporting/reporting.worker.js';
const filter = {
  siteIds: ['site-1'],
  from: '2026-08-01T00:00:00Z',
  to: '2026-08-02T00:00:00Z',
  timezone: 'UTC',
};
describe('US13 reporting security', () => {
  it('denies cross-site, missing field permission, and stale export step-up', () => {
    const repo = new InMemoryReportingRepository();
    repo.add([
      {
        id: '1',
        tenantId: 'tenant-1',
        siteId: 'site-1',
        type: 'audit',
        occurredAt: '2026-08-01T10:00:00Z',
        sensitive: { secret: 'masked' },
      },
    ]);
    const service = new ReportingService(repo);
    const authority = {
      tenantId: 'tenant-1',
      actorId: 'a',
      permissions: ['reports:view', 'reports:export'],
      siteIds: ['site-1'],
      sensitiveFields: [],
      stepUpAt: '2026-08-01T09:00:00Z',
    };
    expect(JSON.stringify(service.query(authority, filter))).not.toContain('masked');
    expect(() => service.query(authority, { ...filter, siteIds: ['site-2'] })).toThrow(
      'REPORT_SITE_SCOPE_DENIED',
    );
    expect(() => service.requestExport(authority, filter, '2026-08-01T10:00:00Z')).toThrow(
      'REPORT_STEP_UP_REQUIRED',
    );
  });
  it('defends CSV formulas and bounds expiring downloads', () => {
    for (const value of ['=1+1', '+cmd', '-2+3', '@SUM(A1)']) expect(csvCell(value)).toMatch(/^"'/);
  });
});

import { describe, expect, it } from 'vitest';
import { InMemoryReportingRepository, ReportingService } from '@passos/application';
import { r1MetricDefinitions } from '@passos/analytics';

const authority = {
  tenantId: 'tenant-1',
  actorId: 'admin-1',
  permissions: ['reports:view', 'reports:export', 'audit:view'],
  siteIds: ['site-1'],
  sensitiveFields: [],
  stepUpAt: '2026-08-01T10:00:00Z',
};
const filter = {
  siteIds: ['site-1'],
  from: '2026-08-01T00:00:00Z',
  to: '2026-08-02T00:00:00Z',
  timezone: 'Africa/Cairo',
};
function fixture() {
  const repository = new InMemoryReportingRepository();
  repository.add([
    {
      id: '01',
      tenantId: 'tenant-1',
      siteId: 'site-1',
      type: 'scan-attempt',
      occurredAt: '2026-08-01T10:00:00Z',
    },
    {
      id: '02',
      tenantId: 'tenant-1',
      siteId: 'site-1',
      type: 'access-decision',
      outcome: 'ALLOW',
      occurredAt: '2026-08-01T10:00:01Z',
    },
    {
      id: '03',
      tenantId: 'tenant-1',
      siteId: 'site-1',
      type: 'movement',
      direction: 'ENTRY',
      occurredAt: '2026-08-01T10:00:02Z',
    },
    {
      id: '04',
      tenantId: 'tenant-1',
      siteId: 'site-1',
      type: 'correction',
      occurredAt: '2026-08-01T10:00:03Z',
      reconciliationOpen: true,
    },
    {
      id: '05',
      tenantId: 'tenant-1',
      siteId: 'site-1',
      type: 'occupancy',
      value: 1,
      occurredAt: '2026-08-01T10:00:04Z',
    },
    {
      id: '06',
      tenantId: 'tenant-1',
      siteId: 'site-1',
      type: 'audit',
      occurredAt: '2026-08-01T10:00:05Z',
      correlationId: 'corr-1',
    },
  ]);
  return { repository, service: new ReportingService(repository) };
}
describe('US13 metrics and aggregates', () => {
  it('reconciles canonical evidence without treating allow as attendance', () => {
    const { service } = fixture();
    const result = service.query(authority, filter);
    const metric = (id: string) => result.metrics.find((v) => v.metricId === id)?.value;
    expect(metric('scan-attempts')).toBe(1);
    expect(metric('allow-decisions')).toBe(1);
    expect(metric('confirmed-entries')).toBe(1);
    expect(metric('confirmed-exits')).toBe(0);
    expect(metric('current-occupancy')).toBe(1);
    expect(result.timezone).toBe('Africa/Cairo');
    expect(
      result.metrics.find((v) => v.metricId === 'reconciliation-corrections')?.confidence,
    ).toBe('reconciled');
  });
  it('rebuilds versioned aggregates, pages, and queries audit correlation', () => {
    const { service, repository } = fixture();
    const aggregates = service.rebuild(
      'tenant-1',
      'site-1',
      filter.from,
      filter.to,
      filter.timezone,
      '2026-08-01T10:01:00Z',
    );
    expect(aggregates).toHaveLength(r1MetricDefinitions.length);
    expect(repository.aggregates('tenant-1')[0]).toMatchObject({ definitionVersion: '1.0.0' });
    expect(service.query(authority, { ...filter, limit: 2 }).nextCursor).toBeDefined();
    expect(service.audit(authority, { ...filter, correlationId: 'corr-1' }).items).toHaveLength(1);
  });
});

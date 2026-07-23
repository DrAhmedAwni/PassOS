import { describe, expect, it } from 'vitest';

import {
  InMemoryTenantRepository,
  createTenantJobEnvelope,
  filterTenantRecords,
  tenantObjectKey,
  tenantRedisKey,
} from '@passos/application';
import { tenantAlphaId, tenantBetaId } from '@passos/testing';
import { resolveTenantContext } from '../../apps/api/src/platform/tenant-context/tenant-context.js';

interface RecordFixture {
  readonly id: string;
  readonly tenantId: string;
  readonly kind: 'entity' | 'audit' | 'export' | 'file' | 'job' | 'report';
}

const records: readonly RecordFixture[] = [
  { id: 'shared', tenantId: tenantAlphaId, kind: 'entity' },
  { id: 'shared', tenantId: tenantBetaId, kind: 'entity' },
  { id: 'audit-a', tenantId: tenantAlphaId, kind: 'audit' },
  { id: 'audit-b', tenantId: tenantBetaId, kind: 'audit' },
  { id: 'export-a', tenantId: tenantAlphaId, kind: 'export' },
  { id: 'export-b', tenantId: tenantBetaId, kind: 'export' },
  { id: 'report-a', tenantId: tenantAlphaId, kind: 'report' },
  { id: 'report-b', tenantId: tenantBetaId, kind: 'report' },
];

describe('foundation tenant isolation', () => {
  it('requires verified tenant scope for repository reads and writes', () => {
    const repository = new InMemoryTenantRepository<RecordFixture>(records);

    expect(repository.findById(tenantAlphaId, 'shared')?.tenantId).toBe(tenantAlphaId);
    expect(repository.list(tenantAlphaId)).toHaveLength(4);
    expect(() =>
      repository.save(tenantAlphaId, {
        id: 'cross-tenant',
        tenantId: tenantBetaId,
        kind: 'entity',
      }),
    ).toThrowError(/TENANT_SCOPE_MISMATCH/u);
  });

  it.each(['audit', 'export', 'report'] as const)(
    'filters %s evidence using verified tenant scope',
    (kind) => {
      const visible = filterTenantRecords(records, tenantAlphaId, (item) => item.kind === kind);

      expect(visible).toHaveLength(1);
      expect(visible[0]?.tenantId).toBe(tenantAlphaId);
    },
  );

  it('namespaces cache, job, and file resources by environment and tenant', () => {
    expect(tenantRedisKey('test', tenantAlphaId, 'authority', 'shared')).toBe(
      `passos:test:${tenantAlphaId}:authority:shared`,
    );
    expect(tenantObjectKey(tenantAlphaId, 'incident', 'file-1')).toBe(
      `${tenantAlphaId}/incident/file-1`,
    );
    expect(createTenantJobEnvelope(tenantAlphaId, 'job-1', { safe: true })).toMatchObject({
      tenantId: tenantAlphaId,
      idempotencyKey: 'job-1',
    });
  });

  it('treats requested API tenant headers as context, never authority', () => {
    const memberships = [
      {
        tenantId: tenantAlphaId,
        organizationIds: ['organization-alpha'],
        active: true,
      },
    ];
    expect(resolveTenantContext({ requestedTenantId: tenantAlphaId, memberships })).toEqual({
      tenantId: tenantAlphaId,
    });
    expect(() =>
      resolveTenantContext({ requestedTenantId: tenantBetaId, memberships }),
    ).toThrowError('TENANT_CONTEXT_FORBIDDEN');
  });
});

import type { Pool, PoolClient } from 'pg';
import { describe, expect, it, vi } from 'vitest';

import { PostgresTenancyService } from './tenancy.service.js';

describe('PostgresTenancyService client provisioning', () => {
  it('creates an isolated tenant and its initial client administrator atomically', async () => {
    const query = vi.fn((sql: string) => {
      if (sql.includes('INSERT INTO tenants')) {
        return {
          rows: [
            {
              id: '10000000-0000-4000-8000-000000000001',
              reference: 'green-valley',
              name: 'Green Valley',
              lifecycle: 'active',
              version: 1,
            },
          ],
          rowCount: 1,
        };
      }
      return { rows: [], rowCount: 1 };
    });
    const release = vi.fn();
    const client = {
      query,
      release,
    } as unknown as PoolClient;
    const pool = {
      connect: vi.fn().mockResolvedValue(client),
    } as unknown as Pool;
    const service = new PostgresTenancyService(pool);

    const result = await service.provisionTenant(
      { actorId: 'platform-owner-account', permissions: ['*'] },
      {
        reference: 'green-valley',
        name: 'Green Valley',
        administratorSubject: 'admin@greenvalley.example',
        compound: { reference: 'green-valley', name: 'Green Valley Compound' },
        site: { reference: 'main-site', name: 'Main Site' },
        gate: { reference: 'main-gate', name: 'Main Gate' },
        timezone: 'Africa/Cairo',
      },
    );

    expect(result).toMatchObject({
      reference: 'green-valley',
      administrator: {
        oidcSubject: 'admin@greenvalley.example',
        roleCode: 'client-admin',
      },
    });
    expect(query.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO accounts'))).toBe(
      true,
    );
    expect(
      query.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO organizations')),
    ).toBe(true);
    expect(query.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO sites'))).toBe(true);
    expect(
      query.mock.calls.some(([sql]) => String(sql).includes('INSERT INTO access_points')),
    ).toBe(true);
    expect(
      query.mock.calls.some(
        ([sql]) =>
          String(sql).includes('INSERT INTO account_role_assignments') &&
          String(sql).includes("'client-admin'"),
      ),
    ).toBe(true);
    expect(query.mock.calls.at(-1)?.[0]).toBe('COMMIT');
    expect(release).toHaveBeenCalledOnce();
  });

  it('rejects an invalid administrator subject before opening a transaction', async () => {
    const connect = vi.fn();
    const pool = { connect } as unknown as Pool;
    const service = new PostgresTenancyService(pool);

    await expect(
      service.provisionTenant(
        { actorId: 'platform-owner-account', permissions: ['*'] },
        {
          reference: 'green-valley',
          name: 'Green Valley',
          administratorSubject: 'not a valid subject',
          compound: { reference: 'green-valley', name: 'Green Valley Compound' },
          site: { reference: 'main-site', name: 'Main Site' },
          gate: { reference: 'main-gate', name: 'Main Gate' },
          timezone: 'Africa/Cairo',
        },
      ),
    ).rejects.toThrow('TENANT_INPUT_INVALID');
    expect(connect).not.toHaveBeenCalled();
  });
});

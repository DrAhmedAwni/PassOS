import type { Pool } from 'pg';
import { describe, expect, it, vi } from 'vitest';

import { PostgresAccessAdministrationService } from './access-administration.service.js';

describe('PostgresAccessAdministrationService platform role isolation', () => {
  it('never allows an account manager to create or redefine roles', async () => {
    const connect = vi.fn();
    const service = new PostgresAccessAdministrationService({ connect } as unknown as Pool);

    await expect(
      service.createRole(
        {
          tenantId: '10000000-0000-4000-8000-000000000001',
          actorId: '20000000-0000-4000-8000-000000000001',
          permissions: ['accounts:manage'],
          stepUpAt: new Date().toISOString(),
        },
        {
          code: 'owner',
          nameEn: 'Attempted owner',
          nameAr: 'محاولة مالك',
          permissions: ['accounts:manage'],
        },
      ),
    ).rejects.toThrow('ACCESS_ADMIN_AUTHORITY_REQUIRED');
    expect(connect).not.toHaveBeenCalled();
  });
});

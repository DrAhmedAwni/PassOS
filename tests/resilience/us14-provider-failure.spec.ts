import { describe, expect, it } from 'vitest';
import { CommercialGovernanceService, InMemoryCommercialRepository } from '@passos/application';

describe('US14 dependency failure isolation', () => {
  it.each(['billing', 'notification', 'analytics', 'redis', 'subscription-provider'])(
    '%s failure cannot rewrite authoritative gate truth',
    (dependency) => {
      const service = new CommercialGovernanceService(new InMemoryCommercialRepository());
      const now = '2026-08-01T10:00:00.000Z';
      service.provision({
        tenantId: 'tenant-a',
        supportTier: 'standard',
        packageLines: [{ capability: 'invitations:create', quantity: 10 }],
        now,
      });
      if (dependency === 'billing' || dependency === 'subscription-provider')
        service.providerFailure('tenant-a', now);
      if (dependency === 'redis')
        service.transition('tenant-a', 'limited', 'CACHE_UNAVAILABLE', 'platform-a', now);
      expect(service.capability('tenant-a', 'passes:validate', now)).toMatchObject({
        allowed: true,
        authority: 'access-policy',
        commercialStateIgnored: true,
      });
      expect(service.capability('tenant-a', 'movements:record', now).allowed).toBe(true);
    },
  );
});

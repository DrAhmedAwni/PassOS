import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const evidence: Record<string, readonly string[]> = {
  'TM-01': [
    'tests/security/tenant-isolation.foundation.spec.ts',
    'tests/security/us14-support-access.spec.ts',
  ],
  'TM-02': ['packages/authorization/src', 'tests/security/us3-approval-authorization.spec.ts'],
  'TM-03': ['tests/security/us14-support-access.spec.ts'],
  'TM-04': ['tests/security/us4-public-pass.spec.ts'],
  'TM-05': ['tests/integration/us5-scan-concurrency.integration.spec.ts'],
  'TM-06': ['tests/security/us6-confirmation-concurrency.spec.ts'],
  'TM-07': ['tests/security/us7-offline-bundle.spec.ts'],
  'TM-08': ['tests/integration/us7-offline-bundle.integration.spec.ts'],
  'TM-09': ['tests/security/us10-device-identity.spec.ts'],
  'TM-10': ['tests/security/us1-configuration-isolation.spec.ts'],
  'TM-11': ['tests/security/audit-redaction.foundation.spec.ts'],
  'TM-12': ['tests/security/threat-model/privacy-lifecycle.spec.ts'],
  'TM-13': ['packages/application/src/files/file.service.ts'],
  'TM-14': ['packages/application/src/outbox/outbox.ts'],
  'TM-15': ['tests/resilience/us14-provider-failure.spec.ts'],
  'TM-16': ['tests/performance/smoke.js'],
  'TM-17': ['apps/api/src/adapters/identity/oidc.adapter.ts'],
  'TM-18': ['.github/workflows/ci.yml', '.github/workflows/release.yml'],
  'TM-19': ['tests/migrations/r1-migrations.spec.ts', 'tools/deployment/precheck.ps1'],
  'TM-20': ['tests/security/us5-scan-failure.spec.ts'],
};

describe('R1 threat-model control inventory', () => {
  it('maps every TM-01 through TM-20 threat to executable or implemented evidence', () => {
    expect(Object.keys(evidence)).toEqual(
      Array.from({ length: 20 }, (_, index) => `TM-${String(index + 1).padStart(2, '0')}`),
    );
    for (const paths of Object.values(evidence))
      for (const path of paths) expect(existsSync(resolve(path)), path).toBe(true);
  });
});

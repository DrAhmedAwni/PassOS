import { createTwoTenantFixtures, type SyntheticTenantFixture } from '../fixtures/tenants.js';

export interface TenantMatrixCase {
  readonly name: string;
  readonly verified: SyntheticTenantFixture;
  readonly resource: SyntheticTenantFixture;
  readonly allowed: boolean;
}

export function createTenantMatrix(): readonly TenantMatrixCase[] {
  const [alpha, beta] = createTwoTenantFixtures();
  return [
    { name: 'same tenant alpha', verified: alpha, resource: alpha, allowed: true },
    { name: 'same tenant beta', verified: beta, resource: beta, allowed: true },
    {
      name: 'alpha cannot access beta',
      verified: alpha,
      resource: beta,
      allowed: false,
    },
    {
      name: 'beta cannot access alpha',
      verified: beta,
      resource: alpha,
      allowed: false,
    },
  ];
}

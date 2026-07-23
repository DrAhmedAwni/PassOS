export const tenantAlphaId = '00000000-0000-4000-8000-000000000001';
export const tenantBetaId = '00000000-0000-4000-8000-000000000002';

export interface SyntheticTenantFixture {
  readonly tenantId: string;
  readonly organizationReference: string;
  readonly siteReference: string;
}

export function createTwoTenantFixtures(): readonly [
  SyntheticTenantFixture,
  SyntheticTenantFixture,
] {
  return [
    {
      tenantId: tenantAlphaId,
      organizationReference: 'shared-human-reference',
      siteReference: 'gate-01',
    },
    {
      tenantId: tenantBetaId,
      organizationReference: 'shared-human-reference',
      siteReference: 'gate-01',
    },
  ];
}

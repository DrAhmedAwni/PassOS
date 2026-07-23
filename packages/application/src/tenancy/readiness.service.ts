export const readinessRequirements = [
  'ORGANIZATION_ACTIVE',
  'TIMEZONE_CONFIGURED',
  'SITE_CONFIGURED',
  'ACCESS_POINT_CONFIGURED',
  'RELATIONSHIP_AUTHORITY_CONFIGURED',
  'ENTITLEMENT_ACTIVE',
  'CONFIGURATION_PUBLISHED',
  'SECURITY_REVIEW_COMPLETE',
  'PRIVACY_REVIEW_COMPLETE',
  'UAT_EVIDENCE_COMPLETE',
] as const;

export interface ReadinessInput {
  readonly tenantId: string;
  readonly organizationId: string;
  readonly satisfied: readonly string[];
}

export function assessOrganizationReadiness(input: ReadinessInput): {
  readonly ready: boolean;
  readonly blockers: readonly string[];
} {
  const satisfied = new Set(input.satisfied);
  const blockers = readinessRequirements
    .filter((requirement) => !satisfied.has(requirement))
    .map((requirement) => `READINESS_${requirement}`);
  return Object.freeze({ ready: blockers.length === 0, blockers: Object.freeze(blockers) });
}

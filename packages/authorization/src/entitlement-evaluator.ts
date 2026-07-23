export interface Entitlement {
  readonly capability: string;
  readonly active: boolean;
  readonly tenantId: string;
  readonly effectiveAt?: string;
  readonly expiresAt?: string;
}

export interface EntitlementEvaluation {
  readonly entitled: boolean;
  readonly reason:
    | 'ENTITLED'
    | 'ENTITLEMENT_MISSING'
    | 'ENTITLEMENT_INACTIVE'
    | 'ENTITLEMENT_NOT_EFFECTIVE'
    | 'ENTITLEMENT_EXPIRED';
}

export function evaluateEntitlement(
  entitlements: readonly Entitlement[],
  tenantId: string,
  capability: string,
  at: Date,
): EntitlementEvaluation {
  const entitlement = entitlements.find(
    (candidate) => candidate.tenantId === tenantId && candidate.capability === capability,
  );
  if (entitlement === undefined) {
    return { entitled: false, reason: 'ENTITLEMENT_MISSING' };
  }
  if (!entitlement.active) {
    return { entitled: false, reason: 'ENTITLEMENT_INACTIVE' };
  }
  if (entitlement.effectiveAt !== undefined && Date.parse(entitlement.effectiveAt) > at.getTime()) {
    return { entitled: false, reason: 'ENTITLEMENT_NOT_EFFECTIVE' };
  }
  if (entitlement.expiresAt !== undefined && Date.parse(entitlement.expiresAt) <= at.getTime()) {
    return { entitled: false, reason: 'ENTITLEMENT_EXPIRED' };
  }
  return { entitled: true, reason: 'ENTITLED' };
}

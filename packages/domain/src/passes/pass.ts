import type { Pass, PassStatus } from './models.js';

const transitions: Readonly<Record<PassStatus, readonly PassStatus[]>> = {
  pending: ['not-yet-valid', 'active', 'cancelled', 'revoked'],
  'not-yet-valid': ['active', 'pending', 'cancelled', 'revoked', 'expired'],
  active: ['pending', 'not-yet-valid', 'suspended', 'expired', 'revoked', 'fully-used'],
  suspended: ['active', 'revoked', 'expired'],
  expired: ['archived'],
  revoked: ['archived'],
  'fully-used': ['archived'],
  cancelled: ['archived'],
  archived: [],
};

export function assertPassTransition(before: PassStatus, after: PassStatus): void {
  if (before === after || !transitions[before].includes(after)) {
    throw new Error('PASS_LIFECYCLE_TRANSITION_INVALID');
  }
}

export function requiresReapproval(
  pass: Pass,
  change: {
    readonly validFrom: string;
    readonly validUntil: string;
    readonly siteId: string;
    readonly accessPointId?: string;
    readonly riskTier: 'low' | 'high';
  },
): boolean {
  return (
    change.riskTier === 'high' ||
    change.siteId !== pass.siteId ||
    change.accessPointId !== pass.accessPointId ||
    Date.parse(change.validFrom) < Date.parse(pass.validFrom) ||
    Date.parse(change.validUntil) > Date.parse(pass.validUntil)
  );
}

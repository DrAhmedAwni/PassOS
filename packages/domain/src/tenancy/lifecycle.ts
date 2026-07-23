export type TenantLifecycleState =
  'provisioning' | 'active' | 'limited' | 'suspended' | 'offboarding' | 'ended';

export interface TenantLifecycle {
  tenantId: string;
  state: TenantLifecycleState;
  reasonCode?: string;
  effectiveAt: string;
  changedBy: string;
}

export interface CommercialLimitation {
  tenantId: string;
  blockedCapabilities: readonly string[];
  reasonCode: string;
  effectiveAt: string;
  reviewAt?: string;
}

export const accessTruthCapabilities = Object.freeze([
  'passes:validate',
  'scans:decide',
  'movements:record',
  'occupancy:reconcile',
]);

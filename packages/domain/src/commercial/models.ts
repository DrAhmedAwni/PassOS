export type SubscriptionStatus = 'active' | 'grace' | 'limited' | 'suspended' | 'ended';
export type EntitlementSource = 'package' | 'override';
export type UsageEventKind = 'consumption' | 'correction';
export type SupportTier = 'standard' | 'priority' | 'enterprise';

export interface CustomerAccount {
  id: string;
  tenantId: string;
  externalReference?: string;
  supportTier: SupportTier;
  createdAt: string;
}

export interface Subscription {
  id: string;
  tenantId: string;
  customerAccountId: string;
  status: SubscriptionStatus;
  providerReference?: string;
  effectiveFrom: string;
  effectiveTo?: string;
  graceUntil?: string;
  lastProviderSyncAt?: string;
}

export interface SubscriptionLine {
  id: string;
  subscriptionId: string;
  capability: string;
  quantity: number;
  effectiveFrom: string;
  effectiveTo?: string;
}

export interface Entitlement {
  id: string;
  tenantId: string;
  capability: string;
  quantity: number;
  source: EntitlementSource;
  effectiveFrom: string;
  effectiveTo?: string;
}

export interface UsageEvent {
  id: string;
  tenantId: string;
  capability: string;
  quantity: number;
  kind: UsageEventKind;
  idempotencyKey: string;
  correctsEventId?: string;
  occurredAt: string;
  recordedAt: string;
}

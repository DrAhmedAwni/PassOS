import { randomUUID } from 'node:crypto';
import type {
  CustomerAccount,
  Entitlement,
  Subscription,
  SubscriptionLine,
  TenantLifecycle,
  TenantLifecycleState,
  UsageEvent,
} from '@passos/domain';
import { accessTruthCapabilities } from '@passos/domain';

export interface ProvisionTenantInput {
  tenantId: string;
  supportTier: CustomerAccount['supportTier'];
  packageLines: readonly { capability: string; quantity: number }[];
  now: string;
  providerReference?: string;
}

export class InMemoryCommercialRepository {
  readonly accounts = new Map<string, CustomerAccount>();
  readonly subscriptions = new Map<string, Subscription>();
  readonly lines = new Map<string, SubscriptionLine>();
  readonly entitlements = new Map<string, Entitlement>();
  readonly usage = new Map<string, UsageEvent>();
  readonly usageKeys = new Map<string, string>();
  readonly lifecycles = new Map<string, TenantLifecycle>();
}

export class CommercialGovernanceService {
  constructor(private readonly repository: InMemoryCommercialRepository) {}

  provision(input: ProvisionTenantInput) {
    if (this.repository.accounts.has(input.tenantId)) throw new Error('CUSTOMER_ACCOUNT_EXISTS');
    if (input.packageLines.length === 0) throw new Error('PACKAGE_REQUIRED');
    const account: CustomerAccount = Object.freeze({
      id: randomUUID(),
      tenantId: input.tenantId,
      supportTier: input.supportTier,
      createdAt: input.now,
      ...(input.providerReference ? { externalReference: input.providerReference } : {}),
    });
    const subscription: Subscription = Object.freeze({
      id: randomUUID(),
      tenantId: input.tenantId,
      customerAccountId: account.id,
      status: 'active',
      effectiveFrom: input.now,
      lastProviderSyncAt: input.now,
      ...(input.providerReference ? { providerReference: input.providerReference } : {}),
    });
    this.repository.accounts.set(input.tenantId, account);
    this.repository.subscriptions.set(input.tenantId, subscription);
    for (const item of input.packageLines) {
      if (item.quantity < 0) throw new Error('PACKAGE_QUANTITY_INVALID');
      const line: SubscriptionLine = Object.freeze({
        id: randomUUID(),
        subscriptionId: subscription.id,
        capability: item.capability,
        quantity: item.quantity,
        effectiveFrom: input.now,
      });
      this.repository.lines.set(line.id, line);
    }
    this.transition(input.tenantId, 'active', 'provisioned', 'platform', input.now);
    return Object.freeze({
      account,
      subscription,
      entitlements: this.resolve(input.tenantId, input.now),
    });
  }

  resolve(tenantId: string, at: string): readonly Entitlement[] {
    const subscription = this.requireSubscription(tenantId);
    const active =
      subscription.effectiveFrom <= at &&
      (!subscription.effectiveTo || subscription.effectiveTo > at);
    if (!active || subscription.status === 'ended') return [];
    const packageEntitlements = [...this.repository.lines.values()]
      .filter((line) => line.subscriptionId === subscription.id)
      .filter((line) => line.effectiveFrom <= at && (!line.effectiveTo || line.effectiveTo > at))
      .map<Entitlement>((line) =>
        Object.freeze({
          id: `line:${line.id}`,
          tenantId,
          capability: line.capability,
          quantity: line.quantity,
          source: 'package',
          effectiveFrom: line.effectiveFrom,
          ...(line.effectiveTo ? { effectiveTo: line.effectiveTo } : {}),
        }),
      );
    const overrides = [...this.repository.entitlements.values()].filter(
      (e) =>
        e.tenantId === tenantId && e.effectiveFrom <= at && (!e.effectiveTo || e.effectiveTo > at),
    );
    const byCapability = new Map(packageEntitlements.map((e) => [e.capability, e]));
    for (const entitlement of overrides) byCapability.set(entitlement.capability, entitlement);
    return Object.freeze([...byCapability.values()]);
  }

  meter(
    tenantId: string,
    capability: string,
    quantity: number,
    idempotencyKey: string,
    now: string,
    correctsEventId?: string,
  ): UsageEvent {
    const key = `${tenantId}:${idempotencyKey}`;
    const priorId = this.repository.usageKeys.get(key);
    if (priorId) return this.repository.usage.get(priorId)!;
    if (!Number.isFinite(quantity) || quantity === 0) throw new Error('USAGE_QUANTITY_INVALID');
    if (correctsEventId && !this.repository.usage.has(correctsEventId))
      throw new Error('USAGE_EVENT_NOT_FOUND');
    const event: UsageEvent = Object.freeze({
      id: randomUUID(),
      tenantId,
      capability,
      quantity,
      kind: correctsEventId ? 'correction' : 'consumption',
      idempotencyKey,
      ...(correctsEventId ? { correctsEventId } : {}),
      occurredAt: now,
      recordedAt: now,
    });
    this.repository.usage.set(event.id, event);
    this.repository.usageKeys.set(key, event.id);
    return event;
  }

  used(tenantId: string, capability: string) {
    return [...this.repository.usage.values()]
      .filter((event) => event.tenantId === tenantId && event.capability === capability)
      .reduce((sum, event) => sum + event.quantity, 0);
  }

  capability(tenantId: string, capability: string, at: string) {
    const subscription = this.requireSubscription(tenantId);
    if (accessTruthCapabilities.includes(capability)) {
      return Object.freeze({
        allowed: true,
        authority: 'access-policy' as const,
        commercialStateIgnored: true,
      });
    }
    const entitlement = this.resolve(tenantId, at).find((item) => item.capability === capability);
    const lifecycle = this.repository.lifecycles.get(tenantId);
    const commerciallyBlocked =
      lifecycle?.state === 'limited' ||
      lifecycle?.state === 'suspended' ||
      lifecycle?.state === 'offboarding';
    const allowed = Boolean(
      entitlement && this.used(tenantId, capability) < entitlement.quantity && !commerciallyBlocked,
    );
    return Object.freeze({
      allowed,
      authority: 'commercial' as const,
      reason: !entitlement
        ? 'NOT_ENTITLED'
        : commerciallyBlocked
          ? 'TENANT_LIMITED'
          : allowed
            ? 'ENTITLED'
            : 'CAPACITY_EXCEEDED',
      subscriptionStatus: subscription.status,
    });
  }

  providerFailure(tenantId: string, failedAt: string, graceHours = 72) {
    const current = this.requireSubscription(tenantId);
    const graceUntil = new Date(Date.parse(failedAt) + graceHours * 3_600_000).toISOString();
    const updated: Subscription = Object.freeze({ ...current, status: 'grace', graceUntil });
    this.repository.subscriptions.set(tenantId, updated);
    return updated;
  }

  transition(
    tenantId: string,
    state: TenantLifecycleState,
    reasonCode: string,
    changedBy: string,
    now: string,
  ) {
    if (accessTruthCapabilities.includes(reasonCode))
      throw new Error('COMMERCIAL_ACCESS_TRUTH_MUTATION_DENIED');
    const value: TenantLifecycle = Object.freeze({
      tenantId,
      state,
      reasonCode,
      changedBy,
      effectiveAt: now,
    });
    this.repository.lifecycles.set(tenantId, value);
    return value;
  }

  private requireSubscription(tenantId: string) {
    const value = this.repository.subscriptions.get(tenantId);
    if (!value) throw new Error('SUBSCRIPTION_NOT_FOUND');
    return value;
  }
}

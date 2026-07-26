import { Inject, Injectable } from '@nestjs/common';
import { accessTruthCapabilities } from '@passos/domain';
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

interface EntitlementRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  capability: string;
  quantity: number;
  source: 'package' | 'override';
  effective_from: Date;
  effective_to: Date | null;
}

interface UsageRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  capability: string;
  quantity: number;
  kind: 'consumption' | 'correction';
  idempotency_key: string;
  corrects_event_id: string | null;
  occurred_at: Date;
  recorded_at: Date;
}

interface CommercialSummaryRow extends QueryResultRow {
  tenant_id: string;
  tenant_reference: string;
  tenant_name: string;
  tenant_state: string;
  account_id: string | null;
  external_reference: string | null;
  support_tier: string | null;
  subscription_id: string | null;
  subscription_status: string | null;
  provider_reference: string | null;
  effective_from: Date | null;
  grace_until: Date | null;
  last_provider_sync_at: Date | null;
  organization_count: string;
  ready_organization_count: string;
}

export interface CommercialAuthority {
  actorId: string;
  permissions: readonly string[];
}

@Injectable()
export class PostgresCommercialService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async provision(
    authority: CommercialAuthority,
    tenantId: string,
    input: {
      supportTier: 'standard' | 'priority' | 'enterprise';
      packageLines: readonly { capability: string; quantity: number }[];
      providerReference?: string;
    },
  ) {
    requirePermission(authority, 'commercial:manage');
    const lines = normalizeLines(input.packageLines);
    if (!['standard', 'priority', 'enterprise'].includes(input.supportTier)) {
      throw new Error('SUPPORT_TIER_INVALID');
    }
    return this.transaction(async (client) => {
      const tenant = await client.query(`SELECT 1 FROM tenants WHERE id=$1 FOR UPDATE`, [tenantId]);
      if (tenant.rowCount !== 1) throw new Error('TENANT_NOT_FOUND');
      const existingAccount = await client.query<{ id: string }>(
        `SELECT id FROM customer_accounts WHERE tenant_id=$1 FOR UPDATE`,
        [tenantId],
      );
      const accountId = existingAccount.rows[0]?.id ?? randomUUID();
      const subscriptionId = randomUUID();
      const now = new Date();
      await client.query(
        `INSERT INTO customer_accounts
          (id,tenant_id,external_reference,support_tier,created_at)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (tenant_id) DO UPDATE
         SET external_reference=excluded.external_reference,
             support_tier=excluded.support_tier`,
        [accountId, tenantId, input.providerReference ?? null, input.supportTier, now],
      );
      await client.query(
        `UPDATE subscriptions SET effective_to=$2 WHERE tenant_id=$1 AND effective_to IS NULL`,
        [tenantId, now],
      );
      await client.query(
        `UPDATE subscription_lines SET effective_to=$2
         WHERE subscription_id IN (
           SELECT id FROM subscriptions WHERE tenant_id=$1 AND effective_to=$2
         ) AND effective_to IS NULL`,
        [tenantId, now],
      );
      await client.query(
        `UPDATE entitlements SET effective_to=$2
         WHERE tenant_id=$1 AND effective_to IS NULL AND source='package'`,
        [tenantId, now],
      );
      await client.query(
        `INSERT INTO subscriptions
          (id,tenant_id,customer_account_id,status,provider_reference,effective_from,
           last_provider_sync_at)
         VALUES ($1,$2,$3,'active',$4,$5,$5)`,
        [subscriptionId, tenantId, accountId, input.providerReference ?? null, now],
      );
      const entitlements = [];
      for (const line of lines) {
        const lineId = randomUUID();
        const entitlementId = randomUUID();
        await client.query(
          `INSERT INTO subscription_lines
            (id,subscription_id,capability,quantity,effective_from)
           VALUES ($1,$2,$3,$4,$5)`,
          [lineId, subscriptionId, line.capability, line.quantity, now],
        );
        const result = await client.query<EntitlementRow>(
          `INSERT INTO entitlements
            (id,tenant_id,capability,quantity,source,effective_from)
           VALUES ($1,$2,$3,$4,'package',$5)
           RETURNING *`,
          [entitlementId, tenantId, line.capability, line.quantity, now],
        );
        const row = result.rows[0];
        if (row !== undefined) entitlements.push(entitlementFrom(row));
      }
      await client.query(
        `INSERT INTO tenant_lifecycle
          (tenant_id,state,reason_code,effective_at,changed_by)
         VALUES ($1,'active','provisioned',$2,$3)
         ON CONFLICT (tenant_id) DO UPDATE
         SET state=excluded.state,reason_code=excluded.reason_code,
             effective_at=excluded.effective_at,changed_by=excluded.changed_by`,
        [tenantId, now, authority.actorId],
      );
      await commercialEvidence(client, tenantId, authority.actorId, 'commercial.provisioned', {
        accountId,
        subscriptionId,
        capabilities: lines.map((line) => line.capability),
      });
      return {
        account: {
          id: accountId,
          tenantId,
          supportTier: input.supportTier,
          createdAt: now.toISOString(),
          ...(input.providerReference === undefined
            ? {}
            : { externalReference: input.providerReference }),
        },
        subscription: {
          id: subscriptionId,
          tenantId,
          customerAccountId: accountId,
          status: 'active',
          effectiveFrom: now.toISOString(),
          lastProviderSyncAt: now.toISOString(),
          ...(input.providerReference === undefined
            ? {}
            : { providerReference: input.providerReference }),
        },
        entitlements,
      };
    });
  }

  async summary(authority: CommercialAuthority, tenantId: string) {
    requirePermission(authority, 'commercial:view');
    const result = await this.pool.query<CommercialSummaryRow>(
      `SELECT
         tenant.id tenant_id,tenant.reference tenant_reference,tenant.name tenant_name,
         COALESCE(lifecycle.state,tenant.lifecycle) tenant_state,
         account.id account_id,account.external_reference,account.support_tier,
         subscription.id subscription_id,subscription.status subscription_status,
         subscription.provider_reference,subscription.effective_from,
         subscription.grace_until,subscription.last_provider_sync_at,
         count(DISTINCT organization.id)::text organization_count,
         count(DISTINCT organization.id) FILTER (WHERE organization.readiness='ready')::text
           ready_organization_count
       FROM tenants tenant
       LEFT JOIN tenant_lifecycle lifecycle ON lifecycle.tenant_id=tenant.id
       LEFT JOIN customer_accounts account ON account.tenant_id=tenant.id
       LEFT JOIN subscriptions subscription
         ON subscription.tenant_id=tenant.id AND subscription.effective_to IS NULL
       LEFT JOIN organizations organization ON organization.tenant_id=tenant.id
       WHERE tenant.id=$1
       GROUP BY tenant.id,lifecycle.state,account.id,subscription.id`,
      [tenantId],
    );
    const row = result.rows[0];
    if (row === undefined) throw new Error('TENANT_NOT_FOUND');
    const entitlements = await this.pool.query<EntitlementRow & { used: string }>(
      `SELECT entitlement.*,
         COALESCE(sum(usage.quantity),0)::text used
       FROM entitlements entitlement
       LEFT JOIN usage_events usage
         ON usage.tenant_id=entitlement.tenant_id
        AND usage.capability=entitlement.capability
        AND usage.occurred_at>=entitlement.effective_from
        AND (entitlement.effective_to IS NULL OR usage.occurred_at<entitlement.effective_to)
       WHERE entitlement.tenant_id=$1
         AND entitlement.effective_from<=now()
         AND (entitlement.effective_to IS NULL OR entitlement.effective_to>now())
       GROUP BY entitlement.id
       ORDER BY entitlement.capability`,
      [tenantId],
    );
    const lastSync = row.last_provider_sync_at?.getTime();
    const providerHealth =
      row.subscription_id === null
        ? 'unconfigured'
        : row.subscription_status === 'grace'
          ? 'grace'
          : lastSync === undefined
            ? 'unknown'
            : Date.now() - lastSync <= 24 * 60 * 60_000
              ? 'healthy'
              : 'degraded';
    const organizations = Number(row.organization_count);
    const readyOrganizations = Number(row.ready_organization_count);
    const blockers = [
      ...(row.subscription_id === null ? ['SUBSCRIPTION_REQUIRED'] : []),
      ...(entitlements.rows.some((item) => item.quantity > 0)
        ? []
        : ['ACTIVE_ENTITLEMENT_REQUIRED']),
      ...(organizations === 0 ? ['CLIENT_CONFIGURATION_REQUIRED'] : []),
      ...(organizations > readyOrganizations ? ['ORGANIZATION_READINESS_INCOMPLETE'] : []),
      ...(['suspended', 'offboarding', 'ended'].includes(row.tenant_state)
        ? ['LIFECYCLE_NOT_ACTIVE']
        : []),
    ];
    return {
      tenant: {
        id: row.tenant_id,
        reference: row.tenant_reference,
        name: row.tenant_name,
        lifecycle: row.tenant_state,
      },
      account:
        row.account_id === null
          ? null
          : {
              id: row.account_id,
              externalReference: row.external_reference,
              supportTier: row.support_tier,
            },
      subscription:
        row.subscription_id === null
          ? null
          : {
              id: row.subscription_id,
              status: row.subscription_status,
              providerReference: row.provider_reference,
              effectiveFrom: row.effective_from?.toISOString(),
              graceUntil: row.grace_until?.toISOString(),
              lastProviderSyncAt: row.last_provider_sync_at?.toISOString(),
              providerHealth,
            },
      entitlements: entitlements.rows.map((item) => {
        const used = Math.max(0, Number(item.used));
        return {
          ...entitlementFrom(item),
          used,
          remaining: Math.max(0, item.quantity - used),
          capacityExceeded: used > item.quantity,
        };
      }),
      readiness: {
        eligible: blockers.length === 0,
        blockers,
        organizations,
        readyOrganizations,
      },
    };
  }

  async impactPreview(
    authority: CommercialAuthority,
    tenantId: string,
    state: 'provisioning' | 'active' | 'limited' | 'suspended' | 'offboarding' | 'ended',
  ) {
    requirePermission(authority, 'commercial:manage');
    const current = await this.summary(authority, tenantId);
    const impact = {
      provisioning: 'Setup may continue; production operations are not yet eligible.',
      active: 'New and existing operations are enabled subject to normal authorization.',
      limited: 'Existing access truth remains valid; capacity-limited new operations are blocked.',
      suspended: 'New tenant operations are stopped; audit and recovery access remain available.',
      offboarding: 'New operations stop while evidence export and controlled retention continue.',
      ended:
        'The subscription ends; operational access stops and retained evidence remains governed.',
    }[state];
    return {
      tenantId,
      currentState: current.tenant.lifecycle,
      proposedState: state,
      impact,
      accessTruthPreserved: true,
      requiresReason: true,
      affectedCapabilities: current.entitlements.map((item) => item.capability),
    };
  }

  async recordProviderState(
    authority: CommercialAuthority,
    tenantId: string,
    input: {
      status: 'active' | 'grace' | 'limited' | 'suspended' | 'ended';
      providerReference?: string;
      graceUntil?: string;
    },
  ) {
    requirePermission(authority, 'commercial:manage');
    const graceUntil = input.graceUntil === undefined ? null : validTimestamp(input.graceUntil);
    await this.transaction(async (client) => {
      const result = await client.query(
        `UPDATE subscriptions
         SET status=$2,provider_reference=COALESCE($3,provider_reference),
             grace_until=$4,last_provider_sync_at=now()
         WHERE tenant_id=$1 AND effective_to IS NULL
         RETURNING id`,
        [tenantId, input.status, input.providerReference ?? null, graceUntil],
      );
      if (result.rowCount !== 1) throw new Error('SUBSCRIPTION_NOT_FOUND');
      await commercialEvidence(client, tenantId, authority.actorId, 'commercial.provider-synced', {
        status: input.status,
        graceUntil: graceUntil?.toISOString() ?? null,
      });
      return { tenantId, status: input.status };
    });
    return this.summary(authority, tenantId);
  }

  async platformAudit(authority: CommercialAuthority, tenantId?: string) {
    requirePermission(authority, 'commercial:view');
    const result = await this.pool.query<{
      sequence_id: string;
      tenant_id: string;
      actor_id: string;
      action: string;
      target: string;
      outcome: string;
      occurred_at: Date;
      correlation_id: string;
    }>(
      `SELECT sequence_id::text,tenant_id,actor_id,action,target,outcome,
              occurred_at,correlation_id
       FROM audit_events
       WHERE effective_authority IN ('platform-commercial','platform-support')
         AND ($1::uuid IS NULL OR tenant_id=$1)
       ORDER BY sequence_id DESC LIMIT 100`,
      [tenantId ?? null],
    );
    return result.rows.map((row) => ({
      id: row.sequence_id,
      tenantId: row.tenant_id,
      actorId: row.actor_id,
      action: row.action,
      target: row.target,
      outcome: row.outcome,
      occurredAt: row.occurred_at.toISOString(),
      correlationId: row.correlation_id,
    }));
  }

  async resolve(authority: CommercialAuthority, tenantId: string, at: string) {
    requirePermission(authority, 'commercial:view');
    const timestamp = validTimestamp(at);
    const subscription = await this.pool.query<{ status: string }>(
      `SELECT status FROM subscriptions
       WHERE tenant_id=$1 AND effective_from<=$2
         AND (effective_to IS NULL OR effective_to>$2)
       ORDER BY effective_from DESC LIMIT 1`,
      [tenantId, timestamp],
    );
    if (subscription.rows[0] === undefined) throw new Error('SUBSCRIPTION_NOT_FOUND');
    if (subscription.rows[0].status === 'ended') return [];
    const result = await this.pool.query<EntitlementRow>(
      `SELECT DISTINCT ON (capability) *
       FROM entitlements
       WHERE tenant_id=$1 AND effective_from<=$2
         AND (effective_to IS NULL OR effective_to>$2)
       ORDER BY capability,(source='override') DESC,effective_from DESC,id DESC`,
      [tenantId, timestamp],
    );
    return result.rows.map(entitlementFrom);
  }

  async meter(
    authority: CommercialAuthority,
    tenantId: string,
    input: {
      capability: string;
      quantity: number;
      idempotencyKey: string;
      correctsEventId?: string;
    },
  ) {
    requirePermission(authority, 'commercial:meter');
    const capability = validCapability(input.capability);
    if (!Number.isSafeInteger(input.quantity) || input.quantity === 0) {
      throw new Error('USAGE_QUANTITY_INVALID');
    }
    if (input.idempotencyKey.trim().length < 8) throw new Error('IDEMPOTENCY_KEY_REQUIRED');
    return this.transaction(async (client) => {
      const prior = await client.query<UsageRow>(
        `SELECT * FROM usage_events WHERE tenant_id=$1 AND idempotency_key=$2`,
        [tenantId, input.idempotencyKey],
      );
      if (prior.rows[0] !== undefined) return usageFrom(prior.rows[0]);
      if (input.correctsEventId !== undefined) {
        const corrected = await client.query(
          `SELECT 1 FROM usage_events WHERE tenant_id=$1 AND id=$2`,
          [tenantId, input.correctsEventId],
        );
        if (corrected.rowCount !== 1) throw new Error('USAGE_EVENT_NOT_FOUND');
      }
      const id = randomUUID();
      const result = await client.query<UsageRow>(
        `INSERT INTO usage_events
          (id,tenant_id,capability,quantity,kind,idempotency_key,corrects_event_id,
           occurred_at,recorded_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,now(),now())
         RETURNING *`,
        [
          id,
          tenantId,
          capability,
          input.quantity,
          input.correctsEventId === undefined ? 'consumption' : 'correction',
          input.idempotencyKey,
          input.correctsEventId ?? null,
        ],
      );
      await commercialEvidence(client, tenantId, authority.actorId, 'commercial.usage-recorded', {
        usageEventId: id,
        capability,
        quantity: input.quantity,
      });
      const row = result.rows[0];
      if (row === undefined) throw new Error('USAGE_RECORD_FAILED');
      return usageFrom(row);
    });
  }

  async transition(
    authority: CommercialAuthority,
    tenantId: string,
    input: {
      state: 'provisioning' | 'active' | 'limited' | 'suspended' | 'offboarding' | 'ended';
      reasonCode: string;
    },
  ) {
    requirePermission(authority, 'commercial:manage');
    const reasonCode = input.reasonCode.trim();
    if (!reasonCode || accessTruthCapabilities.includes(reasonCode)) {
      throw new Error('COMMERCIAL_ACCESS_TRUTH_MUTATION_DENIED');
    }
    return this.transaction(async (client) => {
      const updated = await client.query(
        `UPDATE tenants
         SET lifecycle=$2,version=version+1,updated_at=now()
         WHERE id=$1`,
        [tenantId, tenantLifecycle(input.state)],
      );
      if (updated.rowCount !== 1) throw new Error('TENANT_NOT_FOUND');
      const now = new Date();
      await client.query(
        `INSERT INTO tenant_lifecycle
          (tenant_id,state,reason_code,effective_at,changed_by)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (tenant_id) DO UPDATE
         SET state=excluded.state,reason_code=excluded.reason_code,
             effective_at=excluded.effective_at,changed_by=excluded.changed_by`,
        [tenantId, input.state, reasonCode, now, authority.actorId],
      );
      await commercialEvidence(
        client,
        tenantId,
        authority.actorId,
        'commercial.lifecycle-changed',
        { state: input.state, reasonCode },
      );
      await client.query(
        `UPDATE subscriptions
         SET status=$2,
             effective_to=CASE WHEN $2='ended' THEN $3 ELSE effective_to END
         WHERE tenant_id=$1 AND effective_to IS NULL`,
        [tenantId, subscriptionState(input.state), now],
      );
      return {
        tenantId,
        state: input.state,
        reasonCode,
        changedBy: authority.actorId,
        effectiveAt: now.toISOString(),
      };
    });
  }

  private async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

function subscriptionState(
  state: 'provisioning' | 'active' | 'limited' | 'suspended' | 'offboarding' | 'ended',
): 'active' | 'limited' | 'suspended' | 'ended' {
  if (state === 'limited') return 'limited';
  if (state === 'suspended' || state === 'offboarding') return 'suspended';
  if (state === 'ended') return 'ended';
  return 'active';
}

function normalizeLines(lines: readonly { capability: string; quantity: number }[]) {
  if (lines.length === 0 || lines.length > 100) throw new Error('PACKAGE_REQUIRED');
  const unique = new Map<string, number>();
  for (const line of lines) {
    const capability = validCapability(line.capability);
    if (!Number.isSafeInteger(line.quantity) || line.quantity < 0) {
      throw new Error('PACKAGE_QUANTITY_INVALID');
    }
    if (unique.has(capability)) throw new Error('PACKAGE_CAPABILITY_DUPLICATE');
    unique.set(capability, line.quantity);
  }
  return [...unique].map(([capability, quantity]) => ({ capability, quantity }));
}

function validCapability(value: string): string {
  const normalized = value.trim();
  if (!/^[a-z][a-z0-9:._-]{1,63}$/u.test(normalized)) {
    throw new Error('CAPABILITY_INVALID');
  }
  return normalized;
}

function validTimestamp(value: string): Date {
  const timestamp = new Date(value);
  if (!Number.isFinite(timestamp.getTime())) throw new Error('EFFECTIVE_TIME_INVALID');
  return timestamp;
}

function requirePermission(authority: CommercialAuthority, expected: string): void {
  if (!authority.permissions.includes('*') && !authority.permissions.includes(expected)) {
    throw new Error('PLATFORM_COMMERCIAL_PERMISSION_REQUIRED');
  }
}

function tenantLifecycle(
  state: 'provisioning' | 'active' | 'limited' | 'suspended' | 'offboarding' | 'ended',
): 'active' | 'limited' | 'suspended' {
  if (state === 'limited') return 'limited';
  if (state === 'suspended' || state === 'offboarding' || state === 'ended') return 'suspended';
  return 'active';
}

function entitlementFrom(row: EntitlementRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    capability: row.capability,
    quantity: row.quantity,
    source: row.source,
    effectiveFrom: row.effective_from.toISOString(),
    ...(row.effective_to === null ? {} : { effectiveTo: row.effective_to.toISOString() }),
  };
}

function usageFrom(row: UsageRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    capability: row.capability,
    quantity: row.quantity,
    kind: row.kind,
    idempotencyKey: row.idempotency_key,
    ...(row.corrects_event_id === null ? {} : { correctsEventId: row.corrects_event_id }),
    occurredAt: row.occurred_at.toISOString(),
    recordedAt: row.recorded_at.toISOString(),
  };
}

async function commercialEvidence(
  client: PoolClient,
  tenantId: string,
  actorId: string,
  action: string,
  payload: Record<string, unknown>,
): Promise<void> {
  const correlationId = randomUUID();
  const now = new Date().toISOString();
  await client.query(
    `WITH audit AS (
       INSERT INTO audit_events
        (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
         correlation_id,outcome,occurred_at,recorded_at,after_snapshot)
       VALUES ($1::uuid,$2,'platform-commercial',$1::uuid::text,'api',$3,
               $1::uuid::text,$3,$4,
               'success',$5,$5,$6::jsonb)
     )
     INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($7,$1::uuid,$3,1,$4,$8,$5,$6::jsonb)`,
    [
      tenantId,
      actorId,
      action,
      correlationId,
      now,
      JSON.stringify(payload),
      randomUUID(),
      `${action}:${correlationId}`,
    ],
  );
}

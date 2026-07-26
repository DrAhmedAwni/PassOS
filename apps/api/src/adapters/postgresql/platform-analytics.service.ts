import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { platformPortfolioMetricDefinitions } from '@passos/analytics';
import type { Pool, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

export interface PlatformAnalyticsAuthority {
  readonly actorId: string;
  readonly permissions: readonly string[];
}

interface ClientMetricRow extends QueryResultRow {
  tenant_id: string;
  tenant_reference: string;
  tenant_name: string;
  lifecycle: string;
  support_tier: string | null;
  subscription_status: string | null;
  organizations: string;
  accounts: string;
  identities: string;
  invitations: string;
  qr_passes: string;
  active_passes: string;
  scan_attempts: string;
  allow_scans: string;
  deny_scans: string;
  review_scans: string;
  entries: string;
  exits: string;
  offline_movements: string;
  active_devices: string;
  last_activity_at: Date | null;
}

interface TrendRow extends QueryResultRow {
  bucket: Date;
  qr_passes: string;
  scan_attempts: string;
  allow_scans: string;
  deny_scans: string;
  entries: string;
  exits: string;
}

@Injectable()
export class PostgresPlatformAnalyticsService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async overview(
    authority: PlatformAnalyticsAuthority,
    input: { from: string; to: string; tenantId?: string },
  ) {
    requireOwner(authority);
    const { from, to } = analyticsRange(input.from, input.to);
    const tenantId = optionalUuid(input.tenantId);
    const [clientsResult, trendResult] = await Promise.all([
      this.pool.query<ClientMetricRow>(clientMetricsSql, [tenantId, from, to]),
      this.pool.query<TrendRow>(trendSql, [tenantId, from, to]),
    ]);
    const clients = clientsResult.rows.map(clientMetricFrom);
    const totals = clients.reduce(
      (total, client) => ({
        clients: total.clients + 1,
        activeClients: total.activeClients + (client.lifecycle === 'active' ? 1 : 0),
        organizations: total.organizations + client.organizations,
        accounts: total.accounts + client.accounts,
        identities: total.identities + client.identities,
        invitations: total.invitations + client.invitations,
        qrPasses: total.qrPasses + client.qrPasses,
        activePasses: total.activePasses + client.activePasses,
        scanAttempts: total.scanAttempts + client.scanAttempts,
        allowScans: total.allowScans + client.allowScans,
        denyScans: total.denyScans + client.denyScans,
        reviewScans: total.reviewScans + client.reviewScans,
        entries: total.entries + client.entries,
        exits: total.exits + client.exits,
        offlineMovements: total.offlineMovements + client.offlineMovements,
        activeDevices: total.activeDevices + client.activeDevices,
      }),
      emptyTotals(),
    );
    const decidedScans = totals.allowScans + totals.denyScans + totals.reviewScans;
    return {
      scope: {
        from: from.toISOString(),
        to: to.toISOString(),
        ...(tenantId === null ? {} : { tenantId }),
        timezone: 'UTC',
      },
      totals: {
        ...totals,
        allowRate: decidedScans === 0 ? 0 : round((totals.allowScans / decidedScans) * 100),
        movementConfirmationRate:
          totals.allowScans === 0
            ? 0
            : round(((totals.entries + totals.exits) / totals.allowScans) * 100),
      },
      clients,
      trend: trendResult.rows.map((row) => ({
        date: row.bucket.toISOString().slice(0, 10),
        qrPasses: Number(row.qr_passes),
        scanAttempts: Number(row.scan_attempts),
        allowScans: Number(row.allow_scans),
        denyScans: Number(row.deny_scans),
        entries: Number(row.entries),
        exits: Number(row.exits),
      })),
      privacy: {
        aggregateOnly: true,
        personalDataIncluded: false,
        credentialMaterialIncluded: false,
      },
      metricDefinitionVersion: platformPortfolioMetricDefinitions[0]?.version ?? '1.0.0',
      generatedAt: new Date().toISOString(),
    };
  }
}

const selectedTenantsSql = `
  SELECT tenant.id,tenant.reference,tenant.name,tenant.lifecycle
  FROM tenants tenant
  WHERE ($1::uuid IS NULL OR tenant.id=$1)
    AND NOT EXISTS (
      SELECT 1 FROM account_role_assignments assignment
      WHERE assignment.tenant_id=tenant.id
        AND assignment.role_code='owner'
        AND assignment.lifecycle='active'
    )`;

const clientMetricsSql = `
  WITH selected_tenants AS (${selectedTenantsSql}),
  organization_metrics AS (
    SELECT organization.tenant_id,count(*)::text organizations
    FROM organizations organization JOIN selected_tenants tenant ON tenant.id=organization.tenant_id
    GROUP BY organization.tenant_id
  ),
  account_metrics AS (
    SELECT account.tenant_id,count(*)::text accounts
    FROM accounts account JOIN selected_tenants tenant ON tenant.id=account.tenant_id
    WHERE account.lifecycle='active' GROUP BY account.tenant_id
  ),
  identity_metrics AS (
    SELECT identity.tenant_id,count(*)::text identities
    FROM identities identity JOIN selected_tenants tenant ON tenant.id=identity.tenant_id
    WHERE identity.lifecycle='active' GROUP BY identity.tenant_id
  ),
  invitation_metrics AS (
    SELECT invitation.tenant_id,count(*)::text invitations,max(invitation.created_at) last_activity_at
    FROM invitations invitation JOIN selected_tenants tenant ON tenant.id=invitation.tenant_id
    WHERE invitation.created_at>=$2 AND invitation.created_at<$3 GROUP BY invitation.tenant_id
  ),
  pass_metrics AS (
    SELECT pass.tenant_id,
      count(*) FILTER (WHERE pass.created_at>=$2 AND pass.created_at<$3)::text qr_passes,
      count(*) FILTER (WHERE pass.status IN ('pending','not-yet-valid','active'))::text active_passes,
      max(pass.created_at) FILTER (WHERE pass.created_at>=$2 AND pass.created_at<$3) last_activity_at
    FROM passes pass JOIN selected_tenants tenant ON tenant.id=pass.tenant_id
    GROUP BY pass.tenant_id
  ),
  scan_metrics AS (
    SELECT attempt.tenant_id,count(*)::text scan_attempts,max(attempt.occurred_at) last_activity_at
    FROM scan_attempts attempt JOIN selected_tenants tenant ON tenant.id=attempt.tenant_id
    WHERE attempt.occurred_at>=$2 AND attempt.occurred_at<$3 GROUP BY attempt.tenant_id
  ),
  decision_metrics AS (
    SELECT decision.tenant_id,
      count(*) FILTER (WHERE decision.outcome='ALLOW')::text allow_scans,
      count(*) FILTER (WHERE decision.outcome='DENY')::text deny_scans,
      count(*) FILTER (WHERE decision.outcome IN ('REVIEW','WARNING','ERROR'))::text review_scans,
      max(decision.occurred_at) last_activity_at
    FROM access_decisions decision JOIN selected_tenants tenant ON tenant.id=decision.tenant_id
    WHERE decision.occurred_at>=$2 AND decision.occurred_at<$3 GROUP BY decision.tenant_id
  ),
  movement_metrics AS (
    SELECT movement.tenant_id,
      count(*) FILTER (WHERE movement.direction='ENTRY')::text entries,
      count(*) FILTER (WHERE movement.direction='EXIT')::text exits,
      count(*) FILTER (WHERE movement.network_mode='offline')::text offline_movements,
      max(movement.occurred_at) last_activity_at
    FROM movements movement JOIN selected_tenants tenant ON tenant.id=movement.tenant_id
    WHERE movement.occurred_at>=$2 AND movement.occurred_at<$3 GROUP BY movement.tenant_id
  ),
  device_metrics AS (
    SELECT device.tenant_id,
      count(*) FILTER (WHERE device.lifecycle='approved')::text active_devices,
      max(device.last_seen_at) last_activity_at
    FROM scanner_devices device JOIN selected_tenants tenant ON tenant.id=device.tenant_id
    GROUP BY device.tenant_id
  )
  SELECT tenant.id tenant_id,tenant.reference tenant_reference,tenant.name tenant_name,
    tenant.lifecycle,account.support_tier,subscription.status subscription_status,
    coalesce(organization.organizations,'0') organizations,
    coalesce(account_metric.accounts,'0') accounts,
    coalesce(identity.identities,'0') identities,
    coalesce(invitation.invitations,'0') invitations,
    coalesce(pass.qr_passes,'0') qr_passes,coalesce(pass.active_passes,'0') active_passes,
    coalesce(scan.scan_attempts,'0') scan_attempts,
    coalesce(decision.allow_scans,'0') allow_scans,
    coalesce(decision.deny_scans,'0') deny_scans,
    coalesce(decision.review_scans,'0') review_scans,
    coalesce(movement.entries,'0') entries,coalesce(movement.exits,'0') exits,
    coalesce(movement.offline_movements,'0') offline_movements,
    coalesce(device.active_devices,'0') active_devices,
    GREATEST(invitation.last_activity_at,pass.last_activity_at,scan.last_activity_at,
      decision.last_activity_at,movement.last_activity_at,device.last_activity_at) last_activity_at
  FROM selected_tenants tenant
  LEFT JOIN customer_accounts account ON account.tenant_id=tenant.id
  LEFT JOIN subscriptions subscription ON subscription.tenant_id=tenant.id
    AND subscription.effective_to IS NULL
  LEFT JOIN organization_metrics organization ON organization.tenant_id=tenant.id
  LEFT JOIN account_metrics account_metric ON account_metric.tenant_id=tenant.id
  LEFT JOIN identity_metrics identity ON identity.tenant_id=tenant.id
  LEFT JOIN invitation_metrics invitation ON invitation.tenant_id=tenant.id
  LEFT JOIN pass_metrics pass ON pass.tenant_id=tenant.id
  LEFT JOIN scan_metrics scan ON scan.tenant_id=tenant.id
  LEFT JOIN decision_metrics decision ON decision.tenant_id=tenant.id
  LEFT JOIN movement_metrics movement ON movement.tenant_id=tenant.id
  LEFT JOIN device_metrics device ON device.tenant_id=tenant.id
  ORDER BY scan_attempts::bigint DESC,qr_passes::bigint DESC,tenant.name,tenant.id`;

const trendSql = `
  WITH selected_tenants AS (${selectedTenantsSql}),
  buckets AS (
    SELECT generate_series(
      date_trunc('day',$2::timestamptz),
      date_trunc('day',$3::timestamptz - interval '1 microsecond'),
      interval '1 day'
    ) bucket
  ),
  events AS (
    SELECT date_trunc('day',pass.created_at) bucket,count(*) qr_passes,
      0 scan_attempts,0 allow_scans,0 deny_scans,0 entries,0 exits
    FROM passes pass JOIN selected_tenants tenant ON tenant.id=pass.tenant_id
    WHERE pass.created_at>=$2 AND pass.created_at<$3 GROUP BY 1
    UNION ALL
    SELECT date_trunc('day',attempt.occurred_at),0,count(*),0,0,0,0
    FROM scan_attempts attempt JOIN selected_tenants tenant ON tenant.id=attempt.tenant_id
    WHERE attempt.occurred_at>=$2 AND attempt.occurred_at<$3 GROUP BY 1
    UNION ALL
    SELECT date_trunc('day',decision.occurred_at),0,0,
      count(*) FILTER (WHERE decision.outcome='ALLOW'),
      count(*) FILTER (WHERE decision.outcome='DENY'),0,0
    FROM access_decisions decision JOIN selected_tenants tenant ON tenant.id=decision.tenant_id
    WHERE decision.occurred_at>=$2 AND decision.occurred_at<$3 GROUP BY 1
    UNION ALL
    SELECT date_trunc('day',movement.occurred_at),0,0,0,0,
      count(*) FILTER (WHERE movement.direction='ENTRY'),
      count(*) FILTER (WHERE movement.direction='EXIT')
    FROM movements movement JOIN selected_tenants tenant ON tenant.id=movement.tenant_id
    WHERE movement.occurred_at>=$2 AND movement.occurred_at<$3 GROUP BY 1
  )
  SELECT bucket.bucket,
    coalesce(sum(events.qr_passes),0)::text qr_passes,
    coalesce(sum(events.scan_attempts),0)::text scan_attempts,
    coalesce(sum(events.allow_scans),0)::text allow_scans,
    coalesce(sum(events.deny_scans),0)::text deny_scans,
    coalesce(sum(events.entries),0)::text entries,
    coalesce(sum(events.exits),0)::text exits
  FROM buckets bucket LEFT JOIN events ON events.bucket=bucket.bucket
  GROUP BY bucket.bucket ORDER BY bucket.bucket`;

function clientMetricFrom(row: ClientMetricRow) {
  const allowScans = Number(row.allow_scans);
  const denyScans = Number(row.deny_scans);
  const reviewScans = Number(row.review_scans);
  const decisions = allowScans + denyScans + reviewScans;
  return {
    tenantId: row.tenant_id,
    reference: row.tenant_reference,
    name: row.tenant_name,
    lifecycle: row.lifecycle,
    supportTier: row.support_tier ?? 'unconfigured',
    subscriptionStatus: row.subscription_status ?? 'unconfigured',
    organizations: Number(row.organizations),
    accounts: Number(row.accounts),
    identities: Number(row.identities),
    invitations: Number(row.invitations),
    qrPasses: Number(row.qr_passes),
    activePasses: Number(row.active_passes),
    scanAttempts: Number(row.scan_attempts),
    allowScans,
    denyScans,
    reviewScans,
    allowRate: decisions === 0 ? 0 : round((allowScans / decisions) * 100),
    entries: Number(row.entries),
    exits: Number(row.exits),
    offlineMovements: Number(row.offline_movements),
    activeDevices: Number(row.active_devices),
    ...(row.last_activity_at === null
      ? {}
      : { lastActivityAt: row.last_activity_at.toISOString() }),
  };
}

function emptyTotals() {
  return {
    clients: 0,
    activeClients: 0,
    organizations: 0,
    accounts: 0,
    identities: 0,
    invitations: 0,
    qrPasses: 0,
    activePasses: 0,
    scanAttempts: 0,
    allowScans: 0,
    denyScans: 0,
    reviewScans: 0,
    entries: 0,
    exits: 0,
    offlineMovements: 0,
    activeDevices: 0,
  };
}

function analyticsRange(fromValue: string, toValue: string): { from: Date; to: Date } {
  const from = new Date(fromValue);
  const to = new Date(toValue);
  if (
    !Number.isFinite(from.getTime()) ||
    !Number.isFinite(to.getTime()) ||
    from >= to ||
    to.getTime() - from.getTime() > 366 * 24 * 60 * 60_000
  ) {
    throw new BadRequestException('PLATFORM_ANALYTICS_RANGE_INVALID');
  }
  return { from, to };
}

function optionalUuid(value: string | undefined): string | null {
  if (value === undefined || value.trim() === '') return null;
  const normalized = value.trim().toLowerCase();
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u.test(normalized)
  ) {
    throw new BadRequestException('PLATFORM_ANALYTICS_TENANT_INVALID');
  }
  return normalized;
}

function requireOwner(authority: PlatformAnalyticsAuthority): void {
  if (
    !authority.permissions.includes('*') &&
    !authority.permissions.includes('platform:analytics:view')
  ) {
    throw new Error('PLATFORM_ANALYTICS_PERMISSION_REQUIRED');
  }
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

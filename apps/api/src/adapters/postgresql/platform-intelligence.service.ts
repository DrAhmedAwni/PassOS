import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';
import type { PlatformAnalyticsAuthority } from './platform-analytics.service.js';

interface OnboardingRow extends QueryResultRow {
  tenant_id: string;
  name: string;
  created_at: Date;
  lifecycle: string;
  organizations: string;
  ready_organizations: string;
  sites: string;
  access_points: string;
  administrators: string;
  entitlements: string;
  devices: string;
}

interface BillingProfileRow extends QueryResultRow {
  tenant_id: string;
  name: string;
  currency: string;
  billing_cycle: string;
  base_price_minor: string;
  pass_unit_price_minor: string;
  scan_unit_price_minor: string;
  tax_basis_points: number;
}

interface InvoiceRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  name: string;
  period_start: string;
  period_end: string;
  currency: string;
  status: string;
  usage_snapshot: Record<string, unknown>;
  subtotal_minor: string;
  tax_minor: string;
  total_minor: string;
  due_at: Date | null;
  paid_at: Date | null;
}

interface ScheduleDbRow extends QueryResultRow {
  id: string;
  name: string;
  tenant_id: string | null;
  cadence: string;
  format: string;
  recipients: string[];
  status: string;
  next_run_at: Date;
  created_at: Date;
}

interface ExportRunDbRow extends QueryResultRow {
  id: string;
  schedule_id: string | null;
  tenant_id: string | null;
  format: string;
  status: string;
  period_start: Date;
  period_end: Date;
  requested_at: Date;
  completed_at: Date | null;
  safe_error_code: string | null;
}

@Injectable()
export class PostgresPlatformIntelligenceService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async overview(authority: PlatformAnalyticsAuthority) {
    requireOwner(authority);
    const [health, onboarding, security, finance, schedules, runs] = await Promise.all([
      this.health(),
      this.onboarding(),
      this.security(),
      this.finance(),
      this.pool.query<ScheduleDbRow>(
        `SELECT id,name,tenant_id,cadence,format,recipients,status,next_run_at,created_at
         FROM platform_analytics_schedules ORDER BY created_at DESC,id DESC LIMIT 100`,
      ),
      this.pool.query<ExportRunDbRow>(
        `SELECT id,schedule_id,tenant_id,format,status,period_start,period_end,
                requested_at,completed_at,safe_error_code
         FROM platform_analytics_export_runs ORDER BY requested_at DESC,id DESC LIMIT 100`,
      ),
    ]);
    return {
      health,
      onboarding,
      security,
      finance,
      schedules: schedules.rows.map(scheduleFrom),
      exportRuns: runs.rows.map(exportRunFrom),
      generatedAt: new Date().toISOString(),
    };
  }

  async configureBilling(
    authority: PlatformAnalyticsAuthority,
    tenantId: string,
    input: {
      currency: string;
      billingCycle: 'monthly' | 'annual';
      basePriceMinor: number;
      passUnitPriceMinor: number;
      scanUnitPriceMinor: number;
      taxBasisPoints: number;
    },
  ) {
    requireOwner(authority);
    if (
      !/^[A-Z]{3}$/u.test(input.currency) ||
      !['monthly', 'annual'].includes(input.billingCycle) ||
      ![input.basePriceMinor, input.passUnitPriceMinor, input.scanUnitPriceMinor].every(
        (value) => Number.isSafeInteger(value) && value >= 0,
      ) ||
      !Number.isSafeInteger(input.taxBasisPoints) ||
      input.taxBasisPoints < 0 ||
      input.taxBasisPoints > 10_000
    ) {
      throw new BadRequestException('BILLING_PROFILE_INVALID');
    }
    return this.transaction(async (client) => {
      const result = await client.query<BillingProfileRow>(
        `INSERT INTO billing_profiles
        (tenant_id,currency,billing_cycle,base_price_minor,pass_unit_price_minor,
         scan_unit_price_minor,tax_basis_points,updated_by)
       SELECT $1,$2,$3,$4,$5,$6,$7,$8
       WHERE EXISTS(SELECT 1 FROM tenants WHERE id=$1)
       ON CONFLICT(tenant_id) DO UPDATE SET
         currency=excluded.currency,billing_cycle=excluded.billing_cycle,
         base_price_minor=excluded.base_price_minor,
         pass_unit_price_minor=excluded.pass_unit_price_minor,
         scan_unit_price_minor=excluded.scan_unit_price_minor,
         tax_basis_points=excluded.tax_basis_points,updated_by=excluded.updated_by,
         updated_at=now()
       RETURNING *`,
        [
          tenantId,
          input.currency,
          input.billingCycle,
          input.basePriceMinor,
          input.passUnitPriceMinor,
          input.scanUnitPriceMinor,
          input.taxBasisPoints,
          authority.actorId,
        ],
      );
      if (result.rows[0] === undefined) throw new Error('TENANT_NOT_FOUND');
      await intelligenceEvidence(
        client,
        tenantId,
        authority.actorId,
        'billing.profile-configured',
        {
          currency: input.currency,
          billingCycle: input.billingCycle,
        },
      );
      return result.rows[0];
    });
  }

  async createInvoice(
    authority: PlatformAnalyticsAuthority,
    tenantId: string,
    input: { periodStart: string; periodEnd: string; issue: boolean },
  ) {
    requireOwner(authority);
    const periodStart = validDate(input.periodStart);
    const periodEnd = validDate(input.periodEnd);
    if (periodStart >= periodEnd) throw new BadRequestException('BILLING_PERIOD_INVALID');
    return this.transaction(async (client) => {
      const profile = await client.query<{
        currency: string;
        base_price_minor: string;
        pass_unit_price_minor: string;
        scan_unit_price_minor: string;
        tax_basis_points: number;
      }>(`SELECT * FROM billing_profiles WHERE tenant_id=$1`, [tenantId]);
      const pricing = profile.rows[0];
      if (pricing === undefined) throw new Error('BILLING_PROFILE_NOT_FOUND');
      const usage = await client.query<{ passes: string; scans: string }>(
        `SELECT
        (SELECT count(*) FROM passes
         WHERE tenant_id=$1 AND created_at>=$2 AND created_at<$3)::text passes,
        (SELECT count(*) FROM scan_attempts
         WHERE tenant_id=$1 AND occurred_at>=$2 AND occurred_at<$3)::text scans`,
        [tenantId, periodStart, periodEnd],
      );
      const passes = Number(usage.rows[0]?.passes ?? 0);
      const scans = Number(usage.rows[0]?.scans ?? 0);
      const subtotal =
        Number(pricing.base_price_minor) +
        passes * Number(pricing.pass_unit_price_minor) +
        scans * Number(pricing.scan_unit_price_minor);
      const tax = Math.round((subtotal * pricing.tax_basis_points) / 10_000);
      const id = randomUUID();
      const result = await client.query<InvoiceRow>(
        `INSERT INTO billing_invoices
        (id,tenant_id,period_start,period_end,currency,status,usage_snapshot,
         subtotal_minor,tax_minor,total_minor,issued_at,due_at,created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,
         CASE WHEN $6='issued' THEN now() END,
         CASE WHEN $6='issued' THEN now()+interval '14 days' END,$11)
       ON CONFLICT(tenant_id,period_start,period_end) DO UPDATE SET
         usage_snapshot=excluded.usage_snapshot,subtotal_minor=excluded.subtotal_minor,
         tax_minor=excluded.tax_minor,total_minor=excluded.total_minor,
         status=CASE WHEN billing_invoices.status='paid' THEN 'paid' ELSE excluded.status END,
         issued_at=coalesce(billing_invoices.issued_at,excluded.issued_at),
         due_at=coalesce(billing_invoices.due_at,excluded.due_at)
       RETURNING *`,
        [
          id,
          tenantId,
          periodStart,
          periodEnd,
          pricing.currency,
          input.issue ? 'issued' : 'draft',
          JSON.stringify({ passes, scans }),
          subtotal,
          tax,
          subtotal + tax,
          authority.actorId,
        ],
      );
      await intelligenceEvidence(
        client,
        tenantId,
        authority.actorId,
        'billing.invoice-calculated',
        {
          periodStart: periodStart.toISOString(),
          periodEnd: periodEnd.toISOString(),
          status: input.issue ? 'issued' : 'draft',
          passes,
          scans,
          totalMinor: subtotal + tax,
        },
      );
      return result.rows[0];
    });
  }

  async createSchedule(
    authority: PlatformAnalyticsAuthority,
    input: {
      name: string;
      tenantId?: string;
      cadence: 'daily' | 'weekly' | 'monthly';
      format: 'csv' | 'json';
      recipients: readonly string[];
    },
  ) {
    requireOwner(authority);
    const name = input.name.trim();
    const recipients = [...new Set(input.recipients.map((item) => item.trim().toLowerCase()))];
    if (
      name.length < 3 ||
      name.length > 120 ||
      !['daily', 'weekly', 'monthly'].includes(input.cadence) ||
      !['csv', 'json'].includes(input.format) ||
      recipients.length > 20 ||
      recipients.some((item) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/u.test(item))
    ) {
      throw new BadRequestException('ANALYTICS_SCHEDULE_INVALID');
    }
    const id = randomUUID();
    return this.transaction(async (client) => {
      const result = await client.query<ScheduleDbRow>(
        `INSERT INTO platform_analytics_schedules
        (id,name,tenant_id,cadence,format,recipients,status,next_run_at,created_by)
       SELECT $1,$2,$3,$4,$5,$6,'active',$7,$8
       WHERE $3::uuid IS NULL OR EXISTS(SELECT 1 FROM tenants WHERE id=$3)
       ON CONFLICT(name) DO UPDATE SET
         tenant_id=excluded.tenant_id,cadence=excluded.cadence,format=excluded.format,
         recipients=excluded.recipients,status='active',next_run_at=excluded.next_run_at,
         updated_at=now()
       RETURNING *`,
        [
          id,
          name,
          input.tenantId ?? null,
          input.cadence,
          input.format,
          recipients,
          nextRun(input.cadence),
          authority.actorId,
        ],
      );
      if (result.rows[0] === undefined) throw new Error('TENANT_NOT_FOUND');
      await intelligenceEvidence(
        client,
        input.tenantId ?? null,
        authority.actorId,
        'analytics.schedule-configured',
        { name, cadence: input.cadence, format: input.format },
      );
      return scheduleFrom(result.rows[0]);
    });
  }

  async setScheduleStatus(
    authority: PlatformAnalyticsAuthority,
    scheduleId: string,
    status: 'active' | 'paused',
  ) {
    requireOwner(authority);
    return this.transaction(async (client) => {
      const result = await client.query<ScheduleDbRow>(
        `UPDATE platform_analytics_schedules
       SET status=$2,updated_at=now(),next_run_at=CASE WHEN $2='active' THEN now() ELSE next_run_at END
       WHERE id=$1 RETURNING *`,
        [scheduleId, status],
      );
      const row = result.rows[0];
      if (row === undefined) throw new Error('ANALYTICS_SCHEDULE_NOT_FOUND');
      await intelligenceEvidence(
        client,
        row.tenant_id,
        authority.actorId,
        'analytics.schedule-status-changed',
        { scheduleId, status },
      );
      return scheduleFrom(row);
    });
  }

  async runExport(
    authority: PlatformAnalyticsAuthority,
    input: { tenantId?: string; format: 'csv' | 'json' },
  ) {
    requireOwner(authority);
    if (!['csv', 'json'].includes(input.format)) {
      throw new BadRequestException('ANALYTICS_EXPORT_FORMAT_INVALID');
    }
    const to = new Date();
    const from = new Date(to.getTime() - 30 * 24 * 60 * 60_000);
    const id = randomUUID();
    return this.transaction(async (client) => {
      await client.query(
        `INSERT INTO platform_analytics_export_runs
        (id,requested_by,tenant_id,format,status,period_start,period_end)
       VALUES ($1,$2,$3,$4,'queued',$5,$6)`,
        [id, authority.actorId, input.tenantId ?? null, input.format, from, to],
      );
      await intelligenceEvidence(
        client,
        input.tenantId ?? null,
        authority.actorId,
        'analytics.export-queued',
        { exportId: id, format: input.format, aggregateOnly: true },
      );
      return {
        id,
        status: 'queued',
        periodStart: from.toISOString(),
        periodEnd: to.toISOString(),
      };
    });
  }

  async exportContent(authority: PlatformAnalyticsAuthority, exportId: string) {
    requireOwner(authority);
    const result = await this.pool.query<{
      id: string;
      format: string;
      status: string;
      aggregate_payload: Record<string, unknown> | null;
      safe_error_code: string | null;
      completed_at: Date | null;
    }>(
      `SELECT id,format,status,aggregate_payload,safe_error_code,completed_at
       FROM platform_analytics_export_runs WHERE id=$1`,
      [exportId],
    );
    const row = result.rows[0];
    if (row === undefined) throw new Error('ANALYTICS_EXPORT_NOT_FOUND');
    return {
      id: row.id,
      format: row.format,
      status: row.status,
      payload: row.aggregate_payload,
      safeErrorCode: row.safe_error_code ?? undefined,
      completedAt: row.completed_at?.toISOString(),
    };
  }

  private async health() {
    const result = await this.pool.query<{
      notifications_total: string;
      notifications_delivered: string;
      notifications_failed: string;
      notifications_dead_letter: string;
      outbox_pending: string;
      outbox_failed: string;
      oldest_outbox_at: Date | null;
      devices_healthy: string;
      devices_degraded: string;
      devices_unavailable: string;
      subscriptions_grace: string;
      active_support_sessions: string;
    }>(
      `SELECT
        (SELECT count(*) FROM notification_intents WHERE created_at>=now()-interval '24 hours')::text notifications_total,
        (SELECT count(*) FROM notification_intents WHERE status='delivered' AND created_at>=now()-interval '24 hours')::text notifications_delivered,
        (SELECT count(*) FROM notification_intents WHERE status='failed' AND created_at>=now()-interval '24 hours')::text notifications_failed,
        (SELECT count(*) FROM notification_intents WHERE status='dead-letter')::text notifications_dead_letter,
        (SELECT count(*) FROM outbox_events WHERE dispatch_state IN ('pending','dispatching'))::text outbox_pending,
        (SELECT count(*) FROM outbox_events WHERE dispatch_state='failed')::text outbox_failed,
        (SELECT min(occurred_at) FROM outbox_events WHERE dispatch_state IN ('pending','dispatching')) oldest_outbox_at,
        (SELECT count(*) FROM scanner_devices WHERE lifecycle='approved' AND health_state='healthy')::text devices_healthy,
        (SELECT count(*) FROM scanner_devices WHERE lifecycle='approved' AND health_state='degraded')::text devices_degraded,
        (SELECT count(*) FROM scanner_devices WHERE lifecycle='approved' AND health_state='unavailable')::text devices_unavailable,
        (SELECT count(*) FROM subscriptions WHERE effective_to IS NULL AND status='grace')::text subscriptions_grace,
        (SELECT count(*) FROM support_sessions WHERE status='active' AND expires_at>now())::text active_support_sessions`,
    );
    const row = result.rows[0]!;
    const total = Number(row.notifications_total);
    const delivered = Number(row.notifications_delivered);
    return {
      api: 'healthy',
      database: 'healthy',
      notificationDeliveryRate: total === 0 ? 100 : round((delivered / total) * 100),
      notifications: {
        total,
        delivered,
        failed: Number(row.notifications_failed),
        deadLetter: Number(row.notifications_dead_letter),
      },
      outbox: {
        pending: Number(row.outbox_pending),
        failed: Number(row.outbox_failed),
        oldestPendingAt: row.oldest_outbox_at?.toISOString(),
      },
      devices: {
        healthy: Number(row.devices_healthy),
        degraded: Number(row.devices_degraded),
        unavailable: Number(row.devices_unavailable),
      },
      subscriptionsInGrace: Number(row.subscriptions_grace),
      activeSupportSessions: Number(row.active_support_sessions),
    };
  }

  private async onboarding() {
    const result = await this.pool.query<OnboardingRow>(
      `SELECT tenant.id tenant_id,tenant.name,tenant.created_at,tenant.lifecycle,
        count(DISTINCT organization.id)::text organizations,
        count(DISTINCT organization.id) FILTER (WHERE readiness.ready)::text ready_organizations,
        count(DISTINCT site.id)::text sites,count(DISTINCT point.id)::text access_points,
        count(DISTINCT assignment.account_id) FILTER (WHERE assignment.role_code='client-admin')::text administrators,
        count(DISTINCT entitlement.id) FILTER (WHERE entitlement.quantity>0 AND entitlement.effective_to IS NULL)::text entitlements,
        count(DISTINCT device.id) FILTER (WHERE device.lifecycle='approved')::text devices
       FROM tenants tenant
       LEFT JOIN organizations organization ON organization.tenant_id=tenant.id
       LEFT JOIN organization_readiness readiness ON readiness.tenant_id=tenant.id AND readiness.organization_id=organization.id
       LEFT JOIN sites site ON site.tenant_id=tenant.id
       LEFT JOIN access_points point ON point.tenant_id=tenant.id
       LEFT JOIN account_role_assignments assignment ON assignment.tenant_id=tenant.id AND assignment.lifecycle='active'
       LEFT JOIN entitlements entitlement ON entitlement.tenant_id=tenant.id
       LEFT JOIN scanner_devices device ON device.tenant_id=tenant.id
       WHERE NOT EXISTS(SELECT 1 FROM account_role_assignments owner_assignment
         WHERE owner_assignment.tenant_id=tenant.id AND owner_assignment.role_code='owner' AND owner_assignment.lifecycle='active')
       GROUP BY tenant.id ORDER BY tenant.created_at DESC`,
    );
    return result.rows.map((row) => {
      const facts = {
        administrator: Number(row.administrators) > 0,
        organization: Number(row.organizations) > 0,
        location: Number(row.sites) > 0 && Number(row.access_points) > 0,
        entitlement: Number(row.entitlements) > 0,
        device: Number(row.devices) > 0,
        readiness:
          Number(row.organizations) > 0 &&
          Number(row.ready_organizations) === Number(row.organizations),
      };
      const completed = Object.values(facts).filter(Boolean).length;
      return {
        tenantId: row.tenant_id,
        name: row.name,
        lifecycle: row.lifecycle,
        createdAt: row.created_at.toISOString(),
        progress: Math.round((completed / Object.keys(facts).length) * 100),
        facts,
      };
    });
  }

  private async security() {
    const result = await this.pool.query<{
      incidents_open: string;
      incidents_critical: string;
      restrictions_active: string;
      reviews_waiting: string;
      audit_denied: string;
      device_integrity_failed: string;
    }>(
      `SELECT
        (SELECT count(*) FROM incidents WHERE status IN ('open','escalated'))::text incidents_open,
        (SELECT count(*) FROM incidents WHERE status IN ('open','escalated') AND severity='critical')::text incidents_critical,
        (SELECT count(*) FROM restrictions WHERE status='active' AND (expires_at IS NULL OR expires_at>now()))::text restrictions_active,
        (SELECT count(*) FROM review_cases WHERE status IN ('waiting','escalated'))::text reviews_waiting,
        (SELECT count(*) FROM audit_events WHERE outcome IN ('denied','failure') AND occurred_at>=now()-interval '24 hours')::text audit_denied,
        (SELECT count(*) FROM scanner_devices WHERE integrity_state='failed' AND lifecycle='approved')::text device_integrity_failed`,
    );
    const row = result.rows[0]!;
    return {
      openIncidents: Number(row.incidents_open),
      criticalIncidents: Number(row.incidents_critical),
      activeRestrictions: Number(row.restrictions_active),
      pendingReviews: Number(row.reviews_waiting),
      deniedOrFailedActions24h: Number(row.audit_denied),
      failedDeviceIntegrity: Number(row.device_integrity_failed),
    };
  }

  private async finance() {
    const [profiles, invoices] = await Promise.all([
      this.pool.query<BillingProfileRow>(
        `SELECT profile.*,tenant.name FROM billing_profiles profile
         JOIN tenants tenant ON tenant.id=profile.tenant_id ORDER BY tenant.name`,
      ),
      this.pool.query<InvoiceRow>(
        `SELECT invoice.*,tenant.name FROM billing_invoices invoice
         JOIN tenants tenant ON tenant.id=invoice.tenant_id ORDER BY invoice.created_at DESC LIMIT 100`,
      ),
    ]);
    const currencyTotals = new Map<
      string,
      { recurringMinor: number; outstandingMinor: number; paidMinor: number }
    >();
    for (const row of profiles.rows) {
      const currency = String(row.currency);
      const current = currencyTotals.get(currency) ?? {
        recurringMinor: 0,
        outstandingMinor: 0,
        paidMinor: 0,
      };
      current.recurringMinor += Number(row.base_price_minor);
      currencyTotals.set(currency, current);
    }
    for (const row of invoices.rows) {
      const currency = String(row.currency);
      const current = currencyTotals.get(currency) ?? {
        recurringMinor: 0,
        outstandingMinor: 0,
        paidMinor: 0,
      };
      if (['issued', 'overdue'].includes(String(row.status)))
        current.outstandingMinor += Number(row.total_minor);
      if (row.status === 'paid') current.paidMinor += Number(row.total_minor);
      currencyTotals.set(currency, current);
    }
    return {
      totalsByCurrency: [...currencyTotals].map(([currency, totals]) => ({ currency, ...totals })),
      profiles: profiles.rows.map(billingProfileFrom),
      invoices: invoices.rows.map(invoiceFrom),
    };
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

function scheduleFrom(row: ScheduleDbRow) {
  return {
    id: row.id,
    name: row.name,
    tenantId: row.tenant_id ?? undefined,
    cadence: row.cadence,
    format: row.format,
    recipients: row.recipients,
    status: row.status,
    nextRunAt: dateString(row.next_run_at),
    createdAt: dateString(row.created_at),
  };
}

function exportRunFrom(row: ExportRunDbRow) {
  return {
    id: row.id,
    scheduleId: row.schedule_id ?? undefined,
    tenantId: row.tenant_id ?? undefined,
    format: row.format,
    status: row.status,
    periodStart: dateString(row.period_start),
    periodEnd: dateString(row.period_end),
    requestedAt: dateString(row.requested_at),
    completedAt: row.completed_at === null ? undefined : dateString(row.completed_at),
    safeErrorCode: row.safe_error_code ?? undefined,
  };
}

function billingProfileFrom(row: BillingProfileRow) {
  return {
    tenantId: String(row.tenant_id),
    tenantName: String(row.name),
    currency: String(row.currency),
    billingCycle: String(row.billing_cycle),
    basePriceMinor: Number(row.base_price_minor),
    passUnitPriceMinor: Number(row.pass_unit_price_minor),
    scanUnitPriceMinor: Number(row.scan_unit_price_minor),
    taxBasisPoints: Number(row.tax_basis_points),
  };
}

function invoiceFrom(row: InvoiceRow) {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    tenantName: String(row.name),
    periodStart: String(row.period_start),
    periodEnd: String(row.period_end),
    currency: String(row.currency),
    status: String(row.status),
    usage: row.usage_snapshot,
    subtotalMinor: Number(row.subtotal_minor),
    taxMinor: Number(row.tax_minor),
    totalMinor: Number(row.total_minor),
    dueAt: row.due_at === null ? undefined : dateString(row.due_at),
    paidAt: row.paid_at === null ? undefined : dateString(row.paid_at),
  };
}

function dateString(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return new Date(String(value)).toISOString();
}

function validDate(value: string): Date {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new BadRequestException('BILLING_PERIOD_INVALID');
  return date;
}

function nextRun(cadence: 'daily' | 'weekly' | 'monthly'): Date {
  const days = cadence === 'daily' ? 1 : cadence === 'weekly' ? 7 : 30;
  return new Date(Date.now() + days * 24 * 60 * 60_000);
}

function requireOwner(authority: PlatformAnalyticsAuthority): void {
  if (
    !authority.permissions.includes('*') &&
    !authority.permissions.includes('platform:intelligence:manage')
  ) {
    throw new Error('PLATFORM_INTELLIGENCE_PERMISSION_REQUIRED');
  }
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

async function intelligenceEvidence(
  client: PoolClient,
  tenantId: string | null,
  actorId: string,
  action: string,
  payload: Record<string, unknown>,
): Promise<void> {
  const correlationId = randomUUID();
  const occurredAt = new Date().toISOString();
  await client.query(
    `WITH authority_tenant AS (
       SELECT coalesce($1::uuid,(
         SELECT assignment.tenant_id FROM account_role_assignments assignment
         WHERE assignment.account_id=$2 AND assignment.role_code='owner'
           AND assignment.lifecycle='active' LIMIT 1
       )) tenant_id
     ), audit AS (
       INSERT INTO audit_events
        (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
         correlation_id,outcome,occurred_at,recorded_at,after_snapshot)
       SELECT tenant_id,$2,'platform-owner',coalesce($1::text,'portfolio'),'api',$3,
              coalesce($1::text,'portfolio'),$3,$4,'success',$5,$5,$6::jsonb
       FROM authority_tenant
     )
     INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     SELECT $7,tenant_id,$3,1,$4,$8,$5,$6::jsonb FROM authority_tenant`,
    [
      tenantId,
      actorId,
      action,
      correlationId,
      occurredAt,
      JSON.stringify(payload),
      randomUUID(),
      `${action}:${correlationId}`,
    ],
  );
}

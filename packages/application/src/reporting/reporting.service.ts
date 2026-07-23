import { randomUUID } from 'node:crypto';
import { r1MetricDefinitions } from '@passos/analytics';
import type { MetricAggregate, ReportFilter } from '@passos/domain';

export interface ReportingAuthority {
  tenantId: string;
  actorId: string;
  permissions: readonly string[];
  siteIds: readonly string[];
  sensitiveFields: readonly string[];
  stepUpAt?: string;
}
export interface ReportEvidence {
  id: string;
  tenantId: string;
  siteId: string;
  type: 'scan-attempt' | 'access-decision' | 'movement' | 'correction' | 'occupancy' | 'audit';
  occurredAt: string;
  outcome?: string;
  direction?: 'ENTRY' | 'EXIT';
  value?: number;
  offlinePending?: boolean;
  reconciliationOpen?: boolean;
  sensitive?: Record<string, string>;
  correlationId?: string;
}

export class InMemoryReportingRepository {
  readonly #evidence: ReportEvidence[] = [];
  readonly #aggregates = new Map<string, MetricAggregate>();
  add(values: readonly ReportEvidence[]) {
    this.#evidence.push(...values.map((v) => Object.freeze({ ...v })));
  }
  evidence(tenantId: string) {
    return this.#evidence.filter((v) => v.tenantId === tenantId);
  }
  saveAggregate(value: MetricAggregate) {
    const frozen = Object.freeze({ ...value });
    this.#aggregates.set(value.id, frozen);
    return frozen;
  }
  aggregates(tenantId: string) {
    return [...this.#aggregates.values()].filter((v) => v.tenantId === tenantId);
  }
}

export class ReportingService {
  constructor(private readonly repository: InMemoryReportingRepository) {}
  definitions() {
    return r1MetricDefinitions;
  }

  query(authority: ReportingAuthority, filter: ReportFilter) {
    this.authorize(authority, 'reports:view', filter.siteIds);
    validateFilter(filter);
    const limit = Math.min(Math.max(filter.limit ?? 50, 1), 100);
    const rows = this.repository
      .evidence(authority.tenantId)
      .filter(
        (v) =>
          filter.siteIds.includes(v.siteId) &&
          v.occurredAt >= filter.from &&
          v.occurredAt < filter.to &&
          v.id > (filter.cursor ?? ''),
      )
      .sort((a, b) => a.id.localeCompare(b.id));
    const items = rows.slice(0, limit).map((v) => maskEvidence(v, authority.sensitiveFields));
    const metrics = r1MetricDefinitions.map((def) => {
      const sources = rows.filter((v) => v.type === def.evidenceType);
      const value =
        def.id === 'allow-decisions'
          ? sources.filter((v) => v.outcome === 'ALLOW').length
          : def.id === 'confirmed-entries'
            ? sources.filter((v) => v.direction === 'ENTRY').length
            : def.id === 'confirmed-exits'
              ? sources.filter((v) => v.direction === 'EXIT').length
              : def.id === 'current-occupancy'
                ? (sources.at(-1)?.value ?? 0)
                : sources.length;
      return Object.freeze({
        metricId: def.id,
        definitionVersion: def.version,
        value,
        freshnessAt:
          rows
            .map((v) => v.occurredAt)
            .sort()
            .at(-1) ?? filter.from,
        confidence: rows.some((v) => v.offlinePending)
          ? 'partial'
          : rows.some((v) => v.reconciliationOpen)
            ? 'reconciled'
            : 'confirmed',
      });
    });
    return Object.freeze({
      metrics: Object.freeze(metrics),
      items: Object.freeze(items),
      ...(items.length === limit ? { nextCursor: items.at(-1)?.id } : {}),
      timezone: filter.timezone,
    });
  }

  audit(authority: ReportingAuthority, filter: ReportFilter & { correlationId?: string }) {
    this.authorize(authority, 'audit:view', filter.siteIds);
    const result = this.query(
      { ...authority, permissions: [...authority.permissions, 'reports:view'] },
      filter,
    );
    return Object.freeze({
      ...result,
      items: result.items.filter(
        (v) =>
          v.type === 'audit' &&
          (filter.correlationId === undefined || v.correlationId === filter.correlationId),
      ),
    });
  }

  requestExport(authority: ReportingAuthority, filter: ReportFilter, now: string) {
    this.authorize(authority, 'reports:export', filter.siteIds);
    this.requireStepUp(authority, now);
    validateFilter(filter);
    return Object.freeze({
      id: randomUUID(),
      tenantId: authority.tenantId,
      status: 'queued' as const,
      requestedAt: now,
      format: 'csv' as const,
      filter: Object.freeze({ ...filter, siteIds: Object.freeze([...filter.siteIds]) }),
    });
  }

  rebuild(
    tenantId: string,
    siteId: string,
    from: string,
    to: string,
    timezone: string,
    now: string,
  ) {
    const result = this.query(
      {
        tenantId,
        actorId: 'aggregate-worker',
        permissions: ['reports:view'],
        siteIds: [siteId],
        sensitiveFields: [],
      },
      { siteIds: [siteId], from, to, timezone, limit: 100 },
    );
    return result.metrics.map((metric) =>
      this.repository.saveAggregate({
        id: `${tenantId}:${siteId}:${metric.metricId}:${from}`,
        tenantId,
        siteId,
        metricId: metric.metricId,
        definitionVersion: metric.definitionVersion,
        periodStart: from,
        periodEnd: to,
        timezone,
        value: metric.value,
        sourceCount: result.items.length,
        freshnessAt: now,
        confidence: metric.confidence,
      }),
    );
  }

  private authorize(authority: ReportingAuthority, permission: string, sites: readonly string[]) {
    if (!authority.permissions.includes(permission)) throw new Error('REPORT_AUTHORITY_REQUIRED');
    if (sites.some((site) => !authority.siteIds.includes(site)))
      throw new Error('REPORT_SITE_SCOPE_DENIED');
  }
  private requireStepUp(authority: ReportingAuthority, now: string) {
    if (
      authority.stepUpAt === undefined ||
      Date.parse(authority.stepUpAt) < Date.parse(now) - 10 * 60_000
    )
      throw new Error('REPORT_STEP_UP_REQUIRED');
  }
}

function validateFilter(filter: ReportFilter) {
  if (
    filter.siteIds.length === 0 ||
    filter.siteIds.length > 20 ||
    Date.parse(filter.from) >= Date.parse(filter.to)
  )
    throw new Error('REPORT_FILTER_INVALID');
}
function maskEvidence(value: ReportEvidence, allowed: readonly string[]) {
  const sensitive = Object.fromEntries(
    Object.entries(value.sensitive ?? {}).filter(([key]) => allowed.includes(key)),
  );
  return Object.freeze({
    ...Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'sensitive')),
    ...(Object.keys(sensitive).length ? { sensitive } : {}),
  }) as Readonly<ReportEvidence>;
}

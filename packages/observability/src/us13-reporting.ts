import { metrics } from '@opentelemetry/api';
const meter = metrics.getMeter('passos.reporting');
export const reportQueryDuration = meter.createHistogram('passos.reporting.query_ms');
export const aggregateRefreshDuration = meter.createHistogram('passos.reporting.refresh_ms');
export const exportBacklog = meter.createHistogram('passos.reporting.export_backlog');
export const staleAggregates = meter.createCounter('passos.reporting.stale_aggregates');
export const maskingDenials = meter.createCounter('passos.reporting.masking_denials');
export const auditAccess = meter.createCounter('passos.reporting.audit_access');
export const reportDownloads = meter.createCounter('passos.reporting.downloads');

import { metrics } from '@opentelemetry/api';

const meter = metrics.getMeter('passos.platform-governance');
export const entitlementResolution = meter.createHistogram(
  'passos.commercial.entitlement_resolution_ms',
);
export const usageMetering = meter.createCounter('passos.commercial.usage_events');
export const capacityDenials = meter.createCounter('passos.commercial.capacity_denials');
export const limitationChanges = meter.createCounter('passos.commercial.lifecycle_changes');
export const providerFailures = meter.createCounter('passos.commercial.provider_failures');
export const activeSupportSessions = meter.createUpDownCounter('passos.support.active_sessions');
export const supportScopeDenials = meter.createCounter('passos.support.scope_denials');
export const supportExpiry = meter.createCounter('passos.support.expiry');
export const supportAuditActions = meter.createCounter('passos.support.audit_actions');

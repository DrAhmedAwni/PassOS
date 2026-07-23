import { metrics } from '@opentelemetry/api';
const meter = metrics.getMeter('passos.exceptions');
export const reviewWait = meter.createHistogram('passos.exceptions.review_wait_ms');
export const warnings = meter.createCounter('passos.exceptions.warnings');
export const overrides = meter.createCounter('passos.exceptions.overrides');
export const disclosureDenials = meter.createCounter('passos.exceptions.disclosure_denials');
export const incidents = meter.createCounter('passos.exceptions.incidents');
export const supervisorUnavailable = meter.createCounter(
  'passos.exceptions.supervisor_unavailable',
);
export const exceptionEscalations = meter.createCounter('passos.exceptions.escalations');

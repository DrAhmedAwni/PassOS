import { metrics } from '@opentelemetry/api';

const meter = metrics.getMeter('passos.devices');
export const deviceEnrollments = meter.createCounter('passos.devices.enrollments');
export const deviceProofFailures = meter.createCounter('passos.devices.proof_failures');
export const deviceHealth = meter.createHistogram('passos.devices.health');
export const deviceUpdateBlocked = meter.createCounter('passos.devices.update_blocked');
export const deviceLastSeenAge = meter.createHistogram('passos.devices.last_seen_age_seconds');
export const deviceRevocations = meter.createCounter('passos.devices.revocations');

import { metrics } from '@opentelemetry/api';

import { createStructuredLog, startSpan } from './telemetry.js';

const meter = metrics.getMeter('passos.scanning');

export const scanDecisionCounter = meter.createCounter('passos.scan.decisions', {
  description: 'Access decisions by governed outcome and safe reason code.',
});
export const scanErrorCounter = meter.createCounter('passos.scan.errors', {
  description: 'Fail-secure scan errors by safe reason code.',
});
export const scanLatency = meter.createHistogram('passos.scan.decision.duration', {
  unit: 'ms',
  description: 'Online access-decision latency including auth, database, and serialization.',
});
export const credentialAbuseCounter = meter.createCounter('passos.scan.credential_abuse', {
  description: 'Repeated or geographically implausible credential presentations.',
});

export const scanAlerts = Object.freeze([
  {
    code: 'SCAN_P95_LATENCY_HIGH',
    condition: 'P95 online decision latency exceeds 2000ms for 5 minutes',
    severity: 'high',
  },
  {
    code: 'SCAN_ERROR_SPIKE',
    condition: 'ERROR decisions exceed the configured site baseline',
    severity: 'critical',
  },
  {
    code: 'CREDENTIAL_ABUSE_SUSPECTED',
    condition: 'duplicate or implausible credential presentations exceed threshold',
    severity: 'high',
  },
] as const);

export function observeScanDecision(input: {
  readonly tenantId: string;
  readonly correlationId: string;
  readonly deviceId: string;
  readonly policyVersionId: string;
}) {
  const startedAt = performance.now();
  const span = startSpan('scan.validate', input.correlationId, input.tenantId);
  span.setAttribute('passos.device_id', input.deviceId);
  span.setAttribute('passos.policy_version_id', input.policyVersionId);
  return {
    log: createStructuredLog(
      'info',
      'scan.validation.started',
      input.correlationId,
      { deviceId: input.deviceId, policyVersionId: input.policyVersionId },
      input.tenantId,
    ),
    end(result: {
      readonly outcome: 'ALLOW' | 'DENY' | 'REVIEW' | 'WARNING' | 'ERROR';
      readonly reasonCode: string;
      readonly reservationCreated: boolean;
    }): void {
      const attributes = {
        outcome: result.outcome,
        reason_code: result.reasonCode,
        device_id: input.deviceId,
        policy_version_id: input.policyVersionId,
        reservation_created: result.reservationCreated,
      };
      scanDecisionCounter.add(1, attributes);
      scanLatency.record(performance.now() - startedAt, attributes);
      if (result.outcome === 'ERROR') scanErrorCounter.add(1, attributes);
      span.setAttributes({
        'passos.outcome': result.outcome,
        'passos.reason_code': result.reasonCode,
        'passos.reservation_created': result.reservationCreated,
      });
      span.end();
    },
  };
}

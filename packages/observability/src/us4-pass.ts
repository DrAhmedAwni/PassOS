import { metrics } from '@opentelemetry/api';

import { createStructuredLog, startSpan } from './telemetry.js';

const meter = metrics.getMeter('passos.passes');

export const passIssuanceCounter = meter.createCounter('passos.pass.issuance', {
  description: 'Pass issuance outcomes using privacy-safe dimensions.',
});
export const credentialLifecycleCounter = meter.createCounter('passos.credential.lifecycle', {
  description: 'Credential issue, replacement, revocation, expiry, and usage outcomes.',
});
export const publicPassOpenCounter = meter.createCounter('passos.public_pass.opens', {
  description: 'Public Pass opens by safe lifecycle outcome.',
});
export const passDeliveryCounter = meter.createCounter('passos.pass.delivery', {
  description: 'Pass delivery attempts by channel and safe outcome.',
});
export const passIssuanceDuration = meter.createHistogram('passos.pass.issuance.duration', {
  unit: 'ms',
  description: 'Pass and separate credential issuance duration.',
});

export const passAlerts = Object.freeze([
  {
    code: 'PASS_ISSUANCE_FAILURE_SPIKE',
    condition: 'authorized invitation issuance failures exceed baseline',
    severity: 'high',
  },
  {
    code: 'PUBLIC_PASS_ENUMERATION_SPIKE',
    condition: 'generic public-link misses or rate limits exceed baseline',
    severity: 'high',
  },
  {
    code: 'CREDENTIAL_ROTATION_FAILURE',
    condition: 'replacement cannot revoke the prior credential atomically',
    severity: 'critical',
  },
  {
    code: 'PASS_DELIVERY_DEAD_LETTER',
    condition: 'a Pass delivery intent exhausts bounded retries',
    severity: 'medium',
  },
] as const);

export function observePassIssuance(input: {
  readonly tenantId: string;
  readonly correlationId: string;
  readonly invitationId: string;
}) {
  const startedAt = performance.now();
  const span = startSpan('pass.issue', input.correlationId, input.tenantId);
  span.setAttribute('passos.invitation_id', input.invitationId);
  return {
    log: createStructuredLog(
      'info',
      'pass.issuance.started',
      input.correlationId,
      { invitationId: input.invitationId },
      input.tenantId,
    ),
    end(outcome: 'issued' | 'blocked' | 'failure'): void {
      passIssuanceCounter.add(1, { outcome });
      passIssuanceDuration.record(performance.now() - startedAt, { outcome });
      span.setAttribute('passos.outcome', outcome);
      span.end();
    },
  };
}

import { metrics } from '@opentelemetry/api';

import { createStructuredLog, startSpan } from './telemetry.js';

const meter = metrics.getMeter('passos.invitations');

export const invitationOutcomeCounter = meter.createCounter('passos.invitation.outcomes', {
  description: 'Invitation lifecycle outcomes using privacy-safe dimensions.',
});
export const invitationDeliveryCounter = meter.createCounter(
  'passos.invitation.delivery_attempts',
  { description: 'Invitation delivery attempts by channel and outcome.' },
);
export const invitationSubmitDuration = meter.createHistogram('passos.invitation.submit.duration', {
  unit: 'ms',
  description: 'Submit-time eligibility and routing duration.',
});

export const invitationAlerts = Object.freeze([
  {
    code: 'INVITATION_DELIVERY_DEAD_LETTER',
    condition: 'a delivery intent exhausts bounded retries',
    severity: 'medium',
  },
  {
    code: 'INVITATION_SUBMIT_FAILURE_SPIKE',
    condition: 'unexpected submit failures exceed five percent for ten minutes',
    severity: 'high',
  },
  {
    code: 'INVITATION_IDEMPOTENCY_CONFLICT',
    condition: 'one idempotency key is reused with a different request hash',
    severity: 'high',
  },
] as const);

export function observeInvitationSubmit(input: {
  readonly tenantId: string;
  readonly correlationId: string;
  readonly invitationId: string;
}) {
  const startedAt = performance.now();
  const span = startSpan('invitation.submit', input.correlationId, input.tenantId);
  span.setAttribute('passos.invitation_id', input.invitationId);
  return {
    log: createStructuredLog(
      'info',
      'invitation.submit.started',
      input.correlationId,
      { invitationId: input.invitationId },
      input.tenantId,
    ),
    end(outcome: 'success' | 'pending-approval' | 'blocked' | 'failure'): void {
      invitationOutcomeCounter.add(1, { outcome });
      invitationSubmitDuration.record(performance.now() - startedAt, { outcome });
      span.setAttribute('passos.outcome', outcome);
      span.end();
    },
  };
}

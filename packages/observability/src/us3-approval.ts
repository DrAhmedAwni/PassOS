import { metrics } from '@opentelemetry/api';

import { createStructuredLog, startSpan } from './telemetry.js';

const meter = metrics.getMeter('passos.approvals');

export const approvalOutcomeCounter = meter.createCounter('passos.approval.outcomes', {
  description: 'Approval outcomes using privacy-safe dimensions.',
});
export const approvalDecisionDuration = meter.createHistogram('passos.approval.decision.duration', {
  unit: 'ms',
  description: 'Approval authorization and decision duration.',
});

export const approvalAlerts = Object.freeze([
  {
    code: 'APPROVAL_EXPIRY_BACKLOG',
    condition: 'pending requests remain after their approval window',
    severity: 'high',
  },
  {
    code: 'APPROVAL_DENIAL_SPIKE',
    condition: 'revoked or out-of-scope decision attempts exceed baseline',
    severity: 'high',
  },
  {
    code: 'APPROVAL_ESCALATION_STALLED',
    condition: 'an escalated request has no active authorized approver',
    severity: 'medium',
  },
] as const);

export function observeApprovalDecision(input: {
  readonly tenantId: string;
  readonly correlationId: string;
  readonly approvalRequestId: string;
}) {
  const startedAt = performance.now();
  const span = startSpan('approval.decide', input.correlationId, input.tenantId);
  span.setAttribute('passos.approval_request_id', input.approvalRequestId);
  return {
    log: createStructuredLog(
      'info',
      'approval.decision.started',
      input.correlationId,
      { approvalRequestId: input.approvalRequestId },
      input.tenantId,
    ),
    end(outcome: 'approved' | 'rejected' | 'change-requested' | 'expired' | 'blocked'): void {
      approvalOutcomeCounter.add(1, { outcome });
      approvalDecisionDuration.record(performance.now() - startedAt, { outcome });
      span.setAttribute('passos.outcome', outcome);
      span.end();
    },
  };
}

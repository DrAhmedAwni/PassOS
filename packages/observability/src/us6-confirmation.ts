import { metrics } from '@opentelemetry/api';

import { createStructuredLog, startSpan } from './telemetry.js';

const meter = metrics.getMeter('passos.confirmation');

export const confirmationCounter = meter.createCounter('passos.confirmation.results', {
  description: 'Confirmation results by action and safe reason.',
});
export const confirmationExpiryCounter = meter.createCounter('passos.confirmation.expired', {
  description: 'Expired confirmation opportunities and released reservations.',
});
export const duplicateConfirmationCounter = meter.createCounter('passos.confirmation.duplicates', {
  description: 'Duplicate-safe confirmation submissions.',
});
export const movementCounter = meter.createCounter('passos.movement.appended', {
  description: 'Immutable Movements by direction.',
});
export const confirmationDuration = meter.createHistogram('passos.confirmation.duration', {
  unit: 'ms',
  description: 'Confirmation transaction latency.',
});
export const occupancyFreshness = meter.createHistogram('passos.occupancy.freshness', {
  unit: 'ms',
  description: 'Age of occupancy projection relative to its source Movement.',
});
export const reservationLeakCounter = meter.createCounter('passos.confirmation.reservation_leaks', {
  description: 'Pending reservations found beyond confirmation expiry.',
});

export const confirmationAlerts = Object.freeze([
  {
    code: 'CONFIRMATION_EXPIRY_SPIKE',
    condition: 'confirmation expiry rate exceeds the configured site baseline',
    severity: 'medium',
  },
  {
    code: 'RESERVATION_LEAK_DETECTED',
    condition: 'a reservation remains pending beyond opportunity expiry',
    severity: 'critical',
  },
  {
    code: 'OCCUPANCY_PROJECTION_STALE',
    condition: 'projection freshness exceeds its operational threshold',
    severity: 'high',
  },
] as const);

export function observeConfirmation(input: {
  readonly tenantId: string;
  readonly correlationId: string;
  readonly decisionId: string;
}) {
  const startedAt = performance.now();
  const span = startSpan('confirmation.record', input.correlationId, input.tenantId);
  span.setAttribute('passos.decision_id', input.decisionId);
  return {
    log: createStructuredLog(
      'info',
      'confirmation.started',
      input.correlationId,
      { decisionId: input.decisionId },
      input.tenantId,
    ),
    end(result: {
      readonly action: 'ENTRY' | 'EXIT' | 'DID_NOT_ENTER' | 'CANCEL';
      readonly outcome: 'MOVEMENT_RECORDED' | 'RELEASED' | 'BLOCKED';
      readonly reasonCode: string;
      readonly duplicate: boolean;
    }): void {
      const attributes = {
        action: result.action,
        outcome: result.outcome,
        reason_code: result.reasonCode,
      };
      confirmationCounter.add(1, attributes);
      confirmationDuration.record(performance.now() - startedAt, attributes);
      if (result.duplicate) duplicateConfirmationCounter.add(1, attributes);
      if (result.outcome === 'MOVEMENT_RECORDED') {
        movementCounter.add(1, { direction: result.action });
      }
      span.setAttributes({
        'passos.confirmation_action': result.action,
        'passos.confirmation_outcome': result.outcome,
        'passos.reason_code': result.reasonCode,
      });
      span.end();
    },
  };
}

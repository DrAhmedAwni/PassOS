import { metrics } from '@opentelemetry/api';

import { startSpan, type StructuredLog, createStructuredLog } from './telemetry.js';

const meter = metrics.getMeter('passos.configuration');

export const configurationPublicationCounter = meter.createCounter(
  'passos.configuration.publications',
  { description: 'Configuration publication outcomes by safe dimensions.' },
);
export const readinessBlockerHistogram = meter.createHistogram(
  'passos.organization.readiness.blockers',
  { description: 'Count of readiness blockers at evaluation time.' },
);
export const configurationPublicationDuration = meter.createHistogram(
  'passos.configuration.publication.duration',
  { unit: 'ms', description: 'Governed publication duration.' },
);

export const configurationAlerts = Object.freeze([
  {
    code: 'CONFIGURATION_PUBLICATION_FAILURE',
    condition: 'five failures for one tenant in ten minutes',
    severity: 'high',
  },
  {
    code: 'ORGANIZATION_READINESS_STALE',
    condition: 'live organization readiness evidence older than twenty-four hours',
    severity: 'medium',
  },
  {
    code: 'CONFIGURATION_CACHE_STALE',
    condition: 'resolved hash differs from current publication for five minutes',
    severity: 'critical',
  },
] as const);

export function observeConfigurationOperation(input: {
  readonly action: string;
  readonly tenantId: string;
  readonly correlationId: string;
  readonly configurationVersionId?: string;
}): { readonly log: StructuredLog; readonly end: (outcome: 'success' | 'failure') => void } {
  const startedAt = performance.now();
  const span = startSpan(`configuration.${input.action}`, input.correlationId, input.tenantId);
  if (input.configurationVersionId !== undefined) {
    span.setAttribute('passos.configuration_version_id', input.configurationVersionId);
  }
  return {
    log: createStructuredLog(
      'info',
      `configuration.${input.action}.started`,
      input.correlationId,
      { configurationVersionId: input.configurationVersionId },
      input.tenantId,
    ),
    end(outcome): void {
      const duration = performance.now() - startedAt;
      configurationPublicationCounter.add(1, { action: input.action, outcome });
      configurationPublicationDuration.record(duration, { action: input.action, outcome });
      span.setAttribute('passos.outcome', outcome);
      span.end();
    },
  };
}

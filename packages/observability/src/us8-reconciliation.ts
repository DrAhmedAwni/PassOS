import { metrics } from '@opentelemetry/api';

const meter = metrics.getMeter('passos.reconciliation');

export const reconciliationBacklog = meter.createHistogram('passos.reconciliation.backlog');
export const reconciliationOldestAge = meter.createHistogram(
  'passos.reconciliation.oldest_age_seconds',
);
export const reconciliationCorrections = meter.createCounter('passos.reconciliation.corrections');
export const reconciliationConflicts = meter.createCounter('passos.reconciliation.conflicts');
export const occupancyRebuildDuration = meter.createHistogram(
  'passos.reconciliation.occupancy_rebuild_duration_ms',
);
export const reconciliationEvidenceIntegrityFailures = meter.createCounter(
  'passos.reconciliation.evidence_integrity_failures',
);

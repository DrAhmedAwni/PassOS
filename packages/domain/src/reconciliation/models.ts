export const discrepancyTypes = [
  'missing-exit',
  'exit-without-entry',
  'late-offline-sync',
  'duplicate-acceptance',
  'clock-integrity',
  'capacity-divergence',
  'occupancy-divergence',
  'confirmation-timeout',
  'manual-review',
] as const;

export type DiscrepancyType = (typeof discrepancyTypes)[number];

export interface ReconciliationEvidenceLink {
  readonly id: string;
  readonly kind: 'movement' | 'decision' | 'offline-sync' | 'device' | 'confirmation';
  readonly direction?: 'ENTRY' | 'EXIT';
  readonly passId: string;
  readonly late?: boolean;
  readonly duplicateAccepted?: boolean;
  readonly clockInvalid?: boolean;
  readonly capacityConflict?: boolean;
  readonly occupancyConflict?: boolean;
  readonly timedOut?: boolean;
  readonly manualReview?: boolean;
}

export interface ReconciliationCase {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly discrepancyType: DiscrepancyType;
  readonly evidenceIds: readonly string[];
  readonly status: 'open' | 'corrected' | 'dismissed' | 'escalated';
  readonly severity: 'medium' | 'high';
  readonly detectedAt: string;
  readonly freshnessAt: string;
  readonly version: number;
}

export type CorrectionAction =
  'append-entry' | 'append-exit' | 'accept-source' | 'dismiss' | 'escalate';

export interface Correction {
  readonly id: string;
  readonly tenantId: string;
  readonly caseId: string;
  readonly action: CorrectionAction;
  readonly reasonCode: string;
  readonly rationale: string;
  readonly actorId: string;
  readonly occurredAt: string;
  readonly recordedAt: string;
  readonly sourceCaseVersion: number;
  readonly idempotencyKey: string;
}

export function freezeReconciliationCase(value: ReconciliationCase): ReconciliationCase {
  return Object.freeze({ ...value, evidenceIds: Object.freeze([...value.evidenceIds]) });
}

export function freezeCorrection(value: Correction): Correction {
  return Object.freeze({ ...value });
}

export interface IncidentEvidence {
  readonly id: string;
  readonly kind: 'decision' | 'device' | 'shift' | 'operator-note';
  readonly reference: string;
  readonly capturedAt: string;
}

export interface Incident {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointId: string;
  readonly deviceId: string;
  readonly shiftId: string;
  readonly operatorId: string;
  readonly category: string;
  readonly severity: 'low' | 'medium' | 'high' | 'critical';
  readonly summary: string;
  readonly evidence: readonly IncidentEvidence[];
  readonly status: 'open' | 'escalated' | 'closed';
  readonly createdAt: string;
}

export function freezeIncident(value: Incident): Incident {
  return Object.freeze({
    ...value,
    evidence: Object.freeze(value.evidence.map((item) => Object.freeze({ ...item }))),
  });
}

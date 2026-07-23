export interface R1MetricDefinition {
  readonly id: string;
  readonly version: '1.0.0';
  readonly label: string;
  readonly evidenceType:
    'scan-attempt' | 'access-decision' | 'movement' | 'correction' | 'occupancy';
  readonly formula: string;
  readonly exclusions: readonly string[];
  readonly timezone: 'tenant-site';
  readonly freshnessSeconds: number;
  readonly owner: string;
}

export const r1MetricDefinitions: readonly R1MetricDefinition[] = Object.freeze([
  {
    id: 'scan-attempts',
    version: '1.0.0',
    label: 'Scan attempts',
    evidenceType: 'scan-attempt',
    formula: 'count(distinct scan_attempt.id)',
    exclusions: ['synthetic-test'],
    timezone: 'tenant-site',
    freshnessSeconds: 60,
    owner: 'Access Operations',
  },
  {
    id: 'allow-decisions',
    version: '1.0.0',
    label: 'Allow decisions (not attendance)',
    evidenceType: 'access-decision',
    formula: "count(distinct access_decision.id where outcome = 'ALLOW')",
    exclusions: ['superseded-duplicate'],
    timezone: 'tenant-site',
    freshnessSeconds: 60,
    owner: 'Access Policy',
  },
  {
    id: 'confirmed-entries',
    version: '1.0.0',
    label: 'Confirmed entries',
    evidenceType: 'movement',
    formula: "count(distinct movement.id where direction = 'ENTRY')",
    exclusions: ['scan-attempt', 'allow-without-confirmation'],
    timezone: 'tenant-site',
    freshnessSeconds: 60,
    owner: 'Access Operations',
  },
  {
    id: 'confirmed-exits',
    version: '1.0.0',
    label: 'Confirmed exits',
    evidenceType: 'movement',
    formula: "count(distinct movement.id where direction = 'EXIT')",
    exclusions: ['scan-attempt', 'allow-without-confirmation'],
    timezone: 'tenant-site',
    freshnessSeconds: 60,
    owner: 'Access Operations',
  },
  {
    id: 'reconciliation-corrections',
    version: '1.0.0',
    label: 'Governed corrections',
    evidenceType: 'correction',
    formula: 'count(distinct correction.id)',
    exclusions: ['dismissed-without-correction'],
    timezone: 'tenant-site',
    freshnessSeconds: 300,
    owner: 'Access Supervision',
  },
  {
    id: 'current-occupancy',
    version: '1.0.0',
    label: 'Derived current occupancy',
    evidenceType: 'occupancy',
    formula: 'latest occupancy_projection.count by site',
    exclusions: ['unconfirmed-entry', 'unconfirmed-exit'],
    timezone: 'tenant-site',
    freshnessSeconds: 60,
    owner: 'Access Operations',
  },
]);

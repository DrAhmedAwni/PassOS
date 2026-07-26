export interface PlatformPortfolioMetricDefinition {
  readonly id:
    | 'client-count'
    | 'active-client-count'
    | 'qr-passes-created'
    | 'scan-attempts'
    | 'allow-decisions'
    | 'deny-decisions'
    | 'review-decisions'
    | 'confirmed-entries'
    | 'confirmed-exits'
    | 'offline-movements'
    | 'active-scanner-devices';
  readonly version: '1.0.0';
  readonly formula: string;
  readonly evidence: string;
  readonly aggregateOnly: true;
  readonly personalDataExcluded: true;
}

const definition = (
  id: PlatformPortfolioMetricDefinition['id'],
  formula: string,
  evidence: string,
): PlatformPortfolioMetricDefinition => ({
  id,
  version: '1.0.0',
  formula,
  evidence,
  aggregateOnly: true,
  personalDataExcluded: true,
});

export const platformPortfolioMetricDefinitions: readonly PlatformPortfolioMetricDefinition[] =
  Object.freeze([
    definition('client-count', 'count(subscribed tenant)', 'tenants'),
    definition(
      'active-client-count',
      "count(subscribed tenant where lifecycle = 'active')",
      'tenants',
    ),
    definition('qr-passes-created', 'count(pass created in period)', 'passes.created_at'),
    definition('scan-attempts', 'count(scan attempt in period)', 'scan_attempts.occurred_at'),
    definition(
      'allow-decisions',
      "count(access decision where outcome = 'ALLOW')",
      'access_decisions.occurred_at',
    ),
    definition(
      'deny-decisions',
      "count(access decision where outcome = 'DENY')",
      'access_decisions.occurred_at',
    ),
    definition(
      'review-decisions',
      "count(access decision where outcome in 'REVIEW','WARNING','ERROR')",
      'access_decisions.occurred_at',
    ),
    definition(
      'confirmed-entries',
      "count(movement where direction = 'ENTRY')",
      'movements.occurred_at',
    ),
    definition(
      'confirmed-exits',
      "count(movement where direction = 'EXIT')",
      'movements.occurred_at',
    ),
    definition(
      'offline-movements',
      "count(movement where network_mode = 'offline')",
      'movements.occurred_at',
    ),
    definition(
      'active-scanner-devices',
      "count(scanner device where lifecycle = 'approved')",
      'scanner_devices',
    ),
  ]);

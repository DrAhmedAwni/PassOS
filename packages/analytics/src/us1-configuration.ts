export type ConfigurationAnalyticsEventName =
  | 'organization_setup_started'
  | 'configuration_simulated'
  | 'configuration_blocked'
  | 'configuration_published'
  | 'organization_readiness_checked';

export interface ConfigurationAnalyticsEvent {
  readonly name: ConfigurationAnalyticsEventName;
  readonly tenantId: string;
  readonly organizationId?: string;
  readonly configurationVersionId?: string;
  readonly outcome: 'success' | 'blocked' | 'failure';
  readonly blockerCount: number;
  readonly durationMs?: number;
  readonly occurredAt: string;
}

export function configurationAnalyticsEvent(
  input: Omit<ConfigurationAnalyticsEvent, 'occurredAt'>,
): ConfigurationAnalyticsEvent {
  if (input.blockerCount < 0 || !Number.isSafeInteger(input.blockerCount)) {
    throw new Error('INVALID_BLOCKER_COUNT');
  }
  return Object.freeze({ ...input, occurredAt: new Date().toISOString() });
}

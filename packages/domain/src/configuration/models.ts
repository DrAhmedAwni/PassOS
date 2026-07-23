export type ConfigurationScopeKind =
  'platform' | 'tenant' | 'organization' | 'site' | 'access-point';

export interface ConfigurationScope {
  readonly kind: ConfigurationScopeKind;
  readonly id: string;
}

export interface ConfigurationSchema {
  readonly id: string;
  readonly version: number;
  readonly domain: string;
  readonly jsonSchema: Readonly<Record<string, unknown>>;
  readonly securityFloors: Readonly<Record<string, unknown>>;
  readonly maxPayloadBytes: number;
  readonly lifecycle: 'draft' | 'active' | 'archived';
}

export type ConfigurationStatus =
  'draft' | 'validated' | 'review' | 'approved' | 'published' | 'archived';

export interface ConfigurationApproval {
  readonly actorId: string;
  readonly authority: string;
  readonly approvedAt: string;
}

export interface ConfigurationVersion {
  readonly id: string;
  readonly tenantId: string;
  readonly scope: ConfigurationScope;
  readonly schemaId: string;
  readonly schemaVersion: number;
  readonly payload: Readonly<Record<string, unknown>>;
  readonly payloadHash: string;
  readonly status: ConfigurationStatus;
  readonly version: number;
  readonly validationBlockers: readonly string[];
  readonly approvals: readonly ConfigurationApproval[];
  readonly createdAt: string;
  readonly publishedAt?: string;
  readonly rollbackOf?: string;
}

export function configurationSchema(input: ConfigurationSchema): ConfigurationSchema {
  if (input.version < 1 || input.maxPayloadBytes < 1) {
    throw new Error('INVALID_CONFIGURATION_SCHEMA');
  }
  return Object.freeze({
    ...input,
    jsonSchema: Object.freeze({ ...input.jsonSchema }),
    securityFloors: Object.freeze({ ...input.securityFloors }),
  });
}

export function freezeConfigurationVersion(version: ConfigurationVersion): ConfigurationVersion {
  return Object.freeze({
    ...version,
    scope: Object.freeze({ ...version.scope }),
    payload: Object.freeze(structuredClone(version.payload)),
    validationBlockers: Object.freeze([...version.validationBlockers]),
    approvals: Object.freeze(version.approvals.map((approval) => Object.freeze({ ...approval }))),
  });
}

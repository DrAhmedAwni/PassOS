import { createHash, randomUUID } from 'node:crypto';

import {
  freezeConfigurationVersion,
  type ConfigurationStatus,
  type ConfigurationVersion,
} from '@passos/domain';

export interface GovernanceActor {
  readonly actorId: string;
  readonly effectiveAuthority: string;
  readonly correlationId: string;
}

export interface CreateConfigurationDraft extends GovernanceActor {
  readonly tenantId: string;
  readonly scope: ConfigurationVersion['scope'];
  readonly schemaId: string;
  readonly schemaVersion: number;
  readonly payload: Readonly<Record<string, unknown>>;
  readonly expectedParentVersion: number;
}

export interface ConfigurationEvidence {
  readonly tenantId: string;
  readonly configurationVersionId: string;
  readonly action: string;
  readonly actorId: string;
  readonly authority: string;
  readonly correlationId: string;
  readonly occurredAt: string;
}

export class InMemoryConfigurationRepository {
  readonly #versions = new Map<string, ConfigurationVersion>();

  save(version: ConfigurationVersion): ConfigurationVersion {
    const frozen = freezeConfigurationVersion(version);
    this.#versions.set(version.id, frozen);
    return frozen;
  }

  find(id: string, tenantId: string): ConfigurationVersion | undefined {
    const found = this.#versions.get(id);
    return found?.tenantId === tenantId ? found : undefined;
  }

  list(tenantId: string): readonly ConfigurationVersion[] {
    return [...this.#versions.values()].filter((version) => version.tenantId === tenantId);
  }
}

export class ConfigurationGovernanceService {
  readonly #evidence: ConfigurationEvidence[] = [];

  constructor(private readonly repository: InMemoryConfigurationRepository) {}

  createDraft(input: CreateConfigurationDraft): ConfigurationVersion {
    if (input.scope.kind !== 'platform' && input.scope.id.trim().length === 0) {
      throw new Error('CONFIGURATION_SCOPE_REQUIRED');
    }
    const now = new Date().toISOString();
    const draft = this.repository.save({
      id: randomUUID(),
      tenantId: input.tenantId,
      scope: input.scope,
      schemaId: input.schemaId,
      schemaVersion: input.schemaVersion,
      payload: input.payload,
      payloadHash: hashPayload(input.payload),
      status: 'draft',
      version: Math.max(1, input.expectedParentVersion + 1),
      validationBlockers: [],
      approvals: [],
      createdAt: now,
    });
    this.record(draft, 'configuration.draft.created', input);
    return draft;
  }

  get(id: string, tenantId: string): ConfigurationVersion {
    const found = this.repository.find(id, tenantId);
    if (found === undefined) throw new Error('CONFIGURATION_NOT_FOUND');
    return found;
  }

  list(tenantId: string): readonly ConfigurationVersion[] {
    return this.repository.list(tenantId);
  }

  updateDraft(
    id: string,
    tenantId: string,
    expectedVersion: number,
    patch: Readonly<Record<string, unknown>>,
    actor: GovernanceActor,
  ): ConfigurationVersion {
    const current = this.get(id, tenantId);
    if (current.status === 'published') throw new Error('PUBLISHED_CONFIGURATION_IMMUTABLE');
    if (current.status !== 'draft') throw new Error('CONFIGURATION_NOT_EDITABLE');
    if (current.version !== expectedVersion) throw new Error('VERSION_CONFLICT');
    const payload = { ...current.payload, ...patch };
    const updated = this.repository.save({
      ...current,
      payload,
      payloadHash: hashPayload(payload),
      version: current.version + 1,
      validationBlockers: [],
    });
    this.record(updated, 'configuration.draft.updated', actor);
    return updated;
  }

  validate(id: string, tenantId: string, actor: GovernanceActor): ConfigurationVersion {
    const current = this.get(id, tenantId);
    requireStatus(current, 'draft');
    const blockers = configurationBlockers(current.payload);
    const updated = this.repository.save({
      ...current,
      status: blockers.length === 0 ? 'validated' : 'draft',
      validationBlockers: blockers,
      version: current.version + 1,
    });
    this.record(updated, 'configuration.validated', actor);
    return updated;
  }

  simulate(
    id: string,
    tenantId: string,
  ): { readonly eligible: boolean; readonly blockers: readonly string[] } {
    const current = this.get(id, tenantId);
    const blockers = configurationBlockers(current.payload);
    return Object.freeze({ eligible: blockers.length === 0, blockers });
  }

  submitForReview(input: ConfigurationVersion, actor: GovernanceActor): ConfigurationVersion {
    const current = this.get(input.id, input.tenantId);
    return this.transition(current, 'validated', 'review', 'configuration.review.requested', actor);
  }

  approve(input: ConfigurationVersion, actor: GovernanceActor): ConfigurationVersion {
    const current = this.get(input.id, input.tenantId);
    requireStatus(current, 'review');
    const approved = this.repository.save({
      ...current,
      status: 'approved',
      version: current.version + 1,
      approvals: [
        ...current.approvals,
        {
          actorId: actor.actorId,
          authority: actor.effectiveAuthority,
          approvedAt: new Date().toISOString(),
        },
      ],
    });
    this.record(approved, 'configuration.approved', actor);
    return approved;
  }

  publish(id: string, tenantId: string, actor: GovernanceActor): ConfigurationVersion {
    const current = this.get(id, tenantId);
    requireStatus(current, 'approved');
    if (current.approvals.length === 0) throw new Error('CONFIGURATION_APPROVAL_REQUIRED');
    const published = this.repository.save({
      ...current,
      status: 'published',
      version: current.version + 1,
      publishedAt: new Date().toISOString(),
    });
    this.record(published, 'configuration.published', actor);
    return published;
  }

  rollback(id: string, tenantId: string, actor: GovernanceActor): ConfigurationVersion {
    const target = this.get(id, tenantId);
    requireStatus(target, 'published');
    const rollback = this.repository.save({
      ...target,
      id: randomUUID(),
      status: 'published',
      version: target.version + 1,
      approvals: [
        {
          actorId: actor.actorId,
          authority: actor.effectiveAuthority,
          approvedAt: new Date().toISOString(),
        },
      ],
      publishedAt: new Date().toISOString(),
      rollbackOf: target.id,
    });
    this.record(rollback, 'configuration.rollback.published', actor);
    return rollback;
  }

  evidence(tenantId: string): readonly ConfigurationEvidence[] {
    return this.#evidence.filter((event) => event.tenantId === tenantId);
  }

  private transition(
    current: ConfigurationVersion,
    from: ConfigurationStatus,
    to: ConfigurationStatus,
    action: string,
    actor: GovernanceActor,
  ): ConfigurationVersion {
    requireStatus(current, from);
    const updated = this.repository.save({
      ...current,
      status: to,
      version: current.version + 1,
    });
    this.record(updated, action, actor);
    return updated;
  }

  private record(version: ConfigurationVersion, action: string, actor: GovernanceActor): void {
    this.#evidence.push(
      Object.freeze({
        tenantId: version.tenantId,
        configurationVersionId: version.id,
        action,
        actorId: actor.actorId,
        authority: actor.effectiveAuthority,
        correlationId: actor.correlationId,
        occurredAt: new Date().toISOString(),
      }),
    );
  }
}

function requireStatus(version: ConfigurationVersion, expected: ConfigurationStatus): void {
  if (version.status !== expected)
    throw new Error(`CONFIGURATION_STATUS_${expected.toUpperCase()}`);
}

function configurationBlockers(payload: Readonly<Record<string, unknown>>): readonly string[] {
  const blockers: string[] = [];
  if (payload.mfaRequired !== true) blockers.push('SECURITY_FLOOR_MFA_REQUIRED');
  if (payload.auditEnabled !== true) blockers.push('SECURITY_FLOOR_AUDIT_REQUIRED');
  return Object.freeze(blockers);
}

function hashPayload(payload: Readonly<Record<string, unknown>>): string {
  return createHash('sha256').update(stableJson(payload)).digest('hex');
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

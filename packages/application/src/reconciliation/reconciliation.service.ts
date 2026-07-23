import { randomUUID } from 'node:crypto';

import {
  freezeCorrection,
  freezeReconciliationCase,
  type Correction,
  type CorrectionAction,
  type DiscrepancyType,
  type ReconciliationCase,
  type ReconciliationEvidenceLink,
} from '@passos/domain';

interface AuthorityContext {
  readonly tenantId: string;
  readonly actorId: string;
  readonly siteIds: readonly string[];
  readonly permissions: readonly string[];
  readonly stepUpAt: string;
}

interface OccupancyState {
  readonly tenantId: string;
  readonly siteId: string;
  readonly count: number;
  readonly freshnessAt: string;
  readonly confidence: 'confirmed' | 'reconciled';
  readonly sourceCorrectionId?: string;
}

export class InMemoryReconciliationRepository {
  readonly #cases = new Map<string, ReconciliationCase>();
  readonly #evidence = new Map<string, ReconciliationEvidenceLink[]>();
  readonly #corrections = new Map<string, Correction>();
  readonly #idempotency = new Map<string, Correction>();
  readonly #occupancy = new Map<string, OccupancyState>();
  readonly #audit: Readonly<Record<string, unknown>>[] = [];

  appendEvidence(tenantId: string, values: readonly ReconciliationEvidenceLink[]): void {
    const existing = this.#evidence.get(tenantId) ?? [];
    const known = new Set(existing.map((item) => item.id));
    this.#evidence.set(
      tenantId,
      [...existing, ...values.filter((item) => !known.has(item.id))].map((item) =>
        Object.freeze({ ...item }),
      ),
    );
  }

  evidence(tenantId: string): readonly ReconciliationEvidenceLink[] {
    return Object.freeze([...(this.#evidence.get(tenantId) ?? [])]);
  }

  saveCase(value: ReconciliationCase): ReconciliationCase {
    const frozen = freezeReconciliationCase(value);
    this.#cases.set(scopeKey(value.tenantId, value.id), frozen);
    return frozen;
  }

  case(tenantId: string, caseId: string): ReconciliationCase {
    const value = this.#cases.get(scopeKey(tenantId, caseId));
    if (value === undefined) throw new Error('RECONCILIATION_CASE_NOT_FOUND');
    return value;
  }

  caseById(caseId: string): ReconciliationCase | undefined {
    return [...this.#cases.values()].find((item) => item.id === caseId);
  }

  cases(tenantId: string): readonly ReconciliationCase[] {
    return Object.freeze([...this.#cases.values()].filter((item) => item.tenantId === tenantId));
  }

  correctionByIdempotency(tenantId: string, key: string): Correction | undefined {
    return this.#idempotency.get(scopeKey(tenantId, key));
  }

  appendCorrection(value: Correction): Correction {
    const frozen = freezeCorrection(value);
    this.#corrections.set(scopeKey(value.tenantId, value.id), frozen);
    this.#idempotency.set(scopeKey(value.tenantId, value.idempotencyKey), frozen);
    return frozen;
  }

  rebuildOccupancy(tenantId: string, siteId: string, correction: Correction): OccupancyState {
    const previous = this.#occupancy.get(scopeKey(tenantId, siteId));
    const delta =
      correction.action === 'append-entry' ? 1 : correction.action === 'append-exit' ? -1 : 0;
    const state = Object.freeze({
      tenantId,
      siteId,
      count: Math.max(0, (previous?.count ?? 0) + delta),
      freshnessAt: correction.recordedAt,
      confidence: 'reconciled' as const,
      sourceCorrectionId: correction.id,
    });
    this.#occupancy.set(scopeKey(tenantId, siteId), state);
    return state;
  }

  occupancy(tenantId: string, siteId: string): OccupancyState | undefined {
    return this.#occupancy.get(scopeKey(tenantId, siteId));
  }

  appendAudit(value: Readonly<Record<string, unknown>>): void {
    this.#audit.push(Object.freeze({ ...value }));
  }

  auditEvents(): readonly Readonly<Record<string, unknown>>[] {
    return Object.freeze([...this.#audit]);
  }
}

export class ReconciliationService {
  constructor(private readonly repository: InMemoryReconciliationRepository) {}

  detect(input: {
    readonly tenantId: string;
    readonly organizationId: string;
    readonly siteId: string;
    readonly detectedAt: string;
    readonly evidence: readonly ReconciliationEvidenceLink[];
  }): readonly ReconciliationCase[] {
    this.repository.appendEvidence(input.tenantId, input.evidence);
    const findings = detectDiscrepancies(input.evidence);
    return findings.map(({ type, evidenceIds }) =>
      this.repository.saveCase({
        id: randomUUID(),
        tenantId: input.tenantId,
        organizationId: input.organizationId,
        siteId: input.siteId,
        discrepancyType: type,
        evidenceIds,
        status: 'open',
        severity: type === 'clock-integrity' || type === 'capacity-divergence' ? 'high' : 'medium',
        detectedAt: input.detectedAt,
        freshnessAt: input.detectedAt,
        version: 1,
      }),
    );
  }

  list(
    authority: AuthorityContext,
    filter: { readonly siteId: string; readonly cursor?: string; readonly limit?: number },
  ): { readonly items: readonly ReconciliationCase[]; readonly nextCursor?: string } {
    if (!authority.siteIds.includes(filter.siteId)) {
      throw new Error('RECONCILIATION_SITE_SCOPE_DENIED');
    }
    const limit = Math.min(Math.max(filter.limit ?? 50, 1), 100);
    const items = this.repository
      .cases(authority.tenantId)
      .filter((item) => item.siteId === filter.siteId && item.id > (filter.cursor ?? ''))
      .sort((left, right) => left.id.localeCompare(right.id))
      .slice(0, limit);
    const nextCursor = items.length === limit ? items.at(-1)?.id : undefined;
    return Object.freeze({
      items: Object.freeze(items),
      ...(nextCursor === undefined ? {} : { nextCursor }),
    });
  }

  preview(authority: AuthorityContext, caseId: string, action: CorrectionAction) {
    const item = this.authorize(authority, caseId);
    return Object.freeze({
      caseId,
      action,
      previewVersion: item.version,
      occupancyDelta: action === 'append-entry' ? 1 : action === 'append-exit' ? -1 : 0,
      sourceEvidencePreserved: true,
      resultingConfidence: 'reconciled' as const,
    });
  }

  correct(
    authority: AuthorityContext,
    input: {
      readonly caseId: string;
      readonly action: CorrectionAction;
      readonly reasonCode: string;
      readonly rationale: string;
      readonly previewVersion: number;
      readonly idempotencyKey: string;
      readonly occurredAt: string;
      readonly now: string;
    },
  ) {
    const duplicate = this.repository.correctionByIdempotency(
      authority.tenantId,
      input.idempotencyKey,
    );
    if (duplicate !== undefined) {
      const item = this.repository.case(authority.tenantId, duplicate.caseId);
      return Object.freeze({
        correction: duplicate,
        case: item,
        occupancy: this.repository.occupancy(item.tenantId, item.siteId),
      });
    }
    const item = this.authorize(authority, input.caseId);
    if (item.status !== 'open' || item.version !== input.previewVersion) {
      throw new Error('RECONCILIATION_STALE_CONTEXT');
    }
    if (input.reasonCode.trim().length < 3 || input.rationale.trim().length < 8) {
      throw new Error('RECONCILIATION_REASON_REQUIRED');
    }
    const correction = this.repository.appendCorrection({
      id: randomUUID(),
      tenantId: item.tenantId,
      caseId: item.id,
      action: input.action,
      reasonCode: input.reasonCode,
      rationale: input.rationale,
      actorId: authority.actorId,
      occurredAt: input.occurredAt,
      recordedAt: input.now,
      sourceCaseVersion: item.version,
      idempotencyKey: input.idempotencyKey,
    });
    const updated = this.repository.saveCase({
      ...item,
      status:
        input.action === 'dismiss'
          ? 'dismissed'
          : input.action === 'escalate'
            ? 'escalated'
            : 'corrected',
      freshnessAt: input.now,
      version: item.version + 1,
    });
    const occupancy = this.repository.rebuildOccupancy(item.tenantId, item.siteId, correction);
    this.repository.appendAudit({
      action: 'reconciliation.correction.appended',
      tenantId: item.tenantId,
      siteId: item.siteId,
      caseId: item.id,
      correctionId: correction.id,
      actorId: authority.actorId,
      reasonCode: input.reasonCode,
    });
    return Object.freeze({ correction, case: updated, occupancy });
  }

  private authorize(authority: AuthorityContext, caseId: string): ReconciliationCase {
    const item = this.repository.caseById(caseId);
    if (item === undefined) throw new Error('RECONCILIATION_CASE_NOT_FOUND');
    if (item.tenantId !== authority.tenantId) {
      throw new Error('RECONCILIATION_CROSS_TENANT_DENIED');
    }
    if (!authority.siteIds.includes(item.siteId)) {
      throw new Error('RECONCILIATION_SITE_SCOPE_DENIED');
    }
    if (!authority.permissions.includes('reconciliation:correct')) {
      throw new Error('RECONCILIATION_AUTHORITY_REQUIRED');
    }
    if (Date.parse(authority.stepUpAt) < Date.parse(item.detectedAt) - 10 * 60 * 1_000) {
      throw new Error('RECONCILIATION_STEP_UP_REQUIRED');
    }
    return item;
  }
}

function detectDiscrepancies(
  evidence: readonly ReconciliationEvidenceLink[],
): readonly { type: DiscrepancyType; evidenceIds: readonly string[] }[] {
  const result: { type: DiscrepancyType; evidenceIds: readonly string[] }[] = [];
  const byPass = new Map<string, ReconciliationEvidenceLink[]>();
  for (const item of evidence) {
    byPass.set(item.passId, [...(byPass.get(item.passId) ?? []), item]);
    const flags: readonly [boolean | undefined, DiscrepancyType][] = [
      [item.late, 'late-offline-sync'],
      [item.duplicateAccepted, 'duplicate-acceptance'],
      [item.clockInvalid, 'clock-integrity'],
      [item.capacityConflict, 'capacity-divergence'],
      [item.occupancyConflict, 'occupancy-divergence'],
      [item.timedOut, 'confirmation-timeout'],
      [item.manualReview, 'manual-review'],
    ];
    for (const [active, type] of flags) {
      if (active) result.push({ type, evidenceIds: [item.id] });
    }
  }
  for (const items of byPass.values()) {
    const entries = items.filter((item) => item.direction === 'ENTRY');
    const exits = items.filter((item) => item.direction === 'EXIT');
    if (entries.length > exits.length) {
      result.push({ type: 'missing-exit', evidenceIds: entries.map((item) => item.id) });
    }
    if (exits.length > entries.length) {
      result.push({
        type: 'exit-without-entry',
        evidenceIds: exits.map((item) => item.id),
      });
    }
  }
  return result;
}

function scopeKey(...parts: readonly string[]): string {
  return parts.map(encodeURIComponent).join(':');
}

import { randomUUID } from 'node:crypto';

import {
  freezeIncident,
  freezeOverride,
  freezeRestriction,
  freezeReviewCase,
  type Incident,
  type OverrideDecision,
  type Restriction,
  type ReviewCase,
  type WarningAcknowledgment,
} from '@passos/domain';

export interface ExceptionAuthority {
  readonly tenantId: string;
  readonly actorId: string;
  readonly permissions: readonly string[];
  readonly siteIds: readonly string[];
  readonly stepUpAt?: string;
}

export class InMemoryExceptionRepository {
  readonly #restrictions = new Map<string, Restriction>();
  readonly #reviews = new Map<string, ReviewCase>();
  readonly #warnings = new Map<string, WarningAcknowledgment>();
  readonly #overrides = new Map<string, OverrideDecision>();
  readonly #incidents = new Map<string, Incident>();
  readonly #audit: Readonly<Record<string, unknown>>[] = [];

  saveRestriction(value: Restriction) {
    const frozen = freezeRestriction(value);
    this.#restrictions.set(frozen.id, frozen);
    return frozen;
  }
  restrictions(tenantId: string) {
    return [...this.#restrictions.values()].filter((item) => item.tenantId === tenantId);
  }
  restriction(tenantId: string, id: string) {
    const value = this.#restrictions.get(id);
    if (value?.tenantId !== tenantId) throw new Error('RESTRICTION_NOT_AVAILABLE');
    return value;
  }
  saveReview(value: ReviewCase) {
    const frozen = freezeReviewCase(value);
    this.#reviews.set(frozen.id, frozen);
    return frozen;
  }
  review(tenantId: string, id: string) {
    const value = this.#reviews.get(id);
    if (value?.tenantId !== tenantId) throw new Error('REVIEW_NOT_AVAILABLE');
    return value;
  }
  saveWarning(value: WarningAcknowledgment) {
    const existing = this.#warnings.get(`${value.tenantId}:${value.idempotencyKey}`);
    if (existing !== undefined) return existing;
    const frozen = Object.freeze({ ...value });
    this.#warnings.set(`${value.tenantId}:${value.idempotencyKey}`, frozen);
    return frozen;
  }
  saveOverride(value: OverrideDecision) {
    const frozen = freezeOverride(value);
    this.#overrides.set(frozen.id, frozen);
    return frozen;
  }
  saveIncident(value: Incident) {
    const frozen = freezeIncident(value);
    this.#incidents.set(frozen.id, frozen);
    return frozen;
  }
  incidents(tenantId: string) {
    return [...this.#incidents.values()].filter((item) => item.tenantId === tenantId);
  }
  audit(value: Readonly<Record<string, unknown>>) {
    this.#audit.push(Object.freeze({ ...value }));
  }
  auditEvents() {
    return Object.freeze([...this.#audit]);
  }
}

export class ExceptionManagementService {
  constructor(private readonly repository: InMemoryExceptionRepository) {}

  createRestriction(authority: ExceptionAuthority, input: Omit<Restriction, 'id' | 'tenantId'>) {
    this.authorize(authority, 'restrictions:manage', input.siteId);
    return this.repository.saveRestriction({
      id: randomUUID(),
      tenantId: authority.tenantId,
      ...input,
    });
  }

  evaluate(input: {
    tenantId: string;
    siteId: string;
    subjectDigest: string;
    now: string;
    canViewSensitive: boolean;
  }) {
    const active = this.repository
      .restrictions(input.tenantId)
      .filter(
        (item) =>
          item.status === 'active' &&
          item.subjectDigest === input.subjectDigest &&
          (item.siteId === undefined || item.siteId === input.siteId) &&
          Date.parse(item.effectiveAt) <= Date.parse(input.now) &&
          (item.expiresAt === undefined || Date.parse(item.expiresAt) > Date.parse(input.now)),
      )
      .sort((left, right) => precedence(left.effect) - precedence(right.effect));
    const governing = active[0];
    if (governing === undefined)
      return Object.freeze({ outcome: 'ALLOW' as const, restrictions: [] });
    return Object.freeze({
      outcome:
        governing.effect === 'deny'
          ? ('DENY' as const)
          : governing.effect === 'review'
            ? ('REVIEW' as const)
            : ('WARNING' as const),
      reasonCode: governing.reasonCode,
      operatorMessageKey: governing.operatorMessageKey,
      ...(input.canViewSensitive && governing.sensitiveDetail !== undefined
        ? { sensitiveDetail: governing.sensitiveDetail }
        : {}),
      restrictions: active.map((item) => item.id),
    });
  }

  openReview(input: {
    tenantId: string;
    organizationId: string;
    siteId: string;
    decisionId: string;
    restrictionIds: readonly string[];
    supervisorAvailable: boolean;
    now: string;
  }): ReviewCase {
    return this.repository.saveReview({
      id: randomUUID(),
      tenantId: input.tenantId,
      organizationId: input.organizationId,
      siteId: input.siteId,
      decisionId: input.decisionId,
      restrictionIds: input.restrictionIds,
      status: input.supervisorAvailable ? 'waiting' : 'escalated',
      createdAt: input.now,
      expiresAt: new Date(Date.parse(input.now) + 5 * 60_000).toISOString(),
    });
  }

  acknowledgeWarning(input: {
    tenantId: string;
    restrictionId: string;
    decisionId: string;
    operatorId: string;
    idempotencyKey: string;
    now: string;
  }) {
    return this.repository.saveWarning({
      id: randomUUID(),
      tenantId: input.tenantId,
      restrictionId: input.restrictionId,
      decisionId: input.decisionId,
      operatorId: input.operatorId,
      acknowledgedAt: input.now,
      idempotencyKey: input.idempotencyKey,
    });
  }

  decideReview(
    authority: ExceptionAuthority,
    input: {
      reviewCaseId: string;
      action: 'allow-once' | 'deny';
      reason: string;
      approverId?: string;
      now: string;
    },
  ) {
    const review = this.repository.review(authority.tenantId, input.reviewCaseId);
    this.authorize(authority, 'reviews:decide', review.siteId);
    this.requireStepUp(authority, input.now);
    if (review.status !== 'waiting' || Date.parse(review.expiresAt) <= Date.parse(input.now)) {
      throw new Error('REVIEW_NOT_DECIDABLE');
    }
    if (input.reason.trim().length < 8) throw new Error('REVIEW_REASON_REQUIRED');
    const restriction = this.repository.restriction(authority.tenantId, review.restrictionIds[0]!);
    if (input.action === 'allow-once') {
      if (!restriction.allowOverride || restriction.effect === 'deny') {
        throw new Error('OVERRIDE_PROHIBITED');
      }
      if (restriction.overrideApprovalRequired && input.approverId === undefined) {
        throw new Error('OVERRIDE_APPROVAL_REQUIRED');
      }
    }
    const override = this.repository.saveOverride({
      id: randomUUID(),
      tenantId: authority.tenantId,
      reviewCaseId: review.id,
      restrictionId: restriction.id,
      supervisorId: authority.actorId,
      action: input.action,
      reason: input.reason.trim(),
      ...(input.approverId === undefined ? {} : { approvedBy: input.approverId }),
      effectiveAt: input.now,
      expiresAt: new Date(Date.parse(input.now) + 5 * 60_000).toISOString(),
      recordedAt: input.now,
    });
    const updated = this.repository.saveReview({
      ...review,
      status: input.action === 'allow-once' ? 'approved' : 'denied',
      outcomeAt: input.now,
      supervisorId: authority.actorId,
      outcomeReason: input.reason.trim(),
    });
    this.repository.audit({
      action: 'review.decided',
      tenantId: authority.tenantId,
      reviewCaseId: review.id,
      overrideId: override.id,
      actorId: authority.actorId,
      occurredAt: input.now,
    });
    return Object.freeze({ review: updated, override });
  }

  captureIncident(
    authority: ExceptionAuthority,
    input: Omit<Incident, 'id' | 'tenantId' | 'status' | 'createdAt'> & { now: string },
  ) {
    this.authorize(authority, 'incidents:create', input.siteId);
    if (input.summary.trim().length < 8 || input.summary.length > 500) {
      throw new Error('INCIDENT_SUMMARY_INVALID');
    }
    if (JSON.stringify(input.evidence).toLowerCase().includes('presentation')) {
      throw new Error('INCIDENT_SENSITIVE_EVIDENCE_PROHIBITED');
    }
    const incident = this.repository.saveIncident({
      id: randomUUID(),
      tenantId: authority.tenantId,
      organizationId: input.organizationId,
      siteId: input.siteId,
      accessPointId: input.accessPointId,
      deviceId: input.deviceId,
      shiftId: input.shiftId,
      operatorId: input.operatorId,
      category: input.category,
      severity: input.severity,
      summary: input.summary.trim(),
      evidence: input.evidence,
      status: input.severity === 'critical' ? 'escalated' : 'open',
      createdAt: input.now,
    });
    this.repository.audit({
      action: 'incident.created',
      tenantId: authority.tenantId,
      incidentId: incident.id,
      actorId: authority.actorId,
      occurredAt: input.now,
    });
    return incident;
  }

  private authorize(authority: ExceptionAuthority, permission: string, siteId?: string) {
    if (!authority.permissions.includes(permission))
      throw new Error('EXCEPTION_AUTHORITY_REQUIRED');
    if (siteId !== undefined && !authority.siteIds.includes(siteId)) {
      throw new Error('EXCEPTION_SITE_SCOPE_DENIED');
    }
  }

  private requireStepUp(authority: ExceptionAuthority, now: string) {
    if (
      authority.stepUpAt === undefined ||
      Date.parse(authority.stepUpAt) < Date.parse(now) - 10 * 60_000
    ) {
      throw new Error('EXCEPTION_STEP_UP_REQUIRED');
    }
  }
}

function precedence(effect: Restriction['effect']) {
  return effect === 'deny' ? 0 : effect === 'review' ? 1 : 2;
}

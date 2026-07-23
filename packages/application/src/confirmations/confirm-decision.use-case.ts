import { randomUUID } from 'node:crypto';

import {
  freezeConfirmation,
  freezeConfirmationOpportunity,
  freezeMovement,
  freezeOccupancyProjection,
  freezeOpenEntry,
  type Confirmation,
  type ConfirmationAction,
  type ConfirmationOpportunity,
  type Movement,
  type OccupancyProjection,
  type OpenEntry,
  type Pass,
} from '@passos/domain';

import type { AuditEvent } from '../audit/audit.js';
import type { InMemoryPassRepository } from '../passes/pass-issuance.service.js';
import type {
  ConfirmationOpportunityWriter,
  InMemoryScanDecisionRepository,
  ScannerOperatingContext,
  ScannerSecurityDirectory,
} from '../scanning/validate-presentation.use-case.js';
import type { OutboxEvent } from '../outbox/outbox.js';

export interface ConfirmationEnvelope {
  readonly confirmationId: string;
  readonly decisionId: string;
  readonly action: ConfirmationAction;
  readonly result: Confirmation['result'];
  readonly reasonCode: string;
  readonly movementId?: string;
  readonly occupancyCount: number;
  readonly correlationId: string;
}

interface ConfirmationBundle {
  readonly confirmation: Confirmation;
  readonly movement?: Movement;
  readonly audit: AuditEvent;
  readonly outbox: OutboxEvent;
}

interface ConfirmationSubmission {
  readonly tenantId: string;
  readonly decisionId: string;
  readonly clientConfirmationId: string;
  readonly duplicate: boolean;
  readonly recordedAt: string;
}

export class ConfirmationConflictError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export class InMemoryConfirmationMovementRepository implements ConfirmationOpportunityWriter {
  readonly #opportunities = new Map<string, ConfirmationOpportunity>();
  readonly #decisionOpportunity = new Map<string, string>();
  readonly #confirmations = new Map<string, Confirmation>();
  readonly #idempotency = new Map<string, string>();
  readonly #movements = new Map<string, Movement>();
  readonly #openEntries = new Map<string, OpenEntry>();
  readonly #occupancy = new Map<string, OccupancyProjection>();
  readonly #audit: AuditEvent[] = [];
  readonly #outbox: OutboxEvent[] = [];
  readonly #submissions: ConfirmationSubmission[] = [];
  readonly #lockTails = new Map<string, Promise<void>>();
  #movementPosition = 0;

  openForDecision(input: { readonly opportunity: ConfirmationOpportunity }): void {
    const frozen = freezeConfirmationOpportunity(input.opportunity);
    this.#opportunities.set(frozen.id, frozen);
    this.#decisionOpportunity.set(scopeKey(frozen.tenantId, frozen.decisionId), frozen.id);
  }

  opportunityForDecision(tenantId: string, decisionId: string): ConfirmationOpportunity {
    const id = this.#decisionOpportunity.get(scopeKey(tenantId, decisionId));
    const opportunity = id === undefined ? undefined : this.#opportunities.get(id);
    if (opportunity?.tenantId !== tenantId) {
      throw new ConfirmationConflictError('CONFIRMATION_OPPORTUNITY_NOT_AVAILABLE');
    }
    return opportunity;
  }

  findByIdempotency(tenantId: string, clientConfirmationId: string): Confirmation | undefined {
    const id = this.#idempotency.get(scopeKey(tenantId, clientConfirmationId));
    return id === undefined ? undefined : this.#confirmations.get(id);
  }

  async withOpportunityLock<T>(opportunityId: string, work: () => Promise<T> | T): Promise<T> {
    const previous = this.#lockTails.get(opportunityId) ?? Promise.resolve();
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const tail = previous.then(() => gate);
    this.#lockTails.set(opportunityId, tail);
    await previous;
    try {
      return await work();
    } finally {
      release();
      if (this.#lockTails.get(opportunityId) === tail) {
        this.#lockTails.delete(opportunityId);
      }
    }
  }

  complete(opportunity: ConfirmationOpportunity, bundle: ConfirmationBundle): ConfirmationEnvelope {
    const frozenConfirmation = freezeConfirmation(bundle.confirmation);
    this.#confirmations.set(frozenConfirmation.id, frozenConfirmation);
    this.#idempotency.set(
      scopeKey(frozenConfirmation.tenantId, frozenConfirmation.clientConfirmationId),
      frozenConfirmation.id,
    );
    this.#submissions.push(
      Object.freeze({
        tenantId: frozenConfirmation.tenantId,
        decisionId: frozenConfirmation.decisionId,
        clientConfirmationId: frozenConfirmation.clientConfirmationId,
        duplicate: false,
        recordedAt: frozenConfirmation.recordedAt,
      }),
    );
    if (bundle.movement !== undefined) {
      const movement = freezeMovement({
        ...bundle.movement,
        sourcePosition: ++this.#movementPosition,
      });
      this.#movements.set(movement.id, movement);
      this.updateOccupancy(opportunity, movement);
    }
    this.#opportunities.set(
      opportunity.id,
      freezeConfirmationOpportunity({
        ...opportunity,
        status: bundle.confirmation.result === 'BLOCKED' ? 'blocked' : 'completed',
        completedAt: bundle.confirmation.recordedAt,
        version: opportunity.version + 1,
      }),
    );
    this.#audit.push(Object.freeze({ ...bundle.audit }));
    this.#outbox.push(
      Object.freeze({
        ...bundle.outbox,
        payload: Object.freeze({ ...bundle.outbox.payload }),
      }),
    );
    return this.toEnvelope(frozenConfirmation);
  }

  expireDue(now: Date): readonly ConfirmationOpportunity[] {
    const expired: ConfirmationOpportunity[] = [];
    for (const opportunity of this.#opportunities.values()) {
      if (opportunity.status === 'pending' && Date.parse(opportunity.expiresAt) <= now.getTime()) {
        const next = freezeConfirmationOpportunity({
          ...opportunity,
          status: 'expired',
          completedAt: now.toISOString(),
          version: opportunity.version + 1,
        });
        this.#opportunities.set(next.id, next);
        expired.push(next);
      }
    }
    return expired;
  }

  opportunities(tenantId: string): readonly ConfirmationOpportunity[] {
    return [...this.#opportunities.values()].filter((item) => item.tenantId === tenantId);
  }

  confirmations(tenantId: string): readonly Confirmation[] {
    return [...this.#confirmations.values()].filter((item) => item.tenantId === tenantId);
  }

  movements(tenantId: string): readonly Movement[] {
    return [...this.#movements.values()].filter((item) => item.tenantId === tenantId);
  }

  openEntries(tenantId: string): readonly OpenEntry[] {
    return [...this.#openEntries.values()].filter((item) => item.tenantId === tenantId);
  }

  occupancy(tenantId: string): readonly OccupancyProjection[] {
    return [...this.#occupancy.values()].filter((item) => item.tenantId === tenantId);
  }

  auditEvents(tenantId: string): readonly AuditEvent[] {
    return this.#audit.filter((item) => item.tenantId === tenantId);
  }

  outboxEvents(tenantId: string): readonly OutboxEvent[] {
    return this.#outbox.filter((item) => item.tenantId === tenantId);
  }

  recordDuplicate(confirmation: Confirmation, recordedAt: string): void {
    this.#submissions.push(
      Object.freeze({
        tenantId: confirmation.tenantId,
        decisionId: confirmation.decisionId,
        clientConfirmationId: confirmation.clientConfirmationId,
        duplicate: true,
        recordedAt,
      }),
    );
  }

  submissions(tenantId: string): readonly ConfirmationSubmission[] {
    return this.#submissions.filter((item) => item.tenantId === tenantId);
  }

  envelope(confirmation: Confirmation): ConfirmationEnvelope {
    return this.toEnvelope(confirmation);
  }

  private toEnvelope(confirmation: Confirmation): ConfirmationEnvelope {
    const opportunity = this.opportunityForDecision(confirmation.tenantId, confirmation.decisionId);
    const projection = this.#occupancy.get(occupancyKey(opportunity));
    return Object.freeze({
      confirmationId: confirmation.id,
      decisionId: confirmation.decisionId,
      action: confirmation.action,
      result: confirmation.result,
      reasonCode: confirmation.reasonCode,
      ...(confirmation.movementId === undefined ? {} : { movementId: confirmation.movementId }),
      occupancyCount: projection?.count ?? 0,
      correlationId: confirmation.correlationId,
    });
  }

  private updateOccupancy(opportunity: ConfirmationOpportunity, movement: Movement): void {
    if (movement.direction === 'ENTRY') {
      const openEntry = freezeOpenEntry({
        id: randomUUID(),
        tenantId: opportunity.tenantId,
        organizationId: opportunity.organizationId,
        siteId: opportunity.siteId,
        accessPointId: opportunity.accessPointId,
        identityId: opportunity.identityId,
        passId: opportunity.passId,
        entryMovementId: movement.id,
        openedAt: movement.occurredAt,
      });
      this.#openEntries.set(openEntry.id, openEntry);
    } else {
      const open = [...this.#openEntries.values()].find(
        (item) => item.tenantId === opportunity.tenantId && item.passId === opportunity.passId,
      );
      if (open !== undefined) this.#openEntries.delete(open.id);
    }
    const key = occupancyKey(opportunity);
    const current = this.#occupancy.get(key);
    const count = [...this.#openEntries.values()].filter(
      (item) =>
        item.tenantId === opportunity.tenantId &&
        item.organizationId === opportunity.organizationId &&
        item.siteId === opportunity.siteId,
    ).length;
    this.#occupancy.set(
      key,
      freezeOccupancyProjection({
        id: current?.id ?? randomUUID(),
        tenantId: opportunity.tenantId,
        organizationId: opportunity.organizationId,
        siteId: opportunity.siteId,
        accessPointId: opportunity.accessPointId,
        count,
        sourceMovementPosition: movement.sourcePosition,
        freshnessAt: movement.recordedAt,
        confidence: 'confirmed',
        version: (current?.version ?? 0) + 1,
      }),
    );
  }
}

export class ConfirmDecisionUseCase {
  constructor(
    private readonly repository: InMemoryConfirmationMovementRepository,
    private readonly scans: InMemoryScanDecisionRepository,
    private readonly passes: InMemoryPassRepository,
    private readonly security: ScannerSecurityDirectory,
  ) {}

  async confirm(input: {
    readonly tenantId: string;
    readonly decisionId: string;
    readonly action: ConfirmationAction;
    readonly clientConfirmationId: string;
    readonly deviceProof: string;
    readonly accessPointId: string;
    readonly operatorShiftId: string;
    readonly direction: 'entry' | 'exit';
    readonly confirmedAt: string;
    readonly correlationId: string;
    readonly now?: Date;
  }): Promise<ConfirmationEnvelope> {
    const existing = this.repository.findByIdempotency(input.tenantId, input.clientConfirmationId);
    if (existing !== undefined) {
      if (existing.decisionId !== input.decisionId) {
        throw new ConfirmationConflictError('IDEMPOTENCY_KEY_REUSED');
      }
      this.repository.recordDuplicate(existing, (input.now ?? new Date()).toISOString());
      return this.repository.envelope(existing);
    }
    const opportunity = this.repository.opportunityForDecision(input.tenantId, input.decisionId);
    return this.repository.withOpportunityLock(opportunity.id, () => this.confirmLocked(input));
  }

  private confirmLocked(input: {
    readonly tenantId: string;
    readonly decisionId: string;
    readonly action: ConfirmationAction;
    readonly clientConfirmationId: string;
    readonly deviceProof: string;
    readonly accessPointId: string;
    readonly operatorShiftId: string;
    readonly direction: 'entry' | 'exit';
    readonly confirmedAt: string;
    readonly correlationId: string;
    readonly now?: Date;
  }): ConfirmationEnvelope {
    const duplicate = this.repository.findByIdempotency(input.tenantId, input.clientConfirmationId);
    if (duplicate !== undefined) {
      this.repository.recordDuplicate(duplicate, (input.now ?? new Date()).toISOString());
      return this.repository.envelope(duplicate);
    }
    const opportunity = this.repository.opportunityForDecision(input.tenantId, input.decisionId);
    if (opportunity.status !== 'pending') {
      throw new ConfirmationConflictError(
        opportunity.status === 'expired'
          ? 'CONFIRMATION_OPPORTUNITY_EXPIRED'
          : 'CONFIRMATION_ALREADY_COMPLETED',
      );
    }
    const now = input.now ?? new Date();
    if (Date.parse(opportunity.expiresAt) <= now.getTime()) {
      this.scans.updateReservation(
        input.tenantId,
        opportunity.reservationId,
        'expired',
        now.toISOString(),
      );
      this.repository.expireDue(now);
      throw new ConfirmationConflictError('CONFIRMATION_OPPORTUNITY_EXPIRED');
    }
    const expectedAction = opportunity.direction === 'entry' ? 'ENTRY' : 'EXIT';
    if (
      input.direction !== opportunity.direction ||
      ((input.action === 'ENTRY' || input.action === 'EXIT') && input.action !== expectedAction) ||
      !opportunity.permittedActions.includes(input.action)
    ) {
      throw new ConfirmationConflictError('CONFIRMATION_DIRECTION_MISMATCH');
    }
    const security = this.security.resolve(input);
    const contextValid =
      security.deviceApproved &&
      security.operatorAuthorized &&
      security.shiftActive &&
      security.accessPointId === opportunity.accessPointId &&
      security.direction === opportunity.direction;
    const pass = safePass(this.passes, input.tenantId, opportunity.passId);
    const blockedReason = !contextValid
      ? 'CONFIRMATION_CONTEXT_CHANGED'
      : pass?.status !== 'active'
        ? 'PASS_REVOKED'
        : undefined;
    const movementAction = input.action === 'ENTRY' || input.action === 'EXIT';
    const confirmationId = randomUUID();
    const movementId = movementAction && blockedReason === undefined ? randomUUID() : undefined;
    const result =
      blockedReason !== undefined
        ? ('BLOCKED' as const)
        : movementAction
          ? ('MOVEMENT_RECORDED' as const)
          : ('RELEASED' as const);
    const reasonCode =
      blockedReason ??
      (input.action === 'ENTRY'
        ? 'ENTRY_CONFIRMED'
        : input.action === 'EXIT'
          ? 'EXIT_CONFIRMED'
          : input.action === 'DID_NOT_ENTER'
            ? 'DID_NOT_ENTER_RECORDED'
            : 'CONFIRMATION_CANCELLED');
    const confirmation: Confirmation = {
      id: confirmationId,
      tenantId: input.tenantId,
      opportunityId: opportunity.id,
      decisionId: input.decisionId,
      deviceId: security.deviceId,
      operatorId: security.operatorId,
      operatorShiftId: input.operatorShiftId,
      action: input.action,
      clientConfirmationId: input.clientConfirmationId,
      result,
      reasonCode,
      ...(movementId === undefined ? {} : { movementId }),
      occurredAt: input.confirmedAt,
      recordedAt: now.toISOString(),
      correlationId: input.correlationId,
    };
    const movement =
      movementId === undefined
        ? undefined
        : ({
            id: movementId,
            tenantId: input.tenantId,
            organizationId: opportunity.organizationId,
            siteId: opportunity.siteId,
            accessPointId: opportunity.accessPointId,
            identityId: opportunity.identityId,
            passId: opportunity.passId,
            confirmationId,
            decisionId: input.decisionId,
            direction: input.action as 'ENTRY' | 'EXIT',
            occurredAt: input.confirmedAt,
            recordedAt: now.toISOString(),
            deviceId: security.deviceId,
            operatorShiftId: input.operatorShiftId,
            networkMode: 'online',
            sourcePosition: 0,
            correlationId: input.correlationId,
          } satisfies Movement);
    this.scans.updateReservation(
      input.tenantId,
      opportunity.reservationId,
      result === 'MOVEMENT_RECORDED' ? 'confirmed' : 'released',
      now.toISOString(),
    );
    return this.repository.complete(opportunity, {
      confirmation,
      ...(movement === undefined ? {} : { movement }),
      audit: confirmationAudit(confirmation, security),
      outbox: confirmationOutbox(confirmation),
    });
  }
}

function confirmationAudit(
  confirmation: Confirmation,
  security: ScannerOperatingContext,
): AuditEvent {
  return {
    tenantId: confirmation.tenantId,
    actorId: confirmation.operatorId,
    effectiveAuthority: 'movement.confirm',
    scope: `${security.siteId}:${security.accessPointId}:${security.direction}`,
    source: 'scanner-app',
    action: 'confirmation.recorded',
    target: `confirmation:${confirmation.id}`,
    reason: confirmation.reasonCode,
    correlationId: confirmation.correlationId,
    outcome: confirmation.result === 'BLOCKED' ? 'denied' : 'success',
    occurredAt: confirmation.occurredAt,
    recordedAt: confirmation.recordedAt,
    after: {
      decisionId: confirmation.decisionId,
      action: confirmation.action,
      result: confirmation.result,
      ...(confirmation.movementId === undefined ? {} : { movementId: confirmation.movementId }),
    },
  };
}

function confirmationOutbox(confirmation: Confirmation): OutboxEvent {
  return {
    id: randomUUID(),
    eventName: 'confirmation.recorded',
    eventVersion: 1,
    tenantId: confirmation.tenantId,
    correlationId: confirmation.correlationId,
    idempotencyKey: confirmation.clientConfirmationId,
    occurredAt: confirmation.recordedAt,
    payload: Object.freeze({
      confirmationId: confirmation.id,
      decisionId: confirmation.decisionId,
      action: confirmation.action,
      result: confirmation.result,
      ...(confirmation.movementId === undefined ? {} : { movementId: confirmation.movementId }),
    }),
  };
}

function safePass(
  repository: InMemoryPassRepository,
  tenantId: string,
  passId: string,
): Pass | undefined {
  try {
    return repository.get(tenantId, passId);
  } catch {
    return undefined;
  }
}

function scopeKey(...parts: readonly string[]): string {
  return parts.map(encodeURIComponent).join(':');
}

function occupancyKey(value: {
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
}): string {
  return scopeKey(value.tenantId, value.organizationId, value.siteId);
}

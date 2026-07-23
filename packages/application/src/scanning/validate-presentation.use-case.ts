import { createHash, randomUUID } from 'node:crypto';

import {
  evaluateAccess,
  freezeAccessDecision,
  freezeCredentialUsageReservation,
  freezeScanAttempt,
  type AccessDecision,
  type CredentialUsageReservation,
  type ConfirmationOpportunity,
  type Pass,
  type QrCredential,
  type ScanAttempt,
} from '@passos/domain';

import type { AuditEvent } from '../audit/audit.js';
import type { CredentialTokenService } from '../credentials/credential-token.service.js';
import { validToken } from '../credentials/credential-token.service.js';
import type {
  InMemoryCredentialRepository,
  InMemoryPassRepository,
} from '../passes/pass-issuance.service.js';
import type { OutboxEvent } from '../outbox/outbox.js';

export interface ScannerOperatingContext {
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointId: string;
  readonly direction: 'entry' | 'exit';
  readonly deviceId: string;
  readonly operatorId: string;
  readonly operatorShiftId: string;
  readonly deviceApproved: boolean;
  readonly operatorAuthorized: boolean;
  readonly shiftActive: boolean;
}

interface StoredScannerOperatingContext extends ScannerOperatingContext {
  readonly deviceProofDigest: string;
}

export class ScannerSecurityDirectory {
  readonly #contexts = new Map<string, StoredScannerOperatingContext>();

  configure(context: ScannerOperatingContext & { readonly deviceProof: string }): void {
    this.#contexts.set(key(context.tenantId, context.operatorShiftId), {
      ...context,
      deviceProofDigest: digest(context.deviceProof),
    });
  }

  resolve(input: {
    readonly tenantId: string;
    readonly operatorShiftId: string;
    readonly deviceProof: string;
    readonly accessPointId: string;
    readonly direction: 'entry' | 'exit';
  }): ScannerOperatingContext {
    const configured = this.#contexts.get(key(input.tenantId, input.operatorShiftId));
    if (configured === undefined) {
      return {
        tenantId: input.tenantId,
        organizationId: 'unavailable',
        siteId: 'unavailable',
        accessPointId: input.accessPointId,
        direction: input.direction,
        deviceId: 'unavailable',
        operatorId: 'unavailable',
        operatorShiftId: input.operatorShiftId,
        deviceApproved: false,
        operatorAuthorized: false,
        shiftActive: false,
      };
    }
    return {
      tenantId: configured.tenantId,
      organizationId: configured.organizationId,
      siteId: configured.siteId,
      accessPointId: configured.accessPointId,
      direction: configured.direction,
      deviceId: configured.deviceId,
      operatorId: configured.operatorId,
      operatorShiftId: configured.operatorShiftId,
      deviceApproved:
        configured.deviceApproved && configured.deviceProofDigest === digest(input.deviceProof),
      operatorAuthorized: configured.operatorAuthorized,
      shiftActive:
        configured.shiftActive &&
        configured.accessPointId === input.accessPointId &&
        configured.direction === input.direction,
    };
  }
}

export interface ScanPolicyContext {
  readonly policyVersionId: string;
  readonly configurationVersionId: string;
  readonly configurationValid: boolean;
  readonly dependencyHealthy: boolean;
  readonly identityActive: boolean;
  readonly relationshipActive: boolean;
  readonly restriction: 'none' | 'deny' | 'review' | 'warning';
  readonly policyActive: boolean;
}

export class ScanPolicyContextProvider {
  readonly #contexts = new Map<string, ScanPolicyContext>();
  #systemHealth = { dependencyHealthy: true, configurationValid: true };

  configure(
    tenantId: string,
    passId: string,
    input: Partial<ScanPolicyContext>,
  ): ScanPolicyContext {
    const context = Object.freeze({
      ...defaultPolicyContext(),
      ...this.#systemHealth,
      ...input,
    });
    this.#contexts.set(key(tenantId, passId), context);
    return context;
  }

  setSystemHealth(input: {
    readonly dependencyHealthy: boolean;
    readonly configurationValid: boolean;
  }): void {
    this.#systemHealth = { ...input };
  }

  get(tenantId: string, passId?: string): ScanPolicyContext {
    const configured = passId === undefined ? undefined : this.#contexts.get(key(tenantId, passId));
    return Object.freeze({
      ...defaultPolicyContext(),
      ...configured,
      ...this.#systemHealth,
    });
  }
}

export interface ScanDecisionEnvelope {
  readonly decisionId: string;
  readonly scanAttemptId: string;
  readonly outcome: AccessDecision['outcome'];
  readonly reasonCode: string;
  readonly operatorMessageKey: string;
  readonly confirmationRequired: boolean;
  readonly expiresAt: string;
  readonly correlationId: string;
  readonly policyVersionId: string;
}

interface ScanTransactionBundle {
  readonly attempt: ScanAttempt;
  readonly decision: AccessDecision;
  readonly reservation?: CredentialUsageReservation;
  readonly audit: AuditEvent;
  readonly outbox: OutboxEvent;
}

export interface ConfirmationOpportunityWriter {
  openForDecision(input: { readonly opportunity: ConfirmationOpportunity }): void;
}

export class InMemoryScanDecisionRepository {
  readonly #attempts = new Map<string, ScanAttempt>();
  readonly #decisions = new Map<string, AccessDecision>();
  readonly #reservations = new Map<string, CredentialUsageReservation>();
  readonly #idempotency = new Map<string, string>();
  readonly #audit: AuditEvent[] = [];
  readonly #outbox: OutboxEvent[] = [];
  readonly #bundles: ScanTransactionBundle[] = [];
  readonly #lockTails = new Map<string, Promise<void>>();
  #lockCount = 0;

  findDecisionByClientAttempt(
    tenantId: string,
    clientAttemptId: string,
  ): AccessDecision | undefined {
    const decisionId = this.#idempotency.get(key(tenantId, clientAttemptId));
    return decisionId === undefined ? undefined : this.#decisions.get(decisionId);
  }

  async withCredentialLock<T>(credentialLockKey: string, work: () => Promise<T> | T): Promise<T> {
    this.#lockCount += 1;
    const previous = this.#lockTails.get(credentialLockKey) ?? Promise.resolve();
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const tail = previous.then(() => gate);
    this.#lockTails.set(credentialLockKey, tail);
    await previous;
    try {
      return await work();
    } finally {
      release();
      if (this.#lockTails.get(credentialLockKey) === tail) {
        this.#lockTails.delete(credentialLockKey);
      }
    }
  }

  activeReservationCount(tenantId: string, credentialId: string, now: Date): number {
    return [...this.#reservations.values()].filter(
      (reservation) =>
        reservation.tenantId === tenantId &&
        reservation.credentialId === credentialId &&
        (reservation.status === 'confirmed' ||
          (reservation.status === 'reserved' && Date.parse(reservation.expiresAt) > now.getTime())),
    ).length;
  }

  decision(tenantId: string, decisionId: string): AccessDecision {
    const decision = this.#decisions.get(decisionId);
    if (decision?.tenantId !== tenantId) throw new Error('DECISION_NOT_AVAILABLE');
    return decision;
  }

  reservation(tenantId: string, reservationId: string): CredentialUsageReservation {
    const reservation = this.#reservations.get(reservationId);
    if (reservation?.tenantId !== tenantId) throw new Error('RESERVATION_NOT_AVAILABLE');
    return reservation;
  }

  updateReservation(
    tenantId: string,
    reservationId: string,
    status: 'confirmed' | 'released' | 'expired',
    occurredAt: string,
  ): CredentialUsageReservation {
    const current = this.reservation(tenantId, reservationId);
    if (current.status !== 'reserved') return current;
    const next = freezeCredentialUsageReservation({
      ...current,
      status,
      version: current.version + 1,
      ...(status === 'confirmed' ? { completedAt: occurredAt } : {}),
      ...(status === 'released' || status === 'expired' ? { releasedAt: occurredAt } : {}),
    });
    this.#reservations.set(next.id, next);
    return next;
  }

  recordTransaction(bundle: ScanTransactionBundle, clientAttemptId: string): void {
    if (bundle.attempt.tenantId !== bundle.decision.tenantId) {
      throw new Error('TENANT_SCOPE_MISMATCH');
    }
    this.#attempts.set(bundle.attempt.id, freezeScanAttempt(bundle.attempt));
    this.#decisions.set(bundle.decision.id, freezeAccessDecision(bundle.decision));
    if (bundle.reservation !== undefined) {
      this.#reservations.set(
        bundle.reservation.id,
        freezeCredentialUsageReservation(bundle.reservation),
      );
    }
    this.#idempotency.set(key(bundle.attempt.tenantId, clientAttemptId), bundle.decision.id);
    this.#audit.push(Object.freeze({ ...bundle.audit }));
    this.#outbox.push(
      Object.freeze({ ...bundle.outbox, payload: Object.freeze({ ...bundle.outbox.payload }) }),
    );
    this.#bundles.push(Object.freeze({ ...bundle }));
  }

  attempts(tenantId: string): readonly ScanAttempt[] {
    return [...this.#attempts.values()].filter((attempt) => attempt.tenantId === tenantId);
  }

  decisions(tenantId: string): readonly AccessDecision[] {
    return [...this.#decisions.values()].filter((decision) => decision.tenantId === tenantId);
  }

  reservations(tenantId: string): readonly CredentialUsageReservation[] {
    return [...this.#reservations.values()].filter(
      (reservation) => reservation.tenantId === tenantId,
    );
  }

  auditEvents(tenantId: string): readonly AuditEvent[] {
    return this.#audit.filter((event) => event.tenantId === tenantId);
  }

  outboxEvents(tenantId: string): readonly OutboxEvent[] {
    return this.#outbox.filter((event) => event.tenantId === tenantId);
  }

  transactionBundles(): readonly ScanTransactionBundle[] {
    return this.#bundles;
  }

  lockAcquisitions(): number {
    return this.#lockCount;
  }

  movements(tenantId: string): readonly never[] {
    void tenantId;
    return [];
  }
}

export class ValidatePresentationUseCase {
  constructor(
    private readonly tokens: CredentialTokenService,
    private readonly credentials: InMemoryCredentialRepository,
    private readonly passes: InMemoryPassRepository,
    private readonly scans: InMemoryScanDecisionRepository,
    private readonly security: ScannerSecurityDirectory,
    private readonly policyContexts: ScanPolicyContextProvider,
    private readonly confirmationOpportunities?: ConfirmationOpportunityWriter,
  ) {}

  async validate(input: {
    readonly tenantId: string;
    readonly presentation: string;
    readonly accessPointId: string;
    readonly operatorShiftId: string;
    readonly clientAttemptId: string;
    readonly deviceProof: string;
    readonly direction: 'entry' | 'exit';
    readonly capturedAt: string;
    readonly correlationId: string;
    readonly now?: Date;
  }): Promise<ScanDecisionEnvelope> {
    const existing = this.scans.findDecisionByClientAttempt(input.tenantId, input.clientAttemptId);
    if (existing !== undefined) return envelope(existing);
    const now = input.now ?? new Date();
    const security = this.security.resolve(input);
    const readable = validToken(input.presentation);
    const systemPolicy = this.policyContexts.get(input.tenantId);
    const canResolve =
      readable &&
      security.deviceApproved &&
      security.operatorAuthorized &&
      security.shiftActive &&
      systemPolicy.configurationValid &&
      systemPolicy.dependencyHealthy;
    const credential = canResolve
      ? this.tokens.lookup(input.tenantId, input.presentation, this.credentials)
      : undefined;
    const lockKey =
      credential?.id ?? `unresolved:${digest(`${input.tenantId}:${input.presentation}`)}`;

    return this.scans.withCredentialLock(lockKey, () => {
      const duplicate = this.scans.findDecisionByClientAttempt(
        input.tenantId,
        input.clientAttemptId,
      );
      if (duplicate !== undefined) return envelope(duplicate);
      return this.evaluateAndRecord(input, now, security, readable, credential);
    });
  }

  private evaluateAndRecord(
    input: {
      readonly tenantId: string;
      readonly presentation: string;
      readonly accessPointId: string;
      readonly operatorShiftId: string;
      readonly clientAttemptId: string;
      readonly deviceProof: string;
      readonly direction: 'entry' | 'exit';
      readonly capturedAt: string;
      readonly correlationId: string;
    },
    now: Date,
    security: ScannerOperatingContext,
    readable: boolean,
    credential: QrCredential | undefined,
  ): ScanDecisionEnvelope {
    const pass =
      credential === undefined
        ? undefined
        : safePass(this.passes, input.tenantId, credential.passId);
    const policy = this.policyContexts.get(input.tenantId, pass?.id);
    const activeReservations =
      credential === undefined
        ? 0
        : this.scans.activeReservationCount(input.tenantId, credential.id, now);
    const usageAvailable =
      credential !== undefined &&
      pass !== undefined &&
      credential.usageCount + activeReservations < credential.usageLimit &&
      pass.usageCount + activeReservations < pass.usageLimit;
    const evaluated = evaluateAccess({
      configurationValid: policy.configurationValid,
      dependencyHealthy: policy.dependencyHealthy,
      presentationReadable: readable,
      credentialKnown: credential !== undefined && pass !== undefined,
      credentialStatus: credential?.status ?? 'issued',
      passStatus: pass?.status ?? 'pending',
      identityActive: policy.identityActive,
      relationshipActive: policy.relationshipActive,
      restriction: policy.restriction,
      locationAllowed:
        pass === undefined ||
        (pass.siteId === security.siteId &&
          (pass.accessPointId === undefined || pass.accessPointId === input.accessPointId)),
      timeAllowed:
        pass === undefined ||
        (Date.parse(pass.validFrom) <= now.getTime() &&
          Date.parse(pass.validUntil) > now.getTime()),
      directionAllowed: pass === undefined || pass.directions.includes(input.direction),
      deviceApproved: security.deviceApproved,
      operatorAuthorized: security.operatorAuthorized,
      shiftActive: security.shiftActive,
      usageAvailable,
      policyActive: policy.policyActive,
    });
    const attemptId = randomUUID();
    const decisionId = randomUUID();
    const expiresAt = new Date(now.getTime() + 30_000).toISOString();
    const reservation =
      (evaluated.outcome === 'ALLOW' || evaluated.outcome === 'WARNING') &&
      credential !== undefined &&
      pass !== undefined
        ? ({
            id: randomUUID(),
            tenantId: input.tenantId,
            credentialId: credential.id,
            passId: pass.id,
            scanAttemptId: attemptId,
            decisionId,
            amount: 1,
            status: 'reserved',
            createdAt: now.toISOString(),
            expiresAt,
            version: 1,
          } satisfies CredentialUsageReservation)
        : undefined;
    const attempt: ScanAttempt = {
      id: attemptId,
      tenantId: input.tenantId,
      organizationId: security.organizationId,
      siteId: security.siteId,
      accessPointId: input.accessPointId,
      direction: input.direction,
      deviceId: security.deviceId,
      operatorId: security.operatorId,
      operatorShiftId: input.operatorShiftId,
      clientAttemptId: input.clientAttemptId,
      captureResult: !readable
        ? 'unreadable'
        : !security.deviceApproved || !security.operatorAuthorized || !security.shiftActive
          ? 'blocked'
          : credential === undefined
            ? 'unknown'
            : 'resolved',
      ...(credential === undefined
        ? {}
        : {
            credentialId: credential.id,
            credentialLookupDigest: credential.lookupDigest,
          }),
      networkMode: 'online',
      occurredAt: input.capturedAt,
      recordedAt: now.toISOString(),
      correlationId: input.correlationId,
    };
    const decision: AccessDecision = {
      id: decisionId,
      tenantId: input.tenantId,
      scanAttemptId: attemptId,
      outcome: evaluated.outcome,
      reasonCode: evaluated.reasonCode,
      operatorMessageKey: evaluated.operatorMessageKey,
      policyVersionId: policy.policyVersionId,
      configurationVersionId: policy.configurationVersionId,
      ...(credential === undefined ? {} : { credentialId: credential.id }),
      ...(pass === undefined ? {} : { passId: pass.id }),
      ...(reservation === undefined ? {} : { reservationId: reservation.id }),
      confirmationRequired: evaluated.confirmationRequired,
      expiresAt,
      occurredAt: input.capturedAt,
      recordedAt: now.toISOString(),
      correlationId: input.correlationId,
    };
    const audit: AuditEvent = {
      tenantId: input.tenantId,
      actorId: security.operatorId,
      effectiveAuthority: 'credential.scan',
      scope: `${security.siteId}:${input.accessPointId}:${input.direction}`,
      source: 'scanner-app',
      action: 'scan.decision.recorded',
      target: `access-decision:${decisionId}`,
      reason: evaluated.reasonCode,
      correlationId: input.correlationId,
      outcome: 'success',
      occurredAt: input.capturedAt,
      recordedAt: now.toISOString(),
      after: {
        scanAttemptId: attemptId,
        decisionId,
        outcome: evaluated.outcome,
        reasonCode: evaluated.reasonCode,
      },
    };
    const outbox: OutboxEvent = {
      id: randomUUID(),
      eventName: 'scan.decision.recorded',
      eventVersion: 1,
      tenantId: input.tenantId,
      correlationId: input.correlationId,
      idempotencyKey: input.clientAttemptId,
      occurredAt: now.toISOString(),
      payload: Object.freeze({
        scanAttemptId: attemptId,
        decisionId,
        outcome: evaluated.outcome,
        reasonCode: evaluated.reasonCode,
        ...(reservation === undefined ? {} : { reservationId: reservation.id }),
      }),
    };
    this.scans.recordTransaction(
      {
        attempt,
        decision,
        ...(reservation === undefined ? {} : { reservation }),
        audit,
        outbox,
      },
      input.clientAttemptId,
    );
    if (reservation !== undefined && pass !== undefined) {
      this.confirmationOpportunities?.openForDecision({
        opportunity: {
          id: randomUUID(),
          tenantId: input.tenantId,
          decisionId,
          reservationId: reservation.id,
          passId: pass.id,
          identityId: pass.visitorIdentityId,
          organizationId: pass.organizationId,
          siteId: pass.siteId,
          accessPointId: input.accessPointId,
          direction: input.direction,
          permittedActions: Object.freeze([
            input.direction === 'entry' ? 'ENTRY' : 'EXIT',
            'DID_NOT_ENTER',
            'CANCEL',
          ]),
          status: 'pending',
          expiresAt,
          createdAt: now.toISOString(),
          version: 1,
        },
      });
    }
    return envelope(decision);
  }
}

function envelope(decision: AccessDecision): ScanDecisionEnvelope {
  return Object.freeze({
    decisionId: decision.id,
    scanAttemptId: decision.scanAttemptId,
    outcome: decision.outcome,
    reasonCode: decision.reasonCode,
    operatorMessageKey: decision.operatorMessageKey,
    confirmationRequired: decision.confirmationRequired,
    expiresAt: decision.expiresAt,
    correlationId: decision.correlationId,
    policyVersionId: decision.policyVersionId,
  });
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

function defaultPolicyContext(): ScanPolicyContext {
  return {
    policyVersionId: 'policy-unavailable',
    configurationVersionId: 'configuration-unavailable',
    configurationValid: true,
    dependencyHealthy: true,
    identityActive: true,
    relationshipActive: true,
    restriction: 'none',
    policyActive: true,
  };
}

function digest(value: string): string {
  return createHash('sha256').update(value).digest('base64url');
}

function key(...parts: readonly string[]): string {
  return parts.map((part) => encodeURIComponent(part)).join(':');
}

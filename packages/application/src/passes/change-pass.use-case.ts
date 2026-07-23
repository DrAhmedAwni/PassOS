import { assertPassTransition, freezePass, requiresReapproval, type Pass } from '@passos/domain';

import type {
  InMemoryCredentialRepository,
  InMemoryPassRepository,
  PassIssuanceService,
} from './pass-issuance.service.js';

export interface PassChangeAuthority {
  readonly tenantId: string;
  readonly actorId: string;
  readonly role: 'host' | 'administrator';
  readonly hostIdentityId?: string;
  readonly organizationIds: readonly string[];
  readonly stepUpAt?: string;
}

export interface PassChangeNotificationPort {
  queue(input: {
    readonly tenantId: string;
    readonly passId: string;
    readonly changeType: 'rescheduled' | 'revoked' | 'reapproval-required';
    readonly idempotencyKey: string;
  }): Readonly<{ id: string; status: 'queued' | 'failed' }>;
}

export class ChangePassUseCase {
  readonly #results = new Map<string, Readonly<Record<string, unknown>>>();

  constructor(
    private readonly passes: InMemoryPassRepository,
    private readonly credentials: InMemoryCredentialRepository,
    private readonly issuance: PassIssuanceService,
    private readonly notifications: PassChangeNotificationPort,
  ) {}

  preview(
    authority: PassChangeAuthority,
    input: {
      readonly passId: string;
      readonly validFrom: string;
      readonly validUntil: string;
      readonly siteId: string;
      readonly accessPointId?: string;
      readonly riskTier: 'low' | 'high';
    },
  ) {
    const pass = this.authorize(authority, input.passId, input.riskTier);
    validateWindow(input.validFrom, input.validUntil);
    return Object.freeze({
      passId: pass.id,
      expectedVersion: pass.version,
      reapprovalRequired: requiresReapproval(pass, input),
      credentialWillRotate: true,
      oldCredentialWillBeInvalid: true,
      notificationWillBeQueued: true,
    });
  }

  reschedule(
    authority: PassChangeAuthority,
    input: {
      readonly passId: string;
      readonly validFrom: string;
      readonly validUntil: string;
      readonly siteId: string;
      readonly accessPointId?: string;
      readonly riskTier: 'low' | 'high';
      readonly expectedVersion: number;
      readonly reason: string;
      readonly idempotencyKey: string;
      readonly correlationId: string;
      readonly now: string;
    },
  ) {
    const operationKey = key(authority.tenantId, 'reschedule', input.idempotencyKey);
    const priorResult = this.#results.get(operationKey);
    if (priorResult !== undefined) return priorResult;
    const pass = this.authorize(authority, input.passId, input.riskTier);
    if (pass.version !== input.expectedVersion) throw new Error('PASS_CHANGE_CONFLICT');
    requireReason(input.reason);
    validateWindow(input.validFrom, input.validUntil);
    const reapprovalRequired = requiresReapproval(pass, input);
    if (reapprovalRequired) assertPassTransition(pass.status, 'pending');
    const nextStatus = reapprovalRequired
      ? ('pending' as const)
      : Date.parse(input.validFrom) > Date.parse(input.now)
        ? ('not-yet-valid' as const)
        : ('active' as const);
    if (nextStatus !== pass.status) assertPassTransition(pass.status, nextStatus);

    for (const credential of this.credentials.list(pass.tenantId, pass.id)) {
      if (reapprovalRequired && credential.status === 'active') {
        this.credentials.save({
          ...credential,
          status: 'revoked',
          revokedAt: input.now,
        });
      }
    }
    const updated = this.passes.save({
      ...pass,
      validFrom: input.validFrom,
      validUntil: input.validUntil,
      siteId: input.siteId,
      ...(input.accessPointId === undefined
        ? { accessPointId: undefined }
        : { accessPointId: input.accessPointId }),
      status: nextStatus,
      activeCredentialId: reapprovalRequired ? undefined : pass.activeCredentialId,
      version: pass.version + 1,
      auditTrail: [
        ...pass.auditTrail,
        Object.freeze({
          action: reapprovalRequired ? 'pass.rescheduled.reapproval' : 'pass.rescheduled',
          actorId: authority.actorId,
          authority: `pass.change.${authority.role}`,
          reason: input.reason.trim(),
          correlationId: input.correlationId,
          occurredAt: input.now,
          beforeStatus: pass.status,
          afterStatus: nextStatus,
        }),
      ],
    });
    const material = reapprovalRequired
      ? undefined
      : this.issuance.replaceCredential({
          tenantId: pass.tenantId,
          passId: pass.id,
          idempotencyKey: `${input.idempotencyKey}:rotate`,
          actorId: authority.actorId,
          correlationId: input.correlationId,
          now: new Date(input.now),
        });
    const notification = this.notifications.queue({
      tenantId: pass.tenantId,
      passId: pass.id,
      changeType: reapprovalRequired ? 'reapproval-required' : 'rescheduled',
      idempotencyKey: `${input.idempotencyKey}:notification`,
    });
    const result = Object.freeze({
      pass: material?.pass ?? updated,
      ...(material === undefined
        ? {}
        : {
            credential: material.credential,
            credentialPresentation: material.credentialPresentation,
          }),
      notification,
      reapprovalRequired,
    });
    this.#results.set(operationKey, result);
    return result;
  }

  revoke(
    authority: PassChangeAuthority,
    input: {
      readonly passId: string;
      readonly expectedVersion: number;
      readonly reason: string;
      readonly idempotencyKey: string;
      readonly correlationId: string;
      readonly now: string;
      readonly riskTier: 'low' | 'high';
    },
  ) {
    const operationKey = key(authority.tenantId, 'revoke', input.idempotencyKey);
    const priorResult = this.#results.get(operationKey);
    if (priorResult !== undefined) return priorResult;
    const pass = this.authorize(authority, input.passId, input.riskTier);
    if (pass.version !== input.expectedVersion) throw new Error('PASS_CHANGE_CONFLICT');
    requireReason(input.reason);
    assertPassTransition(pass.status, 'revoked');
    const revoked = this.issuance.revokePass({
      tenantId: pass.tenantId,
      passId: pass.id,
      idempotencyKey: `${input.idempotencyKey}:revoke`,
      actorId: authority.actorId,
      correlationId: input.correlationId,
      reason: input.reason,
      now: new Date(input.now),
    });
    const notification = this.notifications.queue({
      tenantId: pass.tenantId,
      passId: pass.id,
      changeType: 'revoked',
      idempotencyKey: `${input.idempotencyKey}:notification`,
    });
    const result = Object.freeze({ pass: freezePass(revoked), notification });
    this.#results.set(operationKey, result);
    return result;
  }

  private authorize(
    authority: PassChangeAuthority,
    passId: string,
    riskTier: 'low' | 'high',
  ): Pass {
    const pass = this.passes.get(authority.tenantId, passId);
    const hostAllowed =
      authority.role === 'host' && authority.hostIdentityId === pass.hostIdentityId;
    const adminAllowed =
      authority.role === 'administrator' && authority.organizationIds.includes(pass.organizationId);
    if (!hostAllowed && !adminAllowed) throw new Error('PASS_CHANGE_SCOPE_DENIED');
    if (
      riskTier === 'high' &&
      (authority.stepUpAt === undefined ||
        Date.now() - Date.parse(authority.stepUpAt) > 10 * 60 * 1_000)
    ) {
      throw new Error('PASS_CHANGE_STEP_UP_REQUIRED');
    }
    return pass;
  }
}

export class InMemoryPassChangeNotifications implements PassChangeNotificationPort {
  readonly #items = new Map<string, Readonly<{ id: string; status: 'queued' | 'failed' }>>();

  queue(input: { readonly idempotencyKey: string }) {
    const existing = this.#items.get(input.idempotencyKey);
    if (existing !== undefined) return existing;
    const item = Object.freeze({
      id: `notification:${input.idempotencyKey}`,
      status: 'queued' as const,
    });
    this.#items.set(input.idempotencyKey, item);
    return item;
  }
}

function validateWindow(validFrom: string, validUntil: string): void {
  if (Date.parse(validFrom) >= Date.parse(validUntil)) throw new Error('PASS_WINDOW_INVALID');
}

function requireReason(reason: string): void {
  if (reason.trim().length < 8) throw new Error('PASS_CHANGE_REASON_REQUIRED');
}

function key(...parts: readonly string[]): string {
  return parts.map(encodeURIComponent).join(':');
}

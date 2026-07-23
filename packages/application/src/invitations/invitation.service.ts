import { randomUUID } from 'node:crypto';

import {
  freezeInvitation,
  validateInvitationWindow,
  type DeliveryAttempt,
  type HostAllowance,
  type Invitation,
  type InvitationStatus,
} from '@passos/domain';

import type { IdentityDirectory } from '../identity/directory.js';

export interface HostEligibility {
  readonly tenantActive: boolean;
  readonly organizationActive: boolean;
  readonly relationshipActive: boolean;
  readonly permissionGranted: boolean;
  readonly authorityInScope: boolean;
  readonly entitlementActive: boolean;
  readonly siteInScope: boolean;
  readonly unrestricted: boolean;
  readonly allowanceAvailable: boolean;
}

export class HostAllowanceLedger {
  readonly #allowances = new Map<string, HostAllowance>();
  readonly #consumptions = new Set<string>();

  configure(tenantId: string, hostIdentityId: string, limit: number): HostAllowance {
    if (!Number.isSafeInteger(limit) || limit < 0) throw new Error('INVALID_HOST_ALLOWANCE');
    const allowance = Object.freeze({
      tenantId,
      hostIdentityId,
      limit,
      consumed: 0,
      version: 1,
    });
    this.#allowances.set(key(tenantId, hostIdentityId), allowance);
    return allowance;
  }

  consume(tenantId: string, hostIdentityId: string, idempotencyKey: string): HostAllowance {
    const consumptionKey = key(tenantId, hostIdentityId, idempotencyKey);
    const current = this.#allowances.get(key(tenantId, hostIdentityId));
    if (current === undefined) throw new Error('HOST_NOT_ELIGIBLE');
    if (this.#consumptions.has(consumptionKey)) return current;
    if (current.consumed >= current.limit) throw new Error('HOST_NOT_ELIGIBLE');
    const updated = Object.freeze({
      ...current,
      consumed: current.consumed + 1,
      version: current.version + 1,
    });
    this.#allowances.set(key(tenantId, hostIdentityId), updated);
    this.#consumptions.add(consumptionKey);
    return updated;
  }

  available(tenantId: string, hostIdentityId: string): boolean {
    const current = this.#allowances.get(key(tenantId, hostIdentityId));
    return current !== undefined && current.consumed < current.limit;
  }
}

export class InMemoryInvitationRepository {
  readonly #invitations = new Map<string, Invitation>();

  save(invitation: Invitation): Invitation {
    const frozen = freezeInvitation(invitation);
    this.#invitations.set(frozen.id, frozen);
    return frozen;
  }

  get(tenantId: string, invitationId: string): Invitation {
    const invitation = this.#invitations.get(invitationId);
    if (invitation?.tenantId !== tenantId) throw new Error('INVITATION_NOT_FOUND');
    return invitation;
  }

  list(tenantId: string, organizationId?: string): readonly Invitation[] {
    return [...this.#invitations.values()].filter(
      (invitation) =>
        invitation.tenantId === tenantId &&
        (organizationId === undefined || invitation.organizationId === organizationId),
    );
  }

  findByDeliveryAttempt(tenantId: string, attemptId: string): Invitation {
    const invitation = [...this.#invitations.values()].find(
      (candidate) =>
        candidate.tenantId === tenantId &&
        candidate.deliveryAttempts.some((attempt) => attempt.id === attemptId),
    );
    if (invitation === undefined) throw new Error('NOTIFICATION_NOT_FOUND');
    return invitation;
  }
}

export class InvitationService {
  readonly #createKeys = new Map<string, string>();
  readonly #submitKeys = new Map<string, string>();
  readonly #deliveryKeys = new Map<string, string>();

  constructor(
    private readonly identities: IdentityDirectory,
    private readonly invitations: InMemoryInvitationRepository,
    private readonly allowances: HostAllowanceLedger,
  ) {}

  createDraft(input: {
    readonly tenantId: string;
    readonly organizationId: string;
    readonly hostIdentityId: string;
    readonly visitorIdentityId: string;
    readonly siteId: string;
    readonly accessPointId?: string;
    readonly validFrom: string;
    readonly validUntil: string;
    readonly purpose: string;
    readonly details: Readonly<Record<string, unknown>>;
    readonly idempotencyKey: string;
    readonly actorId: string;
    readonly correlationId: string;
  }): Invitation {
    const operationKey = key(input.tenantId, 'create', input.idempotencyKey);
    const existingId = this.#createKeys.get(operationKey);
    if (existingId !== undefined) return this.invitations.get(input.tenantId, existingId);
    this.identities.get(input.tenantId, input.visitorIdentityId);
    validateInvitationWindow(input.validFrom, input.validUntil);
    if (input.purpose.trim().length === 0) throw new Error('INVITATION_PURPOSE_REQUIRED');
    const invitation = this.invitations.save({
      id: randomUUID(),
      tenantId: input.tenantId,
      organizationId: input.organizationId,
      hostIdentityId: input.hostIdentityId,
      visitorIdentityId: input.visitorIdentityId,
      siteId: input.siteId,
      ...(input.accessPointId === undefined ? {} : { accessPointId: input.accessPointId }),
      validFrom: input.validFrom,
      validUntil: input.validUntil,
      purpose: input.purpose.trim(),
      details: input.details,
      status: 'draft',
      version: 1,
      deliveryAttempts: [],
      auditTrail: [
        evidence('invitation.draft.created', input.actorId, input.correlationId, 'draft'),
      ],
      createdAt: new Date().toISOString(),
    });
    this.#createKeys.set(operationKey, invitation.id);
    return invitation;
  }

  submit(input: {
    readonly tenantId: string;
    readonly invitationId: string;
    readonly expectedVersion: number;
    readonly idempotencyKey: string;
    readonly eligibility: HostEligibility;
    readonly requiresApproval: boolean;
    readonly actorId: string;
    readonly correlationId: string;
  }): Invitation {
    const operationKey = key(input.tenantId, 'submit', input.idempotencyKey);
    const existingId = this.#submitKeys.get(operationKey);
    if (existingId !== undefined) return this.invitations.get(input.tenantId, existingId);
    const current = this.invitations.get(input.tenantId, input.invitationId);
    if (current.status !== 'draft') throw new Error('INVITATION_NOT_SUBMITTABLE');
    if (current.version !== input.expectedVersion) throw new Error('VERSION_CONFLICT');
    this.assertHostEligible(input.eligibility);
    this.allowances.consume(input.tenantId, current.hostIdentityId, input.idempotencyKey);
    const status: InvitationStatus = input.requiresApproval ? 'pending-approval' : 'authorized';
    const submitted = this.invitations.save({
      ...current,
      status,
      ...(input.requiresApproval ? { approvalRoute: 'organization-approver' } : {}),
      version: current.version + 1,
      submittedAt: new Date().toISOString(),
      auditTrail: [
        ...current.auditTrail,
        evidence(
          'invitation.submitted',
          input.actorId,
          input.correlationId,
          status,
          current.status,
        ),
      ],
    });
    this.#submitKeys.set(operationKey, submitted.id);
    return submitted;
  }

  assertHostEligible(eligibility: HostEligibility): void {
    if (Object.values(eligibility).some((eligible) => !eligible)) {
      throw new Error('HOST_NOT_ELIGIBLE');
    }
  }

  recordDeliveryFailure(
    tenantId: string,
    invitationId: string,
    failureCode: string,
    idempotencyKey: string,
  ): Invitation {
    const current = this.invitations.get(tenantId, invitationId);
    const attempt = deliveryAttempt('failed', idempotencyKey, failureCode);
    return this.invitations.save({
      ...current,
      version: current.version + 1,
      deliveryAttempts: [...current.deliveryAttempts, attempt],
    });
  }

  retryDelivery(
    tenantId: string,
    notificationId: string,
    idempotencyKey: string,
    actorId: string,
    correlationId: string,
  ): Invitation {
    const operationKey = key(tenantId, 'delivery', idempotencyKey);
    const existingId = this.#deliveryKeys.get(operationKey);
    if (existingId !== undefined) return this.invitations.get(tenantId, existingId);
    const current = this.invitations.findByDeliveryAttempt(tenantId, notificationId);
    const retried = this.invitations.save({
      ...current,
      version: current.version + 1,
      deliveryAttempts: [...current.deliveryAttempts, deliveryAttempt('pending', idempotencyKey)],
      auditTrail: [
        ...current.auditTrail,
        evidence(
          'invitation.delivery.retry.requested',
          actorId,
          correlationId,
          current.status,
          current.status,
        ),
      ],
    });
    this.#deliveryKeys.set(operationKey, retried.id);
    return retried;
  }
}

function deliveryAttempt(
  status: DeliveryAttempt['status'],
  idempotencyKey: string,
  failureCode?: string,
): DeliveryAttempt {
  return Object.freeze({
    id: randomUUID(),
    channel: 'email',
    status,
    ...(failureCode === undefined ? {} : { failureCode }),
    idempotencyKey,
    attemptedAt: new Date().toISOString(),
  });
}

function evidence(
  action: string,
  actorId: string,
  correlationId: string,
  afterStatus: InvitationStatus,
  beforeStatus?: InvitationStatus,
) {
  return Object.freeze({
    action,
    actorId,
    authority: 'invitation.manage',
    correlationId,
    occurredAt: new Date().toISOString(),
    ...(beforeStatus === undefined ? {} : { beforeStatus }),
    afterStatus,
  });
}

function key(...parts: readonly string[]): string {
  return parts.map((part) => encodeURIComponent(part)).join(':');
}

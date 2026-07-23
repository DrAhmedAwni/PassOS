import { randomUUID } from 'node:crypto';

import {
  freezeApprovalDecision,
  freezeApprovalRequest,
  type ApprovalDecision,
  type ApprovalOutcome,
  type ApprovalRequest,
  type ApprovalRisk,
  type Invitation,
  type InvitationStatus,
} from '@passos/domain';

import type { InMemoryInvitationRepository } from '../invitations/invitation.service.js';

export interface ApproverContext {
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteIds: readonly string[];
  readonly approverId: string;
  readonly sessionActive: boolean;
  readonly permissionGranted: boolean;
  readonly authorityActive: boolean;
  readonly entitlementActive: boolean;
  readonly stepUpSatisfied: boolean;
  readonly stepUpMethod?: string;
}

export interface ApprovalQueueItem {
  readonly id: string;
  readonly invitationId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly visitWindow: { readonly validFrom: string; readonly validUntil: string };
  readonly purpose: string;
  readonly visitorReference: string;
  readonly risk: ApprovalRisk;
  readonly expiresAt: string;
  readonly version: number;
}

export class InMemoryApprovalRepository {
  readonly #requests = new Map<string, ApprovalRequest>();
  readonly #decisions = new Map<string, ApprovalDecision>();

  saveRequest(request: ApprovalRequest): ApprovalRequest {
    const frozen = freezeApprovalRequest(request);
    this.#requests.set(frozen.id, frozen);
    return frozen;
  }

  getRequest(tenantId: string, requestId: string): ApprovalRequest {
    const request = this.#requests.get(requestId);
    if (request?.tenantId !== tenantId) throw new Error('APPROVAL_NOT_AVAILABLE');
    return request;
  }

  listRequests(tenantId: string): readonly ApprovalRequest[] {
    return [...this.#requests.values()].filter((request) => request.tenantId === tenantId);
  }

  findByInvitation(tenantId: string, invitationId: string): ApprovalRequest | undefined {
    return this.listRequests(tenantId).find(
      (request) => request.invitationId === invitationId && request.status !== 'decided',
    );
  }

  appendDecision(decision: ApprovalDecision): ApprovalDecision {
    if (
      [...this.#decisions.values()].some(
        (current) =>
          current.tenantId === decision.tenantId &&
          current.approvalRequestId === decision.approvalRequestId,
      )
    ) {
      throw new Error('APPROVAL_ALREADY_DECIDED');
    }
    const frozen = freezeApprovalDecision(decision);
    this.#decisions.set(frozen.id, frozen);
    return frozen;
  }

  listDecisions(tenantId: string): readonly ApprovalDecision[] {
    return [...this.#decisions.values()].filter((decision) => decision.tenantId === tenantId);
  }
}

export class ApprovalService {
  readonly #decisionKeys = new Map<string, string>();

  constructor(
    private readonly invitations: InMemoryInvitationRepository,
    private readonly approvals: InMemoryApprovalRepository = new InMemoryApprovalRepository(),
  ) {}

  assign(input: {
    readonly tenantId: string;
    readonly invitationId: string;
    readonly assignedApproverIds: readonly string[];
    readonly risk?: ApprovalRisk;
    readonly requestChangeAllowed?: boolean;
  }): ApprovalRequest {
    const invitation = this.invitations.get(input.tenantId, input.invitationId);
    if (invitation.status !== 'pending-approval') throw new Error('APPROVAL_NOT_REQUIRED');
    const existing = this.approvals.findByInvitation(input.tenantId, input.invitationId);
    if (existing !== undefined) return existing;
    if (input.assignedApproverIds.length === 0) throw new Error('APPROVER_ESCALATION_REQUIRED');
    return this.approvals.saveRequest({
      id: randomUUID(),
      tenantId: invitation.tenantId,
      organizationId: invitation.organizationId,
      siteId: invitation.siteId,
      invitationId: invitation.id,
      assignedApproverIds: input.assignedApproverIds,
      status: 'pending',
      risk: input.risk ?? 'standard',
      stepUpRequired: input.risk === 'elevated',
      requestChangeAllowed: input.requestChangeAllowed ?? true,
      expiresAt: invitation.validUntil,
      escalationCount: 0,
      version: 1,
      createdAt: new Date().toISOString(),
    });
  }

  queue(context: ApproverContext, now = new Date()): readonly ApprovalQueueItem[] {
    if (!isAuthorized(context)) return [];
    return this.approvals
      .listRequests(context.tenantId)
      .filter(
        (request) =>
          (request.status === 'pending' || request.status === 'escalated') &&
          request.organizationId === context.organizationId &&
          context.siteIds.includes(request.siteId) &&
          request.assignedApproverIds.includes(context.approverId) &&
          Date.parse(request.expiresAt) > now.getTime(),
      )
      .map((request) => this.toQueueItem(request));
  }

  decide(input: {
    readonly context: ApproverContext;
    readonly approvalRequestId: string;
    readonly expectedVersion: number;
    readonly idempotencyKey: string;
    readonly outcome: ApprovalOutcome;
    readonly reason: string;
    readonly correlationId: string;
    readonly now?: Date;
  }): ApprovalDecision {
    const operationKey = key(input.context.tenantId, input.idempotencyKey);
    const existingId = this.#decisionKeys.get(operationKey);
    if (existingId !== undefined) {
      const existing = this.approvals
        .listDecisions(input.context.tenantId)
        .find((decision) => decision.id === existingId);
      if (existing !== undefined) return existing;
    }
    const request = this.approvals.getRequest(input.context.tenantId, input.approvalRequestId);
    this.assertCanDecide(input.context, request);
    if (request.version !== input.expectedVersion) throw new Error('VERSION_CONFLICT');
    if (request.status !== 'pending' && request.status !== 'escalated') {
      throw new Error('APPROVAL_ALREADY_DECIDED');
    }
    const invitation = this.invitations.get(input.context.tenantId, request.invitationId);
    const now = input.now ?? new Date();
    if (
      Date.parse(request.expiresAt) <= now.getTime() ||
      Date.parse(invitation.validUntil) <= now.getTime()
    ) {
      this.expire(request, invitation, input.context.approverId, input.correlationId, now);
      throw new Error('APPROVAL_WINDOW_EXPIRED');
    }
    if (request.stepUpRequired && !input.context.stepUpSatisfied)
      throw new Error('STEP_UP_REQUIRED');
    if (input.outcome === 'request-change' && !request.requestChangeAllowed) {
      throw new Error('APPROVAL_OUTCOME_NOT_ALLOWED');
    }
    const reason = input.reason.trim();
    if (reason.length === 0) throw new Error('APPROVAL_REASON_REQUIRED');
    const decision = this.approvals.appendDecision({
      id: randomUUID(),
      tenantId: request.tenantId,
      approvalRequestId: request.id,
      invitationId: request.invitationId,
      approverId: input.context.approverId,
      outcome: input.outcome,
      reason,
      effectiveAuthority: 'invitation.approve',
      organizationId: request.organizationId,
      siteId: request.siteId,
      ...(input.context.stepUpMethod === undefined
        ? {}
        : { stepUpMethod: input.context.stepUpMethod }),
      idempotencyKey: input.idempotencyKey,
      correlationId: input.correlationId,
      decidedAt: now.toISOString(),
    });
    this.approvals.saveRequest({
      ...request,
      status: 'decided',
      version: request.version + 1,
    });
    this.invitations.save({
      ...invitation,
      status: outcomeStatus(input.outcome),
      version: invitation.version + 1,
      auditTrail: [
        ...invitation.auditTrail,
        approvalEvidence(
          invitation,
          input.outcome,
          input.context.approverId,
          input.correlationId,
          now,
        ),
      ],
    });
    this.#decisionKeys.set(operationKey, decision.id);
    return decision;
  }

  escalate(input: {
    readonly tenantId: string;
    readonly approvalRequestId: string;
    readonly fromApproverId: string;
    readonly toApproverId: string;
    readonly permitted: boolean;
  }): ApprovalRequest {
    const request = this.approvals.getRequest(input.tenantId, input.approvalRequestId);
    if (!input.permitted || !request.assignedApproverIds.includes(input.fromApproverId)) {
      throw new Error('APPROVAL_NOT_AVAILABLE');
    }
    if (request.status !== 'pending' && request.status !== 'escalated') {
      throw new Error('APPROVAL_ALREADY_DECIDED');
    }
    return this.approvals.saveRequest({
      ...request,
      assignedApproverIds: [input.toApproverId],
      status: 'escalated',
      escalationCount: request.escalationCount + 1,
      version: request.version + 1,
    });
  }

  decisions(tenantId: string): readonly ApprovalDecision[] {
    return this.approvals.listDecisions(tenantId);
  }

  private toQueueItem(request: ApprovalRequest): ApprovalQueueItem {
    const invitation = this.invitations.get(request.tenantId, request.invitationId);
    return Object.freeze({
      id: request.id,
      invitationId: invitation.id,
      organizationId: request.organizationId,
      siteId: request.siteId,
      visitWindow: Object.freeze({
        validFrom: invitation.validFrom,
        validUntil: invitation.validUntil,
      }),
      purpose: invitation.purpose,
      visitorReference: `visitor-${invitation.visitorIdentityId.slice(-6)}`,
      risk: request.risk,
      expiresAt: request.expiresAt,
      version: request.version,
    });
  }

  private assertCanDecide(context: ApproverContext, request: ApprovalRequest): void {
    if (
      !isAuthorized(context) ||
      request.organizationId !== context.organizationId ||
      !context.siteIds.includes(request.siteId) ||
      !request.assignedApproverIds.includes(context.approverId)
    ) {
      throw new Error('APPROVAL_NOT_AVAILABLE');
    }
  }

  private expire(
    request: ApprovalRequest,
    invitation: Invitation,
    actorId: string,
    correlationId: string,
    now: Date,
  ): void {
    this.approvals.saveRequest({ ...request, status: 'expired', version: request.version + 1 });
    this.invitations.save({
      ...invitation,
      status: 'expired',
      version: invitation.version + 1,
      auditTrail: [
        ...invitation.auditTrail,
        {
          action: 'approval.expired',
          actorId,
          authority: 'invitation.approve',
          correlationId,
          occurredAt: now.toISOString(),
          beforeStatus: invitation.status,
          afterStatus: 'expired',
        },
      ],
    });
  }
}

function isAuthorized(context: ApproverContext): boolean {
  return (
    context.sessionActive &&
    context.permissionGranted &&
    context.authorityActive &&
    context.entitlementActive
  );
}

function outcomeStatus(outcome: ApprovalOutcome): InvitationStatus {
  if (outcome === 'approve') return 'authorized';
  if (outcome === 'reject') return 'rejected';
  return 'draft';
}

function approvalEvidence(
  invitation: Invitation,
  outcome: ApprovalOutcome,
  actorId: string,
  correlationId: string,
  now: Date,
) {
  return Object.freeze({
    action: `approval.${outcome}`,
    actorId,
    authority: 'invitation.approve',
    correlationId,
    occurredAt: now.toISOString(),
    beforeStatus: invitation.status,
    afterStatus: outcomeStatus(outcome),
  });
}

function key(...parts: readonly string[]): string {
  return parts.map((part) => encodeURIComponent(part)).join(':');
}

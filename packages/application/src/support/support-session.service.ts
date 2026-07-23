import { randomUUID } from 'node:crypto';
import type { SupportAuthority, SupportSession } from '@passos/domain';

export class InMemorySupportSessionRepository {
  readonly sessions = new Map<string, SupportSession>();
}

export class SupportSessionService {
  constructor(private readonly repository: InMemorySupportSessionRepository) {}

  request(
    authority: SupportAuthority,
    input: {
      tenantId: string;
      purpose: string;
      scope: readonly string[];
      allowedActions: readonly string[];
      durationMinutes: number;
    },
    now: string,
  ) {
    this.requirePlatformPermission(authority, 'support:request');
    this.requireStepUp(authority, now);
    if (!input.purpose.trim() || input.scope.length === 0 || input.allowedActions.length === 0)
      throw new Error('SUPPORT_PURPOSE_SCOPE_ACTION_REQUIRED');
    if (input.durationMinutes < 1 || input.durationMinutes > 120)
      throw new Error('SUPPORT_DURATION_INVALID');
    const session: SupportSession = Object.freeze({
      id: randomUUID(),
      tenantId: input.tenantId,
      platformActorId: authority.platformActorId,
      purpose: input.purpose.trim(),
      scope: Object.freeze([...new Set(input.scope)]),
      allowedActions: Object.freeze([...new Set(input.allowedActions)]),
      requestedAt: now,
      expiresAt: new Date(Date.parse(now) + input.durationMinutes * 60_000).toISOString(),
      status: 'requested',
    });
    this.repository.sessions.set(session.id, session);
    return session;
  }

  approve(
    sessionId: string,
    tenantApproverId: string,
    tenantPermissions: readonly string[],
    now: string,
  ) {
    if (!tenantPermissions.includes('support:approve'))
      throw new Error('TENANT_SUPPORT_APPROVAL_REQUIRED');
    const session = this.require(sessionId);
    if (session.status !== 'requested' || Date.parse(session.expiresAt) <= Date.parse(now))
      throw new Error('SUPPORT_SESSION_NOT_APPROVABLE');
    const approved: SupportSession = Object.freeze({
      ...session,
      status: 'active',
      approvedBy: tenantApproverId,
      approvedAt: now,
    });
    this.repository.sessions.set(sessionId, approved);
    return approved;
  }

  enforce(
    sessionId: string,
    authority: SupportAuthority,
    tenantId: string,
    scope: string,
    action: string,
    now: string,
  ) {
    this.requirePlatformPermission(authority, 'support:access');
    this.requireStepUp(authority, now);
    const session = this.refresh(this.require(sessionId), now);
    if (session.status !== 'active') throw new Error('SUPPORT_SESSION_INACTIVE');
    if (session.platformActorId !== authority.platformActorId)
      throw new Error('SUPPORT_ACTOR_MISMATCH');
    if (session.tenantId !== tenantId) throw new Error('SUPPORT_TENANT_SCOPE_DENIED');
    if (!session.scope.includes(scope)) throw new Error('SUPPORT_RESOURCE_SCOPE_DENIED');
    if (!session.allowedActions.includes(action)) throw new Error('SUPPORT_ACTION_DENIED');
    return Object.freeze({
      sessionId,
      tenantId,
      scope,
      action,
      visible: true,
      expiresAt: session.expiresAt,
    });
  }

  extend(
    sessionId: string,
    authority: SupportAuthority,
    tenantApproverId: string,
    tenantPermissions: readonly string[],
    minutes: number,
    now: string,
  ) {
    this.requirePlatformPermission(authority, 'support:request');
    this.requireStepUp(authority, now);
    if (!tenantPermissions.includes('support:approve'))
      throw new Error('TENANT_SUPPORT_APPROVAL_REQUIRED');
    const session = this.refresh(this.require(sessionId), now);
    if (session.status !== 'active' || minutes < 1 || minutes > 120)
      throw new Error('SUPPORT_EXTENSION_DENIED');
    const extended: SupportSession = Object.freeze({
      ...session,
      expiresAt: new Date(Date.parse(now) + minutes * 60_000).toISOString(),
      approvedBy: tenantApproverId,
      approvedAt: now,
    });
    this.repository.sessions.set(sessionId, extended);
    return extended;
  }

  revoke(sessionId: string, actorId: string, now: string) {
    return this.endWith(sessionId, 'revoked', actorId, now);
  }

  end(sessionId: string, actorId: string, now: string) {
    return this.endWith(sessionId, 'ended', actorId, now);
  }

  visible(tenantId: string, now: string) {
    return [...this.repository.sessions.values()]
      .map((session) => this.refresh(session, now))
      .filter((session) => session.tenantId === tenantId && session.status === 'active');
  }

  private endWith(sessionId: string, status: 'revoked' | 'ended', actorId: string, now: string) {
    const session = this.require(sessionId);
    const ended: SupportSession = Object.freeze({
      ...session,
      status,
      endedAt: now,
      endReason: `${status}:${actorId}`,
    });
    this.repository.sessions.set(sessionId, ended);
    return ended;
  }

  private refresh(session: SupportSession, now: string) {
    if (session.status === 'active' && Date.parse(session.expiresAt) <= Date.parse(now)) {
      const expired: SupportSession = Object.freeze({
        ...session,
        status: 'expired',
        endedAt: now,
        endReason: 'expired',
      });
      this.repository.sessions.set(session.id, expired);
      return expired;
    }
    return session;
  }

  private require(id: string) {
    const value = this.repository.sessions.get(id);
    if (!value) throw new Error('SUPPORT_SESSION_NOT_FOUND');
    return value;
  }

  private requirePlatformPermission(authority: SupportAuthority, permission: string) {
    if (!authority.platformPermissions.includes(permission))
      throw new Error('PLATFORM_SUPPORT_PERMISSION_REQUIRED');
  }

  private requireStepUp(authority: SupportAuthority, now: string) {
    if (!authority.stepUpAt || Date.parse(authority.stepUpAt) < Date.parse(now) - 10 * 60_000)
      throw new Error('SUPPORT_STEP_UP_REQUIRED');
  }
}

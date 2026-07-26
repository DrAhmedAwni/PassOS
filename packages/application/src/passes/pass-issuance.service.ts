import { createHash, randomUUID } from 'node:crypto';

import {
  freezePass,
  freezePassAcknowledgment,
  freezePublicPassLink,
  freezeQrCredential,
  type Pass,
  type PassAcknowledgment,
  type PassStatus,
  type PublicPassLink,
  type QrCredential,
} from '@passos/domain';

import type { CredentialTokenService } from '../credentials/credential-token.service.js';
import { validToken } from '../credentials/credential-token.service.js';
import type { InMemoryInvitationRepository } from '../invitations/invitation.service.js';

export class InMemoryPassRepository {
  readonly #passes = new Map<string, Pass>();
  readonly #acknowledgments = new Map<string, PassAcknowledgment>();

  save(pass: Pass): Pass {
    const frozen = freezePass(pass);
    this.#passes.set(frozen.id, frozen);
    return frozen;
  }

  get(tenantId: string, passId: string): Pass {
    const pass = this.#passes.get(passId);
    if (pass?.tenantId !== tenantId) throw new Error('PASS_NOT_AVAILABLE');
    return pass;
  }

  list(tenantId: string): readonly Pass[] {
    return [...this.#passes.values()].filter((pass) => pass.tenantId === tenantId);
  }

  tenantIds(): readonly string[] {
    return [...new Set([...this.#passes.values()].map((pass) => pass.tenantId))];
  }

  findByInvitation(tenantId: string, invitationId: string): Pass | undefined {
    return this.list(tenantId).find((pass) => pass.invitationId === invitationId);
  }

  appendAcknowledgment(acknowledgment: PassAcknowledgment): PassAcknowledgment {
    const key = `${acknowledgment.tenantId}:${acknowledgment.passId}:${acknowledgment.acknowledgmentVersion}`;
    const existing = this.#acknowledgments.get(key);
    if (existing !== undefined) return existing;
    const frozen = freezePassAcknowledgment(acknowledgment);
    this.#acknowledgments.set(key, frozen);
    return frozen;
  }

  findAcknowledgment(
    tenantId: string,
    passId: string,
    acknowledgmentVersion: string,
  ): PassAcknowledgment | undefined {
    return this.#acknowledgments.get(`${tenantId}:${passId}:${acknowledgmentVersion}`);
  }
}

export class InMemoryCredentialRepository {
  readonly #credentials = new Map<string, QrCredential>();

  save(credential: QrCredential): QrCredential {
    const frozen = freezeQrCredential(credential);
    this.#credentials.set(frozen.id, frozen);
    return frozen;
  }

  get(tenantId: string, credentialId: string): QrCredential {
    const credential = this.#credentials.get(credentialId);
    if (credential?.tenantId !== tenantId) throw new Error('CREDENTIAL_NOT_AVAILABLE');
    return credential;
  }

  list(tenantId: string, passId?: string): readonly QrCredential[] {
    return [...this.#credentials.values()].filter(
      (credential) =>
        credential.tenantId === tenantId && (passId === undefined || credential.passId === passId),
    );
  }

  findByDigest(
    tenantId: string,
    keyProfileId: string,
    lookupDigest: string,
  ): QrCredential | undefined {
    return this.list(tenantId).find(
      (credential) =>
        credential.keyProfileId === keyProfileId && credential.lookupDigest === lookupDigest,
    );
  }
}

export class InMemoryPublicPassLinkRepository {
  readonly #links = new Map<string, PublicPassLink>();

  save(link: PublicPassLink): PublicPassLink {
    const frozen = freezePublicPassLink(link);
    this.#links.set(frozen.id, frozen);
    return frozen;
  }

  list(tenantId: string, passId?: string): readonly PublicPassLink[] {
    return [...this.#links.values()].filter(
      (link) => link.tenantId === tenantId && (passId === undefined || link.passId === passId),
    );
  }

  findByDigest(keyProfileId: string, lookupDigest: string): PublicPassLink | undefined {
    return [...this.#links.values()].find(
      (link) => link.keyProfileId === keyProfileId && link.lookupDigest === lookupDigest,
    );
  }
}

export class PublicPassRateLimiter {
  readonly #windows = new Map<string, { count: number; startedAt: number }>();

  constructor(
    private readonly limit = 10,
    private readonly windowMs = 60_000,
  ) {}

  consume(clientKey: string, tokenDigest: string, now: Date): void {
    const key = createHash('sha256').update(`${clientKey}\u0000${tokenDigest}`).digest('base64url');
    const current = this.#windows.get(key);
    if (current === undefined || now.getTime() - current.startedAt >= this.windowMs) {
      this.#windows.set(key, { count: 1, startedAt: now.getTime() });
      return;
    }
    if (current.count >= this.limit) throw new Error('PUBLIC_PASS_RATE_LIMITED');
    current.count += 1;
  }
}

export interface IssuedPassMaterial {
  readonly pass: Pass;
  readonly credential: QrCredential;
  readonly publicLink: PublicPassLink;
  readonly credentialPresentation: string;
  readonly publicLinkToken: string;
}

export class PassIssuanceService {
  readonly #issueKeys = new Map<string, IssuedPassMaterial>();
  readonly #replacementKeys = new Map<string, IssuedPassMaterial>();
  readonly #revocationKeys = new Map<string, Pass>();

  constructor(
    private readonly invitations: InMemoryInvitationRepository,
    private readonly passes: InMemoryPassRepository,
    private readonly credentials: InMemoryCredentialRepository,
    private readonly links: InMemoryPublicPassLinkRepository,
    private readonly tokens: CredentialTokenService,
    private readonly rateLimiter: PublicPassRateLimiter = new PublicPassRateLimiter(),
  ) {}

  issue(input: {
    readonly tenantId: string;
    readonly invitationId: string;
    readonly idempotencyKey: string;
    readonly actorId: string;
    readonly correlationId: string;
    readonly now?: Date;
  }): IssuedPassMaterial {
    const operationKey = key(input.tenantId, 'issue', input.idempotencyKey);
    const existing = this.#issueKeys.get(operationKey);
    if (existing !== undefined) return existing;
    const invitation = this.invitations.get(input.tenantId, input.invitationId);
    if (invitation.status !== 'authorized') throw new Error('PASS_ISSUANCE_NOT_ALLOWED');
    if (this.passes.findByInvitation(input.tenantId, input.invitationId) !== undefined) {
      throw new Error('PASS_ALREADY_ISSUED');
    }
    const now = input.now ?? new Date();
    if (Date.parse(invitation.validUntil) <= now.getTime()) throw new Error('PASS_WINDOW_EXPIRED');
    const passId = randomUUID();
    const credentialMaterial = this.tokens.generate(input.tenantId, 'credential');
    const linkMaterial = this.tokens.generate(input.tenantId, 'public-link');
    const credentialId = randomUUID();
    const pass = this.passes.save({
      id: passId,
      tenantId: invitation.tenantId,
      organizationId: invitation.organizationId,
      invitationId: invitation.id,
      hostIdentityId: invitation.hostIdentityId,
      visitorIdentityId: invitation.visitorIdentityId,
      siteId: invitation.siteId,
      ...(invitation.accessPointId === undefined
        ? {}
        : { accessPointId: invitation.accessPointId }),
      templateVersion: 'visitor-pass-v1',
      validFrom: invitation.validFrom,
      validUntil: invitation.validUntil,
      directions: ['entry', 'exit'],
      status: statusAt(invitation.validFrom, invitation.validUntil, now),
      usageLimit: 2,
      usageCount: 0,
      activeCredentialId: credentialId,
      version: 1,
      auditTrail: [
        {
          action: 'pass.issued',
          actorId: input.actorId,
          authority: 'pass.issue',
          correlationId: input.correlationId,
          occurredAt: now.toISOString(),
          afterStatus: statusAt(invitation.validFrom, invitation.validUntil, now),
        },
      ],
      createdAt: now.toISOString(),
    });
    const credential = this.credentials.save({
      id: credentialId,
      tenantId: input.tenantId,
      passId,
      credentialVersion: 1,
      lookupDigest: credentialMaterial.lookupDigest,
      keyProfileId: credentialMaterial.keyProfileId,
      validFrom: invitation.validFrom,
      validUntil: invitation.validUntil,
      status: 'active',
      usageLimit: pass.usageLimit,
      usageCount: 0,
      issuedAt: now.toISOString(),
    });
    const publicLink = this.links.save({
      id: randomUUID(),
      tenantId: input.tenantId,
      passId,
      lookupDigest: linkMaterial.lookupDigest,
      keyProfileId: linkMaterial.keyProfileId,
      status: 'active',
      expiresAt: new Date(Date.parse(invitation.validUntil) + 86_400_000).toISOString(),
      createdAt: now.toISOString(),
    });
    const result = Object.freeze({
      pass,
      credential,
      publicLink,
      credentialPresentation: credentialMaterial.token,
      publicLinkToken: linkMaterial.token,
    });
    this.#issueKeys.set(operationKey, result);
    return result;
  }

  replaceCredential(input: {
    readonly tenantId: string;
    readonly passId: string;
    readonly idempotencyKey: string;
    readonly actorId: string;
    readonly correlationId: string;
    readonly now?: Date;
  }): IssuedPassMaterial {
    const operationKey = key(input.tenantId, 'replace', input.idempotencyKey);
    const existing = this.#replacementKeys.get(operationKey);
    if (existing !== undefined) return existing;
    const pass = this.passes.get(input.tenantId, input.passId);
    if (!usablePassState(pass.status)) throw new Error('PASS_NOT_AVAILABLE');
    const prior =
      pass.activeCredentialId === undefined
        ? undefined
        : this.credentials.get(input.tenantId, pass.activeCredentialId);
    const now = input.now ?? new Date();
    const credentialMaterial = this.tokens.generate(input.tenantId, 'credential');
    const linkMaterial = this.tokens.generate(input.tenantId, 'public-link');
    const replacementId = randomUUID();
    if (prior !== undefined) {
      this.credentials.save({
        ...prior,
        status: 'replaced',
        replacedByCredentialId: replacementId,
        revokedAt: now.toISOString(),
      });
    }
    for (const link of this.links.list(input.tenantId, pass.id)) {
      if (link.status === 'active') {
        this.links.save({ ...link, status: 'revoked', revokedAt: now.toISOString() });
      }
    }
    const credential = this.credentials.save({
      id: replacementId,
      tenantId: pass.tenantId,
      passId: pass.id,
      credentialVersion: (prior?.credentialVersion ?? 0) + 1,
      lookupDigest: credentialMaterial.lookupDigest,
      keyProfileId: credentialMaterial.keyProfileId,
      validFrom: pass.validFrom,
      validUntil: pass.validUntil,
      status: 'active',
      usageLimit: pass.usageLimit,
      usageCount: pass.usageCount,
      issuedAt: now.toISOString(),
      ...(prior === undefined ? {} : { replacesCredentialId: prior.id }),
    });
    const publicLink = this.links.save({
      id: randomUUID(),
      tenantId: pass.tenantId,
      passId: pass.id,
      lookupDigest: linkMaterial.lookupDigest,
      keyProfileId: linkMaterial.keyProfileId,
      status: 'active',
      expiresAt: new Date(Date.parse(pass.validUntil) + 86_400_000).toISOString(),
      createdAt: now.toISOString(),
    });
    const updatedPass = this.passes.save({
      ...pass,
      activeCredentialId: credential.id,
      version: pass.version + 1,
      auditTrail: [
        ...pass.auditTrail,
        evidence('credential.replaced', input.actorId, input.correlationId, pass.status, now),
      ],
    });
    const result = Object.freeze({
      pass: updatedPass,
      credential,
      publicLink,
      credentialPresentation: credentialMaterial.token,
      publicLinkToken: linkMaterial.token,
    });
    this.#replacementKeys.set(operationKey, result);
    return result;
  }

  revokePass(input: {
    readonly tenantId: string;
    readonly passId: string;
    readonly idempotencyKey: string;
    readonly actorId: string;
    readonly correlationId: string;
    readonly reason: string;
    readonly now?: Date;
  }): Pass {
    const operationKey = key(input.tenantId, 'revoke', input.idempotencyKey);
    const existing = this.#revocationKeys.get(operationKey);
    if (existing !== undefined) return existing;
    const pass = this.passes.get(input.tenantId, input.passId);
    const now = input.now ?? new Date();
    for (const credential of this.credentials.list(input.tenantId, pass.id)) {
      if (credential.status === 'active') {
        this.credentials.save({ ...credential, status: 'revoked', revokedAt: now.toISOString() });
      }
    }
    for (const link of this.links.list(input.tenantId, pass.id)) {
      if (link.status === 'active') {
        this.links.save({ ...link, status: 'revoked', revokedAt: now.toISOString() });
      }
    }
    const revoked = this.passes.save({
      ...pass,
      status: 'revoked',
      version: pass.version + 1,
      auditTrail: [
        ...pass.auditTrail,
        {
          ...evidence(
            'pass.revoked',
            input.actorId,
            input.correlationId,
            'revoked',
            now,
            pass.status,
          ),
          reason: input.reason.trim(),
        },
      ],
    });
    this.#revocationKeys.set(operationKey, revoked);
    return revoked;
  }

  openPublicPass(input: {
    readonly linkToken: string;
    readonly clientKey: string;
    readonly locale: 'ar' | 'en';
    readonly now?: Date;
  }): {
    readonly passId: string;
    readonly reference: string;
    readonly status: PassStatus;
    readonly locale: 'ar' | 'en';
    readonly validFrom: string;
    readonly validUntil: string;
    readonly siteId: string;
    readonly accessPointId?: string;
    readonly qrUsable: boolean;
    readonly acknowledgmentVersion: string;
    readonly acknowledged: boolean;
  } {
    const now = input.now ?? new Date();
    const firstDigest = createHash('sha256').update(input.linkToken).digest('base64url');
    this.rateLimiter.consume(input.clientKey, firstDigest, now);
    const link = this.resolvePublicLink(input.linkToken, now);
    const pass = this.refreshLifecycle(this.passes.get(link.tenantId, link.passId), now);
    const status = pass.status;
    const activeCredential =
      pass.activeCredentialId === undefined
        ? undefined
        : this.credentials.get(pass.tenantId, pass.activeCredentialId);
    const qrUsable =
      status === 'active' &&
      activeCredential?.status === 'active' &&
      activeCredential.usageCount < activeCredential.usageLimit;
    const acknowledgmentVersion = 'visitor-instructions-v1';
    const acknowledged =
      this.passes.findAcknowledgment(pass.tenantId, pass.id, acknowledgmentVersion) !== undefined;
    return Object.freeze({
      passId: pass.id,
      reference: `PASS-${pass.id.slice(-6).toUpperCase()}`,
      status,
      locale: input.locale,
      validFrom: pass.validFrom,
      validUntil: pass.validUntil,
      siteId: pass.siteId,
      ...(pass.accessPointId === undefined ? {} : { accessPointId: pass.accessPointId }),
      qrUsable,
      acknowledgmentVersion,
      acknowledged,
    });
  }

  acknowledge(input: {
    readonly linkToken: string;
    readonly acknowledgmentVersion: string;
    readonly locale: 'ar' | 'en';
    readonly now?: Date;
  }): PassAcknowledgment {
    const now = input.now ?? new Date();
    const link = this.resolvePublicLink(input.linkToken, now);
    return this.passes.appendAcknowledgment({
      id: randomUUID(),
      tenantId: link.tenantId,
      passId: link.passId,
      acknowledgmentVersion: input.acknowledgmentVersion,
      locale: input.locale,
      acknowledgedAt: now.toISOString(),
    });
  }

  list(tenantId: string): readonly Pass[] {
    return this.passes.list(tenantId);
  }

  get(tenantId: string, passId: string): Pass {
    return this.passes.get(tenantId, passId);
  }

  private refreshLifecycle(pass: Pass, now: Date): Pass {
    const status = lifecycleStatus(pass, now);
    if (status === pass.status) return pass;
    if (status === 'expired' || status === 'fully-used') {
      for (const credential of this.credentials.list(pass.tenantId, pass.id)) {
        if (credential.status === 'active') {
          this.credentials.save({
            ...credential,
            status,
            ...(status === 'expired' ? { revokedAt: now.toISOString() } : {}),
          });
        }
      }
    }
    return this.passes.save({
      ...pass,
      status,
      version: pass.version + 1,
      auditTrail: [
        ...pass.auditTrail,
        evidence(
          `pass.${status}`,
          'pass-lifecycle-service',
          `lifecycle:${pass.id}:${status}`,
          status,
          now,
          pass.status,
        ),
      ],
    });
  }

  private resolvePublicLink(token: string, now: Date): PublicPassLink {
    if (!validToken(token)) throw new Error('PUBLIC_PASS_NOT_AVAILABLE');
    for (const tenantId of this.passes.tenantIds()) {
      const candidate = this.tokens
        .digestCandidates(tenantId, 'public-link', token)
        .map(({ keyProfileId, lookupDigest }) =>
          this.links.findByDigest(keyProfileId, lookupDigest),
        )
        .find((current) => current?.tenantId === tenantId);
      if (candidate !== undefined) return this.assertLinkAvailable(candidate, now);
    }
    throw new Error('PUBLIC_PASS_NOT_AVAILABLE');
  }

  private assertLinkAvailable(link: PublicPassLink, now: Date): PublicPassLink {
    if (link.status !== 'active' || Date.parse(link.expiresAt) <= now.getTime()) {
      throw new Error('PUBLIC_PASS_NOT_AVAILABLE');
    }
    return link;
  }
}

function statusAt(validFrom: string, validUntil: string, now: Date): PassStatus {
  if (Date.parse(validUntil) <= now.getTime()) return 'expired';
  if (Date.parse(validFrom) > now.getTime()) return 'not-yet-valid';
  return 'active';
}

function lifecycleStatus(pass: Pass, now: Date): PassStatus {
  if (!usablePassState(pass.status)) return pass.status;
  if (pass.usageCount >= pass.usageLimit) return 'fully-used';
  return statusAt(pass.validFrom, pass.validUntil, now);
}

function usablePassState(status: PassStatus): boolean {
  return status === 'pending' || status === 'not-yet-valid' || status === 'active';
}

function evidence(
  action: string,
  actorId: string,
  correlationId: string,
  afterStatus: PassStatus,
  now: Date,
  beforeStatus?: PassStatus,
) {
  return Object.freeze({
    action,
    actorId,
    authority: 'pass.manage',
    correlationId,
    occurredAt: now.toISOString(),
    ...(beforeStatus === undefined ? {} : { beforeStatus }),
    afterStatus,
  });
}

function key(...parts: readonly string[]): string {
  return parts.map((part) => encodeURIComponent(part)).join(':');
}

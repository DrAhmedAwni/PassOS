import { createHmac, randomBytes } from 'node:crypto';

import type { QrCredential } from '@passos/domain';

export interface CredentialKeyProfile {
  readonly id: string;
  readonly secret: Uint8Array;
  readonly state: 'active' | 'verify-only' | 'retired';
}

export interface CredentialLookupRepository {
  findByDigest(
    tenantId: string,
    keyProfileId: string,
    lookupDigest: string,
  ): QrCredential | undefined;
}

export class CredentialTokenService {
  readonly #profiles: ReadonlyMap<string, CredentialKeyProfile>;

  constructor(
    profiles: readonly CredentialKeyProfile[],
    readonly activeKeyProfileId: string,
  ) {
    this.#profiles = new Map(profiles.map((profile) => [profile.id, profile]));
    const active = this.#profiles.get(activeKeyProfileId);
    if (active?.state !== 'active' || active.secret.byteLength < 32) {
      throw new Error('CREDENTIAL_KEY_PROFILE_INVALID');
    }
  }

  generate(
    tenantId: string,
    purpose: 'credential' | 'public-link',
  ): {
    readonly token: string;
    readonly lookupDigest: string;
    readonly keyProfileId: string;
  } {
    const token = randomBytes(32).toString('base64url');
    return Object.freeze({
      token,
      lookupDigest: this.digest(tenantId, purpose, token, this.activeKeyProfileId),
      keyProfileId: this.activeKeyProfileId,
    });
  }

  digest(
    tenantId: string,
    purpose: 'credential' | 'public-link',
    token: string,
    keyProfileId: string,
  ): string {
    const profile = this.#profiles.get(keyProfileId);
    if (profile === undefined || profile.state === 'retired')
      throw new Error('KEY_PROFILE_RETIRED');
    return createHmac('sha256', profile.secret)
      .update(`${purpose}\u0000${tenantId}\u0000${token}`, 'utf8')
      .digest('base64url');
  }

  digestCandidates(
    tenantId: string,
    purpose: 'credential' | 'public-link',
    token: string,
  ): readonly { readonly keyProfileId: string; readonly lookupDigest: string }[] {
    return [...this.#profiles.values()]
      .filter((profile) => profile.state !== 'retired')
      .map((profile) => ({
        keyProfileId: profile.id,
        lookupDigest: this.digest(tenantId, purpose, token, profile.id),
      }));
  }

  resolve(
    tenantId: string,
    presentation: string,
    repository: CredentialLookupRepository,
    now = new Date(),
  ): QrCredential {
    const credential = this.lookup(tenantId, presentation, repository);
    if (
      credential === undefined ||
      credential.status !== 'active' ||
      Date.parse(credential.validFrom) > now.getTime() ||
      Date.parse(credential.validUntil) <= now.getTime() ||
      credential.usageCount >= credential.usageLimit
    ) {
      throw new Error('CREDENTIAL_NOT_AVAILABLE');
    }
    return credential;
  }

  lookup(
    tenantId: string,
    presentation: string,
    repository: CredentialLookupRepository,
  ): QrCredential | undefined {
    if (!validToken(presentation)) return undefined;
    return this.digestCandidates(tenantId, 'credential', presentation)
      .map(({ keyProfileId, lookupDigest }) =>
        repository.findByDigest(tenantId, keyProfileId, lookupDigest),
      )
      .find((candidate) => candidate !== undefined);
  }
}

export function validToken(value: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/u.test(value);
}

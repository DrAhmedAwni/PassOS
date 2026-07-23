export type QrCredentialStatus =
  'issued' | 'active' | 'rotated' | 'replaced' | 'revoked' | 'expired' | 'fully-used';

export interface QrCredential {
  readonly id: string;
  readonly tenantId: string;
  readonly passId: string;
  readonly credentialVersion: number;
  readonly lookupDigest: string;
  readonly keyProfileId: string;
  readonly validFrom: string;
  readonly validUntil: string;
  readonly status: QrCredentialStatus;
  readonly usageLimit: number;
  readonly usageCount: number;
  readonly issuedAt: string;
  readonly revokedAt?: string;
  readonly replacesCredentialId?: string;
  readonly replacedByCredentialId?: string;
}

export type PublicPassLinkStatus = 'active' | 'revoked' | 'expired';

export interface PublicPassLink {
  readonly id: string;
  readonly tenantId: string;
  readonly passId: string;
  readonly lookupDigest: string;
  readonly keyProfileId: string;
  readonly status: PublicPassLinkStatus;
  readonly expiresAt: string;
  readonly createdAt: string;
  readonly revokedAt?: string;
}

export function freezeQrCredential(credential: QrCredential): QrCredential {
  return Object.freeze({ ...credential });
}

export function freezePublicPassLink(link: PublicPassLink): PublicPassLink {
  return Object.freeze({ ...link });
}

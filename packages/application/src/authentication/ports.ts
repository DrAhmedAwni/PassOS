export interface OidcClaims {
  readonly issuer: string;
  readonly subject: string;
  readonly audience: readonly string[];
  readonly expiresAt: number;
  readonly issuedAt?: number;
  readonly assurance: readonly string[];
  readonly sessionId?: string;
}

export interface OidcTokenValidatorPort {
  validate(accessToken: string): Promise<OidcClaims>;
}

export interface SessionRevocationPort {
  isRevoked(sessionId: string): Promise<boolean>;
}

export interface LogoutPort {
  createLogoutUrl(idTokenHint?: string): URL;
}

export function hasStepUpAssurance(claims: OidcClaims, requiredAssurance: string): boolean {
  return claims.assurance.includes(requiredAssurance);
}

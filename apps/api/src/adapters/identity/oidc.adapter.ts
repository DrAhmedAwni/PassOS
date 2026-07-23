import type {
  LogoutPort,
  OidcClaims,
  OidcTokenValidatorPort,
  SessionRevocationPort,
} from '@passos/application';

interface TokenPayload {
  readonly aud?: string | readonly string[];
  readonly amr?: unknown;
}

export interface OidcAdapterOptions {
  readonly issuer: URL;
  readonly jwksUri: URL;
  readonly audience: string;
  readonly logoutEndpoint?: URL;
  readonly clockToleranceSeconds?: number;
}

function audience(payload: TokenPayload): readonly string[] {
  if (typeof payload.aud === 'string') return [payload.aud];
  return payload.aud ?? [];
}

export class OidcAdapter implements OidcTokenValidatorPort, LogoutPort {
  readonly #jose = import('jose');
  readonly #jwks;

  constructor(private readonly options: OidcAdapterOptions) {
    this.#jwks = this.#jose.then(({ createRemoteJWKSet }) => createRemoteJWKSet(options.jwksUri));
  }

  async validate(accessToken: string): Promise<OidcClaims> {
    if (accessToken.trim().length === 0) throw new Error('TOKEN_REQUIRED');
    const [{ jwtVerify }, jwks] = await Promise.all([this.#jose, this.#jwks]);
    const { payload } = await jwtVerify(accessToken, jwks, {
      issuer: this.options.issuer.toString().replace(/\/$/u, ''),
      audience: this.options.audience,
      clockTolerance: this.options.clockToleranceSeconds ?? 5,
    });
    if (payload.sub === undefined || payload.iss === undefined || payload.exp === undefined) {
      throw new Error('TOKEN_CLAIMS_INCOMPLETE');
    }
    const assurance = Array.isArray(payload.amr)
      ? payload.amr.filter((value): value is string => typeof value === 'string')
      : [];
    return {
      issuer: payload.iss,
      subject: payload.sub,
      audience: audience(payload),
      expiresAt: payload.exp,
      ...(payload.iat === undefined ? {} : { issuedAt: payload.iat }),
      assurance,
      ...(typeof payload.sid === 'string' ? { sessionId: payload.sid } : {}),
    };
  }

  createLogoutUrl(idTokenHint?: string): URL {
    if (this.options.logoutEndpoint === undefined) {
      throw new Error('OIDC_LOGOUT_NOT_CONFIGURED');
    }
    const url = new URL(this.options.logoutEndpoint);
    if (idTokenHint !== undefined) url.searchParams.set('id_token_hint', idTokenHint);
    return url;
  }
}

export class InMemorySessionRevocation implements SessionRevocationPort {
  readonly #revoked = new Set<string>();

  revoke(sessionId: string): void {
    this.#revoked.add(sessionId);
  }

  isRevoked(sessionId: string): Promise<boolean> {
    return Promise.resolve(this.#revoked.has(sessionId));
  }
}

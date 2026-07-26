import {
  exchangeCodeAsync,
  fetchDiscoveryAsync,
  loadAsync,
  makeRedirectUri,
  ResponseType,
  revokeAsync,
  type DiscoveryDocument,
} from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';

import type { MobileSession } from '../secure-storage/secure-session-store';

WebBrowser.maybeCompleteAuthSession();

export type MobileOidcConfig = {
  issuer: URL;
  clientId: string;
};

export async function signInWithOidc(
  config: MobileOidcConfig,
  options: { forceReauthentication?: boolean } = {},
): Promise<MobileSession> {
  const redirectUri = makeRedirectUri({
    scheme: 'passos',
    path: 'auth/callback',
  });
  const discovery = await fetchDiscoveryAsync(config.issuer.toString());
  requireDiscovery(discovery);
  const request = await loadAsync(
    {
      clientId: config.clientId,
      redirectUri,
      responseType: ResponseType.Code,
      scopes: ['openid', 'profile', 'offline_access'],
      usePKCE: true,
      ...(options.forceReauthentication
        ? { extraParams: { prompt: 'login', max_age: '0' } }
        : {}),
    },
    discovery,
  );
  const result = await request.promptAsync(discovery);
  if (result.type !== 'success' || typeof result.params.code !== 'string') {
    throw new Error(
      result.type === 'cancel' || result.type === 'dismiss'
        ? 'MOBILE_SIGN_IN_CANCELLED'
        : 'MOBILE_SIGN_IN_FAILED',
    );
  }
  const response = await exchangeCodeAsync(
    {
      clientId: config.clientId,
      code: result.params.code,
      redirectUri,
      extraParams: { code_verifier: request.codeVerifier ?? '' },
    },
    discovery,
  );
  if (
    response.accessToken.length < 16 ||
    response.expiresIn === undefined ||
    response.expiresIn <= 0
  ) {
    throw new Error('MOBILE_OIDC_TOKEN_INVALID');
  }
  return {
    kind: 'account',
    accessToken: response.accessToken,
    expiresAt: new Date(
      (response.issuedAt + response.expiresIn) * 1000,
    ).toISOString(),
    subject: 'pending-server-verification',
    ...(response.refreshToken === undefined
      ? {}
      : { refreshToken: response.refreshToken }),
  };
}

export async function revokeOidcSession(
  config: MobileOidcConfig,
  session: MobileSession,
): Promise<void> {
  const discovery = await fetchDiscoveryAsync(config.issuer.toString());
  if (discovery.revocationEndpoint === undefined) return;
  await revokeAsync(
    {
      clientId: config.clientId,
      token: session.refreshToken ?? session.accessToken,
    },
    { revocationEndpoint: discovery.revocationEndpoint },
  );
}

function requireDiscovery(
  discovery: DiscoveryDocument,
): asserts discovery is DiscoveryDocument & {
  authorizationEndpoint: string;
  tokenEndpoint: string;
} {
  if (
    discovery.authorizationEndpoint === undefined ||
    discovery.tokenEndpoint === undefined
  ) {
    throw new Error('MOBILE_OIDC_DISCOVERY_INVALID');
  }
}

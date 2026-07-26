export type MobileRuntimeConfig = {
  apiBaseUrl: URL;
  universalLinkHost: string;
  offlineSigningKeys: Readonly<Record<string, string>>;
  workforceOidc?: {
    issuer: URL;
    clientId: string;
  };
};

export function readMobileRuntimeConfig(
  input: {
    apiUrl?: string;
    appHost?: string;
    oidcIssuer?: string;
    oidcClientId?: string;
    offlineSigningKeys?: string;
    allowInsecureLocalhost?: boolean;
  } = {},
): MobileRuntimeConfig {
  const apiUrl =
    input.apiUrl ?? environmentString(process.env.EXPO_PUBLIC_PASSOS_API_URL);
  const appHost =
    input.appHost ?? environmentString(process.env.EXPO_PUBLIC_PASSOS_APP_HOST);
  const oidcIssuer =
    input.oidcIssuer ??
    environmentString(process.env.EXPO_PUBLIC_PASSOS_OIDC_ISSUER);
  const oidcClientId =
    input.oidcClientId ??
    environmentString(process.env.EXPO_PUBLIC_PASSOS_OIDC_CLIENT_ID);
  const offlineSigningKeys = parseSigningKeys(
    input.offlineSigningKeys ??
      environmentString(process.env.EXPO_PUBLIC_PASSOS_OFFLINE_SIGNING_KEYS),
  );
  try {
    const apiBaseUrl = new URL(apiUrl ?? '');
    const localDevelopment =
      input.allowInsecureLocalhost === true &&
      apiBaseUrl.protocol === 'http:' &&
      ['localhost', '127.0.0.1', '10.0.2.2'].includes(apiBaseUrl.hostname);
    if (
      (apiBaseUrl.protocol !== 'https:' && !localDevelopment) ||
      apiBaseUrl.username !== '' ||
      apiBaseUrl.password !== '' ||
      apiBaseUrl.search !== '' ||
      apiBaseUrl.hash !== '' ||
      !isHostname(appHost)
    ) {
      throw new Error('invalid');
    }
    const workforceOidc =
      oidcIssuer === undefined && oidcClientId === undefined
        ? undefined
        : validateOidc(oidcIssuer, oidcClientId);
    return {
      apiBaseUrl: new URL('/', apiBaseUrl),
      universalLinkHost: appHost,
      offlineSigningKeys,
      ...(workforceOidc === undefined ? {} : { workforceOidc }),
    };
  } catch {
    throw new Error('MOBILE_RUNTIME_CONFIG_INVALID');
  }
}

function parseSigningKeys(
  value: string | undefined,
): Readonly<Record<string, string>> {
  if (value === undefined) return {};
  try {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    const entries = Object.entries(parsed);
    if (
      entries.length === 0 ||
      entries.length > 10 ||
      entries.some(
        ([profile, key]) =>
          !/^[A-Za-z0-9._:-]{3,128}$/u.test(profile) ||
          typeof key !== 'string' ||
          !/^[A-Za-z0-9_-]{43}$/u.test(key),
      )
    ) {
      throw new Error('invalid');
    }
    return Object.freeze(Object.fromEntries(entries) as Record<string, string>);
  } catch {
    throw new Error('MOBILE_RUNTIME_CONFIG_INVALID');
  }
}

function validateOidc(
  issuerValue: string | undefined,
  clientId: string | undefined,
): NonNullable<MobileRuntimeConfig['workforceOidc']> {
  const issuer = new URL(issuerValue ?? '');
  if (
    issuer.protocol !== 'https:' ||
    issuer.search !== '' ||
    issuer.hash !== '' ||
    typeof clientId !== 'string' ||
    !/^[A-Za-z0-9._:-]{3,128}$/.test(clientId)
  ) {
    throw new Error('MOBILE_RUNTIME_CONFIG_INVALID');
  }
  return { issuer: new URL(issuer.toString().replace(/\/?$/u, '/')), clientId };
}

function environmentString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : undefined;
}

function isHostname(value: string | undefined): value is string {
  return (
    value !== undefined &&
    value.length <= 253 &&
    /^(?=.{1,253}$)(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/.test(
      value,
    )
  );
}

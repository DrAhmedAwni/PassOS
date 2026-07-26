import { UserManager, WebStorageStateStore, type User } from 'oidc-client-ts';

let manager: UserManager | undefined;
let restorePromise: Promise<User | null> | undefined;

export function adminAuthConfigured(): boolean {
  return (
    runtimeValue('VITE_PASSOS_OIDC_ISSUER') !== undefined &&
    runtimeValue('VITE_PASSOS_OIDC_CLIENT_ID') !== undefined
  );
}

export function adminUserManager(): UserManager {
  if (manager !== undefined) return manager;
  const authority = secureUrl(requiredValue('VITE_PASSOS_OIDC_ISSUER'), 'VITE_PASSOS_OIDC_ISSUER');
  const clientId = requiredValue('VITE_PASSOS_OIDC_CLIENT_ID');
  const origin = window.location.origin;
  manager = new UserManager({
    authority: authority.toString(),
    client_id: clientId,
    redirect_uri: `${origin}/auth/callback`,
    post_logout_redirect_uri: origin,
    response_type: 'code',
    scope: 'openid profile email',
    automaticSilentRenew: true,
    revokeTokensOnSignout: true,
    userStore: new WebStorageStateStore({ store: window.sessionStorage }),
  });
  return manager;
}

export function restoreAdminUser(): Promise<User | null> {
  restorePromise ??= restoreAdminUserOnce();
  return restorePromise;
}

async function restoreAdminUserOnce(): Promise<User | null> {
  const auth = adminUserManager();
  if (
    window.location.pathname === '/auth/callback' &&
    new URLSearchParams(window.location.search).has('code')
  ) {
    const user = await auth.signinRedirectCallback();
    window.history.replaceState({}, document.title, '/');
    return user;
  }
  const user = await auth.getUser();
  return user?.expired === false ? user : null;
}

export async function signInAdmin(): Promise<void> {
  const auth = adminUserManager();
  restorePromise = undefined;
  await auth.clearStaleState();
  await auth.signinRedirect({ prompt: 'login' });
}

export async function signOutAdmin(): Promise<void> {
  restorePromise = undefined;
  await adminUserManager().signoutRedirect();
}

export async function resetAdminAuthentication(): Promise<void> {
  restorePromise = undefined;
  if (manager !== undefined) {
    await manager.removeUser();
    await manager.clearStaleState();
  }
  if (window.location.pathname === '/auth/callback') {
    window.history.replaceState({}, document.title, '/');
  }
}

function requiredValue(name: string): string {
  const value = runtimeValue(name);
  if (value === undefined) throw new Error('ADMIN_RUNTIME_CONFIG_INVALID');
  return value;
}

function runtimeValue(name: string): string | undefined {
  const values = import.meta.env as Record<string, unknown>;
  const value = values[name];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function secureUrl(value: string, name: string): URL {
  const url = new URL(value);
  const local =
    import.meta.env.DEV &&
    url.protocol === 'http:' &&
    ['localhost', '127.0.0.1'].includes(url.hostname);
  if (
    (url.protocol !== 'https:' && !local) ||
    url.username !== '' ||
    url.password !== '' ||
    url.search !== '' ||
    url.hash !== ''
  ) {
    throw new Error(`${name}_INVALID`);
  }
  return url;
}

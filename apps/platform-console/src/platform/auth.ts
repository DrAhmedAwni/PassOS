import { UserManager, WebStorageStateStore, type User } from 'oidc-client-ts';

let manager: UserManager | undefined;
let restorePromise: Promise<User | null> | undefined;

export function platformUserManager(): UserManager {
  manager ??= new UserManager({
    authority: required('VITE_PASSOS_OIDC_ISSUER'),
    client_id: required('VITE_PASSOS_PLATFORM_OIDC_CLIENT_ID'),
    redirect_uri: `${window.location.origin}/auth/callback`,
    post_logout_redirect_uri: window.location.origin,
    response_type: 'code',
    scope: 'openid profile email',
    automaticSilentRenew: true,
    userStore: new WebStorageStateStore({ store: window.sessionStorage }),
  });
  return manager;
}

export function restorePlatformUser(): Promise<User | null> {
  restorePromise ??= restoreOnce();
  return restorePromise;
}

async function restoreOnce(): Promise<User | null> {
  const auth = platformUserManager();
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

export async function signInPlatform(): Promise<void> {
  restorePromise = undefined;
  const auth = platformUserManager();
  await auth.removeUser();
  await auth.clearStaleState();
  await auth.signinRedirect({ prompt: 'login', login_hint: 'owner' });
}

export async function signOutPlatform(): Promise<void> {
  restorePromise = undefined;
  await platformUserManager().signoutRedirect();
}

function required(name: string): string {
  const value = (import.meta.env as Record<string, unknown>)[name];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${name}_REQUIRED`);
  }
  return value.trim();
}

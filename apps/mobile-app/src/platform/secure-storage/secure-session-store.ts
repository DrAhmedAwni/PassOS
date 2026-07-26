import * as SecureStore from 'expo-secure-store';

import type { MobilePass } from '../../features/pass-wallet/pass-wallet';
import type {
  MobileEnrollmentStatus,
  MobileScannerDevice,
} from '../api/mobile-api';

const SESSION_KEY = 'passos.mobile.session.v1';
const CREDENTIAL_PREFIX = 'passos.mobile.pass-credential.v1.';
const PASS_GRANT_INDEX_KEY = 'passos.mobile.pass-grant-index.v1';
const PASS_GRANT_PREFIX = 'passos.mobile.pass-grant.v1.';
const DEVICE_BINDING_KEY = 'passos.mobile.device-binding.v1';
const opaqueTokenPattern = /^[A-Za-z0-9_-]{43,256}$/;

export type MobileSession = {
  kind: 'guest' | 'account';
  accessToken: string;
  expiresAt: string;
  subject: string;
  refreshToken?: string;
};

export type PassActivationGrant = {
  linkToken: string;
  credential: string;
  pass: MobilePass;
  updatedAt: string;
};

export type MobileDeviceBinding = {
  code: string;
  hardwareId: string;
  enrollmentId: string;
  status: MobileEnrollmentStatus['status'];
  device?: MobileScannerDevice;
  updatedAt: string;
};

const storageOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export async function saveMobileSession(session: MobileSession): Promise<void> {
  validateSession(session);
  await SecureStore.setItemAsync(
    SESSION_KEY,
    JSON.stringify(session),
    storageOptions,
  );
}

export async function loadMobileSession(
  now = new Date(),
): Promise<MobileSession | null> {
  const encoded = await SecureStore.getItemAsync(SESSION_KEY);
  if (encoded === null) return null;
  try {
    const session = JSON.parse(encoded) as MobileSession;
    validateSession(session);
    if (Date.parse(session.expiresAt) <= now.getTime()) {
      await clearMobileSession();
      return null;
    }
    return session;
  } catch {
    await clearMobileSession();
    return null;
  }
}

export async function clearMobileSession(): Promise<void> {
  await SecureStore.deleteItemAsync(SESSION_KEY);
}

export async function saveMobileDeviceBinding(
  binding: MobileDeviceBinding,
): Promise<void> {
  validateDeviceBinding(binding);
  await SecureStore.setItemAsync(
    DEVICE_BINDING_KEY,
    JSON.stringify(binding),
    storageOptions,
  );
}

export async function loadMobileDeviceBinding(): Promise<MobileDeviceBinding | null> {
  const encoded = await SecureStore.getItemAsync(DEVICE_BINDING_KEY);
  if (encoded === null) return null;
  try {
    const binding = JSON.parse(encoded) as MobileDeviceBinding;
    validateDeviceBinding(binding);
    return binding;
  } catch {
    await SecureStore.deleteItemAsync(DEVICE_BINDING_KEY);
    return null;
  }
}

export async function clearMobileDeviceBinding(): Promise<void> {
  await SecureStore.deleteItemAsync(DEVICE_BINDING_KEY);
}

export async function savePassCredential(
  passId: string,
  credential: string,
): Promise<void> {
  validateStorageIdentifier(passId);
  if (!/^[A-Za-z0-9_-]{43,256}$/.test(credential)) {
    throw new Error('MOBILE_PASS_CREDENTIAL_INVALID');
  }
  await SecureStore.setItemAsync(
    `${CREDENTIAL_PREFIX}${passId}`,
    credential,
    storageOptions,
  );
}

export async function loadPassCredential(
  passId: string,
): Promise<string | null> {
  validateStorageIdentifier(passId);
  return SecureStore.getItemAsync(`${CREDENTIAL_PREFIX}${passId}`);
}

export async function clearPassCredential(passId: string): Promise<void> {
  validateStorageIdentifier(passId);
  await SecureStore.deleteItemAsync(`${CREDENTIAL_PREFIX}${passId}`);
}

export async function savePassActivationGrant(
  grant: PassActivationGrant,
): Promise<void> {
  validatePassActivationGrant(grant);
  const passId = grant.pass.id;
  await SecureStore.setItemAsync(
    `${PASS_GRANT_PREFIX}${passId}`,
    JSON.stringify(grant),
    storageOptions,
  );
  const passIds = await loadPassGrantIndex();
  if (!passIds.includes(passId)) {
    passIds.push(passId);
    await SecureStore.setItemAsync(
      PASS_GRANT_INDEX_KEY,
      JSON.stringify(passIds),
      storageOptions,
    );
  }
}

export async function loadPassActivationGrants(): Promise<
  PassActivationGrant[]
> {
  const passIds = await loadPassGrantIndex();
  const grants: PassActivationGrant[] = [];
  for (const passId of passIds) {
    const key = `${PASS_GRANT_PREFIX}${passId}`;
    const encoded = await SecureStore.getItemAsync(key);
    if (encoded === null) continue;
    try {
      const grant = JSON.parse(encoded) as PassActivationGrant;
      validatePassActivationGrant(grant);
      grants.push(grant);
    } catch {
      await SecureStore.deleteItemAsync(key);
    }
  }
  return grants;
}

async function loadPassGrantIndex(): Promise<string[]> {
  const encoded = await SecureStore.getItemAsync(PASS_GRANT_INDEX_KEY);
  if (encoded === null) return [];
  try {
    const values = JSON.parse(encoded) as unknown;
    if (!Array.isArray(values) || !values.every(isStorageIdentifier)) {
      throw new Error('MOBILE_PASS_GRANT_INDEX_INVALID');
    }
    return [...new Set(values)];
  } catch {
    await SecureStore.deleteItemAsync(PASS_GRANT_INDEX_KEY);
    return [];
  }
}

function validatePassActivationGrant(grant: PassActivationGrant): void {
  if (
    typeof grant !== 'object' ||
    grant === null ||
    !opaqueTokenPattern.test(grant.linkToken) ||
    !opaqueTokenPattern.test(grant.credential) ||
    !Number.isFinite(Date.parse(grant.updatedAt))
  ) {
    throw new Error('MOBILE_PASS_GRANT_INVALID');
  }
  validateMobilePass(grant.pass);
}

function validateMobilePass(pass: MobilePass): void {
  const statuses = [
    'pending',
    'active',
    'revoked',
    'fully-used',
    'invalid',
    'unavailable',
  ];
  if (
    typeof pass !== 'object' ||
    pass === null ||
    !isStorageIdentifier(pass.id) ||
    !hasText(pass.reference) ||
    !statuses.includes(pass.status) ||
    !Number.isFinite(Date.parse(pass.validFrom)) ||
    !Number.isFinite(Date.parse(pass.validUntil)) ||
    !hasText(pass.locationLabel) ||
    typeof pass.acknowledgmentRequired !== 'boolean' ||
    typeof pass.acknowledged !== 'boolean' ||
    (pass.acknowledgmentRequired && !hasText(pass.acknowledgmentVersion)) ||
    (pass.credential !== undefined &&
      !opaqueTokenPattern.test(pass.credential)) ||
    (pass.status === 'active' &&
      !opaqueTokenPattern.test(pass.credential ?? ''))
  ) {
    throw new Error('MOBILE_PASS_GRANT_INVALID');
  }
}

function validateSession(session: MobileSession): void {
  if (
    (session.kind !== 'guest' && session.kind !== 'account') ||
    session.accessToken.trim().length < 16 ||
    session.subject.trim().length === 0 ||
    !Number.isFinite(Date.parse(session.expiresAt)) ||
    (session.refreshToken !== undefined && session.refreshToken.length < 16)
  ) {
    throw new Error('MOBILE_SESSION_INVALID');
  }
}

function validateDeviceBinding(binding: MobileDeviceBinding): void {
  if (
    typeof binding !== 'object' ||
    binding === null ||
    !/^[A-Za-z0-9_-]{32}$/.test(binding.code) ||
    !/^[A-Za-z0-9_-]{43}$/.test(binding.hardwareId) ||
    !isStorageIdentifier(binding.enrollmentId) ||
    !['pending', 'approved', 'rejected', 'expired'].includes(binding.status) ||
    !Number.isFinite(Date.parse(binding.updatedAt)) ||
    (binding.status === 'approved' && binding.device === undefined) ||
    (binding.device !== undefined &&
      (!isStorageIdentifier(binding.device.id) ||
        !['approved', 'update-blocked', 'suspended', 'revoked'].includes(
          binding.device.lifecycle,
        )))
  ) {
    throw new Error('MOBILE_DEVICE_BINDING_INVALID');
  }
}

function validateStorageIdentifier(value: string): void {
  if (!isStorageIdentifier(value)) {
    throw new Error('MOBILE_STORAGE_IDENTIFIER_INVALID');
  }
}

function isStorageIdentifier(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

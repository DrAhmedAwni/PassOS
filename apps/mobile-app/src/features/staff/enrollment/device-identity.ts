import * as ed from '@noble/ed25519';
import { x25519 } from '@noble/curves/ed25519.js';
import { sha512 } from '@noble/hashes/sha2.js';
import { getRandomBytes } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

ed.hashes.sha512 = sha512;
ed.hashes.sha512Async = message => Promise.resolve(sha512(message));

const DEVICE_IDENTITY_KEY = 'passos.mobile.device-identity.v1';
const encoder = new TextEncoder();
const storageOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

export type MobileDeviceIdentity = {
  hardwareId: string;
  publicKeyPem: string;
  encryptionPublicKey: string;
};

type StoredDeviceIdentity = MobileDeviceIdentity & {
  secretKey: string;
  encryptionSecretKey: string;
};

export async function loadOrCreateDeviceIdentity(): Promise<MobileDeviceIdentity> {
  const stored = await loadStoredIdentity();
  if (stored !== null) return publicIdentity(stored);
  const secretKey = getRandomBytes(32);
  const publicKey = ed.getPublicKey(secretKey);
  const encryptionSecretKey = getRandomBytes(32);
  const identity: StoredDeviceIdentity = {
    hardwareId: base64Url(getRandomBytes(32)),
    publicKeyPem: ed25519PublicKeyPem(publicKey),
    encryptionPublicKey: base64Url(x25519.getPublicKey(encryptionSecretKey)),
    secretKey: base64Url(secretKey),
    encryptionSecretKey: base64Url(encryptionSecretKey),
  };
  await SecureStore.setItemAsync(
    DEVICE_IDENTITY_KEY,
    JSON.stringify(identity),
    storageOptions,
  );
  return publicIdentity(identity);
}

export async function createEnrollmentProof(
  code: string,
  appVersion: string,
): Promise<{
  hardwareId: string;
  publicKeyPem: string;
  encryptionPublicKey: string;
  proofSignature: string;
}> {
  const identity = await requireStoredIdentity();
  return {
    hardwareId: identity.hardwareId,
    publicKeyPem: identity.publicKeyPem,
    encryptionPublicKey: identity.encryptionPublicKey,
    proofSignature: sign(
      identity,
      [
        'enroll',
        code,
        identity.hardwareId,
        appVersion,
        identity.encryptionPublicKey,
      ].join('\u0000'),
    ),
  };
}

export async function createDeviceProof(input: {
  tenantId: string;
  deviceId: string;
  accessPointId: string;
  direction: 'entry' | 'exit';
  now?: Date;
}): Promise<string> {
  const identity = await requireStoredIdentity();
  const nonce = base64Url(getRandomBytes(24));
  const timestamp = (input.now ?? new Date()).toISOString();
  const statement = [
    'scan',
    input.tenantId,
    input.deviceId,
    input.accessPointId,
    input.direction,
    nonce,
    timestamp,
  ].join('\u0000');
  return base64Url(
    encoder.encode(
      JSON.stringify({
        nonce,
        timestamp,
        signature: sign(identity, statement),
      }),
    ),
  );
}

function sign(identity: StoredDeviceIdentity, statement: string): string {
  return base64Url(
    ed.sign(encoder.encode(statement), fromBase64Url(identity.secretKey)),
  );
}

async function requireStoredIdentity(): Promise<StoredDeviceIdentity> {
  await loadOrCreateDeviceIdentity();
  const identity = await loadStoredIdentity();
  if (identity === null) throw new Error('MOBILE_DEVICE_IDENTITY_UNAVAILABLE');
  return identity;
}

async function loadStoredIdentity(): Promise<StoredDeviceIdentity | null> {
  const encoded = await SecureStore.getItemAsync(DEVICE_IDENTITY_KEY);
  if (encoded === null) return null;
  try {
    const value = JSON.parse(encoded) as Partial<StoredDeviceIdentity>;
    if (
      typeof value.hardwareId !== 'string' ||
      !/^[A-Za-z0-9_-]{43}$/.test(value.hardwareId) ||
      typeof value.publicKeyPem !== 'string' ||
      !value.publicKeyPem.startsWith('-----BEGIN PUBLIC KEY-----') ||
      typeof value.encryptionPublicKey !== 'string' ||
      !/^[A-Za-z0-9_-]{43}$/.test(value.encryptionPublicKey) ||
      typeof value.secretKey !== 'string' ||
      !/^[A-Za-z0-9_-]{43}$/.test(value.secretKey) ||
      typeof value.encryptionSecretKey !== 'string' ||
      !/^[A-Za-z0-9_-]{43}$/.test(value.encryptionSecretKey)
    ) {
      throw new Error('invalid');
    }
    return value as StoredDeviceIdentity;
  } catch {
    await SecureStore.deleteItemAsync(DEVICE_IDENTITY_KEY);
    return null;
  }
}

function publicIdentity(identity: StoredDeviceIdentity): MobileDeviceIdentity {
  return {
    hardwareId: identity.hardwareId,
    publicKeyPem: identity.publicKeyPem,
    encryptionPublicKey: identity.encryptionPublicKey,
  };
}

export async function deriveOfflineProjectionSecret(
  ephemeralPublicKey: string,
): Promise<Uint8Array> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(ephemeralPublicKey)) {
    throw new Error('MOBILE_OFFLINE_EPHEMERAL_KEY_INVALID');
  }
  const identity = await requireStoredIdentity();
  return x25519.getSharedSecret(
    fromBase64Url(identity.encryptionSecretKey),
    fromBase64Url(ephemeralPublicKey),
  );
}

function ed25519PublicKeyPem(publicKey: Uint8Array): string {
  const spkiPrefix = Uint8Array.from([
    0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00,
  ]);
  const der = new Uint8Array(spkiPrefix.length + publicKey.length);
  der.set(spkiPrefix);
  der.set(publicKey, spkiPrefix.length);
  const encoded = base64(der);
  return `-----BEGIN PUBLIC KEY-----\n${encoded.match(/.{1,64}/gu)?.join('\n') ?? encoded}\n-----END PUBLIC KEY-----`;
}

function base64Url(value: Uint8Array): string {
  return base64(value)
    .replace(/\+/gu, '-')
    .replace(/\//gu, '_')
    .replace(/=+$/gu, '');
}

function fromBase64Url(value: string): Uint8Array {
  const standard = value.replace(/-/gu, '+').replace(/_/gu, '/');
  const padded = standard.padEnd(Math.ceil(standard.length / 4) * 4, '=');
  return fromBase64(padded);
}

const alphabet =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64(value: Uint8Array): string {
  let result = '';
  for (let index = 0; index < value.length; index += 3) {
    const first = value[index] ?? 0;
    const second = value[index + 1] ?? 0;
    const third = value[index + 2] ?? 0;
    const combined = (first << 16) | (second << 8) | third;
    result += alphabet[(combined >> 18) & 63];
    result += alphabet[(combined >> 12) & 63];
    result += index + 1 < value.length ? alphabet[(combined >> 6) & 63] : '=';
    result += index + 2 < value.length ? alphabet[combined & 63] : '=';
  }
  return result;
}

function fromBase64(value: string): Uint8Array {
  const clean = value.replace(/=+$/u, '');
  const result: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const character of clean) {
    const index = alphabet.indexOf(character);
    if (index < 0) throw new Error('MOBILE_DEVICE_KEY_INVALID');
    buffer = (buffer << 6) | index;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      result.push((buffer >> bits) & 0xff);
    }
  }
  return Uint8Array.from(result);
}

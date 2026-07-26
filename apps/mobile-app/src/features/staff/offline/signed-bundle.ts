import * as ed from '@noble/ed25519';
import { sha256, sha512 } from '@noble/hashes/sha2.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import * as Crypto from 'expo-crypto';

import { deriveOfflineProjectionSecret } from '../enrollment/device-identity';

ed.hashes.sha512 = sha512;
ed.hashes.sha512Async = message => Promise.resolve(sha512(message));

export type MobileOfflineBundle = {
  id: string;
  tenantId: string;
  organizationId: string;
  siteId: string;
  accessPointId: string;
  deviceId: string;
  direction: 'entry' | 'exit';
  schemaVersion: number;
  bundleVersion: number;
  policyVersionId: string;
  configurationVersionId: string;
  riskTier: 'low';
  issuedAt: string;
  expiresAt: string;
  contentHash: string;
  signatureProfileId: string;
  signature: string;
  encryptionProfileId: 'platform-keystore-aes-256-gcm-v1';
  encryptedProjection: string;
  signedPayload: string;
  status: 'published';
};

type SignedPayload = Pick<
  MobileOfflineBundle,
  | 'id'
  | 'tenantId'
  | 'organizationId'
  | 'siteId'
  | 'accessPointId'
  | 'deviceId'
  | 'direction'
  | 'schemaVersion'
  | 'bundleVersion'
  | 'policyVersionId'
  | 'configurationVersionId'
  | 'riskTier'
  | 'issuedAt'
  | 'expiresAt'
  | 'encryptionProfileId'
  | 'encryptedProjection'
>;

export type OfflineCredential = {
  lookupDigest: string;
  status: 'active' | 'revoked' | 'expired' | 'fully-used';
  directions: ('entry' | 'exit')[];
  validFrom: string;
  validUntil: string;
  usageRemaining: number;
};

export type OfflineProjection = {
  schemaVersion: 1;
  bundleId: string;
  issuedAt: string;
  expiresAt: string;
  credentials: OfflineCredential[];
  reasonTaxonomy: string[];
};

export async function verifyOfflineBundle(
  bundle: MobileOfflineBundle,
  signingKeys: Readonly<Record<string, string>>,
  scope: {
    tenantId: string;
    organizationId: string;
    siteId: string;
    accessPointId: string;
    deviceId: string;
    direction: 'entry' | 'exit';
  },
  now = new Date(),
): Promise<SignedPayload> {
  if (
    bundle.status !== 'published' ||
    bundle.schemaVersion !== 1 ||
    bundle.riskTier !== 'low' ||
    bundle.encryptionProfileId !== 'platform-keystore-aes-256-gcm-v1' ||
    Date.parse(bundle.issuedAt) > now.getTime() + 30_000 ||
    Date.parse(bundle.expiresAt) <= now.getTime() ||
    Date.parse(bundle.expiresAt) - Date.parse(bundle.issuedAt) > 8 * 60 * 60_000
  ) {
    throw new Error('MOBILE_OFFLINE_BUNDLE_INVALID');
  }
  const signedBytes = decodeBase64Url(bundle.signedPayload);
  const digest = toHex(sha256(signedBytes));
  if (digest !== bundle.contentHash) {
    throw new Error('MOBILE_OFFLINE_BUNDLE_TAMPERED');
  }
  const publicKey = signingKeys[bundle.signatureProfileId];
  if (
    publicKey === undefined ||
    !(await ed.verifyAsync(
      decodeBase64Url(bundle.signature),
      signedBytes,
      decodeBase64Url(publicKey),
    ))
  ) {
    throw new Error('MOBILE_OFFLINE_BUNDLE_SIGNATURE_INVALID');
  }
  const payload = parsePayload(new TextDecoder().decode(signedBytes));
  for (const key of [
    'tenantId',
    'organizationId',
    'siteId',
    'accessPointId',
    'deviceId',
    'direction',
  ] as const) {
    if (payload[key] !== scope[key] || payload[key] !== bundle[key]) {
      throw new Error('MOBILE_OFFLINE_BUNDLE_SCOPE_MISMATCH');
    }
  }
  for (const key of [
    'id',
    'schemaVersion',
    'bundleVersion',
    'policyVersionId',
    'configurationVersionId',
    'riskTier',
    'issuedAt',
    'expiresAt',
    'encryptionProfileId',
    'encryptedProjection',
  ] as const) {
    if (payload[key] !== bundle[key]) {
      throw new Error('MOBILE_OFFLINE_BUNDLE_TAMPERED');
    }
  }
  return payload;
}

export async function decryptOfflineProjection(
  bundle: MobileOfflineBundle,
): Promise<OfflineProjection> {
  const envelope = parseEnvelope(
    new TextDecoder().decode(decodeBase64Url(bundle.encryptedProjection)),
  );
  const shared = await deriveOfflineProjectionSecret(
    envelope.ephemeralPublicKey,
  );
  const keyBytes = hkdf(
    sha256,
    shared,
    sha256(new TextEncoder().encode(bundle.id)),
    new TextEncoder().encode('passos-offline-projection-v1'),
    32,
  );
  const key = await Crypto.AESEncryptionKey.import(keyBytes);
  const sealed = Crypto.AESSealedData.fromParts(
    decodeBase64Url(envelope.iv),
    decodeBase64Url(envelope.ciphertext),
    decodeBase64Url(envelope.tag),
  );
  const plaintext = await Crypto.aesDecryptAsync(sealed, key);
  const bytes =
    typeof plaintext === 'string' ? decodeBase64(plaintext) : plaintext;
  return parseProjection(new TextDecoder().decode(bytes), bundle);
}

function parseEnvelope(value: string): {
  version: 1;
  ephemeralPublicKey: string;
  iv: string;
  ciphertext: string;
  tag: string;
} {
  try {
    const parsed = JSON.parse(value) as Record<string, unknown>;
    if (
      parsed.version !== 1 ||
      typeof parsed.ephemeralPublicKey !== 'string' ||
      !/^[A-Za-z0-9_-]{43}$/.test(parsed.ephemeralPublicKey) ||
      typeof parsed.iv !== 'string' ||
      typeof parsed.ciphertext !== 'string' ||
      typeof parsed.tag !== 'string'
    ) {
      throw new Error('invalid');
    }
    return parsed as ReturnType<typeof parseEnvelope>;
  } catch {
    throw new Error('MOBILE_OFFLINE_PROJECTION_ENVELOPE_INVALID');
  }
}

function parseProjection(
  value: string,
  bundle: MobileOfflineBundle,
): OfflineProjection {
  try {
    const parsed = JSON.parse(value) as Partial<OfflineProjection>;
    if (
      parsed.schemaVersion !== 1 ||
      parsed.bundleId !== bundle.id ||
      parsed.issuedAt !== bundle.issuedAt ||
      parsed.expiresAt !== bundle.expiresAt ||
      !Array.isArray(parsed.credentials) ||
      !Array.isArray(parsed.reasonTaxonomy) ||
      parsed.credentials.some(
        credential =>
          typeof credential.lookupDigest !== 'string' ||
          !/^[A-Za-z0-9_-]{43}$/.test(credential.lookupDigest) ||
          !['active', 'revoked', 'expired', 'fully-used'].includes(
            credential.status,
          ) ||
          !Array.isArray(credential.directions) ||
          credential.directions.some(
            direction => direction !== 'entry' && direction !== 'exit',
          ) ||
          !Number.isFinite(Date.parse(credential.validFrom)) ||
          !Number.isFinite(Date.parse(credential.validUntil)) ||
          !Number.isSafeInteger(credential.usageRemaining),
      ) ||
      parsed.reasonTaxonomy.some(reason => typeof reason !== 'string')
    ) {
      throw new Error('invalid');
    }
    return parsed as OfflineProjection;
  } catch {
    throw new Error('MOBILE_OFFLINE_PROJECTION_INVALID');
  }
}

function parsePayload(value: string): SignedPayload {
  try {
    const parsed = JSON.parse(value) as Partial<SignedPayload>;
    if (
      typeof parsed.id !== 'string' ||
      typeof parsed.tenantId !== 'string' ||
      typeof parsed.organizationId !== 'string' ||
      typeof parsed.siteId !== 'string' ||
      typeof parsed.accessPointId !== 'string' ||
      typeof parsed.deviceId !== 'string' ||
      (parsed.direction !== 'entry' && parsed.direction !== 'exit') ||
      parsed.schemaVersion !== 1 ||
      !Number.isSafeInteger(parsed.bundleVersion) ||
      typeof parsed.policyVersionId !== 'string' ||
      typeof parsed.configurationVersionId !== 'string' ||
      parsed.riskTier !== 'low' ||
      typeof parsed.issuedAt !== 'string' ||
      typeof parsed.expiresAt !== 'string' ||
      parsed.encryptionProfileId !== 'platform-keystore-aes-256-gcm-v1' ||
      typeof parsed.encryptedProjection !== 'string'
    ) {
      throw new Error('invalid');
    }
    return parsed as SignedPayload;
  } catch {
    throw new Error('MOBILE_OFFLINE_BUNDLE_PAYLOAD_INVALID');
  }
}

function decodeBase64Url(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/u.test(value)) {
    throw new Error('MOBILE_OFFLINE_BUNDLE_ENCODING_INVALID');
  }
  const alphabet =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const normalized = value.replaceAll('-', '+').replaceAll('_', '/');
  let bits = '';
  for (const character of normalized) {
    const index = alphabet.indexOf(character);
    if (index < 0) throw new Error('MOBILE_OFFLINE_BUNDLE_ENCODING_INVALID');
    bits += index.toString(2).padStart(6, '0');
  }
  const bytes: number[] = [];
  for (let index = 0; index + 8 <= bits.length; index += 8) {
    bytes.push(Number.parseInt(bits.slice(index, index + 8), 2));
  }
  return Uint8Array.from(bytes);
}

function decodeBase64(value: string): Uint8Array {
  return decodeBase64Url(
    value.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, ''),
  );
}

export function offlinePresentationDigest(value: string): string {
  return base64Url(sha256(new TextEncoder().encode(value)));
}

function base64Url(value: Uint8Array): string {
  const alphabet =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let output = '';
  for (let index = 0; index < value.length; index += 3) {
    const first = value[index] ?? 0;
    const second = value[index + 1] ?? 0;
    const third = value[index + 2] ?? 0;
    const combined = (first << 16) | (second << 8) | third;
    output += alphabet[(combined >> 18) & 63];
    output += alphabet[(combined >> 12) & 63];
    if (index + 1 < value.length) output += alphabet[(combined >> 6) & 63];
    if (index + 2 < value.length) output += alphabet[combined & 63];
  }
  return output;
}

function toHex(value: Uint8Array): string {
  return Array.from(value, byte => byte.toString(16).padStart(2, '0')).join('');
}

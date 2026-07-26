jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 6,
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock('expo-crypto', () => ({
  getRandomBytes: jest.fn((length: number) =>
    Uint8Array.from({ length }, (_, index) => index + 1),
  ),
}));

import * as SecureStore from 'expo-secure-store';

import {
  createDeviceProof,
  createEnrollmentProof,
  loadOrCreateDeviceIdentity,
} from '../device-identity';

describe('staff device identity', () => {
  let encodedIdentity: string | undefined;

  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .mocked(SecureStore.getItemAsync)
      .mockImplementation(() => Promise.resolve(encodedIdentity ?? null));
    jest.mocked(SecureStore.setItemAsync).mockImplementation((_key, value) => {
      encodedIdentity = value;
      return Promise.resolve();
    });
  });

  it('creates a secure Ed25519 identity and signs enrollment proof', async () => {
    const identity = await loadOrCreateDeviceIdentity();
    const proof = await createEnrollmentProof('enrollment-code', '0.1.0');
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'passos.mobile.device-identity.v1',
      expect.any(String),
      { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY },
    );
    expect(identity.publicKeyPem).toContain('BEGIN PUBLIC KEY');
    expect(proof.proofSignature).toMatch(/^[A-Za-z0-9_-]{86}$/);
  });

  it('signs a bounded scan proof without exposing the private key', async () => {
    await loadOrCreateDeviceIdentity();
    const proof = await createDeviceProof({
      tenantId: 'tenant-1',
      deviceId: 'device-1',
      accessPointId: 'gate-1',
      direction: 'entry',
      now: new Date('2026-07-24T12:00:00.000Z'),
    });
    expect(proof).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(proof).not.toContain('secretKey');
  });
});

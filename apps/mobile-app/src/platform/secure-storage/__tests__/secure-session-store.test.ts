jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 6,
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

import * as SecureStore from 'expo-secure-store';

import {
  clearMobileSession,
  loadPassActivationGrants,
  loadMobileSession,
  savePassActivationGrant,
  saveMobileSession,
  savePassCredential,
} from '../secure-session-store';

describe('mobile secure session storage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('writes sessions with device-only, when-unlocked protection', async () => {
    await saveMobileSession({
      kind: 'guest',
      accessToken: 'access_token_0123456789',
      expiresAt: '2026-08-01T12:00:00.000Z',
      subject: 'guest-1',
    });
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'passos.mobile.session.v1',
      expect.any(String),
      { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY },
    );
  });

  it('clears expired and malformed sessions instead of returning them', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValueOnce(
      JSON.stringify({
        kind: 'guest',
        accessToken: 'access_token_0123456789',
        expiresAt: '2026-07-01T12:00:00.000Z',
        subject: 'guest-1',
      }),
    );
    await expect(
      loadMobileSession(new Date('2026-08-01T00:00:00Z')),
    ).resolves.toBeNull();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
      'passos.mobile.session.v1',
    );
  });

  it('rejects credentials and storage identifiers outside the governed format', async () => {
    await expect(savePassCredential('../pass', 'unsafe')).rejects.toThrow(
      'MOBILE_STORAGE_IDENTIFIER_INVALID',
    );
  });

  it('supports explicit sign-out clearing', async () => {
    await clearMobileSession();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
      'passos.mobile.session.v1',
    );
  });

  it('stores a delivered Pass grant and adds it to the private index', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValueOnce(null);
    await savePassActivationGrant({
      linkToken: 'L'.repeat(43),
      credential: 'C'.repeat(43),
      pass: {
        id: 'pass-1',
        reference: 'PASS-000001',
        status: 'active',
        validFrom: '2026-07-24T00:00:00.000Z',
        validUntil: '2026-07-25T00:00:00.000Z',
        locationLabel: 'site-1 · gate-1',
        credential: 'C'.repeat(43),
        acknowledgmentRequired: false,
        acknowledged: true,
      },
      updatedAt: '2026-07-24T12:00:00.000Z',
    });

    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'passos.mobile.pass-grant.v1.pass-1',
      expect.not.stringContaining('undefined'),
      { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY },
    );
    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'passos.mobile.pass-grant-index.v1',
      JSON.stringify(['pass-1']),
      { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY },
    );
  });

  it('drops malformed stored Pass grants instead of rendering a QR', async () => {
    jest
      .mocked(SecureStore.getItemAsync)
      .mockResolvedValueOnce(JSON.stringify(['pass-1']))
      .mockResolvedValueOnce(
        JSON.stringify({
          linkToken: 'unsafe',
          credential: 'unsafe',
          pass: { id: 'pass-1', credential: 'unsafe' },
          updatedAt: 'not-a-time',
        }),
      );

    await expect(loadPassActivationGrants()).resolves.toEqual([]);
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
      'passos.mobile.pass-grant.v1.pass-1',
    );
  });
});

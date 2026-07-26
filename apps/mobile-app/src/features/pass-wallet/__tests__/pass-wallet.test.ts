import { presentPass, type MobilePass } from '../pass-wallet';

const activePass: MobilePass = {
  id: 'pass-1',
  reference: 'PASS-42C9A1',
  status: 'active',
  validFrom: '2026-08-01T08:00:00.000Z',
  validUntil: '2026-08-01T12:00:00.000Z',
  locationLabel: 'Community entrance',
  credential: 'A'.repeat(43),
  acknowledgmentRequired: false,
  acknowledged: true,
};

describe('mobile Pass wallet', () => {
  it('shows a QR only for a currently active acknowledged Pass', () => {
    expect(
      presentPass(activePass, new Date('2026-08-01T10:00:00.000Z')),
    ).toMatchObject({
      state: 'active',
      qrVisible: true,
      credential: 'A'.repeat(43),
    });
  });

  it.each(['pending', 'revoked', 'fully-used'] as const)(
    'never exposes a credential when state is %s',
    status => {
      expect(
        presentPass(
          { ...activePass, status },
          new Date('2026-08-01T10:00:00.000Z'),
        ),
      ).toMatchObject({
        state: status,
        qrVisible: false,
        credential: undefined,
      });
    },
  );

  it('derives not-yet-valid and expired states from authoritative validity times', () => {
    expect(
      presentPass(activePass, new Date('2026-08-01T07:00:00.000Z')).state,
    ).toBe('not-yet-valid');
    expect(
      presentPass(activePass, new Date('2026-08-01T13:00:00.000Z')).state,
    ).toBe('expired');
  });

  it('blocks QR presentation until required instructions are acknowledged', () => {
    expect(
      presentPass(
        { ...activePass, acknowledgmentRequired: true, acknowledged: false },
        new Date('2026-08-01T10:00:00.000Z'),
      ),
    ).toMatchObject({ state: 'acknowledgment', qrVisible: false });
  });

  it('rejects malformed credentials rather than rendering them', () => {
    expect(() =>
      presentPass(
        { ...activePass, credential: 'unsafe' },
        new Date('2026-08-01T10:00:00.000Z'),
      ),
    ).toThrowError('MOBILE_PASS_CREDENTIAL_INVALID');
  });
});

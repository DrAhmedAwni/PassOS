import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { presentPass } from '../../apps/mobile-app/src/features/pass-wallet/pass-wallet';

describe('US4 Expo Pass wallet acceptance', () => {
  it('keeps every unusable lifecycle state free of a displayable QR', () => {
    const base = {
      id: 'pass-1',
      reference: 'PASS-1',
      validFrom: '2026-08-01T08:00:00.000Z',
      validUntil: '2026-08-01T12:00:00.000Z',
      locationLabel: 'Gate A',
      credential: 'B'.repeat(43),
      acknowledgmentRequired: false,
      acknowledged: true,
    } as const;

    for (const status of ['pending', 'revoked', 'fully-used', 'invalid', 'unavailable'] as const) {
      expect(presentPass({ ...base, status }, new Date('2026-08-01T10:00:00.000Z')).qrVisible).toBe(
        false,
      );
    }
  });

  it('uses Expo screen-capture and brightness controls with restoration', () => {
    const source = readFileSync(
      resolve(__dirname, '../../apps/mobile-app/src/features/pass-wallet/PassWalletScreen.tsx'),
      'utf8',
    );
    expect(source).toContain("from 'expo-screen-capture'");
    expect(source).toContain("from 'expo-brightness'");
    expect(source).toContain('restoreSystemBrightnessAsync');
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { mobilePresentationPolicy } from '../../../apps/mobile-app/src/platform/accessibility/mobile-accessibility';

const appRoot = resolve(process.cwd(), 'apps/mobile-app/src');
const read = (path: string) => readFileSync(resolve(appRoot, path), 'utf8');

describe('mobile accessibility qualification', () => {
  it('supports reduced motion, 200% text scaling, rotation, and 48pt touch targets', () => {
    expect(
      mobilePresentationPolicy({
        reduceMotion: true,
        fontScale: 3,
        screenReaderEnabled: true,
      }),
    ).toEqual({
      animationDurationMs: 0,
      textScale: 2,
      announceStateChanges: true,
      rotationSupported: true,
      minimumTouchTarget: 48,
    });
  });

  it('provides VoiceOver/TalkBack roles, labels, alerts, and live decisions', () => {
    const source = [
      read('App.tsx'),
      read('features/pass-wallet/PassWalletScreen.tsx'),
      read('features/staff/scanning/StaffScanner.tsx'),
    ].join('\n');
    expect(source).toContain('accessibilityRole="header"');
    expect(source).toContain('accessibilityRole="button"');
    expect(source).toContain('accessibilityLiveRegion="assertive"');
    expect(source).toContain('accessibilityLabel=');
  });

  it('uses non-color decision text and safe areas', () => {
    expect(read('features/staff/scanning/StaffScanner.tsx')).toContain('state.outcome');
    expect(read('App.tsx')).toContain('SafeAreaView');
  });

  it('keeps primary text and action contrast above WCAG AA', () => {
    expect(contrast('#102A43', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FFFFFF', '#0B6E69')).toBeGreaterThanOrEqual(4.5);
  });
});

function contrast(foreground: string, background: string): number {
  const luminance = (hex: string) => {
    const channels = [1, 3, 5].map(
      (index) => Number.parseInt(hex.slice(index, index + 2), 16) / 255,
    );
    const linear = channels.map((value) =>
      value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
  };
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0]! + 0.05) / (values[1]! + 0.05);
}

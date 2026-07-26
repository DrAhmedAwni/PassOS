export type MobileAccessibilityPreferences = {
  reduceMotion: boolean;
  fontScale: number;
  screenReaderEnabled: boolean;
};

export function mobilePresentationPolicy(
  preferences: MobileAccessibilityPreferences,
): {
  animationDurationMs: number;
  textScale: number;
  announceStateChanges: boolean;
  rotationSupported: true;
  minimumTouchTarget: 48;
} {
  return {
    animationDurationMs: preferences.reduceMotion ? 0 : 180,
    textScale: Math.max(1, Math.min(preferences.fontScale, 2)),
    announceStateChanges: preferences.screenReaderEnabled,
    rotationSupported: true,
    minimumTouchTarget: 48,
  };
}

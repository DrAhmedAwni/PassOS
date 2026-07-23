export const semanticStatus = {
  allow: { color: '#146C43', icon: 'check-circle', labelKey: 'status.allow' },
  deny: { color: '#B42318', icon: 'x-octagon', labelKey: 'status.deny' },
  review: { color: '#7A5D00', icon: 'search', labelKey: 'status.review' },
  warning: { color: '#9A3412', icon: 'alert-triangle', labelKey: 'status.warning' },
  error: { color: '#6941C6', icon: 'server-off', labelKey: 'status.error' },
} as const;

export interface ThemeTokens {
  readonly foreground: string;
  readonly background: string;
  readonly focus: string;
  readonly minimumTouchTargetPx: number;
  readonly reducedMotionSupported: boolean;
}

function channel(hex: string, offset: number): number {
  return Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
}

function luminance(hex: string): number {
  const normalized = hex.replace('#', '');
  if (!/^[0-9a-f]{6}$/iu.test(normalized)) throw new Error('INVALID_COLOR');
  const values = [0, 2, 4].map((offset) => {
    const value = channel(normalized, offset);
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * values[0]! + 0.7152 * values[1]! + 0.0722 * values[2]!;
}

export function contrastRatio(foreground: string, background: string): number {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export function validateTheme(theme: ThemeTokens): ThemeTokens {
  if (contrastRatio(theme.foreground, theme.background) < 4.5) {
    throw new Error('THEME_CONTRAST_FLOOR');
  }
  if (theme.minimumTouchTargetPx < 44) throw new Error('THEME_TOUCH_TARGET_FLOOR');
  if (!theme.reducedMotionSupported) throw new Error('THEME_REDUCED_MOTION_REQUIRED');
  return Object.freeze({ ...theme });
}

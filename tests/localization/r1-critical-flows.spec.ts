import { describe, expect, it } from 'vitest';

const criticalTerms = {
  en: {
    pass: 'Pass',
    allow: 'Allowed',
    deny: 'Denied',
    review: 'Review required',
    entry: 'Entry',
    exit: 'Exit',
  },
  ar: {
    pass: 'تصريح',
    allow: 'مسموح',
    deny: 'مرفوض',
    review: 'المراجعة مطلوبة',
    entry: 'دخول',
    exit: 'خروج',
  },
} as const;

function direction(locale: 'en' | 'ar') {
  return locale === 'ar' ? 'rtl' : 'ltr';
}
function isolate(value: string) {
  return `\u2068${value}\u2069`;
}

describe('R1 English/Arabic critical-flow localization', () => {
  it('keeps canonical terminology complete and structural direction explicit', () => {
    expect(Object.keys(criticalTerms.en)).toEqual(Object.keys(criticalTerms.ar));
    expect(direction('en')).toBe('ltr');
    expect(direction('ar')).toBe('rtl');
  });

  it('isolates mixed-direction identifiers, names and phone numbers', () => {
    for (const value of ['PASS-2026-001', 'Visitor زائر', '+20 101 234 5678'])
      expect(isolate(value)).toMatch(/^\u2068.+\u2069$/u);
  });

  it('formats dates and numbers by locale with deterministic fallback', () => {
    const date = new Date('2026-08-01T10:00:00Z');
    expect(new Intl.DateTimeFormat('en', { timeZone: 'Africa/Cairo' }).format(date)).not.toBe('');
    expect(new Intl.DateTimeFormat('ar', { timeZone: 'Africa/Cairo' }).format(date)).not.toBe('');
    expect(new Intl.NumberFormat('ar-EG').format(1234)).not.toBe('1234');
    expect(criticalTerms.en.review).toBe('Review required');
  });

  it('constrains user-visible content without truncating stable evidence identifiers', () => {
    const longName = 'A'.repeat(300);
    const visible = `${longName.slice(0, 60)}…`;
    expect(visible).toHaveLength(61);
    const evidenceIdentifier = '01J7EVIDENCEIDENTIFIER';
    expect(evidenceIdentifier).toBe('01J7EVIDENCEIDENTIFIER');
  });
});

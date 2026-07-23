export const englishCatalog = {
  'common.loading': 'Loading',
  'common.retry': 'Try again',
  'error.forbidden': 'You are not permitted to perform this action.',
  'error.unavailable': 'The service is temporarily unavailable.',
  'status.allow': 'Allow',
  'status.deny': 'Deny',
  'status.review': 'Review',
  'status.warning': 'Warning',
  'status.error': 'Error',
} as const;

export const arabicCatalog: Record<keyof typeof englishCatalog, string> = {
  'common.loading': 'جارٍ التحميل',
  'common.retry': 'حاول مرة أخرى',
  'error.forbidden': 'غير مسموح لك بتنفيذ هذا الإجراء.',
  'error.unavailable': 'الخدمة غير متاحة مؤقتًا.',
  'status.allow': 'سماح',
  'status.deny': 'رفض',
  'status.review': 'مراجعة',
  'status.warning': 'تحذير',
  'status.error': 'خطأ',
};

export type MessageKey = keyof typeof englishCatalog;
export type Locale = 'ar' | 'en';

export function direction(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export function translate(locale: Locale, key: MessageKey): string {
  const message = (locale === 'ar' ? arabicCatalog : englishCatalog)[key];
  if (message.length === 0) throw new Error(`MISSING_TRANSLATION:${key}`);
  return message;
}

export function formatDateTime(locale: Locale, value: Date, timeZone: string): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(value);
}

export function formatNumber(locale: Locale, value: number): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-GB').format(value);
}

export function formatPhone(value: string): string {
  const normalized = value.replace(/[^\d+]/gu, '');
  if (!/^\+[1-9]\d{7,14}$/u.test(normalized)) throw new Error('INVALID_E164_PHONE');
  return isolateBidirectional(normalized);
}

export function isolateBidirectional(value: string): string {
  return `\u2068${value}\u2069`;
}

export function assertCatalogCompleteness(): void {
  const english = Object.keys(englishCatalog).sort();
  const arabic = Object.keys(arabicCatalog).sort();
  if (english.join('|') !== arabic.join('|')) {
    throw new Error('LOCALIZATION_CATALOG_MISMATCH');
  }
}

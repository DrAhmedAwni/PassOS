export interface ApiMeta {
  readonly correlationId: string;
  readonly cursor?: string;
}

export interface ApiError {
  readonly code: string;
  readonly message: string;
  readonly field?: string;
}

export interface SuccessEnvelope<T> {
  readonly success: true;
  readonly data: T;
  readonly meta: ApiMeta;
  readonly errors: readonly [];
}

export interface ErrorEnvelope {
  readonly success: false;
  readonly data: null;
  readonly meta: ApiMeta;
  readonly errors: readonly ApiError[];
}

export function createSuccessEnvelope<T>(
  data: T,
  correlationId: string,
  cursor?: string,
): SuccessEnvelope<T> {
  return {
    success: true,
    data,
    meta: { correlationId, ...(cursor === undefined ? {} : { cursor }) },
    errors: [],
  };
}

export function createErrorEnvelope(
  code: string,
  message: string,
  correlationId: string,
  field?: string,
): ErrorEnvelope {
  return {
    success: false,
    data: null,
    meta: { correlationId },
    errors: [{ code, message, ...(field === undefined ? {} : { field }) }],
  };
}

export function requireIdempotencyKey(value: string | undefined): string {
  const key = value?.trim() ?? '';
  if (key.length < 1 || key.length > 128) {
    throw new Error('IDEMPOTENCY_KEY_REQUIRED');
  }
  return key;
}

export function normalizeCursorPageSize(value: number | undefined): number {
  if (value === undefined) return 50;
  if (!Number.isFinite(value) || value < 1) return 1;
  return Math.min(Math.floor(value), 100);
}

export type SupportedLanguage = 'ar' | 'en';

export function negotiateLanguage(acceptLanguage: string | undefined): SupportedLanguage {
  const preferences = (acceptLanguage ?? '').split(',').map((entry) => entry.trim().toLowerCase());
  return preferences.some((entry) => entry === 'ar' || entry.startsWith('ar-')) ? 'ar' : 'en';
}

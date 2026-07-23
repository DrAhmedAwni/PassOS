import { describe, expect, it } from 'vitest';

import {
  createErrorEnvelope,
  createSuccessEnvelope,
  normalizeCursorPageSize,
  negotiateLanguage,
  requireIdempotencyKey,
} from '@passos/api-contracts';

describe('platform API contract', () => {
  it('uses the approved success envelope', () => {
    expect(createSuccessEnvelope({ id: 'resource-1' }, 'correlation-1')).toEqual({
      success: true,
      data: { id: 'resource-1' },
      meta: { correlationId: 'correlation-1' },
      errors: [],
    });
  });

  it('returns stable safe errors with correlation', () => {
    expect(
      createErrorEnvelope('FORBIDDEN', 'The action is not permitted.', 'correlation-2'),
    ).toEqual({
      success: false,
      data: null,
      meta: { correlationId: 'correlation-2' },
      errors: [{ code: 'FORBIDDEN', message: 'The action is not permitted.' }],
    });
  });

  it('requires bounded idempotency and cursor inputs', () => {
    expect(requireIdempotencyKey('request-1')).toBe('request-1');
    expect(() => requireIdempotencyKey('')).toThrowError(/idempotency/i);
    expect(normalizeCursorPageSize(undefined)).toBe(50);
    expect(normalizeCursorPageSize(999)).toBe(100);
  });

  it('negotiates only supported languages', () => {
    expect(negotiateLanguage('ar-EG,ar;q=0.9,en;q=0.8')).toBe('ar');
    expect(negotiateLanguage('fr-FR')).toBe('en');
  });
});

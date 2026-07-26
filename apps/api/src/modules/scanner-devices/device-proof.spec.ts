import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { parseDeviceProof } from './device-proof.js';

function encode(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

describe('device proof transport', () => {
  it('accepts only the bounded canonical mobile proof shape', () => {
    expect(
      parseDeviceProof(
        encode({
          nonce: 'a'.repeat(32),
          timestamp: '2026-07-24T12:00:00.000Z',
          signature: 'b'.repeat(86),
        }),
      ),
    ).toEqual({
      nonce: 'a'.repeat(32),
      timestamp: '2026-07-24T12:00:00.000Z',
      signature: 'b'.repeat(86),
    });
  });

  it.each([
    undefined,
    'not-json',
    encode({
      nonce: 'short',
      timestamp: '2026-07-24T12:00:00.000Z',
      signature: 'b'.repeat(86),
    }),
    encode({
      nonce: 'a'.repeat(32),
      timestamp: 'not-a-date',
      signature: 'b'.repeat(86),
    }),
    encode({
      nonce: 'a'.repeat(32),
      timestamp: '2026-07-24T12:00:00.000Z',
      signature: 'b'.repeat(86),
      extra: true,
    }),
  ])('rejects malformed proof without leaking parser details', (proof) => {
    expect(() => parseDeviceProof(proof)).toThrow(BadRequestException);
    try {
      parseDeviceProof(proof);
    } catch (error) {
      expect((error as BadRequestException).message).toBe('DEVICE_PROOF_MALFORMED');
    }
  });
});

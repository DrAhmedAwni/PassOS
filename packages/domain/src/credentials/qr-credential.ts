import type { QrCredentialStatus } from './models.js';

const terminal: readonly QrCredentialStatus[] = [
  'rotated',
  'replaced',
  'revoked',
  'expired',
  'fully-used',
];

export function assertCredentialInvalidation(
  before: QrCredentialStatus,
  after: QrCredentialStatus,
): void {
  if (before !== 'active' || !terminal.includes(after)) {
    throw new Error('CREDENTIAL_TRANSITION_INVALID');
  }
}

export function credentialCanValidate(status: QrCredentialStatus): boolean {
  return status === 'active';
}

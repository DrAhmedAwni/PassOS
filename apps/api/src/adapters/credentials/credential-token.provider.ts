import { Injectable } from '@nestjs/common';
import { CredentialTokenService } from '@passos/application';
import { createHash } from 'node:crypto';

@Injectable()
export class CredentialTokenProvider extends CredentialTokenService {
  constructor() {
    const profileId = process.env.PASSOS_CREDENTIAL_KEY_PROFILE_ID ?? 'online-v1';
    super([{ id: profileId, secret: credentialKey(), state: 'active' }], profileId);
  }
}

function credentialKey(): Uint8Array {
  const configured = process.env.PASSOS_CREDENTIAL_LOOKUP_KEY;
  if (
    configured === undefined &&
    (process.env.PASSOS_ENVIRONMENT === 'production' ||
      process.env.PASSOS_ENVIRONMENT === 'staging')
  ) {
    throw new Error('PASSOS_CREDENTIAL_LOOKUP_KEY_REQUIRED');
  }
  return createHash('sha256')
    .update(configured ?? 'passos-local-development-credential-key')
    .digest();
}

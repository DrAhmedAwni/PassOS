import { Injectable } from '@nestjs/common';
import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  sign,
  type KeyObject,
} from 'node:crypto';

@Injectable()
export class OfflineSigningProvider {
  readonly profileId = process.env.PASSOS_OFFLINE_SIGNING_PROFILE_ID ?? 'offline-signing-v1';
  readonly #privateKey: KeyObject;
  readonly publicKey: KeyObject;

  constructor() {
    const configured = process.env.PASSOS_OFFLINE_SIGNING_PRIVATE_KEY;
    if (
      configured === undefined &&
      (process.env.PASSOS_ENVIRONMENT === 'production' ||
        process.env.PASSOS_ENVIRONMENT === 'staging')
    ) {
      throw new Error('PASSOS_OFFLINE_SIGNING_PRIVATE_KEY_REQUIRED');
    }
    if (configured === undefined) {
      const pair = generateKeyPairSync('ed25519');
      this.#privateKey = pair.privateKey;
      this.publicKey = pair.publicKey;
      return;
    }
    this.#privateKey = createPrivateKey({
      key: Buffer.from(configured, 'base64'),
      format: 'der',
      type: 'pkcs8',
    });
    this.publicKey = createPublicKey(this.#privateKey.export({ format: 'pem', type: 'pkcs8' }));
  }

  sign(payload: Uint8Array): string {
    return sign(null, payload, this.#privateKey).toString('base64url');
  }
}

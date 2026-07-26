import { BadRequestException, ForbiddenException } from '@nestjs/common';
import type { ScannerDevice } from '@passos/domain';

import type { PostgresScannerDeviceService } from '../../adapters/postgresql/scanner-device.service.js';

export interface ParsedDeviceProof {
  readonly nonce: string;
  readonly timestamp: string;
  readonly signature: string;
}

export function parseDeviceProof(value: string | undefined): ParsedDeviceProof {
  const encoded = value?.trim();
  if (
    encoded === undefined ||
    encoded.length < 180 ||
    encoded.length > 512 ||
    !/^[A-Za-z0-9_-]+$/u.test(encoded)
  ) {
    throw new BadRequestException('DEVICE_PROOF_MALFORMED');
  }
  try {
    const decoded = Buffer.from(encoded, 'base64url').toString('utf8');
    if (Buffer.byteLength(decoded, 'utf8') > 384) throw new Error('oversized');
    const proof = JSON.parse(decoded) as Partial<ParsedDeviceProof>;
    if (
      Object.keys(proof).sort().join(',') !== 'nonce,signature,timestamp' ||
      typeof proof.nonce !== 'string' ||
      !/^[A-Za-z0-9_-]{32}$/u.test(proof.nonce) ||
      typeof proof.signature !== 'string' ||
      !/^[A-Za-z0-9_-]{86}$/u.test(proof.signature) ||
      typeof proof.timestamp !== 'string' ||
      new Date(proof.timestamp).toISOString() !== proof.timestamp
    ) {
      throw new Error('invalid');
    }
    return proof as ParsedDeviceProof;
  } catch {
    throw new BadRequestException('DEVICE_PROOF_MALFORMED');
  }
}

export async function verifyDeviceProof(
  devices: PostgresScannerDeviceService,
  input: {
    readonly encodedProof: string;
    readonly tenantId: string;
    readonly deviceId: string;
    readonly accessPointId: string;
    readonly direction: 'entry' | 'exit';
    readonly now: string;
  },
): Promise<ScannerDevice> {
  const proof = parseDeviceProof(input.encodedProof);
  try {
    return await devices.verifyDeviceProof({
      tenantId: input.tenantId,
      deviceId: input.deviceId,
      accessPointId: input.accessPointId,
      direction: input.direction,
      nonce: proof.nonce,
      timestamp: proof.timestamp,
      signature: proof.signature,
      now: input.now,
    });
  } catch {
    // Do not reveal whether a device, key, assignment, or nonce was rejected.
    throw new ForbiddenException('DEVICE_AUTHENTICATION_FAILED');
  }
}

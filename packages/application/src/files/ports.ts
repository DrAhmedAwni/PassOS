import { createHash } from 'node:crypto';

export type FileLifecycle =
  | 'requested'
  | 'uploading'
  | 'quarantined'
  | 'available'
  | 'failed'
  | 'expired'
  | 'deleted'
  | 'held';

export interface FileMetadata {
  readonly id: string;
  readonly tenantId: string;
  readonly purpose: string;
  readonly classification: 'public' | 'internal' | 'confidential' | 'restricted';
  readonly objectKey: string;
  readonly safeName: string;
  readonly mediaType: string;
  readonly size: number;
  readonly checksumSha256: string;
  readonly malwareState: 'pending' | 'clean' | 'infected' | 'failed';
  readonly lifecycle: FileLifecycle;
}

export interface ObjectStoragePort {
  putObject(key: string, body: Uint8Array, mediaType: string): Promise<void>;
  getObject(key: string): Promise<Uint8Array>;
  deleteObject(key: string): Promise<void>;
  createAuthorizedDownload(key: string, expiresInSeconds: number): Promise<string>;
}

export function tenantObjectKey(tenantId: string, purpose: string, opaqueId: string): string {
  const safePart = /^[a-zA-Z0-9._-]+$/u;
  if (![tenantId, purpose, opaqueId].every((part) => safePart.test(part))) {
    throw new Error('INVALID_OBJECT_KEY');
  }
  return `${tenantId}/${purpose}/${opaqueId}`;
}

export function validateFileUpload(
  body: Uint8Array,
  mediaType: string,
  allowedMediaTypes: readonly string[],
  maximumBytes: number,
): string {
  if (!allowedMediaTypes.includes(mediaType)) {
    throw new Error('FILE_TYPE_NOT_ALLOWED');
  }
  if (body.byteLength === 0 || body.byteLength > maximumBytes) {
    throw new Error('FILE_SIZE_NOT_ALLOWED');
  }
  return createHash('sha256').update(body).digest('hex');
}

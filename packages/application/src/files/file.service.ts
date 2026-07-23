import { randomUUID } from 'node:crypto';

import {
  tenantObjectKey,
  validateFileUpload,
  type FileMetadata,
  type ObjectStoragePort,
} from './ports.js';

export interface FileMetadataRepository {
  save(metadata: FileMetadata): Promise<void>;
  find(tenantId: string, id: string): Promise<FileMetadata | undefined>;
}

export interface MalwareScannerPort {
  scan(body: Uint8Array, mediaType: string): Promise<'clean' | 'infected'>;
}

export class FileService {
  constructor(
    private readonly storage: ObjectStoragePort,
    private readonly metadata: FileMetadataRepository,
    private readonly malware: MalwareScannerPort,
  ) {}

  async quarantine(input: {
    readonly tenantId: string;
    readonly purpose: string;
    readonly classification: FileMetadata['classification'];
    readonly safeName: string;
    readonly mediaType: string;
    readonly body: Uint8Array;
    readonly allowedMediaTypes: readonly string[];
    readonly maximumBytes: number;
  }): Promise<FileMetadata> {
    const id = randomUUID();
    const checksumSha256 = validateFileUpload(
      input.body,
      input.mediaType,
      input.allowedMediaTypes,
      input.maximumBytes,
    );
    const objectKey = tenantObjectKey(input.tenantId, input.purpose, id);
    await this.storage.putObject(objectKey, input.body, input.mediaType);
    const scan = await this.malware.scan(input.body, input.mediaType);
    const record: FileMetadata = Object.freeze({
      id,
      tenantId: input.tenantId,
      purpose: input.purpose,
      classification: input.classification,
      objectKey,
      safeName: input.safeName.replaceAll(/[\r\n"]/gu, '_'),
      mediaType: input.mediaType,
      size: input.body.byteLength,
      checksumSha256,
      malwareState: scan,
      lifecycle: scan === 'clean' ? 'available' : 'failed',
    });
    await this.metadata.save(record);
    return record;
  }

  async authorizeDownload(
    tenantId: string,
    fileId: string,
    expiresInSeconds = 60,
  ): Promise<string> {
    const file = await this.metadata.find(tenantId, fileId);
    if (file === undefined || file.lifecycle !== 'available' || file.malwareState !== 'clean') {
      throw new Error('FILE_NOT_AVAILABLE');
    }
    return this.storage.createAuthorizedDownload(
      file.objectKey,
      Math.min(Math.max(expiresInSeconds, 1), 300),
    );
  }
}

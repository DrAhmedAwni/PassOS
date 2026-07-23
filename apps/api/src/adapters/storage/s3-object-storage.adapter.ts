import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { ObjectStoragePort } from '@passos/application';

export interface S3ObjectStorageOptions {
  readonly bucket: string;
  readonly endpoint?: string;
  readonly region: string;
  readonly accessKeyId?: string;
  readonly secretAccessKey?: string;
}

export class S3ObjectStorageAdapter implements ObjectStoragePort {
  readonly #client: S3Client;

  constructor(private readonly options: S3ObjectStorageOptions) {
    this.#client = new S3Client({
      region: options.region,
      ...(options.endpoint === undefined
        ? {}
        : { endpoint: options.endpoint, forcePathStyle: true }),
      ...(options.accessKeyId === undefined || options.secretAccessKey === undefined
        ? {}
        : {
            credentials: {
              accessKeyId: options.accessKeyId,
              secretAccessKey: options.secretAccessKey,
            },
          }),
    });
  }

  async putObject(key: string, body: Uint8Array, mediaType: string): Promise<void> {
    await this.#client.send(
      new PutObjectCommand({
        Bucket: this.options.bucket,
        Key: key,
        Body: body,
        ContentType: mediaType,
        ServerSideEncryption: 'AES256',
      }),
    );
  }

  async getObject(key: string): Promise<Uint8Array> {
    const response = await this.#client.send(
      new GetObjectCommand({ Bucket: this.options.bucket, Key: key }),
    );
    if (response.Body === undefined) throw new Error('OBJECT_NOT_FOUND');
    return response.Body.transformToByteArray();
  }

  async deleteObject(key: string): Promise<void> {
    await this.#client.send(new DeleteObjectCommand({ Bucket: this.options.bucket, Key: key }));
  }

  async createAuthorizedDownload(key: string, expiresInSeconds: number): Promise<string> {
    return getSignedUrl(
      this.#client,
      new GetObjectCommand({
        Bucket: this.options.bucket,
        Key: key,
        ResponseContentDisposition: 'attachment',
      }),
      { expiresIn: Math.min(Math.max(expiresInSeconds, 1), 300) },
    );
  }
}

import { nextVersion } from '../shared/primitives.js';

export type FileLifecycle =
  | 'requested'
  | 'uploading'
  | 'quarantined'
  | 'available'
  | 'failed'
  | 'expired'
  | 'deleted'
  | 'held';

export interface FileRecord {
  readonly id: string;
  readonly tenantId: string;
  readonly purpose: string;
  readonly classification: 'public' | 'internal' | 'confidential' | 'restricted';
  readonly objectKey: string;
  readonly mediaType: string;
  readonly sizeBytes: number;
  readonly checksumSha256: string;
  readonly malwareState: 'pending' | 'clean' | 'infected' | 'failed';
  readonly lifecycle: FileLifecycle;
  readonly legalHold: boolean;
  readonly version: number;
}

const transitions: Readonly<Record<FileLifecycle, readonly FileLifecycle[]>> = {
  requested: ['uploading', 'failed'],
  uploading: ['quarantined', 'failed'],
  quarantined: ['available', 'failed', 'held'],
  available: ['expired', 'deleted', 'held'],
  failed: ['deleted', 'held'],
  expired: ['deleted', 'held'],
  deleted: [],
  held: ['available', 'expired'],
};

export function transitionFile(
  record: FileRecord,
  lifecycle: FileLifecycle,
  expectedVersion: number,
): FileRecord {
  if (record.legalHold && lifecycle === 'deleted') throw new Error('FILE_LEGAL_HOLD');
  if (!transitions[record.lifecycle].includes(lifecycle)) {
    throw new Error('INVALID_FILE_TRANSITION');
  }
  return Object.freeze({
    ...record,
    lifecycle,
    version: nextVersion(record, expectedVersion),
  });
}

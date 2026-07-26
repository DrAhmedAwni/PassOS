import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';
import type { MobileOfflineBundle } from './signed-bundle';
import type { OfflineProjection } from './signed-bundle';

const DATABASE_KEY = 'passos.mobile.offline.sqlcipher-key.v1';

export type OfflineQueueEvent = {
  localId: string;
  idempotencyKey: string;
  tenantId: string;
  deviceId: string;
  bundleId: string;
  localSequence: number;
  eventType: 'attempt' | 'decision' | 'confirmation' | 'incident';
  payloadHash: string;
  deviceOccurredAt: string;
  monotonicMilliseconds: number;
  payload: Readonly<Record<string, unknown>>;
};

export async function openOfflineDatabase(): Promise<SQLite.SQLiteDatabase> {
  const key = await loadOrCreateDatabaseKey();
  const database = await SQLite.openDatabaseAsync('passos-offline-v2.db');
  await database.execAsync(`PRAGMA key = '${key}'`);
  await database.execAsync(
    'PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;',
  );
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS offline_bundle (
      id TEXT PRIMARY KEY NOT NULL,
      signed_payload TEXT NOT NULL,
      bundle_json TEXT NOT NULL,
      projection_json TEXT,
      expires_at INTEGER NOT NULL,
      installed_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS offline_queue (
      local_id TEXT PRIMARY KEY NOT NULL,
      idempotency_key TEXT UNIQUE NOT NULL,
      tenant_id TEXT NOT NULL,
      device_id TEXT NOT NULL,
      bundle_id TEXT NOT NULL,
      local_sequence INTEGER NOT NULL,
      event_type TEXT NOT NULL,
      payload_hash TEXT NOT NULL,
      device_occurred_at TEXT NOT NULL,
      monotonic_milliseconds INTEGER NOT NULL,
      payload_json TEXT,
      status TEXT NOT NULL CHECK (status IN ('pending', 'acknowledged', 'quarantined')),
      UNIQUE (tenant_id, device_id, local_sequence)
    );
    CREATE TABLE IF NOT EXISTS offline_usage (
      bundle_id TEXT NOT NULL,
      lookup_digest TEXT NOT NULL,
      usage_count INTEGER NOT NULL CHECK (usage_count >= 0),
      PRIMARY KEY (bundle_id, lookup_digest)
    );
  `);
  await database
    .execAsync('ALTER TABLE offline_bundle ADD COLUMN projection_json TEXT')
    .catch(() => undefined);
  await database
    .execAsync('ALTER TABLE offline_queue ADD COLUMN payload_json TEXT')
    .catch(() => undefined);
  return database;
}

export async function installOfflineBundle(
  database: SQLite.SQLiteDatabase,
  bundle: MobileOfflineBundle,
  projection: OfflineProjection,
): Promise<void> {
  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM offline_bundle');
    await database.runAsync(
      `INSERT INTO offline_bundle
        (id,signed_payload,bundle_json,projection_json,expires_at,installed_at)
       VALUES (?,?,?,?,?,?)`,
      bundle.id,
      bundle.signedPayload,
      JSON.stringify(bundle),
      JSON.stringify(projection),
      Date.parse(bundle.expiresAt),
      Date.now(),
    );
  });
}

export async function enqueueOfflineEvent(
  database: SQLite.SQLiteDatabase,
  event: OfflineQueueEvent,
): Promise<void> {
  validateEvent(event);
  await database.runAsync(
    `INSERT OR IGNORE INTO offline_queue
      (local_id,idempotency_key,tenant_id,device_id,bundle_id,local_sequence,
       event_type,payload_hash,device_occurred_at,monotonic_milliseconds,payload_json,status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    event.localId,
    event.idempotencyKey,
    event.tenantId,
    event.deviceId,
    event.bundleId,
    event.localSequence,
    event.eventType,
    event.payloadHash,
    event.deviceOccurredAt,
    event.monotonicMilliseconds,
    JSON.stringify(event.payload),
  );
}

export async function pendingOfflineEvents(
  database: SQLite.SQLiteDatabase,
): Promise<readonly OfflineQueueEvent[]> {
  return database
    .getAllAsync<OfflineQueueEvent>(
      `SELECT local_id AS localId,idempotency_key AS idempotencyKey,
      tenant_id AS tenantId,device_id AS deviceId,bundle_id AS bundleId,
      local_sequence AS localSequence,event_type AS eventType,
      payload_hash AS payloadHash,device_occurred_at AS deviceOccurredAt,
      monotonic_milliseconds AS monotonicMilliseconds,payload_json AS payloadJson
     FROM offline_queue WHERE status='pending' ORDER BY local_sequence`,
    )
    .then(rows =>
      rows.map(row => ({
        ...row,
        payload: parsePayload(
          (row as OfflineQueueEvent & { payloadJson?: string }).payloadJson,
        ),
      })),
    );
}

export async function installedOfflineState(
  database: SQLite.SQLiteDatabase,
): Promise<{
  bundle: MobileOfflineBundle;
  projection: OfflineProjection;
} | null> {
  const row = await database.getFirstAsync<{
    bundleJson: string;
    projectionJson: string | null;
    expiresAt: number;
  }>(
    `SELECT bundle_json AS bundleJson,projection_json AS projectionJson,
            expires_at AS expiresAt
     FROM offline_bundle ORDER BY installed_at DESC LIMIT 1`,
  );
  if (
    row === null ||
    row.projectionJson === null ||
    row.expiresAt <= Date.now()
  )
    return null;
  return {
    bundle: JSON.parse(row.bundleJson) as MobileOfflineBundle,
    projection: JSON.parse(row.projectionJson) as OfflineProjection,
  };
}

export async function nextOfflineSequence(
  database: SQLite.SQLiteDatabase,
  tenantId: string,
  deviceId: string,
): Promise<number> {
  const row = await database.getFirstAsync<{ sequence: number }>(
    `SELECT COALESCE(max(local_sequence),0)+1 sequence
     FROM offline_queue WHERE tenant_id=? AND device_id=?`,
    tenantId,
    deviceId,
  );
  return row?.sequence ?? 1;
}

export async function clearOfflineState(): Promise<void> {
  const database = await openOfflineDatabase();
  await database.execAsync(
    'DELETE FROM offline_bundle; DELETE FROM offline_queue; DELETE FROM offline_usage;',
  );
}

export async function hasPendingOfflineEvents(): Promise<boolean> {
  const database = await openOfflineDatabase();
  const row = await database.getFirstAsync<{ count: number }>(
    `SELECT count(*) count FROM offline_queue WHERE status='pending'`,
  );
  return (row?.count ?? 0) > 0;
}

export async function acknowledgeOfflineEvents(
  database: SQLite.SQLiteDatabase,
  localIds: readonly string[],
): Promise<void> {
  await database.withTransactionAsync(async () => {
    for (const localId of localIds) {
      await database.runAsync(
        "UPDATE offline_queue SET status = 'acknowledged' WHERE local_id = ?",
        localId,
      );
    }
  });
}

export async function quarantineOfflineEvents(
  database: SQLite.SQLiteDatabase,
  localIds: readonly string[],
): Promise<void> {
  await database.withTransactionAsync(async () => {
    for (const localId of localIds) {
      await database.runAsync(
        "UPDATE offline_queue SET status='quarantined' WHERE local_id=?",
        localId,
      );
    }
  });
}

async function loadOrCreateDatabaseKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(DATABASE_KEY);
  if (existing !== null && /^[0-9a-f]{64}$/.test(existing)) return existing;
  const bytes = await Crypto.getRandomBytesAsync(32);
  const key = Array.from(bytes, byte =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  await SecureStore.setItemAsync(DATABASE_KEY, key, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return key;
}

function validateEvent(event: OfflineQueueEvent): void {
  if (
    !/^[A-Za-z0-9:_-]{8,128}$/.test(event.localId) ||
    !/^[A-Za-z0-9:_-]{8,128}$/.test(event.idempotencyKey) ||
    !/^[a-f0-9]{64}$/.test(event.payloadHash) ||
    !Number.isFinite(Date.parse(event.deviceOccurredAt)) ||
    !Number.isSafeInteger(event.localSequence) ||
    event.localSequence < 1 ||
    !Number.isSafeInteger(event.monotonicMilliseconds) ||
    event.monotonicMilliseconds < 0 ||
    typeof event.payload !== 'object' ||
    event.payload === null
  ) {
    throw new Error('MOBILE_OFFLINE_EVENT_INVALID');
  }
}

function parsePayload(
  value: string | undefined,
): Readonly<Record<string, unknown>> {
  if (value === undefined) return {};
  const parsed: unknown = JSON.parse(value);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('MOBILE_OFFLINE_EVENT_PAYLOAD_INVALID');
  }
  return parsed as Readonly<Record<string, unknown>>;
}

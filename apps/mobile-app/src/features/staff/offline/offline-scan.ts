import { sha256 } from '@noble/hashes/sha2.js';
import { randomUUID } from 'expo-crypto';
import type * as SQLite from 'expo-sqlite';

import type { StaffDecisionOutcome } from '../scanning/staff-scan';
import { evaluateOffline } from './offline-policy';
import {
  enqueueOfflineEvent,
  installedOfflineState,
  nextOfflineSequence,
} from './sqlcipher-queue';
import { offlinePresentationDigest } from './signed-bundle';

export type OfflineStaffOperation = {
  tenantId: string;
  organizationId: string;
  siteId: string;
  accessPointId: string;
  deviceId: string;
  operatorId: string;
  shiftId: string;
  direction: 'entry' | 'exit';
};

export async function evaluateOfflinePresentation(
  database: SQLite.SQLiteDatabase,
  operation: OfflineStaffOperation,
  presentation: string,
  attemptId: string,
): Promise<{
  decisionId: string;
  outcome: StaffDecisionOutcome;
  reasonCode: string;
  confirmationRequired: boolean;
}> {
  const state = await installedOfflineState(database);
  if (state === null) throw new Error('MOBILE_OFFLINE_BUNDLE_UNAVAILABLE');
  if (
    state.bundle.tenantId !== operation.tenantId ||
    state.bundle.organizationId !== operation.organizationId ||
    state.bundle.siteId !== operation.siteId ||
    state.bundle.accessPointId !== operation.accessPointId ||
    state.bundle.deviceId !== operation.deviceId ||
    state.bundle.direction !== operation.direction
  ) {
    throw new Error('MOBILE_OFFLINE_SCOPE_MISMATCH');
  }
  const lookupDigest = offlinePresentationDigest(presentation);
  const credential = state.projection.credentials.find(
    candidate => candidate.lookupDigest === lookupDigest,
  );
  const used = await offlineUsage(database, state.bundle.id, lookupDigest);
  const credentialStatus =
    credential === undefined
      ? 'unknown'
      : credential.status !== 'active' ||
          Date.parse(credential.validFrom) > Date.now() ||
          Date.parse(credential.validUntil) <= Date.now() ||
          used >= credential.usageRemaining
        ? credential.status === 'revoked'
          ? 'revoked'
          : 'expired'
        : 'active';
  const decision = evaluateOffline({
    offlineEnabled: true,
    bundleSignatureValid: true,
    bundleExpiresAt: Date.parse(state.bundle.expiresAt),
    now: Date.now(),
    lastTrustedWallTime: Date.parse(state.bundle.issuedAt),
    monotonicElapsed: monotonicNow(),
    lastMonotonicElapsed: 0,
    riskTier: state.bundle.riskTier,
    deviceApproved: true,
    operatorRecognized: true,
    shiftActive: true,
    credentialStatus,
    directionAllowed:
      credential?.directions.includes(operation.direction) === true,
  });
  const decisionUuid = randomUUID();
  const payload = {
    schemaVersion: 1,
    scanAttemptId: randomUUID(),
    decisionId: decisionUuid,
    clientAttemptId: attemptId,
    organizationId: operation.organizationId,
    siteId: operation.siteId,
    accessPointId: operation.accessPointId,
    direction: operation.direction,
    operatorId: operation.operatorId,
    operatorShiftId: operation.shiftId,
    lookupDigest,
    outcome: decision.outcome,
    reasonCode: decision.reasonCode,
    confirmationRequired: decision.confirmationRequired,
    policyVersionId: state.bundle.policyVersionId,
    configurationVersionId: state.bundle.configurationVersionId,
    capturedAt: new Date().toISOString(),
  };
  const sequence = await nextOfflineSequence(
    database,
    operation.tenantId,
    operation.deviceId,
  );
  await enqueueOfflineEvent(database, {
    localId: `decision_${decisionUuid}`,
    idempotencyKey: `offline:${decisionUuid}`,
    tenantId: operation.tenantId,
    deviceId: operation.deviceId,
    bundleId: state.bundle.id,
    localSequence: sequence,
    eventType: 'decision',
    payloadHash: payloadHash(payload),
    payload,
    deviceOccurredAt: payload.capturedAt,
    monotonicMilliseconds: monotonicNow(),
  });
  if (decision.outcome === 'ALLOW') {
    await database.runAsync(
      `INSERT INTO offline_usage (bundle_id,lookup_digest,usage_count)
       VALUES (?,?,1)
       ON CONFLICT(bundle_id,lookup_digest)
       DO UPDATE SET usage_count=usage_count+1`,
      state.bundle.id,
      lookupDigest,
    );
  }
  return {
    decisionId: `offline:${decisionUuid}`,
    outcome: decision.outcome,
    reasonCode: decision.reasonCode,
    confirmationRequired: decision.confirmationRequired,
  };
}

export async function queueOfflineConfirmation(
  database: SQLite.SQLiteDatabase,
  operation: OfflineStaffOperation,
  offlineDecisionId: string,
  requestedAction: 'confirm' | 'cancel',
): Promise<{ reasonCode: string }> {
  const decisionId = offlineDecisionId.replace(/^offline:/u, '');
  if (!/^[0-9a-f-]{36}$/u.test(decisionId)) {
    throw new Error('MOBILE_OFFLINE_DECISION_INVALID');
  }
  const state = await installedOfflineState(database);
  if (state === null) throw new Error('MOBILE_OFFLINE_BUNDLE_UNAVAILABLE');
  const confirmationId = randomUUID();
  const confirmedAt = new Date().toISOString();
  const action =
    requestedAction === 'cancel'
      ? 'CANCEL'
      : operation.direction === 'entry'
        ? 'ENTRY'
        : 'EXIT';
  const payload = {
    schemaVersion: 1,
    decisionId,
    confirmationId,
    clientConfirmationId: `offline:${confirmationId}`,
    action,
    organizationId: operation.organizationId,
    siteId: operation.siteId,
    accessPointId: operation.accessPointId,
    direction: operation.direction,
    operatorId: operation.operatorId,
    operatorShiftId: operation.shiftId,
    confirmedAt,
  };
  const sequence = await nextOfflineSequence(
    database,
    operation.tenantId,
    operation.deviceId,
  );
  await enqueueOfflineEvent(database, {
    localId: `confirmation_${confirmationId}`,
    idempotencyKey: `offline:${confirmationId}`,
    tenantId: operation.tenantId,
    deviceId: operation.deviceId,
    bundleId: state.bundle.id,
    localSequence: sequence,
    eventType: 'confirmation',
    payloadHash: payloadHash(payload),
    payload,
    deviceOccurredAt: confirmedAt,
    monotonicMilliseconds: monotonicNow(),
  });
  return {
    reasonCode:
      action === 'ENTRY'
        ? 'OFFLINE_ENTRY_QUEUED'
        : action === 'EXIT'
          ? 'OFFLINE_EXIT_QUEUED'
          : 'OFFLINE_CONFIRMATION_CANCELLED',
  };
}

export async function queueOfflineIncident(
  database: SQLite.SQLiteDatabase,
  operation: OfflineStaffOperation,
  offlineDecisionId: string,
  reasonCode: string,
): Promise<{ incidentId: string }> {
  const decisionId = offlineDecisionId.replace(/^offline:/u, '');
  if (!/^[0-9a-f-]{36}$/u.test(decisionId)) {
    throw new Error('MOBILE_OFFLINE_DECISION_INVALID');
  }
  const state = await installedOfflineState(database);
  if (state === null) throw new Error('MOBILE_OFFLINE_BUNDLE_UNAVAILABLE');
  const incidentId = randomUUID();
  const createdAt = new Date().toISOString();
  const payload = {
    schemaVersion: 1,
    incidentId,
    decisionId,
    organizationId: operation.organizationId,
    siteId: operation.siteId,
    accessPointId: operation.accessPointId,
    direction: operation.direction,
    operatorId: operation.operatorId,
    operatorShiftId: operation.shiftId,
    category: 'scan-review',
    severity: 'medium',
    summary: `Scan review requires staff follow-up: ${reasonCode}.`,
    evidence: [
      {
        id: randomUUID(),
        kind: 'decision',
        reference: offlineDecisionId,
        capturedAt: createdAt,
      },
    ],
    createdAt,
  };
  const sequence = await nextOfflineSequence(
    database,
    operation.tenantId,
    operation.deviceId,
  );
  await enqueueOfflineEvent(database, {
    localId: `incident_${incidentId}`,
    idempotencyKey: `offline:${incidentId}`,
    tenantId: operation.tenantId,
    deviceId: operation.deviceId,
    bundleId: state.bundle.id,
    localSequence: sequence,
    eventType: 'incident',
    payloadHash: payloadHash(payload),
    payload,
    deviceOccurredAt: createdAt,
    monotonicMilliseconds: monotonicNow(),
  });
  return { incidentId: `offline:${incidentId}` };
}

function payloadHash(payload: Readonly<Record<string, unknown>>): string {
  return Array.from(sha256(new TextEncoder().encode(JSON.stringify(payload))))
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function offlineUsage(
  database: SQLite.SQLiteDatabase,
  bundleId: string,
  lookupDigest: string,
): Promise<number> {
  const row = await database.getFirstAsync<{ usageCount: number }>(
    `SELECT usage_count AS usageCount FROM offline_usage
     WHERE bundle_id=? AND lookup_digest=?`,
    bundleId,
    lookupDigest,
  );
  return row?.usageCount ?? 0;
}

function monotonicNow(): number {
  return Math.max(0, Math.floor(globalThis.performance?.now() ?? Date.now()));
}

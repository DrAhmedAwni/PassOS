export type AccessDecisionOutcome = 'ALLOW' | 'DENY' | 'REVIEW' | 'WARNING' | 'ERROR';
export type ScanCaptureResult = 'resolved' | 'unknown' | 'unreadable' | 'blocked';

export interface ScanAttempt {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointId: string;
  readonly direction: 'entry' | 'exit';
  readonly deviceId: string;
  readonly operatorId: string;
  readonly operatorShiftId: string;
  readonly clientAttemptId: string;
  readonly captureResult: ScanCaptureResult;
  readonly credentialId?: string;
  readonly credentialLookupDigest?: string;
  readonly networkMode: 'online' | 'offline';
  readonly occurredAt: string;
  readonly recordedAt: string;
  readonly correlationId: string;
}

export interface AccessDecision {
  readonly id: string;
  readonly tenantId: string;
  readonly scanAttemptId: string;
  readonly outcome: AccessDecisionOutcome;
  readonly reasonCode: string;
  readonly operatorMessageKey: string;
  readonly policyVersionId: string;
  readonly configurationVersionId: string;
  readonly credentialId?: string;
  readonly passId?: string;
  readonly reservationId?: string;
  readonly confirmationRequired: boolean;
  readonly expiresAt: string;
  readonly occurredAt: string;
  readonly recordedAt: string;
  readonly correlationId: string;
}

export type CredentialUsageReservationStatus = 'reserved' | 'confirmed' | 'released' | 'expired';

export interface CredentialUsageReservation {
  readonly id: string;
  readonly tenantId: string;
  readonly credentialId: string;
  readonly passId: string;
  readonly scanAttemptId: string;
  readonly decisionId: string;
  readonly amount: number;
  readonly status: CredentialUsageReservationStatus;
  readonly createdAt: string;
  readonly expiresAt: string;
  readonly completedAt?: string;
  readonly releasedAt?: string;
  readonly version: number;
}

export function freezeScanAttempt(attempt: ScanAttempt): ScanAttempt {
  return Object.freeze({ ...attempt });
}

export function freezeAccessDecision(decision: AccessDecision): AccessDecision {
  return Object.freeze({ ...decision });
}

export function freezeCredentialUsageReservation(
  reservation: CredentialUsageReservation,
): CredentialUsageReservation {
  return Object.freeze({ ...reservation });
}

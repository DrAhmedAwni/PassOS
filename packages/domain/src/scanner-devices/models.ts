export type DeviceLifecycle =
  'pending' | 'approved' | 'suspended' | 'update-blocked' | 'revoked' | 'retired';

export interface DeviceAssignment {
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointIds: readonly string[];
  readonly directions: readonly ('entry' | 'exit')[];
}

export interface ScannerDevice {
  readonly id: string;
  readonly tenantId: string;
  readonly hardwareIdDigest: string;
  readonly publicKeyPem: string;
  readonly encryptionPublicKey?: string;
  readonly credentialVersion: number;
  readonly lifecycle: DeviceLifecycle;
  readonly integrityState: 'trusted' | 'failed' | 'unknown';
  readonly managedState: 'managed' | 'unmanaged';
  readonly healthState: 'healthy' | 'degraded' | 'unavailable';
  readonly appVersion: string;
  readonly minimumAppVersion: string;
  readonly assignment: DeviceAssignment;
  readonly offlineEligible: boolean;
  readonly lastSeenAt?: string;
  readonly approvedAt: string;
  readonly revokedAt?: string;
  readonly revocationReason?: string;
  readonly version: number;
}

export interface DeviceEnrollment {
  readonly id: string;
  readonly tenantId: string;
  readonly codeDigest: string;
  readonly requesterId: string;
  readonly requestedHardwareDigest?: string;
  readonly requestedPublicKeyPem?: string;
  readonly requestedEncryptionPublicKey?: string;
  readonly requestedAppVersion?: string;
  readonly status: 'issued' | 'pending' | 'approved' | 'rejected' | 'expired' | 'consumed';
  readonly issuedAt: string;
  readonly expiresAt: string;
  readonly submittedAt?: string;
  readonly decidedAt?: string;
  readonly decidedBy?: string;
  readonly decisionReason?: string;
  readonly deviceId?: string;
}

export function freezeScannerDevice(device: ScannerDevice): ScannerDevice {
  return Object.freeze({
    ...device,
    assignment: Object.freeze({
      ...device.assignment,
      accessPointIds: Object.freeze([...device.assignment.accessPointIds]),
      directions: Object.freeze([...device.assignment.directions]),
    }),
  });
}

export function freezeDeviceEnrollment(enrollment: DeviceEnrollment): DeviceEnrollment {
  return Object.freeze({ ...enrollment });
}

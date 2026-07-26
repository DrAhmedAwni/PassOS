import type {
  MobilePass,
  MobilePassStatus,
} from '../../features/pass-wallet/pass-wallet';
import type { OfflineQueueEvent } from '../../features/staff/offline/sqlcipher-queue';
import type { MobileOfflineBundle } from '../../features/staff/offline/signed-bundle';
import type { MobileActivationTarget } from '../linking/activation-link';

export type MobileApiOptions = {
  baseUrl: URL;
  language: 'ar' | 'en';
  fetchImplementation?: typeof fetch;
};

export type MobileSessionContext = {
  subject: string;
  expiresAt: string;
  assurance: readonly string[];
  memberships: readonly {
    accountId: string;
    tenantId: string;
    organizationIds: readonly string[];
    roleCode: string;
    permissions: readonly string[];
    authority: {
      active: boolean;
      organizationIds: readonly string[];
      permissions: readonly string[];
    };
    entitlements: readonly {
      capability: string;
      active: boolean;
      source: string;
    }[];
    staffContexts: readonly {
      assignmentId: string;
      deviceId: string;
      organizationId: string;
      siteId: string;
      accessPointIds: readonly string[];
      directions: readonly ('entry' | 'exit')[];
      deviceApproved: boolean;
      deviceHealthy: boolean;
      shiftId?: string;
      shiftActive: boolean;
      shiftAccessPointId?: string;
      shiftDirection?: 'entry' | 'exit';
      shiftExpiresAt?: string;
    }[];
  }[];
};

export type MobileHostContext = {
  identityId: string;
  destinations: readonly {
    organizationId: string;
    organizationName: string;
    siteId: string;
    siteName: string;
    accessPointId?: string;
    accessPointName?: string;
  }[];
};

export type MobileInvitationRequest = {
  accessToken: string;
  tenantId: string;
  hostIdentityId: string;
  organizationId: string;
  siteId: string;
  accessPointId?: string;
  visitorName: string;
  visitorEmail?: string;
  visitorPhone?: string;
  validFrom: string;
  validUntil: string;
  purpose: string;
};

export type MobileInvitationResult = {
  invitationId: string;
  status: 'pending-approval' | 'authorized';
};

export type MobileScannerDevice = {
  id: string;
  lifecycle: 'approved' | 'update-blocked' | 'suspended' | 'revoked';
  assignment: {
    organizationId: string;
    siteId: string;
    accessPointIds: readonly string[];
    directions: readonly ('entry' | 'exit')[];
  };
  offlineEligible: boolean;
  minimumAppVersion: string;
};

export type MobileEnrollmentStatus = {
  enrollmentId: string;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  device?: MobileScannerDevice;
};

export type MobileStaffDecision = {
  decisionId: string;
  outcome: 'ALLOW' | 'DENY' | 'REVIEW' | 'WARNING' | 'ERROR';
  reasonCode: string;
  confirmationRequired: boolean;
};

export type MobileStaffConfirmation = {
  confirmationId: string;
  result: 'MOVEMENT_RECORDED' | 'RELEASED' | 'BLOCKED';
  reasonCode: string;
};

export type MobileOperatorShift = {
  id: string;
  status: 'active' | 'ended' | 'handed-off' | 'force-closed' | 'expired';
  sessionExpiresAt: string;
};

export type MobileShiftHandoff = {
  outgoing: MobileOperatorShift;
  receiving: MobileOperatorShift;
};

export type MobileIncident = {
  id: string;
  status: 'open' | 'escalated' | 'closed';
  severity: 'low' | 'medium' | 'high' | 'critical';
  createdAt: string;
};

export type MobileOfflineSyncResult = {
  session: {
    id: string;
    result: 'accepted' | 'conflict';
  };
  receipts: readonly {
    localId: string;
    result: 'accepted' | 'conflict';
  }[];
  conflicts: readonly {
    localId: string;
    reconciliationReference: string;
  }[];
};

type PublicPassResponse = {
  passId: string;
  reference: string;
  status: string;
  locale: 'ar' | 'en';
  validFrom: string;
  validUntil: string;
  siteId: string;
  accessPointId?: string;
  qrUsable: boolean;
  acknowledgmentVersion: string;
  acknowledged: boolean;
};

export async function activateDeliveredPass(
  options: MobileApiOptions,
  target: MobileActivationTarget,
): Promise<MobilePass> {
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const endpoint = new URL(
    `/v1/public/pass-links/${encodeURIComponent(target.linkToken)}`,
    options.baseUrl,
  );
  const response = await fetchImplementation(endpoint, {
    headers: {
      accept: 'application/json',
      'accept-language': options.language,
    },
  });
  const envelope = (await response.json()) as {
    success?: unknown;
    data?: unknown;
    errors?: readonly { code?: unknown }[];
  };
  if (!response.ok || envelope.success !== true) {
    const code = envelope.errors?.[0]?.code;
    throw new Error(
      typeof code === 'string' ? code : 'MOBILE_PASS_ACTIVATION_FAILED',
    );
  }
  const data = validatePublicPass(envelope.data);
  const serverStatus = normalizeStatus(data.status);
  const status: MobilePassStatus = data.qrUsable ? serverStatus : 'unavailable';
  return {
    id: data.passId,
    reference: data.reference,
    status,
    validFrom: data.validFrom,
    validUntil: data.validUntil,
    locationLabel:
      data.accessPointId === undefined
        ? data.siteId
        : `${data.siteId} · ${data.accessPointId}`,
    ...(data.qrUsable ? { credential: target.credential } : {}),
    acknowledgmentRequired: true,
    acknowledgmentVersion: data.acknowledgmentVersion,
    acknowledged: data.acknowledged,
  };
}

export async function acknowledgeDeliveredPass(
  options: MobileApiOptions,
  linkToken: string,
  acknowledgmentVersion: string,
): Promise<void> {
  if (
    !/^[A-Za-z0-9_-]{43}$/.test(linkToken) ||
    !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(acknowledgmentVersion)
  ) {
    throw new Error('MOBILE_PASS_ACKNOWLEDGMENT_INVALID');
  }
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const endpoint = new URL(
    `/v1/public/pass-links/${encodeURIComponent(linkToken)}/acknowledgments`,
    options.baseUrl,
  );
  const response = await fetchImplementation(endpoint, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'accept-language': options.language,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ acknowledgmentVersion }),
  });
  const envelope = (await response.json()) as {
    success?: unknown;
    errors?: readonly { code?: unknown }[];
  };
  if (!response.ok || envelope.success !== true) {
    const code = envelope.errors?.[0]?.code;
    throw new Error(
      typeof code === 'string' ? code : 'MOBILE_PASS_ACKNOWLEDGMENT_FAILED',
    );
  }
}

export async function getMobileSessionContext(
  options: MobileApiOptions,
  accessToken: string,
): Promise<MobileSessionContext> {
  if (accessToken.trim().length < 16) {
    throw new Error('MOBILE_ACCESS_TOKEN_INVALID');
  }
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const response = await fetchImplementation(
    new URL('/v1/auth/session', options.baseUrl),
    {
      headers: {
        accept: 'application/json',
        'accept-language': options.language,
        authorization: `Bearer ${accessToken}`,
      },
    },
  );
  const envelope = (await response.json()) as {
    success?: unknown;
    data?: unknown;
  };
  if (!response.ok || envelope.success !== true) {
    throw new Error('MOBILE_SESSION_REJECTED');
  }
  return validateSessionContext(envelope.data);
}

export async function getMobileHostContext(
  options: MobileApiOptions,
  input: { accessToken: string; tenantId: string },
): Promise<MobileHostContext> {
  const response = await (options.fetchImplementation ?? fetch)(
    new URL('/v1/mobile/host-context', options.baseUrl),
    {
      headers: {
        accept: 'application/json',
        'accept-language': options.language,
        authorization: `Bearer ${input.accessToken}`,
        'x-tenant-id': input.tenantId,
      },
    },
  );
  const envelope = (await response.json()) as {
    success?: unknown;
    data?: unknown;
  };
  if (!response.ok || envelope.success !== true) {
    throw new Error('MOBILE_HOST_CONTEXT_REJECTED');
  }
  return validateMobileHostContext(envelope.data);
}

export async function createMobileVisitorInvitation(
  options: MobileApiOptions,
  input: MobileInvitationRequest,
): Promise<MobileInvitationResult> {
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const createKey = `mobile-create-${mobileRequestId()}`;
  const createResponse = await fetchImplementation(
    new URL('/v1/invitations', options.baseUrl),
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'accept-language': options.language,
        authorization: `Bearer ${input.accessToken}`,
        'content-type': 'application/json',
        'idempotency-key': createKey,
        'x-organization-id': input.organizationId,
        'x-tenant-id': input.tenantId,
      },
      body: JSON.stringify({
        hostIdentityId: input.hostIdentityId,
        visitor: {
          displayName: input.visitorName,
          ...(input.visitorEmail ? { email: input.visitorEmail } : {}),
          ...(input.visitorPhone ? { phone: input.visitorPhone } : {}),
        },
        visitWindow: {
          validFrom: input.validFrom,
          validUntil: input.validUntil,
        },
        destination: {
          siteId: input.siteId,
          ...(input.accessPointId
            ? { accessPointId: input.accessPointId }
            : {}),
        },
        purpose: input.purpose,
      }),
    },
  );
  const created = (await createResponse.json()) as {
    success?: unknown;
    data?: { id?: unknown; version?: unknown };
  };
  const createdVersion = created.data?.version;
  if (
    !createResponse.ok ||
    created.success !== true ||
    !hasText(created.data?.id) ||
    typeof createdVersion !== 'number' ||
    !Number.isSafeInteger(createdVersion)
  ) {
    throw new Error('MOBILE_INVITATION_CREATE_REJECTED');
  }
  const invitationId = created.data.id;
  const submitResponse = await fetchImplementation(
    new URL(
      `/v1/invitations/${encodeURIComponent(invitationId)}/submit`,
      options.baseUrl,
    ),
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'accept-language': options.language,
        authorization: `Bearer ${input.accessToken}`,
        'idempotency-key': `mobile-submit-${mobileRequestId()}`,
        'if-match': `"${createdVersion}"`,
        'x-tenant-id': input.tenantId,
      },
    },
  );
  const submitted = (await submitResponse.json()) as {
    success?: unknown;
    data?: { approval?: unknown; invitation?: unknown };
  };
  if (!submitResponse.ok || submitted.success !== true) {
    throw new Error('MOBILE_INVITATION_SUBMIT_REJECTED');
  }
  return {
    invitationId,
    status:
      submitted.data?.approval === undefined
        ? 'authorized'
        : 'pending-approval',
  };
}

export async function submitMobileDeviceEnrollment(
  options: MobileApiOptions,
  input: {
    code: string;
    hardwareId: string;
    publicKeyPem: string;
    encryptionPublicKey: string;
    appVersion: string;
    proofSignature: string;
  },
): Promise<MobileEnrollmentStatus> {
  return enrollmentRequest(
    options,
    '/v1/scanner-devices/enrollments/submit',
    input,
  );
}

export async function getMobileDeviceEnrollmentStatus(
  options: MobileApiOptions,
  input: { code: string; hardwareId: string },
): Promise<MobileEnrollmentStatus> {
  return enrollmentRequest(
    options,
    '/v1/scanner-devices/enrollments/status',
    input,
  );
}

export async function evaluateMobileStaffPresentation(
  options: MobileApiOptions,
  input: {
    accessToken: string;
    tenantId: string;
    deviceId: string;
    deviceProof: string;
    presentation: string;
    accessPointId: string;
    operatorShiftId: string;
    clientAttemptId: string;
    direction: 'entry' | 'exit';
    capturedAt: string;
  },
): Promise<MobileStaffDecision> {
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const response = await fetchImplementation(
    new URL('/v1/scans/validate', options.baseUrl),
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'accept-language': options.language,
        authorization: `Bearer ${input.accessToken}`,
        'content-type': 'application/json',
        'idempotency-key': input.clientAttemptId,
        'x-device-id': input.deviceId,
        'x-device-proof': input.deviceProof,
        'x-tenant-id': input.tenantId,
      },
      body: JSON.stringify({
        presentation: input.presentation,
        accessPointId: input.accessPointId,
        operatorShiftId: input.operatorShiftId,
        clientAttemptId: input.clientAttemptId,
        direction: input.direction,
        capturedAt: input.capturedAt,
      }),
    },
  );
  const envelope = (await response.json()) as {
    success?: unknown;
    data?: unknown;
  };
  if (!response.ok || envelope.success !== true) {
    throw new Error('MOBILE_STAFF_SCAN_REJECTED');
  }
  return validateStaffDecision(envelope.data);
}

export async function confirmMobileStaffDecision(
  options: MobileApiOptions,
  input: {
    accessToken: string;
    tenantId: string;
    deviceId: string;
    deviceProof: string;
    decisionId: string;
    action: 'ENTRY' | 'EXIT' | 'CANCEL';
    accessPointId: string;
    operatorShiftId: string;
    clientConfirmationId: string;
    direction: 'entry' | 'exit';
    confirmedAt: string;
  },
): Promise<MobileStaffConfirmation> {
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const response = await fetchImplementation(
    new URL(
      `/v1/scans/${encodeURIComponent(input.decisionId)}/confirmations`,
      options.baseUrl,
    ),
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'accept-language': options.language,
        authorization: `Bearer ${input.accessToken}`,
        'content-type': 'application/json',
        'idempotency-key': input.clientConfirmationId,
        'x-device-id': input.deviceId,
        'x-device-proof': input.deviceProof,
        'x-tenant-id': input.tenantId,
      },
      body: JSON.stringify({
        action: input.action,
        clientConfirmationId: input.clientConfirmationId,
        accessPointId: input.accessPointId,
        operatorShiftId: input.operatorShiftId,
        direction: input.direction,
        confirmedAt: input.confirmedAt,
      }),
    },
  );
  const envelope = (await response.json()) as {
    success?: unknown;
    data?: unknown;
  };
  if (!response.ok || envelope.success !== true) {
    throw new Error('MOBILE_STAFF_CONFIRMATION_REJECTED');
  }
  return validateStaffConfirmation(envelope.data);
}

export async function startMobileOperatorShift(
  options: MobileApiOptions,
  input: {
    accessToken: string;
    tenantId: string;
    deviceId: string;
    deviceProof: string;
    assignmentId: string;
    organizationId: string;
    siteId: string;
    accessPointId: string;
    direction: 'entry' | 'exit';
  },
): Promise<MobileOperatorShift> {
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const response = await fetchImplementation(
    new URL('/v1/operator-shifts', options.baseUrl),
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'accept-language': options.language,
        authorization: `Bearer ${input.accessToken}`,
        'content-type': 'application/json',
        'x-device-id': input.deviceId,
        'x-device-proof': input.deviceProof,
        'x-tenant-id': input.tenantId,
      },
      body: JSON.stringify({
        assignmentId: input.assignmentId,
        deviceId: input.deviceId,
        context: {
          organizationId: input.organizationId,
          siteId: input.siteId,
          accessPointId: input.accessPointId,
          direction: input.direction,
          networkState: 'online',
          queueDepth: 0,
        },
      }),
    },
  );
  const envelope = (await response.json()) as {
    success?: unknown;
    data?: unknown;
  };
  if (!response.ok || envelope.success !== true) {
    throw new Error('MOBILE_SHIFT_START_REJECTED');
  }
  return validateOperatorShift(envelope.data);
}

export async function endMobileOperatorShift(
  options: MobileApiOptions,
  input: {
    accessToken: string;
    tenantId: string;
    shiftId: string;
    reason: string;
  },
): Promise<MobileOperatorShift> {
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const response = await fetchImplementation(
    new URL(
      `/v1/operator-shifts/${encodeURIComponent(input.shiftId)}/end`,
      options.baseUrl,
    ),
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'accept-language': options.language,
        authorization: `Bearer ${input.accessToken}`,
        'content-type': 'application/json',
        'x-tenant-id': input.tenantId,
      },
      body: JSON.stringify({
        force: false,
        reason: input.reason,
        scanCount: 0,
        movementCount: 0,
      }),
    },
  );
  const envelope = (await response.json()) as {
    success?: unknown;
    data?: unknown;
  };
  if (!response.ok || envelope.success !== true) {
    throw new Error('MOBILE_SHIFT_END_REJECTED');
  }
  return validateOperatorShift(envelope.data);
}

export async function handoffMobileOperatorShift(
  options: MobileApiOptions,
  input: {
    accessToken: string;
    tenantId: string;
    outgoingShiftId: string;
    receivingAssignmentId: string;
    deviceId: string;
    deviceProof: string;
    organizationId: string;
    siteId: string;
    accessPointId: string;
    direction: 'entry' | 'exit';
  },
): Promise<MobileShiftHandoff> {
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const response = await fetchImplementation(
    new URL(
      `/v1/operator-shifts/${encodeURIComponent(input.outgoingShiftId)}/handoff`,
      options.baseUrl,
    ),
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'accept-language': options.language,
        authorization: `Bearer ${input.accessToken}`,
        'content-type': 'application/json',
        'x-device-id': input.deviceId,
        'x-device-proof': input.deviceProof,
        'x-tenant-id': input.tenantId,
      },
      body: JSON.stringify({
        receivingAssignmentId: input.receivingAssignmentId,
        deviceId: input.deviceId,
        context: {
          organizationId: input.organizationId,
          siteId: input.siteId,
          accessPointId: input.accessPointId,
          direction: input.direction,
          networkState: 'online',
          queueDepth: 0,
        },
      }),
    },
  );
  const envelope = (await response.json()) as {
    success?: unknown;
    data?: unknown;
  };
  if (!response.ok || envelope.success !== true) {
    throw new Error('MOBILE_SHIFT_HANDOFF_REJECTED');
  }
  if (typeof envelope.data !== 'object' || envelope.data === null) {
    throw invalidResponse();
  }
  const data = envelope.data as { outgoing?: unknown; receiving?: unknown };
  return {
    outgoing: validateOperatorShift(data.outgoing),
    receiving: validateOperatorShift(data.receiving),
  };
}

export async function createMobileIncident(
  options: MobileApiOptions,
  input: {
    accessToken: string;
    tenantId: string;
    organizationId: string;
    siteId: string;
    accessPointId: string;
    deviceId: string;
    shiftId: string;
    operatorId: string;
    category: string;
    severity: MobileIncident['severity'];
    summary: string;
    evidence: readonly {
      id: string;
      kind: 'decision' | 'device' | 'shift' | 'operator-note';
      reference: string;
      capturedAt: string;
    }[];
  },
): Promise<MobileIncident> {
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const response = await fetchImplementation(
    new URL('/v1/incidents', options.baseUrl),
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'accept-language': options.language,
        authorization: `Bearer ${input.accessToken}`,
        'content-type': 'application/json',
        'x-tenant-id': input.tenantId,
      },
      body: JSON.stringify({
        organizationId: input.organizationId,
        siteId: input.siteId,
        accessPointId: input.accessPointId,
        deviceId: input.deviceId,
        shiftId: input.shiftId,
        operatorId: input.operatorId,
        category: input.category,
        severity: input.severity,
        summary: input.summary,
        evidence: input.evidence,
      }),
    },
  );
  const envelope = (await response.json()) as {
    success?: unknown;
    data?: unknown;
  };
  if (!response.ok || envelope.success !== true) {
    throw new Error('MOBILE_INCIDENT_CREATE_REJECTED');
  }
  return validateIncident(envelope.data);
}

export async function getCurrentMobileOfflineBundle(
  options: MobileApiOptions,
  input: {
    accessToken: string;
    tenantId: string;
    deviceId: string;
    deviceProof: string;
  },
): Promise<MobileOfflineBundle> {
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const response = await fetchImplementation(
    new URL('/v1/offline-bundles/current', options.baseUrl),
    {
      headers: {
        accept: 'application/json',
        'accept-language': options.language,
        authorization: `Bearer ${input.accessToken}`,
        'x-device-id': input.deviceId,
        'x-device-proof': input.deviceProof,
        'x-tenant-id': input.tenantId,
      },
    },
  );
  const envelope = (await response.json()) as {
    success?: unknown;
    data?: unknown;
  };
  if (!response.ok || envelope.success !== true) {
    throw new Error('MOBILE_OFFLINE_BUNDLE_REJECTED');
  }
  return validateOfflineBundle(envelope.data);
}

export async function syncMobileOfflineEvents(
  options: MobileApiOptions,
  input: {
    accessToken: string;
    tenantId: string;
    deviceId: string;
    deviceProof: string;
    batchId: string;
    events: readonly OfflineQueueEvent[];
  },
): Promise<MobileOfflineSyncResult> {
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const response = await fetchImplementation(
    new URL('/v1/offline-sync-batches', options.baseUrl),
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'accept-language': options.language,
        authorization: `Bearer ${input.accessToken}`,
        'content-type': 'application/json',
        'idempotency-key': input.batchId,
        'x-device-proof': input.deviceProof,
        'x-tenant-id': input.tenantId,
      },
      body: JSON.stringify({
        deviceId: input.deviceId,
        events: input.events,
      }),
    },
  );
  const payload = (await response.json()) as {
    success?: unknown;
    data?: unknown;
    message?: unknown;
  };
  if (response.status === 409) {
    const conflict =
      typeof payload.message === 'object' && payload.message !== null
        ? payload.message
        : payload;
    return validateOfflineSync(conflict);
  }
  if (!response.ok || payload.success !== true) {
    throw new Error('MOBILE_OFFLINE_SYNC_REJECTED');
  }
  return validateOfflineSync(payload.data);
}

async function enrollmentRequest(
  options: MobileApiOptions,
  path: string,
  body: Readonly<Record<string, string>>,
): Promise<MobileEnrollmentStatus> {
  const fetchImplementation = options.fetchImplementation ?? fetch;
  const response = await fetchImplementation(new URL(path, options.baseUrl), {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'accept-language': options.language,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const envelope = (await response.json()) as {
    success?: unknown;
    data?: unknown;
  };
  if (!response.ok || envelope.success !== true) {
    throw new Error('MOBILE_DEVICE_ENROLLMENT_REJECTED');
  }
  return validateEnrollmentStatus(envelope.data);
}

function validatePublicPass(value: unknown): PublicPassResponse {
  if (typeof value !== 'object' || value === null) throw invalidResponse();
  const data = value as Partial<PublicPassResponse>;
  if (
    !hasText(data.passId) ||
    !hasText(data.reference) ||
    !hasText(data.status) ||
    (data.locale !== 'ar' && data.locale !== 'en') ||
    !hasTime(data.validFrom) ||
    !hasTime(data.validUntil) ||
    !hasText(data.siteId) ||
    typeof data.qrUsable !== 'boolean' ||
    !hasText(data.acknowledgmentVersion) ||
    typeof data.acknowledged !== 'boolean' ||
    (data.accessPointId !== undefined && !hasText(data.accessPointId))
  ) {
    throw invalidResponse();
  }
  return data as PublicPassResponse;
}

function validateSessionContext(value: unknown): MobileSessionContext {
  if (typeof value !== 'object' || value === null) throw invalidResponse();
  const data = value as Partial<MobileSessionContext>;
  if (
    !hasText(data.subject) ||
    !hasTime(data.expiresAt) ||
    !Array.isArray(data.assurance) ||
    !data.assurance.every(hasText) ||
    !Array.isArray(data.memberships)
  ) {
    throw invalidResponse();
  }
  const memberships: readonly unknown[] = data.memberships;
  for (const value of memberships) {
    const membership = value as Partial<
      MobileSessionContext['memberships'][number]
    >;
    if (
      typeof membership !== 'object' ||
      membership === null ||
      !hasText(membership.accountId) ||
      !hasText(membership.tenantId) ||
      !hasText(membership.roleCode) ||
      !Array.isArray(membership.organizationIds) ||
      !membership.organizationIds.every(hasText) ||
      !Array.isArray(membership.permissions) ||
      !membership.permissions.every(hasText) ||
      !validAuthority(membership.authority) ||
      !validEntitlements(membership.entitlements) ||
      !validStaffContexts(membership.staffContexts)
    ) {
      throw invalidResponse();
    }
  }
  return data as MobileSessionContext;
}

function validateMobileHostContext(value: unknown): MobileHostContext {
  if (typeof value !== 'object' || value === null) throw invalidResponse();
  const data = value as Partial<MobileHostContext>;
  if (
    !hasText(data.identityId) ||
    !Array.isArray(data.destinations) ||
    data.destinations.length === 0 ||
    !data.destinations.every(validMobileDestination)
  ) {
    throw invalidResponse();
  }
  return data as MobileHostContext;
}

function validMobileDestination(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const destination = value as Partial<
    MobileHostContext['destinations'][number]
  >;
  return (
    hasText(destination.organizationId) &&
    hasText(destination.organizationName) &&
    hasText(destination.siteId) &&
    hasText(destination.siteName) &&
    (destination.accessPointId === undefined ||
      hasText(destination.accessPointId)) &&
    (destination.accessPointName === undefined ||
      hasText(destination.accessPointName))
  );
}

function mobileRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function validateEnrollmentStatus(value: unknown): MobileEnrollmentStatus {
  if (typeof value !== 'object' || value === null) throw invalidResponse();
  const data = value as Partial<MobileEnrollmentStatus>;
  if (
    !hasText(data.enrollmentId) ||
    !['pending', 'approved', 'rejected', 'expired'].includes(data.status ?? '')
  ) {
    throw invalidResponse();
  }
  if (data.device !== undefined && !validScannerDevice(data.device)) {
    throw invalidResponse();
  }
  if (data.status === 'approved' && data.device === undefined) {
    throw invalidResponse();
  }
  return data as MobileEnrollmentStatus;
}

function validateStaffDecision(value: unknown): MobileStaffDecision {
  if (typeof value !== 'object' || value === null) throw invalidResponse();
  const data = value as Partial<MobileStaffDecision>;
  if (
    !hasText(data.decisionId) ||
    !['ALLOW', 'DENY', 'REVIEW', 'WARNING', 'ERROR'].includes(
      data.outcome ?? '',
    ) ||
    !hasText(data.reasonCode) ||
    typeof data.confirmationRequired !== 'boolean'
  ) {
    throw invalidResponse();
  }
  return data as MobileStaffDecision;
}

function validateStaffConfirmation(value: unknown): MobileStaffConfirmation {
  if (typeof value !== 'object' || value === null) throw invalidResponse();
  const data = value as Partial<MobileStaffConfirmation>;
  if (
    !hasText(data.confirmationId) ||
    !['MOVEMENT_RECORDED', 'RELEASED', 'BLOCKED'].includes(data.result ?? '') ||
    !hasText(data.reasonCode)
  ) {
    throw invalidResponse();
  }
  return data as MobileStaffConfirmation;
}

function validateOperatorShift(value: unknown): MobileOperatorShift {
  if (typeof value !== 'object' || value === null) throw invalidResponse();
  const data = value as Partial<MobileOperatorShift>;
  if (
    !hasText(data.id) ||
    !['active', 'ended', 'handed-off', 'force-closed', 'expired'].includes(
      data.status ?? '',
    ) ||
    !hasTime(data.sessionExpiresAt)
  ) {
    throw invalidResponse();
  }
  return data as MobileOperatorShift;
}

function validateIncident(value: unknown): MobileIncident {
  if (typeof value !== 'object' || value === null) throw invalidResponse();
  const data = value as Partial<MobileIncident>;
  if (
    !hasText(data.id) ||
    !['open', 'escalated', 'closed'].includes(data.status ?? '') ||
    !['low', 'medium', 'high', 'critical'].includes(data.severity ?? '') ||
    !hasTime(data.createdAt)
  ) {
    throw invalidResponse();
  }
  return data as MobileIncident;
}

function validateOfflineBundle(value: unknown): MobileOfflineBundle {
  if (typeof value !== 'object' || value === null) throw invalidResponse();
  const data = value as Partial<MobileOfflineBundle>;
  if (
    !hasText(data.id) ||
    !hasText(data.tenantId) ||
    !hasText(data.organizationId) ||
    !hasText(data.siteId) ||
    !hasText(data.accessPointId) ||
    !hasText(data.deviceId) ||
    (data.direction !== 'entry' && data.direction !== 'exit') ||
    data.schemaVersion !== 1 ||
    !Number.isSafeInteger(data.bundleVersion) ||
    !hasText(data.policyVersionId) ||
    !hasText(data.configurationVersionId) ||
    data.riskTier !== 'low' ||
    !hasTime(data.issuedAt) ||
    !hasTime(data.expiresAt) ||
    !/^[a-f0-9]{64}$/u.test(data.contentHash ?? '') ||
    !hasText(data.signatureProfileId) ||
    !hasText(data.signature) ||
    data.encryptionProfileId !== 'platform-keystore-aes-256-gcm-v1' ||
    !hasText(data.encryptedProjection) ||
    !hasText(data.signedPayload) ||
    data.status !== 'published'
  ) {
    throw invalidResponse();
  }
  return data as MobileOfflineBundle;
}

function validateOfflineSync(value: unknown): MobileOfflineSyncResult {
  if (typeof value !== 'object' || value === null) throw invalidResponse();
  const data = value as Partial<MobileOfflineSyncResult>;
  if (
    typeof data.session !== 'object' ||
    data.session === null ||
    !hasText(data.session.id) ||
    !['accepted', 'conflict'].includes(data.session.result) ||
    !Array.isArray(data.receipts) ||
    !data.receipts.every(validOfflineReceipt) ||
    !Array.isArray(data.conflicts) ||
    !data.conflicts.every(validOfflineConflict)
  ) {
    throw invalidResponse();
  }
  return data as MobileOfflineSyncResult;
}

function validOfflineReceipt(
  value: unknown,
): value is MobileOfflineSyncResult['receipts'][number] {
  if (typeof value !== 'object' || value === null) return false;
  const receipt = value as { localId?: unknown; result?: unknown };
  return (
    typeof receipt.localId === 'string' &&
    (receipt.result === 'accepted' || receipt.result === 'conflict')
  );
}

function validOfflineConflict(
  value: unknown,
): value is MobileOfflineSyncResult['conflicts'][number] {
  if (typeof value !== 'object' || value === null) return false;
  const conflict = value as {
    localId?: unknown;
    reconciliationReference?: unknown;
  };
  return (
    typeof conflict.localId === 'string' &&
    conflict.localId.length > 0 &&
    typeof conflict.reconciliationReference === 'string' &&
    conflict.reconciliationReference.length > 0
  );
}

function validScannerDevice(value: MobileScannerDevice): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    hasText(value.id) &&
    ['approved', 'update-blocked', 'suspended', 'revoked'].includes(
      value.lifecycle,
    ) &&
    typeof value.offlineEligible === 'boolean' &&
    hasText(value.minimumAppVersion) &&
    typeof value.assignment === 'object' &&
    value.assignment !== null &&
    hasText(value.assignment.organizationId) &&
    hasText(value.assignment.siteId) &&
    Array.isArray(value.assignment.accessPointIds) &&
    value.assignment.accessPointIds.every(hasText) &&
    Array.isArray(value.assignment.directions) &&
    value.assignment.directions.every(
      direction => direction === 'entry' || direction === 'exit',
    )
  );
}

function validAuthority(
  value: MobileSessionContext['memberships'][number]['authority'] | undefined,
): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof value.active === 'boolean' &&
    Array.isArray(value.organizationIds) &&
    value.organizationIds.every(hasText) &&
    Array.isArray(value.permissions) &&
    value.permissions.every(hasText)
  );
}

function validEntitlements(
  values:
    MobileSessionContext['memberships'][number]['entitlements'] | undefined,
): boolean {
  if (!Array.isArray(values)) return false;
  const entries: readonly unknown[] = values;
  return entries.every(value => {
    if (typeof value !== 'object' || value === null) return false;
    const entitlement = value as Partial<
      MobileSessionContext['memberships'][number]['entitlements'][number]
    >;
    return (
      hasText(entitlement.capability) &&
      typeof entitlement.active === 'boolean' &&
      hasText(entitlement.source)
    );
  });
}

function validStaffContexts(
  values:
    MobileSessionContext['memberships'][number]['staffContexts'] | undefined,
): boolean {
  if (!Array.isArray(values)) return false;
  const entries: readonly unknown[] = values;
  return entries.every(value => {
    if (typeof value !== 'object' || value === null) return false;
    const context = value as Partial<
      MobileSessionContext['memberships'][number]['staffContexts'][number]
    >;
    return (
      hasText(context.assignmentId) &&
      hasText(context.deviceId) &&
      hasText(context.organizationId) &&
      hasText(context.siteId) &&
      Array.isArray(context.accessPointIds) &&
      context.accessPointIds.every(hasText) &&
      Array.isArray(context.directions) &&
      context.directions.every(
        direction => direction === 'entry' || direction === 'exit',
      ) &&
      typeof context.deviceApproved === 'boolean' &&
      typeof context.deviceHealthy === 'boolean' &&
      typeof context.shiftActive === 'boolean'
    );
  });
}

function normalizeStatus(status: string): MobilePassStatus {
  if (
    status === 'pending' ||
    status === 'active' ||
    status === 'revoked' ||
    status === 'fully-used' ||
    status === 'invalid' ||
    status === 'unavailable'
  ) {
    return status;
  }
  if (
    status === 'expired' ||
    status === 'cancelled' ||
    status === 'suspended'
  ) {
    return 'invalid';
  }
  throw invalidResponse();
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasTime(value: unknown): value is string {
  return hasText(value) && Number.isFinite(Date.parse(value));
}

function invalidResponse(): Error {
  return new Error('MOBILE_PASS_RESPONSE_INVALID');
}

export const us10DeviceRouteContracts = {
  enrollment: {
    method: 'POST',
    path: '/v1/scanner-devices/enrollments',
    shortLivedSecret: true,
    maximumLifetimeMinutes: 15,
    proofOfPossessionRequired: true,
  },
  submission: {
    method: 'POST',
    path: '/v1/scanner-devices/enrollments/submit',
    publicWithProofOfPossession: true,
  },
  status: {
    method: 'POST',
    path: '/v1/scanner-devices/enrollments/status',
    enrollmentSecretRequired: true,
    hardwareBindingRequired: true,
  },
  decision: {
    method: 'POST',
    path: '/v1/scanner-devices/enrollments/{enrollmentId}/decision',
    siteAuthorityRequired: true,
    assignmentRequired: true,
  },
  revoke: {
    method: 'POST',
    path: '/v1/scanner-devices/{deviceId}/revoke',
    deviceProofStopsImmediately: true,
    localQueuePreserved: true,
  },
} as const;

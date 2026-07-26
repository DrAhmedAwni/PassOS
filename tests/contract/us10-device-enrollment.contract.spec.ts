import { describe, expect, it } from 'vitest';

import { us10DeviceRouteContracts } from '../../apps/api/src/modules/scanner-devices/contracts.js';

describe('US10 scanner-device contract', () => {
  it('separates enrollment issuance, device submission, decision, and revocation', () => {
    expect(us10DeviceRouteContracts.enrollment).toMatchObject({
      method: 'POST',
      path: '/v1/scanner-devices/enrollments',
      shortLivedSecret: true,
      proofOfPossessionRequired: true,
    });
    expect(us10DeviceRouteContracts.decision).toMatchObject({
      siteAuthorityRequired: true,
      assignmentRequired: true,
    });
    expect(us10DeviceRouteContracts.submission).toMatchObject({
      method: 'POST',
      publicWithProofOfPossession: true,
    });
    expect(us10DeviceRouteContracts.status).toMatchObject({
      enrollmentSecretRequired: true,
      hardwareBindingRequired: true,
    });
    expect(us10DeviceRouteContracts.revoke).toMatchObject({
      method: 'POST',
      deviceProofStopsImmediately: true,
      localQueuePreserved: true,
    });
  });
});

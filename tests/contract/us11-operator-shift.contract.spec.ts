import { describe, expect, it } from 'vitest';

import { us11ShiftRouteContracts } from '../../apps/api/src/modules/operator-shifts/contracts.js';

describe('US11 operator shift contract', () => {
  it('requires independent device proof and operator session across lifecycle routes', () => {
    expect(us11ShiftRouteContracts.start).toMatchObject({
      path: '/v1/operator-shifts',
      method: 'POST',
      deviceProofRequired: true,
      operatorSessionRequired: true,
      exactContextRequired: true,
    });
    expect(us11ShiftRouteContracts.handoff).toMatchObject({
      receivingOperatorAuthenticationRequired: true,
      distinctOperatorRequired: true,
    });
    expect(us11ShiftRouteContracts.end).toMatchObject({
      unresolvedEvidencePreserved: true,
      forceCloseAuthorityRequired: true,
    });
  });
});

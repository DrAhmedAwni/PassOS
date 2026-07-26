import { describe, expect, it } from 'vitest';

import {
  invitationFlowReducer,
  initialInvitationFlow,
} from '../../apps/mobile-app/src/features/invitations/invitation-flow';

describe('US2 mobile invitation acceptance', () => {
  it('opens only a valid client-issued activation link', () => {
    const state = invitationFlowReducer(initialInvitationFlow, {
      type: 'OPEN_INVITATION',
      token: 'inv_0123456789abcdef',
    });
    expect(state).toEqual({
      status: 'activating',
      activationToken: 'inv_0123456789abcdef',
    });
  });

  it('contains no host invitation-creation workflow', () => {
    expect(JSON.stringify(initialInvitationFlow)).not.toContain('draft');
    expect(JSON.stringify(initialInvitationFlow)).not.toContain('host');
  });
});

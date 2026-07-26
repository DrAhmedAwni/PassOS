import {
  invitationFlowReducer,
  initialInvitationFlow,
} from '../invitation-flow';

describe('mobile invitation activation', () => {
  it('activates a governed guest pass without creating an account', () => {
    const activating = invitationFlowReducer(initialInvitationFlow, {
      type: 'OPEN_INVITATION',
      token: 'inv_0123456789abcdef',
    });
    const active = invitationFlowReducer(activating, {
      type: 'ACTIVATION_SUCCEEDED',
      guestSessionExpiresAt: '2026-08-01T12:00:00.000Z',
      invitationReference: 'INV-42',
    });
    expect(active).toEqual({
      status: 'guest-active',
      invitationReference: 'INV-42',
      guestSessionExpiresAt: '2026-08-01T12:00:00.000Z',
    });
  });

  it.each(['expired', 'revoked', 'already-activated'] as const)(
    'provides controlled recovery when activation is %s',
    reason => {
      const state = invitationFlowReducer(
        { status: 'activating', activationToken: 'inv_0123456789abcdef' },
        { type: 'ACTIVATION_REJECTED', reason },
      );
      expect(state.status).toBe(reason);
      expect(state.recoveryAction).toBeDefined();
    },
  );

  it('rejects malformed links before network activation', () => {
    expect(() =>
      invitationFlowReducer(initialInvitationFlow, {
        type: 'OPEN_INVITATION',
        token: 'unsafe',
      }),
    ).toThrowError('MOBILE_INVITATION_TOKEN_INVALID');
  });
});

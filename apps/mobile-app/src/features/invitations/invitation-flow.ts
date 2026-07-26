export type InvitationFlowStatus =
  | 'idle'
  | 'activating'
  | 'guest-active'
  | 'expired'
  | 'revoked'
  | 'already-activated'
  | 'error';

export type InvitationFlowState = {
  status: InvitationFlowStatus;
  activationToken?: string;
  guestSessionExpiresAt?: string;
  invitationReference?: string;
  recoveryAction?: 'contact-client' | 'open-existing-pass' | 'retry';
};

export const initialInvitationFlow: InvitationFlowState = {
  status: 'idle',
};

export type InvitationFlowEvent =
  | { type: 'OPEN_INVITATION'; token: string }
  | {
      type: 'ACTIVATION_SUCCEEDED';
      guestSessionExpiresAt: string;
      invitationReference: string;
    }
  | {
      type: 'ACTIVATION_REJECTED';
      reason: 'expired' | 'revoked' | 'already-activated';
    }
  | { type: 'ACTIVATION_FAILED' }
  | { type: 'RETRY' }
  | { type: 'RESET' };

const activationTokenPattern = /^inv_[A-Za-z0-9_-]{16,128}$/;

export function invitationFlowReducer(
  state: InvitationFlowState,
  event: InvitationFlowEvent,
): InvitationFlowState {
  switch (event.type) {
    case 'OPEN_INVITATION':
      if (!activationTokenPattern.test(event.token)) {
        throw new Error('MOBILE_INVITATION_TOKEN_INVALID');
      }
      return {
        status: 'activating',
        activationToken: event.token,
      };
    case 'ACTIVATION_SUCCEEDED':
      requireStatus(state, 'activating');
      return {
        status: 'guest-active',
        guestSessionExpiresAt: event.guestSessionExpiresAt,
        invitationReference: event.invitationReference,
      };
    case 'ACTIVATION_REJECTED':
      requireStatus(state, 'activating');
      return {
        status: event.reason,
        recoveryAction:
          event.reason === 'already-activated'
            ? 'open-existing-pass'
            : 'contact-client',
      };
    case 'ACTIVATION_FAILED':
      requireStatus(state, 'activating');
      return {
        status: 'error',
        activationToken: state.activationToken,
        recoveryAction: 'retry',
      };
    case 'RETRY':
      if (state.status !== 'error' || state.activationToken === undefined) {
        throw new Error('MOBILE_INVITATION_STATE_INVALID');
      }
      return { status: 'activating', activationToken: state.activationToken };
    case 'RESET':
      return initialInvitationFlow;
  }
}

function requireStatus(
  state: InvitationFlowState,
  status: InvitationFlowStatus,
): void {
  if (state.status !== status) {
    throw new Error('MOBILE_INVITATION_STATE_INVALID');
  }
}

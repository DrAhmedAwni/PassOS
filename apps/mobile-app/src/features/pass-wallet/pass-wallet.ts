export type MobilePassStatus =
  'pending' | 'active' | 'revoked' | 'fully-used' | 'invalid' | 'unavailable';

export type MobilePass = {
  id: string;
  reference: string;
  status: MobilePassStatus;
  validFrom: string;
  validUntil: string;
  locationLabel: string;
  credential?: string;
  acknowledgmentRequired: boolean;
  acknowledged: boolean;
  acknowledgmentVersion?: string;
};

export type PassPresentationState =
  MobilePassStatus | 'not-yet-valid' | 'expired' | 'acknowledgment';

export type PassPresentation = {
  state: PassPresentationState;
  qrVisible: boolean;
  credential?: string;
  recoveryAction?: 'check-status' | 'contact-host' | 'retry';
};

const credentialPattern = /^[A-Za-z0-9_-]{43,256}$/;

export function presentPass(pass: MobilePass, now: Date): PassPresentation {
  if (pass.status !== 'active') {
    return {
      state: pass.status,
      qrVisible: false,
      credential: undefined,
      recoveryAction:
        pass.status === 'pending'
          ? 'check-status'
          : pass.status === 'unavailable'
            ? 'retry'
            : 'contact-host',
    };
  }

  const validFrom = parseTime(pass.validFrom);
  const validUntil = parseTime(pass.validUntil);
  if (now.getTime() < validFrom) {
    return {
      state: 'not-yet-valid',
      qrVisible: false,
      recoveryAction: 'check-status',
    };
  }
  if (now.getTime() >= validUntil) {
    return {
      state: 'expired',
      qrVisible: false,
      recoveryAction: 'contact-host',
    };
  }
  if (pass.acknowledgmentRequired && !pass.acknowledged) {
    return { state: 'acknowledgment', qrVisible: false };
  }
  if (!pass.credential || !credentialPattern.test(pass.credential)) {
    throw new Error('MOBILE_PASS_CREDENTIAL_INVALID');
  }
  return {
    state: 'active',
    qrVisible: true,
    credential: pass.credential,
  };
}

function parseTime(value: string): number {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) throw new Error('MOBILE_PASS_TIME_INVALID');
  return parsed;
}

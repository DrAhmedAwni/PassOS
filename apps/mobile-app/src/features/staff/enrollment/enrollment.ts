export type EnrollmentState =
  | 'unenrolled'
  | 'pending'
  | 'rejected'
  | 'approved'
  | 'unhealthy'
  | 'update-blocked'
  | 'suspended'
  | 'lost'
  | 'revoked';

export function enrollmentPolicy(state: EnrollmentState): {
  scanningAllowed: boolean;
  queuePreserved: boolean;
  action: string;
} {
  const scanningAllowed = state === 'approved';
  const queuePreserved = state !== 'unenrolled';
  const actions: Record<EnrollmentState, string> = {
    unenrolled: 'Enroll device',
    pending: 'Check approval status',
    rejected: 'Contact administrator',
    approved: 'Authenticate operator',
    unhealthy: 'Restore device health',
    'update-blocked': 'Install required update',
    suspended: 'Contact administrator',
    lost: 'Revoke lost device',
    revoked: 'Preserve queue and contact administrator',
  };
  return { scanningAllowed, queuePreserved, action: actions[state] };
}

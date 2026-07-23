export type EnrollmentState = 'pending' | 'rejected' | 'approved' | 'update-blocked' | 'revoked';

export function enrollmentMessage(state: EnrollmentState): {
  readonly title: string;
  readonly scanningAllowed: boolean;
  readonly queuePreserved: boolean;
  readonly action: string;
} {
  const values = {
    pending: ['Approval pending', false, true, 'Check status'],
    rejected: ['Enrollment rejected', false, true, 'Contact administrator'],
    approved: ['Device approved', true, true, 'Sign in operator'],
    'update-blocked': ['Critical update required', false, true, 'Update scanner'],
    revoked: ['Device revoked', false, true, 'Preserve queue and contact administrator'],
  } as const;
  const [title, scanningAllowed, queuePreserved, action] = values[state];
  return Object.freeze({ title, scanningAllowed, queuePreserved, action });
}

import { enrollmentMessage } from '../../apps/scanner-app/src/features/enrollment/view-model';

describe('US10 scanner enrollment states', () => {
  test.each(['pending', 'rejected', 'update-blocked', 'revoked'] as const)(
    '%s blocks scanning and preserves the queue',
    (state) => {
      expect(enrollmentMessage(state)).toMatchObject({
        scanningAllowed: false,
        queuePreserved: true,
      });
    },
  );

  test('approved device can proceed only to operator sign-in', () => {
    expect(enrollmentMessage('approved')).toEqual({
      title: 'Device approved',
      scanningAllowed: true,
      queuePreserved: true,
      action: 'Sign in operator',
    });
  });
});

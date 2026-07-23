import { describe, expect, it } from 'vitest';

import {
  buildUs6Fixture,
  confirmationCommand,
  createAllowedDecision,
  us6TenantId,
} from '../support/us6-fixture.js';

describe('US6 confirmation concurrency safety', () => {
  it('deduplicates concurrent double-taps into one Movement', async () => {
    const fixture = buildUs6Fixture();
    const decision = await createAllowedDecision(fixture);
    const command = confirmationCommand(decision.decisionId, 'ENTRY');
    const results = await Promise.all([
      fixture.confirmation.confirm(command),
      fixture.confirmation.confirm(command),
      fixture.confirmation.confirm(command),
    ]);
    expect(new Set(results.map((result) => result.confirmationId))).toHaveLength(1);
    expect(fixture.confirmations.movements(us6TenantId)).toHaveLength(1);
    expect(fixture.confirmations.submissions(us6TenantId)).toHaveLength(3);
    expect(
      fixture.confirmations.submissions(us6TenantId).filter((item) => item.duplicate),
    ).toHaveLength(2);
  });

  it('rejects reordered conflicting actions without changing original evidence', async () => {
    const fixture = buildUs6Fixture();
    const decision = await createAllowedDecision(fixture);
    await fixture.confirmation.confirm(confirmationCommand(decision.decisionId, 'ENTRY'));
    await expect(
      fixture.confirmation.confirm(
        confirmationCommand(decision.decisionId, 'CANCEL', 'reordered-cancel-0001'),
      ),
    ).rejects.toMatchObject({ code: 'CONFIRMATION_ALREADY_COMPLETED' });
    expect(fixture.confirmations.movements(us6TenantId)).toHaveLength(1);
    expect(fixture.confirmations.confirmations(us6TenantId)).toHaveLength(1);
  });

  it('rejects the wrong direction and preserves a pending opportunity for recovery', async () => {
    const fixture = buildUs6Fixture();
    const decision = await createAllowedDecision(fixture);
    await expect(
      fixture.confirmation.confirm({
        ...confirmationCommand(decision.decisionId, 'EXIT', 'wrong-direction-0001'),
        direction: 'entry',
      }),
    ).rejects.toMatchObject({ code: 'CONFIRMATION_DIRECTION_MISMATCH' });
    expect(fixture.confirmations.movements(us6TenantId)).toEqual([]);
    expect(fixture.confirmations.opportunities(us6TenantId)[0]).toMatchObject({
      status: 'pending',
    });
  });
});

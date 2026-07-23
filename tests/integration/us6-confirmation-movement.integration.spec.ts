import { describe, expect, it } from 'vitest';

import { confirmationTransactionLockSql } from '../../apps/api/src/adapters/postgresql/confirmation-transaction.repository.js';
import { ConfirmationTimeoutWorker } from '../../apps/workers/src/confirmations/confirmation-timeout.worker.js';
import {
  buildUs6Fixture,
  confirmationCommand,
  createAllowedDecision,
  us6TenantId,
} from '../support/us6-fixture.js';

describe('US6 confirmation and Movement transaction', () => {
  it('confirms ENTRY once, consumes its reservation, and derives occupancy', async () => {
    expect(confirmationTransactionLockSql).toContain('FOR UPDATE');
    const fixture = buildUs6Fixture();
    const decision = await createAllowedDecision(fixture);
    const command = confirmationCommand(decision.decisionId, 'ENTRY');
    const first = await fixture.confirmation.confirm(command);
    const duplicate = await fixture.confirmation.confirm(command);

    expect(duplicate).toEqual(first);
    expect(first).toMatchObject({
      action: 'ENTRY',
      result: 'MOVEMENT_RECORDED',
      reasonCode: 'ENTRY_CONFIRMED',
      occupancyCount: 1,
    });
    expect(fixture.confirmations.movements(us6TenantId)).toHaveLength(1);
    expect(fixture.confirmations.openEntries(us6TenantId)).toHaveLength(1);
    expect(fixture.confirmations.occupancy(us6TenantId)[0]).toMatchObject({
      count: 1,
      confidence: 'confirmed',
    });
    expect(fixture.scans.reservations(us6TenantId)[0]).toMatchObject({
      status: 'confirmed',
    });
    expect(Object.isFrozen(fixture.confirmations.movements(us6TenantId)[0])).toBe(true);
    expect(fixture.confirmations.auditEvents(us6TenantId)[0]).toMatchObject({
      action: 'confirmation.recorded',
      reason: 'ENTRY_CONFIRMED',
    });
    expect(fixture.confirmations.outboxEvents(us6TenantId)[0]?.payload).toMatchObject({
      action: 'ENTRY',
      result: 'MOVEMENT_RECORDED',
    });
  });

  it.each(['DID_NOT_ENTER', 'CANCEL'] as const)(
    '%s completes and releases without creating Movement',
    async (action) => {
      const fixture = buildUs6Fixture();
      const decision = await createAllowedDecision(fixture);
      const result = await fixture.confirmation.confirm(
        confirmationCommand(decision.decisionId, action),
      );
      expect(result).toMatchObject({
        action,
        result: 'RELEASED',
        occupancyCount: 0,
      });
      expect(result).not.toHaveProperty('movementId');
      expect(fixture.confirmations.movements(us6TenantId)).toEqual([]);
      expect(fixture.scans.reservations(us6TenantId)[0]).toMatchObject({
        status: 'released',
      });
    },
  );

  it('blocks intervening Pass revocation and releases the reservation', async () => {
    const fixture = buildUs6Fixture();
    const decision = await createAllowedDecision(fixture);
    fixture.passes.save({ ...fixture.issued.pass, status: 'revoked', version: 2 });
    const result = await fixture.confirmation.confirm(
      confirmationCommand(decision.decisionId, 'ENTRY', 'revoked-confirmation-0001'),
    );

    expect(result).toMatchObject({ result: 'BLOCKED', reasonCode: 'PASS_REVOKED' });
    expect(fixture.confirmations.movements(us6TenantId)).toEqual([]);
    expect(fixture.scans.reservations(us6TenantId)[0]).toMatchObject({
      status: 'released',
    });
  });

  it('records an immutable EXIT separately and never drives occupancy below zero', async () => {
    const fixture = buildUs6Fixture('exit');
    const decision = await createAllowedDecision(fixture, 'exit');
    const result = await fixture.confirmation.confirm(
      confirmationCommand(decision.decisionId, 'EXIT'),
    );
    expect(result).toMatchObject({
      action: 'EXIT',
      result: 'MOVEMENT_RECORDED',
      occupancyCount: 0,
    });
    expect(fixture.confirmations.movements(us6TenantId)[0]).toMatchObject({
      direction: 'EXIT',
    });
  });

  it('expires stale opportunities and releases reservations through the worker', async () => {
    const fixture = buildUs6Fixture();
    const decision = await createAllowedDecision(fixture);
    const result = new ConfirmationTimeoutWorker(fixture.confirmations, fixture.scans).process(
      new Date('2026-08-01T09:06:00.000Z'),
    );
    expect(result).toEqual({ expired: 1, releasedReservations: 1 });
    expect(fixture.confirmations.opportunities(us6TenantId)[0]).toMatchObject({
      status: 'expired',
    });
    expect(fixture.scans.reservations(us6TenantId)[0]).toMatchObject({
      status: 'expired',
    });
    await expect(
      fixture.confirmation.confirm(
        confirmationCommand(decision.decisionId, 'ENTRY', 'stale-confirmation-0001'),
      ),
    ).rejects.toMatchObject({ code: 'CONFIRMATION_OPPORTUNITY_EXPIRED' });
  });
});

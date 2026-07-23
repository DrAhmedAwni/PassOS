import type {
  InMemoryConfirmationMovementRepository,
  InMemoryScanDecisionRepository,
} from '@passos/application';

export class ConfirmationTimeoutWorker {
  constructor(
    private readonly confirmations: InMemoryConfirmationMovementRepository,
    private readonly scans: InMemoryScanDecisionRepository,
  ) {}

  process(now = new Date()): {
    readonly expired: number;
    readonly releasedReservations: number;
  } {
    const expired = this.confirmations.expireDue(now);
    for (const opportunity of expired) {
      this.scans.updateReservation(
        opportunity.tenantId,
        opportunity.reservationId,
        'expired',
        now.toISOString(),
      );
    }
    return Object.freeze({
      expired: expired.length,
      releasedReservations: expired.length,
    });
  }
}

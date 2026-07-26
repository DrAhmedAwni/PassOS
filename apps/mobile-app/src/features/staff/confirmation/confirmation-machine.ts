export type ConfirmationAction = 'ENTRY' | 'EXIT' | 'DID_NOT_ENTER' | 'CANCEL';

export type ConfirmationSnapshot = {
  state:
    | 'preview'
    | 'submitting'
    | 'success'
    | 'expired'
    | 'retryable-error'
    | 'reauthentication'
    | 'direction-conflict'
    | 'ready';
  direction: 'entry' | 'exit';
  expiresAt: number;
  sensitiveDataVisible: boolean;
  attemptId: string;
  pendingAction?: ConfirmationAction;
  movementId?: string;
};

export class MobileConfirmationMachine {
  #snapshot: ConfirmationSnapshot;

  constructor(input: {
    expiresAt: number;
    direction: 'entry' | 'exit';
    attemptId: string;
  }) {
    if (!/^[A-Za-z0-9:_-]{8,128}$/.test(input.attemptId)) {
      throw new Error('MOBILE_CONFIRMATION_ATTEMPT_INVALID');
    }
    this.#snapshot = {
      state: 'preview',
      direction: input.direction,
      expiresAt: input.expiresAt,
      sensitiveDataVisible: true,
      attemptId: input.attemptId,
    };
  }

  snapshot(): ConfirmationSnapshot {
    return Object.freeze({ ...this.#snapshot });
  }

  consequence(action: ConfirmationAction): string {
    if (action === 'ENTRY')
      return 'Records an entry and consumes an allowed use.';
    if (action === 'EXIT') return 'Records an exit for the current visit.';
    if (action === 'DID_NOT_ENTER')
      return 'Records that access was not completed.';
    return 'Cancels without recording a movement.';
  }

  confirm(action: ConfirmationAction, now = Date.now()): ConfirmationSnapshot {
    if (now >= this.#snapshot.expiresAt) return this.expire();
    const expected = this.#snapshot.direction === 'entry' ? 'ENTRY' : 'EXIT';
    if ((action === 'ENTRY' || action === 'EXIT') && action !== expected) {
      return this.transition({
        ...this.#snapshot,
        state: 'direction-conflict',
        sensitiveDataVisible: false,
      });
    }
    return this.transition({
      ...this.#snapshot,
      state: 'submitting',
      pendingAction: action,
    });
  }

  succeeded(movementId: string): ConfirmationSnapshot {
    return this.transition({
      ...this.#snapshot,
      state: 'success',
      movementId,
      sensitiveDataVisible: false,
    });
  }

  failed(
    code: 'SESSION_EXPIRED' | 'NETWORK_UNAVAILABLE',
  ): ConfirmationSnapshot {
    return this.transition({
      ...this.#snapshot,
      state:
        code === 'SESSION_EXPIRED' ? 'reauthentication' : 'retryable-error',
      sensitiveDataVisible: false,
    });
  }

  retry(): ConfirmationSnapshot {
    if (this.#snapshot.state !== 'retryable-error') {
      throw new Error('MOBILE_CONFIRMATION_RETRY_INVALID');
    }
    return this.transition({ ...this.#snapshot, state: 'submitting' });
  }

  reauthenticated(now = Date.now()): ConfirmationSnapshot {
    if (now >= this.#snapshot.expiresAt) return this.expire();
    return this.transition({
      ...this.#snapshot,
      state: 'preview',
      sensitiveDataVisible: true,
    });
  }

  ready(): ConfirmationSnapshot {
    return this.transition({
      ...this.#snapshot,
      state: 'ready',
      sensitiveDataVisible: false,
      pendingAction: undefined,
      movementId: undefined,
    });
  }

  private expire(): ConfirmationSnapshot {
    return this.transition({
      ...this.#snapshot,
      state: 'expired',
      sensitiveDataVisible: false,
      pendingAction: undefined,
    });
  }

  private transition(next: ConfirmationSnapshot): ConfirmationSnapshot {
    this.#snapshot = Object.freeze({ ...next });
    return this.snapshot();
  }
}

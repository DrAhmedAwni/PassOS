export type ConfirmationAction = 'ENTRY' | 'EXIT' | 'DID_NOT_ENTER' | 'CANCEL';

export type ConfirmationState =
  | 'preview'
  | 'submitting'
  | 'success'
  | 'expired'
  | 'retryable-error'
  | 'reauthentication'
  | 'direction-conflict'
  | 'ready';

export interface ConfirmationSnapshot {
  readonly state: ConfirmationState;
  readonly direction: 'entry' | 'exit';
  readonly expiresAt: number;
  readonly sensitiveDataVisible: boolean;
  readonly pendingAction?: ConfirmationAction;
  readonly movementId?: string;
}

export class ConfirmationMachine {
  #snapshot: ConfirmationSnapshot;

  constructor(input: { readonly expiresAt: number; readonly direction: 'entry' | 'exit' }) {
    this.#snapshot = Object.freeze({
      state: 'preview',
      direction: input.direction,
      expiresAt: input.expiresAt,
      sensitiveDataVisible: true,
    });
  }

  snapshot(): ConfirmationSnapshot {
    return Object.freeze({ ...this.#snapshot });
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

  tick(now = Date.now()): ConfirmationSnapshot {
    return now >= this.#snapshot.expiresAt &&
      this.#snapshot.state !== 'success' &&
      this.#snapshot.state !== 'ready'
      ? this.expire()
      : this.snapshot();
  }

  succeeded(movementId?: string): ConfirmationSnapshot {
    return this.transition({
      ...this.#snapshot,
      state: 'success',
      ...(movementId === undefined ? {} : { movementId }),
      sensitiveDataVisible: false,
    });
  }

  failed(code: 'SESSION_EXPIRED' | 'NETWORK_UNAVAILABLE'): ConfirmationSnapshot {
    return this.transition({
      ...this.#snapshot,
      state: code === 'SESSION_EXPIRED' ? 'reauthentication' : 'retryable-error',
      sensitiveDataVisible: false,
    });
  }

  reauthenticated(): ConfirmationSnapshot {
    return this.transition({
      ...this.#snapshot,
      state: 'preview',
      sensitiveDataVisible: true,
    });
  }

  retry(): ConfirmationSnapshot {
    return this.transition({ ...this.#snapshot, state: 'submitting' });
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

  restart(input: {
    readonly expiresAt: number;
    readonly direction: 'entry' | 'exit';
  }): ConfirmationSnapshot {
    return this.transition({
      state: 'preview',
      direction: input.direction,
      expiresAt: input.expiresAt,
      sensitiveDataVisible: true,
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

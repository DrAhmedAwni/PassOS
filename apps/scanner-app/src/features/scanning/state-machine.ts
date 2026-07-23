export type ScannerCaptureState =
  | 'ready'
  | 'camera-permission-denied'
  | 'unreadable'
  | 'debounced'
  | 'evaluating'
  | 'slow'
  | 'retryable-error'
  | 'blocked'
  | 'decision';

export interface ScannerSnapshot {
  readonly state: ScannerCaptureState;
  readonly retryCount: number;
  readonly presentation?: string;
  readonly evaluationStartedAt?: number;
}

export interface ScannerTransport {
  validate(input: {
    readonly presentation: string;
    readonly clientAttemptId: string;
  }): Promise<unknown>;
}

export class ScannerCaptureMachine {
  readonly #debounceMs: number;
  readonly #slowAfterMs: number;
  readonly #maximumRetries: number;
  #snapshot: ScannerSnapshot = { state: 'ready', retryCount: 0 };
  #lastCapture = { presentation: '', at: Number.NEGATIVE_INFINITY };

  constructor(input: {
    readonly debounceMs: number;
    readonly slowAfterMs: number;
    readonly maximumRetries?: number;
  }) {
    this.#debounceMs = input.debounceMs;
    this.#slowAfterMs = input.slowAfterMs;
    this.#maximumRetries = input.maximumRetries ?? 2;
  }

  snapshot(): ScannerSnapshot {
    return Object.freeze({ ...this.#snapshot });
  }

  cameraDenied(): ScannerSnapshot {
    return this.transition({ state: 'camera-permission-denied', retryCount: 0 });
  }

  cameraGranted(): ScannerSnapshot {
    return this.transition({ state: 'ready', retryCount: 0 });
  }

  capture(presentation: string, at = Date.now()): ScannerSnapshot {
    if (!isOpaquePresentation(presentation)) {
      return this.transition({ state: 'unreadable', retryCount: 0 });
    }
    if (
      presentation === this.#lastCapture.presentation &&
      at - this.#lastCapture.at < this.#debounceMs
    ) {
      return this.transition({ ...this.#snapshot, state: 'debounced' });
    }
    this.#lastCapture = { presentation, at };
    return this.transition({
      state: 'evaluating',
      retryCount: 0,
      presentation,
      evaluationStartedAt: at,
    });
  }

  tick(at = Date.now()): ScannerSnapshot {
    if (
      (this.#snapshot.state === 'evaluating' || this.#snapshot.state === 'debounced') &&
      this.#snapshot.evaluationStartedAt !== undefined &&
      at - this.#snapshot.evaluationStartedAt >= this.#slowAfterMs
    ) {
      return this.transition({ ...this.#snapshot, state: 'slow' });
    }
    return this.snapshot();
  }

  decisionReceived(): ScannerSnapshot {
    return this.transition({ ...this.#snapshot, state: 'decision' });
  }

  networkFailed(): ScannerSnapshot {
    const retryCount = this.#snapshot.retryCount + 1;
    return this.transition({
      ...this.#snapshot,
      state: retryCount <= this.#maximumRetries ? 'retryable-error' : 'blocked',
      retryCount,
    });
  }

  retry(at = Date.now()): ScannerSnapshot {
    if (
      this.#snapshot.state !== 'retryable-error' ||
      this.#snapshot.retryCount >= this.#maximumRetries
    ) {
      return this.transition({ ...this.#snapshot, state: 'blocked' });
    }
    return this.transition({
      ...this.#snapshot,
      state: 'evaluating',
      evaluationStartedAt: at,
    });
  }

  reset(): ScannerSnapshot {
    return this.transition({ state: 'ready', retryCount: 0 });
  }

  fieldProfile(): readonly string[] {
    return Object.freeze([
      'sunlight',
      'low-light',
      'glare',
      'damaged-qr',
      'high-throughput',
      'sound',
      'haptics',
      'large-text',
      'screen-reader',
      'rtl',
    ]);
  }

  private transition(next: ScannerSnapshot): ScannerSnapshot {
    this.#snapshot = Object.freeze({ ...next });
    return this.snapshot();
  }
}

export function isOpaquePresentation(value: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(value);
}

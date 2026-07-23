import type { Clock } from '@passos/domain';

export class ControlledClock implements Clock {
  #current: Date;

  constructor(initial: string | Date) {
    this.#current = new Date(initial);
  }

  now(): Date {
    return new Date(this.#current);
  }

  advance(milliseconds: number): void {
    if (!Number.isFinite(milliseconds)) throw new Error('INVALID_CLOCK_ADVANCE');
    this.#current = new Date(this.#current.getTime() + milliseconds);
  }
}

export class DeterministicRandom {
  #state: number;

  constructor(seed = 1) {
    this.#state = seed >>> 0;
  }

  next(): number {
    this.#state = (1_664_525 * this.#state + 1_013_904_223) >>> 0;
    return this.#state / 0x1_0000_0000;
  }
}

export class ProviderFake<TRequest, TResponse> {
  readonly requests: TRequest[] = [];

  constructor(private response: TResponse) {}

  setResponse(response: TResponse): void {
    this.response = response;
  }

  invoke(request: TRequest): Promise<TResponse> {
    this.requests.push(request);
    return Promise.resolve(this.response);
  }
}

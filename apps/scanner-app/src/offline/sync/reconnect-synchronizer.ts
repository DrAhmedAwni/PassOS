import type { EncryptedOfflineStore } from '../storage/encrypted-offline-store.js';

interface SyncResponse {
  readonly acknowledgedLocalIds: readonly string[];
  readonly conflicts: readonly { readonly localId: string; readonly reasonCode: string }[];
}

export class ReconnectSynchronizer {
  #attempt = 0;

  constructor(
    private readonly store: EncryptedOfflineStore,
    private readonly send: () => Promise<SyncResponse>,
  ) {}

  async run(): Promise<void> {
    if (this.store.queue().length === 0) return;
    try {
      const response = await this.send();
      this.store.acknowledge(response.acknowledgedLocalIds);
      this.store.quarantine(response.conflicts);
      this.#attempt = 0;
    } catch (error) {
      this.#attempt += 1;
      throw error;
    }
  }

  nextRetryDelayMs(): number {
    return Math.min(60_000, 1_000 * 2 ** this.#attempt);
  }
}

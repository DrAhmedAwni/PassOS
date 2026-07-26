import {
  acknowledgeOfflineEvents,
  pendingOfflineEvents,
  quarantineOfflineEvents,
  type OfflineQueueEvent,
} from './sqlcipher-queue';
import type * as SQLite from 'expo-sqlite';

export class MobileOfflineSynchronizer {
  #attempt = 0;

  constructor(
    private readonly database: SQLite.SQLiteDatabase,
    private readonly send: (events: readonly OfflineQueueEvent[]) => Promise<{
      acknowledgedLocalIds: readonly string[];
      conflictedLocalIds?: readonly string[];
    }>,
  ) {}

  async run(): Promise<void> {
    const events = await pendingOfflineEvents(this.database);
    if (events.length === 0) return;
    try {
      const response = await this.send(events);
      await acknowledgeOfflineEvents(
        this.database,
        response.acknowledgedLocalIds,
      );
      await quarantineOfflineEvents(
        this.database,
        response.conflictedLocalIds ?? [],
      );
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

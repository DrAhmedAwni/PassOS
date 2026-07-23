import type {
  OfflineBundleMetadata,
  OfflineLocalEvent,
  OfflineLocalEventType,
} from '../domain/models.js';

interface StoredState {
  bundle?: OfflineBundleMetadata;
  events: OfflineLocalEvent[];
  acknowledgementWatermark: number;
}

export interface SecureStorageBackend {
  load(scope: string): StoredState | undefined;
  save(scope: string, state: StoredState): void;
  encrypt(plaintext: string, key: Uint8Array, authenticatedScope: string): string;
  decrypt(ciphertext: string, key: Uint8Array, authenticatedScope: string): string;
}

/**
 * Deterministic test backend. Production uses the Android bridge, which applies
 * AES-256-GCM with a non-exportable Keystore key.
 */
export class InMemorySecureStorageBackend implements SecureStorageBackend {
  readonly #states = new Map<string, StoredState>();

  load(scope: string): StoredState | undefined {
    const state = this.#states.get(scope);
    return state === undefined ? undefined : cloneState(state);
  }

  save(scope: string, state: StoredState): void {
    this.#states.set(scope, cloneState(state));
  }

  encrypt(plaintext: string, key: Uint8Array, authenticatedScope: string): string {
    const input = new TextEncoder().encode(`${authenticatedScope}\u0000${plaintext}`);
    return encodeBase64(input.map((value, index) => value ^ (key[index % key.length] ?? 0)));
  }

  decrypt(ciphertext: string, key: Uint8Array, authenticatedScope: string): string {
    const decoded = decodeBase64(ciphertext).map(
      (value, index) => value ^ (key[index % key.length] ?? 0),
    );
    const plaintext = new TextDecoder().decode(decoded);
    const prefix = `${authenticatedScope}\u0000`;
    if (!plaintext.startsWith(prefix)) throw new Error('OFFLINE_STORAGE_SCOPE_MISMATCH');
    return plaintext.slice(prefix.length);
  }

  serialized(): string {
    return JSON.stringify([...this.#states.entries()]);
  }
}

export class EncryptedOfflineStore {
  readonly #scope: string;
  #state: StoredState;

  constructor(
    private readonly backend: SecureStorageBackend,
    private readonly key: Uint8Array,
    private readonly deviceId: string,
    private readonly tenantId: string,
  ) {
    if (key.length !== 32) throw new Error('OFFLINE_STORAGE_KEY_INVALID');
    this.#scope = `${encodeURIComponent(tenantId)}:${encodeURIComponent(deviceId)}`;
    this.#state = backend.load(this.#scope) ?? {
      events: [],
      acknowledgementWatermark: 0,
    };
  }

  installBundle(bundle: OfflineBundleMetadata): void {
    this.#state = { ...this.#state, bundle: Object.freeze({ ...bundle }) };
    this.persist();
  }

  append(input: {
    readonly type: OfflineLocalEventType;
    readonly payload: Readonly<Record<string, unknown>>;
    readonly occurredAt: number;
    readonly monotonicMilliseconds?: number;
  }): OfflineLocalEvent {
    const sequence = (this.#state.events.at(-1)?.localSequence ?? 0) + 1;
    const localId = `${this.deviceId}:${sequence}`;
    const authenticatedScope = `${this.#scope}:${sequence}:${input.type}`;
    const plaintext = JSON.stringify(input.payload);
    const event: OfflineLocalEvent = Object.freeze({
      localId,
      idempotencyKey: `offline:${this.tenantId}:${localId}`,
      tenantId: this.tenantId,
      deviceId: this.deviceId,
      type: input.type,
      localSequence: sequence,
      occurredAt: input.occurredAt,
      monotonicMilliseconds: input.monotonicMilliseconds ?? input.occurredAt,
      checksum: safeChecksum(authenticatedScope, plaintext),
      status: 'pending',
      encryptedPayload: this.backend.encrypt(plaintext, this.key, authenticatedScope),
    });
    this.#state.events.push(event);
    this.persist();
    return event;
  }

  queue(): readonly OfflineLocalEvent[] {
    return this.#state.events.filter(
      (event) => event.status === 'pending' || event.status === 'sending',
    );
  }

  acknowledge(localIds: readonly string[]): void {
    const acknowledged = new Set(localIds);
    this.#state.events = this.#state.events.map((event) =>
      acknowledged.has(event.localId)
        ? Object.freeze({ ...event, status: 'acknowledged' as const })
        : event,
    );
    const ordered = [...this.#state.events].sort(
      (left, right) => left.localSequence - right.localSequence,
    );
    let watermark = this.#state.acknowledgementWatermark;
    for (const event of ordered) {
      if (event.localSequence !== watermark + 1 || event.status !== 'acknowledged') break;
      watermark = event.localSequence;
    }
    this.#state.acknowledgementWatermark = watermark;
    this.persist();
  }

  quarantine(conflicts: readonly { localId: string; reasonCode: string }[]): void {
    const indexed = new Map(conflicts.map((item) => [item.localId, item.reasonCode]));
    this.#state.events = this.#state.events.map((event) => {
      const reasonCode = indexed.get(event.localId);
      return reasonCode === undefined
        ? event
        : Object.freeze({
            ...event,
            status: 'quarantined' as const,
            conflictReasonCode: reasonCode,
          });
    });
    this.persist();
  }

  queueHealth(): {
    readonly pending: number;
    readonly acknowledged: number;
    readonly quarantined: number;
  } {
    return {
      pending: this.#state.events.filter(
        (event) => event.status === 'pending' || event.status === 'sending',
      ).length,
      acknowledged: this.#state.events.filter((event) => event.status === 'acknowledged').length,
      quarantined: this.#state.events.filter((event) => event.status === 'quarantined').length,
    };
  }

  acknowledgementWatermark(): number {
    return this.#state.acknowledgementWatermark;
  }

  decryptedPayload(event: OfflineLocalEvent): Readonly<Record<string, unknown>> {
    const scope = `${this.#scope}:${event.localSequence}:${event.type}`;
    return JSON.parse(this.backend.decrypt(event.encryptedPayload, this.key, scope)) as Readonly<
      Record<string, unknown>
    >;
  }

  private persist(): void {
    this.backend.save(this.#scope, this.#state);
  }
}

function safeChecksum(scope: string, value: string): string {
  let hash = 2_166_136_261;
  for (const character of `${scope}\u0000${value}`) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16_777_619);
  }
  return Math.abs(hash >>> 0)
    .toString(16)
    .padStart(8, '0');
}

function cloneState(state: StoredState): StoredState {
  return {
    ...(state.bundle === undefined ? {} : { bundle: { ...state.bundle } }),
    events: state.events.map((event) => ({ ...event })),
    acknowledgementWatermark: state.acknowledgementWatermark,
  };
}

function encodeBase64(value: Uint8Array): string {
  return Array.from(value, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function decodeBase64(value: string): Uint8Array {
  if (value.length % 2 !== 0 || !/^[0-9a-f]*$/i.test(value)) {
    throw new Error('OFFLINE_STORAGE_CIPHERTEXT_INVALID');
  }
  return Uint8Array.from(value.match(/.{2}/g)?.map((pair) => Number.parseInt(pair, 16)) ?? []);
}

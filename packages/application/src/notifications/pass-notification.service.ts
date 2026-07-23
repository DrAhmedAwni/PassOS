import { randomUUID } from 'node:crypto';

import type { OutboxEvent } from '../outbox/outbox.js';

export type NotificationIntentStatus =
  'pending' | 'processing' | 'delivered' | 'failed' | 'dead-letter';

export interface NotificationIntent {
  readonly id: string;
  readonly tenantId: string;
  readonly templateId: 'pass-delivery';
  readonly templateVersion: 'pass-delivery-v1';
  readonly locale: 'ar' | 'en';
  readonly recipientReference: string;
  readonly recipientClassification: 'confidential';
  readonly channel: 'email' | 'sms';
  readonly passId: string;
  readonly deliverySecretReference: string;
  readonly status: NotificationIntentStatus;
  readonly attempts: number;
  readonly maxAttempts: number;
  readonly idempotencyKey: string;
  readonly correlationId: string;
  readonly nextAttemptAt: string;
  readonly createdAt: string;
  readonly lastSafeError?: string;
}

export interface NotificationAttempt {
  readonly id: string;
  readonly tenantId: string;
  readonly intentId: string;
  readonly attemptNumber: number;
  readonly status: 'delivered' | 'failed';
  readonly safeProviderReference?: string;
  readonly safeErrorCode?: string;
  readonly attemptedAt: string;
}

export interface PassDeliverySecret {
  readonly publicLinkToken: string;
  readonly credentialPresentation: string;
}

export interface DeliverySecretVault {
  store(secret: PassDeliverySecret): string;
  read(reference: string): PassDeliverySecret;
  destroy(reference: string): void;
}

export class InMemoryDeliverySecretVault implements DeliverySecretVault {
  readonly #secrets = new Map<string, PassDeliverySecret>();

  store(secret: PassDeliverySecret): string {
    const reference = randomUUID();
    this.#secrets.set(reference, Object.freeze({ ...secret }));
    return reference;
  }

  read(reference: string): PassDeliverySecret {
    const secret = this.#secrets.get(reference);
    if (secret === undefined) throw new Error('DELIVERY_SECRET_NOT_AVAILABLE');
    return secret;
  }

  destroy(reference: string): void {
    this.#secrets.delete(reference);
  }
}

export class InMemoryNotificationRepository {
  readonly #intents = new Map<string, NotificationIntent>();
  readonly #attempts: NotificationAttempt[] = [];
  readonly #outbox = new Map<string, OutboxEvent>();

  save(intent: NotificationIntent): NotificationIntent {
    const frozen = Object.freeze({ ...intent });
    this.#intents.set(frozen.id, frozen);
    return frozen;
  }

  get(tenantId: string, intentId: string): NotificationIntent {
    const intent = this.#intents.get(intentId);
    if (intent?.tenantId !== tenantId) throw new Error('NOTIFICATION_NOT_AVAILABLE');
    return intent;
  }

  findByIdempotency(tenantId: string, idempotencyKey: string): NotificationIntent | undefined {
    return [...this.#intents.values()].find(
      (intent) => intent.tenantId === tenantId && intent.idempotencyKey === idempotencyKey,
    );
  }

  listReady(now = new Date()): readonly NotificationIntent[] {
    return [...this.#intents.values()].filter(
      (intent) =>
        (intent.status === 'pending' || intent.status === 'failed') &&
        Date.parse(intent.nextAttemptAt) <= now.getTime(),
    );
  }

  appendAttempt(attempt: NotificationAttempt): NotificationAttempt {
    const frozen = Object.freeze({ ...attempt });
    this.#attempts.push(frozen);
    return frozen;
  }

  attempts(tenantId: string, intentId: string): readonly NotificationAttempt[] {
    return this.#attempts.filter(
      (attempt) => attempt.tenantId === tenantId && attempt.intentId === intentId,
    );
  }

  appendOutbox(event: OutboxEvent): OutboxEvent {
    const existing = this.#outbox.get(event.idempotencyKey);
    if (existing !== undefined) return existing;
    const frozen = Object.freeze({ ...event, payload: Object.freeze({ ...event.payload }) });
    this.#outbox.set(event.idempotencyKey, frozen);
    return frozen;
  }

  outboxEvents(tenantId: string): readonly OutboxEvent[] {
    return [...this.#outbox.values()].filter((event) => event.tenantId === tenantId);
  }
}

export class PassNotificationService {
  constructor(
    private readonly repository: InMemoryNotificationRepository,
    private readonly secrets: DeliverySecretVault,
  ) {}

  createIntent(input: {
    readonly tenantId: string;
    readonly passId: string;
    readonly recipientReference: string;
    readonly locale: 'ar' | 'en';
    readonly channel: 'email' | 'sms';
    readonly publicLinkToken: string;
    readonly credentialPresentation: string;
    readonly idempotencyKey: string;
    readonly correlationId: string;
    readonly now?: Date;
  }): NotificationIntent {
    const existing = this.repository.findByIdempotency(input.tenantId, input.idempotencyKey);
    if (existing !== undefined) return existing;
    const now = input.now ?? new Date();
    const deliverySecretReference = this.secrets.store({
      publicLinkToken: input.publicLinkToken,
      credentialPresentation: input.credentialPresentation,
    });
    const intent = this.repository.save({
      id: randomUUID(),
      tenantId: input.tenantId,
      templateId: 'pass-delivery',
      templateVersion: 'pass-delivery-v1',
      locale: input.locale,
      recipientReference: input.recipientReference,
      recipientClassification: 'confidential',
      channel: input.channel,
      passId: input.passId,
      deliverySecretReference,
      status: 'pending',
      attempts: 0,
      maxAttempts: 3,
      idempotencyKey: input.idempotencyKey,
      correlationId: input.correlationId,
      nextAttemptAt: now.toISOString(),
      createdAt: now.toISOString(),
    });
    this.repository.appendOutbox({
      id: randomUUID(),
      eventName: 'pass.delivery.requested',
      eventVersion: 1,
      tenantId: input.tenantId,
      correlationId: input.correlationId,
      idempotencyKey: input.idempotencyKey,
      occurredAt: now.toISOString(),
      payload: Object.freeze({
        notificationIntentId: intent.id,
        passId: input.passId,
        locale: input.locale,
        channel: input.channel,
      }),
    });
    return intent;
  }
}

import { randomUUID } from 'node:crypto';

import {
  type DeliverySecretVault,
  type InMemoryNotificationRepository,
  type NotificationIntent,
} from '@passos/application';
import { passDeliveryTemplate } from '@passos/localization';

export interface NotificationProvider {
  send(input: {
    readonly recipientReference: string;
    readonly channel: 'email' | 'sms';
    readonly subject: string;
    readonly text: string;
    readonly action: string;
    readonly secureUrl: string;
    readonly idempotencyKey: string;
  }): Promise<{ readonly providerReference: string }>;
}

export class PassDeliveryWorker {
  constructor(
    private readonly repository: InMemoryNotificationRepository,
    private readonly secrets: DeliverySecretVault,
    private readonly provider: NotificationProvider,
    private readonly publicBaseUrl: string,
  ) {}

  async process(intent: NotificationIntent, now = new Date()): Promise<NotificationIntent> {
    if (intent.status === 'delivered' || intent.status === 'dead-letter') return intent;
    const secret = this.secrets.read(intent.deliverySecretReference);
    const template = passDeliveryTemplate(intent.locale);
    try {
      const result = await this.provider.send({
        recipientReference: intent.recipientReference,
        channel: intent.channel,
        subject: template.subject,
        text: template.text,
        action: template.action,
        secureUrl: `${this.publicBaseUrl}/public/pass-links/${secret.publicLinkToken}#credential=${secret.credentialPresentation}`,
        idempotencyKey: intent.idempotencyKey,
      });
      this.repository.appendAttempt({
        id: randomUUID(),
        tenantId: intent.tenantId,
        intentId: intent.id,
        attemptNumber: intent.attempts + 1,
        status: 'delivered',
        safeProviderReference: result.providerReference,
        attemptedAt: now.toISOString(),
      });
      this.secrets.destroy(intent.deliverySecretReference);
      return this.repository.save({
        ...intent,
        status: 'delivered',
        attempts: intent.attempts + 1,
      });
    } catch {
      const attempts = intent.attempts + 1;
      this.repository.appendAttempt({
        id: randomUUID(),
        tenantId: intent.tenantId,
        intentId: intent.id,
        attemptNumber: attempts,
        status: 'failed',
        safeErrorCode: 'PROVIDER_UNAVAILABLE',
        attemptedAt: now.toISOString(),
      });
      return this.repository.save({
        ...intent,
        status: attempts >= intent.maxAttempts ? 'dead-letter' : 'failed',
        attempts,
        lastSafeError: 'PROVIDER_UNAVAILABLE',
        nextAttemptAt: new Date(now.getTime() + 2 ** attempts * 30_000).toISOString(),
      });
    }
  }
}

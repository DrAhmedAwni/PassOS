import { createDecipheriv, createHash, randomUUID } from 'node:crypto';
import { createConnection, type Socket } from 'node:net';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { passDeliveryTemplate } from '@passos/localization';

export interface DurableNotificationProvider {
  send(input: {
    recipientReference: string;
    channel: 'email' | 'sms';
    subject: string;
    text: string;
    action: string;
    secureUrl: string;
    idempotencyKey: string;
  }): Promise<{ providerReference: string }>;
}

interface IntentRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  locale: 'ar' | 'en';
  recipient_reference: string;
  channel: 'email' | 'sms';
  delivery_secret_reference: string;
  attempts: number;
  max_attempts: number;
  idempotency_key: string;
}

interface SecretRow extends QueryResultRow {
  ciphertext: string;
  initialization_vector: string;
  authentication_tag: string;
  key_profile_id: string;
  expires_at: Date;
}

export class PostgresPassDeliveryWorker {
  readonly #key = deliverySecretKey();
  readonly #keyProfileId = process.env.PASSOS_DELIVERY_SECRET_KEY_PROFILE_ID ?? 'delivery-local-v1';

  constructor(
    private readonly pool: Pool,
    private readonly provider: DurableNotificationProvider,
    private readonly publicBaseUrl: string,
  ) {
    validatePublicBaseUrl(publicBaseUrl);
  }

  async processNext(now = new Date()): Promise<boolean> {
    const intent = await this.claim(now);
    if (intent === undefined) return false;
    try {
      const secret = await this.readSecret(intent);
      const template = passDeliveryTemplate(intent.locale);
      const sent = await this.provider.send({
        recipientReference: intent.recipient_reference,
        channel: intent.channel,
        subject: template.subject,
        text: template.text,
        action: template.action,
        secureUrl: activationUrl(
          this.publicBaseUrl,
          secret.publicLinkToken,
          secret.credentialPresentation,
        ),
        idempotencyKey: intent.idempotency_key,
      });
      await this.complete(intent, sent.providerReference, now);
    } catch {
      await this.fail(intent, now);
    }
    return true;
  }

  private async claim(now: Date): Promise<IntentRow | undefined> {
    return this.transaction(async (client) => {
      const result = await client.query<IntentRow>(
        `SELECT id,tenant_id,locale,recipient_reference,channel,
                delivery_secret_reference,attempts,max_attempts,idempotency_key
         FROM notification_intents
         WHERE (
           status IN ('pending','failed')
           OR (status='processing' AND next_attempt_at<=$1)
         )
           AND next_attempt_at<=$1
           AND attempts<max_attempts
         ORDER BY next_attempt_at,created_at,id
         FOR UPDATE SKIP LOCKED
         LIMIT 1`,
        [now],
      );
      const row = result.rows[0];
      if (row === undefined) return undefined;
      await client.query(
        `UPDATE notification_intents
         SET status='processing',next_attempt_at=$3
         WHERE tenant_id=$1 AND id=$2`,
        [row.tenant_id, row.id, new Date(now.getTime() + 5 * 60_000)],
      );
      return row;
    });
  }

  private async readSecret(intent: IntentRow) {
    const result = await this.pool.query<SecretRow>(
      `SELECT ciphertext,initialization_vector,authentication_tag,
              key_profile_id,expires_at
       FROM delivery_secrets
       WHERE tenant_id=$1 AND id=$2 AND consumed_at IS NULL`,
      [intent.tenant_id, intent.delivery_secret_reference],
    );
    const row = result.rows[0];
    if (
      row === undefined ||
      row.expires_at.getTime() <= Date.now() ||
      row.key_profile_id !== this.#keyProfileId
    ) {
      throw new Error('DELIVERY_SECRET_NOT_AVAILABLE');
    }
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.#key,
      Buffer.from(row.initialization_vector, 'base64url'),
    );
    decipher.setAuthTag(Buffer.from(row.authentication_tag, 'base64url'));
    const value = JSON.parse(
      Buffer.concat([
        decipher.update(Buffer.from(row.ciphertext, 'base64url')),
        decipher.final(),
      ]).toString('utf8'),
    ) as Record<string, unknown>;
    if (
      typeof value.publicLinkToken !== 'string' ||
      typeof value.credentialPresentation !== 'string' ||
      !/^[A-Za-z0-9_-]{43}$/u.test(value.publicLinkToken) ||
      !/^[A-Za-z0-9_-]{43}$/u.test(value.credentialPresentation)
    ) {
      throw new Error('DELIVERY_SECRET_INVALID');
    }
    return {
      publicLinkToken: value.publicLinkToken,
      credentialPresentation: value.credentialPresentation,
    };
  }

  private async complete(intent: IntentRow, providerReference: string, now: Date): Promise<void> {
    const safeReference = providerReference.trim().slice(0, 200);
    await this.transaction(async (client) => {
      await client.query(
        `INSERT INTO notification_attempts
          (id,tenant_id,intent_id,attempt_number,status,safe_provider_reference,attempted_at)
         VALUES ($1,$2,$3,$4,'delivered',$5,$6)
         ON CONFLICT (tenant_id,intent_id,attempt_number) DO NOTHING`,
        [
          randomUUID(),
          intent.tenant_id,
          intent.id,
          intent.attempts + 1,
          safeReference || 'provider-accepted',
          now,
        ],
      );
      await client.query(
        `UPDATE notification_intents
         SET status='delivered',attempts=$3,last_safe_error=NULL,next_attempt_at=$4
         WHERE tenant_id=$1 AND id=$2`,
        [intent.tenant_id, intent.id, intent.attempts + 1, now],
      );
      await client.query(
        `UPDATE delivery_secrets SET consumed_at=$3
         WHERE tenant_id=$1 AND id=$2 AND consumed_at IS NULL`,
        [intent.tenant_id, intent.delivery_secret_reference, now],
      );
      await deliveryEvidence(client, intent, 'pass.delivery.completed', now);
    });
  }

  private async fail(intent: IntentRow, now: Date): Promise<void> {
    const attempts = intent.attempts + 1;
    const terminal = attempts >= intent.max_attempts;
    const nextAttemptAt = new Date(now.getTime() + Math.min(2 ** attempts * 30_000, 3_600_000));
    await this.transaction(async (client) => {
      await client.query(
        `INSERT INTO notification_attempts
          (id,tenant_id,intent_id,attempt_number,status,safe_error_code,attempted_at)
         VALUES ($1,$2,$3,$4,'failed','PROVIDER_UNAVAILABLE',$5)
         ON CONFLICT (tenant_id,intent_id,attempt_number) DO NOTHING`,
        [randomUUID(), intent.tenant_id, intent.id, attempts, now],
      );
      await client.query(
        `UPDATE notification_intents
         SET status=$3,attempts=$4,last_safe_error='PROVIDER_UNAVAILABLE',
             next_attempt_at=$5
         WHERE tenant_id=$1 AND id=$2`,
        [intent.tenant_id, intent.id, terminal ? 'dead-letter' : 'failed', attempts, nextAttemptAt],
      );
      await deliveryEvidence(
        client,
        intent,
        terminal ? 'pass.delivery.dead-lettered' : 'pass.delivery.failed',
        now,
      );
    });
  }

  private async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const value = await work(client);
      await client.query('COMMIT');
      return value;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

export class WebhookNotificationProvider implements DurableNotificationProvider {
  constructor(
    private readonly endpoint: URL,
    private readonly bearerToken: string,
  ) {
    if (endpoint.protocol !== 'https:') throw new Error('NOTIFICATION_WEBHOOK_HTTPS_REQUIRED');
    if (bearerToken.length < 20) throw new Error('NOTIFICATION_WEBHOOK_TOKEN_INVALID');
  }

  async send(input: Parameters<DurableNotificationProvider['send']>[0]) {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${this.bearerToken}`,
        'content-type': 'application/json',
        'idempotency-key': input.idempotencyKey,
      },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error('NOTIFICATION_PROVIDER_REJECTED');
    const body = (await response.json()) as { providerReference?: unknown };
    return {
      providerReference:
        typeof body.providerReference === 'string'
          ? body.providerReference
          : `http-${response.status}`,
    };
  }
}

export class LocalSmtpNotificationProvider implements DurableNotificationProvider {
  constructor(
    private readonly host = '127.0.0.1',
    private readonly port = 1025,
    private readonly sender = 'passos-local@example.test',
  ) {
    if ((process.env.PASSOS_ENVIRONMENT ?? 'local') !== 'local') {
      throw new Error('LOCAL_SMTP_FORBIDDEN_OUTSIDE_LOCAL');
    }
  }

  async send(input: Parameters<DurableNotificationProvider['send']>[0]) {
    if (input.channel !== 'email') throw new Error('LOCAL_SMS_PROVIDER_UNAVAILABLE');
    const recipient = safeMailbox(input.recipientReference);
    const sender = safeMailbox(this.sender);
    const socket = createConnection({ host: this.host, port: this.port });
    socket.setTimeout(10_000);
    try {
      await smtpReply(socket, 220);
      await smtpCommand(socket, 'EHLO passos.local', 250);
      await smtpCommand(socket, `MAIL FROM:<${sender}>`, 250);
      await smtpCommand(socket, `RCPT TO:<${recipient}>`, 250);
      await smtpCommand(socket, 'DATA', 354);
      const subject = Buffer.from(input.subject, 'utf8').toString('base64');
      const message = [
        `From: PassOS <${sender}>`,
        `To: <${recipient}>`,
        `Subject: =?UTF-8?B?${subject}?=`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
        `Message-ID: <${digest(input.idempotencyKey).slice(0, 32)}@passos.local>`,
        '',
        input.text,
        '',
        `${input.action}: ${input.secureUrl}`,
        '',
      ]
        .join('\r\n')
        .replaceAll(/\r\n\./gu, '\r\n..');
      socket.write(`${message}\r\n.\r\n`);
      await smtpReply(socket, 250);
      await smtpCommand(socket, 'QUIT', 221);
      return {
        providerReference: `local-smtp-${digest(input.idempotencyKey).slice(0, 16)}`,
      };
    } finally {
      socket.destroy();
    }
  }
}

async function deliveryEvidence(
  client: PoolClient,
  intent: IntentRow,
  action: string,
  now: Date,
): Promise<void> {
  await client.query(
    `INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     SELECT $1,tenant_id,$2,1,correlation_id,$3,$4,$5::jsonb
     FROM notification_intents WHERE tenant_id=$6 AND id=$7`,
    [
      randomUUID(),
      action,
      `${action}:${intent.id}:${intent.attempts + 1}`,
      now,
      JSON.stringify({ notificationIntentId: intent.id }),
      intent.tenant_id,
      intent.id,
    ],
  );
}

function activationUrl(baseUrl: string, linkToken: string, credential: string): string {
  if (baseUrl === 'passos:') {
    return `passos://public/pass-links/${linkToken}#credential=${credential}`;
  }
  const base = baseUrl.replace(/\/+$/u, '');
  return `${base}/public/pass-links/${linkToken}#credential=${credential}`;
}

function validatePublicBaseUrl(value: string): void {
  const url = new URL(value);
  const localCustomScheme =
    (process.env.PASSOS_ENVIRONMENT ?? 'local') === 'local' && url.protocol === 'passos:';
  if (
    (url.protocol !== 'https:' && !localCustomScheme) ||
    url.username !== '' ||
    url.password !== '' ||
    url.search !== '' ||
    url.hash !== ''
  ) {
    throw new Error('PASSOS_MOBILE_PUBLIC_BASE_URL_INVALID');
  }
}

function deliverySecretKey(): Uint8Array {
  const configured = process.env.PASSOS_DELIVERY_SECRET_KEY;
  if (
    configured === undefined &&
    ['staging', 'production'].includes(process.env.PASSOS_ENVIRONMENT ?? '')
  ) {
    throw new Error('PASSOS_DELIVERY_SECRET_KEY_REQUIRED');
  }
  if (configured !== undefined) {
    const decoded = Buffer.from(configured, 'base64');
    if (decoded.length !== 32) throw new Error('PASSOS_DELIVERY_SECRET_KEY_INVALID');
    return decoded;
  }
  return createHash('sha256').update('passos-local-delivery-secret').digest();
}

async function smtpCommand(socket: Socket, command: string, expected: number): Promise<void> {
  socket.write(`${command}\r\n`);
  await smtpReply(socket, expected);
}

function smtpReply(socket: Socket, expected: number): Promise<void> {
  return new Promise((resolve, reject) => {
    let buffer = '';
    const cleanup = () => {
      socket.off('data', onData);
      socket.off('error', onError);
      socket.off('timeout', onTimeout);
    };
    const onError = () => {
      cleanup();
      reject(new Error('SMTP_PROVIDER_UNAVAILABLE'));
    };
    const onTimeout = () => {
      cleanup();
      reject(new Error('SMTP_PROVIDER_TIMEOUT'));
    };
    const onData = (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r\n/u).filter(Boolean);
      const terminal = lines.findLast((line) => /^\d{3} /u.test(line));
      if (terminal === undefined) return;
      cleanup();
      if (Number(terminal.slice(0, 3)) !== expected) {
        reject(new Error('SMTP_PROVIDER_REJECTED'));
      } else {
        resolve();
      }
    };
    socket.on('data', onData);
    socket.once('error', onError);
    socket.once('timeout', onTimeout);
  });
}

function safeMailbox(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (!/^[^<>()\s@]+@[^<>()\s@]+\.[^<>()\s@]+$/u.test(normalized)) {
    throw new Error('EMAIL_RECIPIENT_INVALID');
  }
  return normalized;
}

function digest(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

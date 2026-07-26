import { Pool } from 'pg';

import {
  LocalSmtpNotificationProvider,
  PostgresPassDeliveryWorker,
  WebhookNotificationProvider,
  type DurableNotificationProvider,
} from './notifications/postgres-pass-delivery.worker.js';
import { PlatformIntelligenceWorker } from './analytics/platform-intelligence.worker.js';

const workerName = process.env.PASSOS_WORKER_NAME ?? 'default';

async function main(): Promise<void> {
  const pool = new Pool({
    connectionString: required('PASSOS_DATABASE_URL'),
    max: 4,
    application_name: `passos-worker-${workerName}`,
  });
  const provider = notificationProvider();
  const delivery = new PostgresPassDeliveryWorker(
    pool,
    provider,
    process.env.PASSOS_MOBILE_PUBLIC_BASE_URL ?? 'passos:',
  );
  const intelligence = new PlatformIntelligenceWorker(pool);
  let running = true;
  const stop = () => {
    running = false;
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  process.stdout.write(
    `${JSON.stringify({
      level: 'info',
      message: 'PassOS durable worker ready',
      worker: workerName,
      notificationMode: notificationMode(),
    })}\n`,
  );
  try {
    while (running) {
      let processed = false;
      try {
        processed = await delivery.processNext();
        if (!processed) processed = await intelligence.processDue();
      } catch {
        process.stderr.write(
          `${JSON.stringify({
            level: 'error',
            message: 'Notification worker cycle failed',
            code: 'NOTIFICATION_CYCLE_FAILED',
          })}\n`,
        );
      }
      if (!processed) await delay(2_000);
    }
  } finally {
    await pool.end();
  }
}

function notificationProvider(): DurableNotificationProvider {
  const mode = notificationMode();
  if (mode === 'local-smtp') {
    return new LocalSmtpNotificationProvider(
      process.env.PASSOS_SMTP_HOST ?? '127.0.0.1',
      Number(process.env.PASSOS_SMTP_PORT ?? '1025'),
      process.env.PASSOS_NOTIFICATION_SENDER ?? 'passos-local@example.test',
    );
  }
  if (mode === 'webhook') {
    return new WebhookNotificationProvider(
      new URL(required('PASSOS_NOTIFICATION_WEBHOOK_URL')),
      required('PASSOS_NOTIFICATION_WEBHOOK_TOKEN'),
    );
  }
  throw new Error('PASSOS_NOTIFICATION_MODE_INVALID');
}

function notificationMode(): 'local-smtp' | 'webhook' {
  const mode =
    process.env.PASSOS_NOTIFICATION_MODE ??
    ((process.env.PASSOS_ENVIRONMENT ?? 'local') === 'local' ? 'local-smtp' : 'webhook');
  if (mode !== 'local-smtp' && mode !== 'webhook') {
    throw new Error('PASSOS_NOTIFICATION_MODE_INVALID');
  }
  return mode;
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

void main();

import {
  Queue,
  Worker,
  type JobsOptions,
  type Processor,
  type QueueOptions,
  type WorkerOptions,
} from 'bullmq';
import type { TenantJobEnvelope } from '@passos/application';

export interface TenantWorkerOptions {
  readonly queueName: string;
  readonly queue: QueueOptions;
  readonly worker: WorkerOptions;
  readonly attempts?: number;
  readonly backoffDelayMs?: number;
}

export interface DeadLetterRecord {
  readonly jobId: string;
  readonly tenantId: string;
  readonly attempts: number;
  readonly failedAt: string;
  readonly safeReason: string;
}

export interface DeadLetterStore {
  append(record: DeadLetterRecord): Promise<void>;
}

export class TenantJobQueue<T> {
  readonly queue: Queue<TenantJobEnvelope<T>>;
  readonly defaultOptions: JobsOptions;

  constructor(options: TenantWorkerOptions) {
    this.defaultOptions = {
      attempts: options.attempts ?? 5,
      backoff: {
        type: 'exponential',
        delay: options.backoffDelayMs ?? 1_000,
        jitter: 0.25,
      },
      removeOnComplete: { age: 3_600, count: 1_000 },
      removeOnFail: false,
    };
    this.queue = new Queue(options.queueName, {
      ...options.queue,
      defaultJobOptions: this.defaultOptions,
    });
  }

  async add(name: string, envelope: TenantJobEnvelope<T>): Promise<string> {
    const job = await this.queue.add(name, envelope, {
      jobId: `${envelope.tenantId}-${envelope.idempotencyKey}`,
    });
    if (job.id === undefined) throw new Error('JOB_ID_MISSING');
    return job.id;
  }
}

export function createTenantWorker<T, R>(
  options: TenantWorkerOptions,
  processor: Processor<TenantJobEnvelope<T>, R>,
): Worker<TenantJobEnvelope<T>, R> {
  return new Worker<TenantJobEnvelope<T>, R>(
    options.queueName,
    async (job, token) => {
      if (job.data.tenantId.length === 0 || job.data.idempotencyKey.length === 0) {
        throw new Error('INVALID_TENANT_JOB_ENVELOPE');
      }
      return processor(job, token);
    },
    options.worker,
  );
}

export function attachDeadLetterHandler<T, R>(
  worker: Worker<TenantJobEnvelope<T>, R>,
  store: DeadLetterStore,
): void {
  worker.on('failed', (job, error) => {
    if (job === undefined || job.attemptsMade < (job.opts.attempts ?? 1)) return;
    void store.append({
      jobId: job.id ?? 'unknown',
      tenantId: job.data.tenantId,
      attempts: job.attemptsMade,
      failedAt: new Date().toISOString(),
      safeReason: error.name,
    });
  });
}

import Redis from 'ioredis';
import { tenantRedisKey } from '@passos/application';

export interface TenantCacheOptions {
  readonly environment: string;
  readonly url: string;
  readonly maximumTtlSeconds?: number;
}

export class TenantCacheAdapter {
  readonly #redis: Redis;
  readonly #maximumTtlSeconds: number;

  constructor(private readonly options: TenantCacheOptions) {
    this.#redis = new Redis(options.url, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 2_000,
    });
    this.#maximumTtlSeconds = options.maximumTtlSeconds ?? 300;
  }

  async connect(): Promise<void> {
    await this.#redis.connect();
  }

  async get<T>(tenantId: string, namespace: string, key: string): Promise<T | undefined> {
    try {
      const value = await this.#redis.get(
        tenantRedisKey(this.options.environment, tenantId, namespace, key),
      );
      return value === null ? undefined : (JSON.parse(value) as T);
    } catch {
      return undefined;
    }
  }

  async set<T>(
    tenantId: string,
    namespace: string,
    key: string,
    value: T,
    ttlSeconds: number,
  ): Promise<boolean> {
    const ttl = Math.min(Math.max(Math.floor(ttlSeconds), 1), this.#maximumTtlSeconds);
    try {
      await this.#redis.set(
        tenantRedisKey(this.options.environment, tenantId, namespace, key),
        JSON.stringify(value),
        'EX',
        ttl,
      );
      return true;
    } catch {
      return false;
    }
  }

  async invalidate(tenantId: string, namespace: string, key: string): Promise<boolean> {
    try {
      await this.#redis.del(tenantRedisKey(this.options.environment, tenantId, namespace, key));
      return true;
    } catch {
      return false;
    }
  }

  close(): Promise<void> {
    this.#redis.disconnect();
    return Promise.resolve();
  }
}

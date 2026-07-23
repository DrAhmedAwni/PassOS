import type { ErrorEnvelope, SuccessEnvelope } from '@passos/api-contracts';

export interface ApiClientOptions {
  readonly baseUrl: URL;
  readonly fetchImplementation?: typeof fetch;
  readonly getAccessToken?: () => Promise<string | undefined>;
}

export class ApiClient {
  readonly #fetch: typeof fetch;

  constructor(private readonly options: ApiClientOptions) {
    this.#fetch = options.fetchImplementation ?? fetch;
  }

  async request<T>(path: `/v1/${string}`, init: RequestInit = {}): Promise<SuccessEnvelope<T>> {
    const token = await this.options.getAccessToken?.();
    const response = await this.#fetch(new URL(path, this.options.baseUrl), {
      ...init,
      headers: {
        accept: 'application/json',
        ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
        ...init.headers,
      },
    });
    const envelope = (await response.json()) as SuccessEnvelope<T> | ErrorEnvelope;
    if (!response.ok || !envelope.success) {
      const error = new Error(envelope.errors[0]?.code ?? 'API_REQUEST_FAILED');
      Object.assign(error, { envelope });
      throw error;
    }
    return envelope;
  }
}

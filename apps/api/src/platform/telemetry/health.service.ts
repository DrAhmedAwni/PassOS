import { Injectable } from '@nestjs/common';
import { readiness, type DependencyHealth } from '@passos/observability';

export interface HealthProbe {
  readonly name: string;
  readonly required: boolean;
  check(): Promise<Omit<DependencyHealth, 'name' | 'required'>>;
}

@Injectable()
export class HealthService {
  readonly #probes: HealthProbe[] = [];

  register(probe: HealthProbe): void {
    if (this.#probes.some((candidate) => candidate.name === probe.name)) {
      throw new Error('HEALTH_PROBE_ALREADY_REGISTERED');
    }
    this.#probes.push(probe);
  }

  async snapshot() {
    const dependencies = await Promise.all(
      this.#probes.map(async (probe): Promise<DependencyHealth> => {
        try {
          return {
            name: probe.name,
            required: probe.required,
            ...(await probe.check()),
          };
        } catch {
          return {
            name: probe.name,
            required: probe.required,
            healthy: false,
            message: 'Dependency health check failed.',
          };
        }
      }),
    );
    return readiness(dependencies);
  }
}

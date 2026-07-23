import { metrics, trace, type Span } from '@opentelemetry/api';

import { redactTelemetry } from './redaction.js';

export interface StructuredLog {
  readonly timestamp: string;
  readonly level: 'debug' | 'info' | 'warn' | 'error';
  readonly message: string;
  readonly correlationId: string;
  readonly tenantId?: string;
  readonly attributes?: unknown;
}

export function createStructuredLog(
  level: StructuredLog['level'],
  message: string,
  correlationId: string,
  attributes?: unknown,
  tenantId?: string,
): StructuredLog {
  return {
    timestamp: new Date().toISOString(),
    level,
    message,
    correlationId,
    ...(tenantId === undefined ? {} : { tenantId }),
    ...(attributes === undefined ? {} : { attributes: redactTelemetry(attributes) }),
  };
}

export function startSpan(name: string, correlationId: string, tenantId?: string): Span {
  return trace.getTracer('passos').startSpan(name, {
    attributes: {
      'passos.correlation_id': correlationId,
      ...(tenantId === undefined ? {} : { 'passos.tenant_id': tenantId }),
    },
  });
}

export const requestCounter = metrics.getMeter('passos').createCounter('passos.requests', {
  description: 'Bounded PassOS request count by safe dimensions.',
});

export interface DependencyHealth {
  readonly name: string;
  readonly healthy: boolean;
  readonly required: boolean;
  readonly message?: string;
}

export function readiness(dependencies: readonly DependencyHealth[]): {
  readonly ready: boolean;
  readonly dependencies: readonly DependencyHealth[];
} {
  return {
    ready: dependencies.every((dependency) => !dependency.required || dependency.healthy),
    dependencies,
  };
}

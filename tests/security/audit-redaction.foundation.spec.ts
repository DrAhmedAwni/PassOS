import { describe, expect, it } from 'vitest';

import { AppendOnlyAuditStore, createAuditEvent } from '@passos/application';
import { redactTelemetry } from '@passos/observability';
import { tenantAlphaId } from '@passos/testing';

describe('foundation audit and telemetry safety', () => {
  it('records complete immutable audit evidence', () => {
    const store = new AppendOnlyAuditStore();
    const event = createAuditEvent({
      tenantId: tenantAlphaId,
      actorId: 'account-1',
      effectiveAuthority: 'organization-admin',
      scope: 'organization:1',
      source: 'api',
      action: 'configuration.publish',
      target: 'configuration:1',
      reason: 'approved-change',
      correlationId: 'correlation-1',
      outcome: 'success',
      occurredAt: '2026-07-23T12:00:00.000Z',
    });

    store.append(event);
    const read = store.list(tenantAlphaId);
    expect(read).toEqual([event]);
    expect(Object.isFrozen(read[0])).toBe(true);
  });

  it('redacts secrets, tokens, credentials, and classified personal fields recursively', () => {
    const redacted = redactTelemetry({
      correlationId: 'safe-correlation',
      authorization: 'Bearer secret',
      qrPresentation: 'opaque-secret',
      profile: { email: 'visitor@example.test', displayName: 'Synthetic Visitor' },
    });

    expect(redacted).toEqual({
      correlationId: 'safe-correlation',
      authorization: '[REDACTED]',
      qrPresentation: '[REDACTED]',
      profile: { email: '[REDACTED]', displayName: 'Synthetic Visitor' },
    });
  });
});

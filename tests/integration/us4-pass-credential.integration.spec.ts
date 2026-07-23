import { describe, expect, it } from 'vitest';

import {
  CredentialTokenService,
  InMemoryCredentialRepository,
  InMemoryInvitationRepository,
  InMemoryDeliverySecretVault,
  InMemoryNotificationRepository,
  InMemoryPassRepository,
  InMemoryPublicPassLinkRepository,
  PassIssuanceService,
  PassNotificationService,
} from '@passos/application';
import { PassDeliveryWorker } from '../../apps/workers/src/notifications/pass-delivery.worker.js';

const tenantId = '11111111-1111-4111-8111-111111111111';
const invitationId = '99999999-9999-4999-8999-999999999999';

function fixture() {
  const invitations = new InMemoryInvitationRepository();
  invitations.save({
    id: invitationId,
    tenantId,
    organizationId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    hostIdentityId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    visitorIdentityId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    siteId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    accessPointId: 'abababab-abab-4bab-8bab-abababababab',
    validFrom: '2026-08-01T08:00:00.000Z',
    validUntil: '2026-08-01T12:00:00.000Z',
    purpose: 'Community visit',
    details: { privateEmail: 'visitor@example.test' },
    status: 'authorized',
    version: 3,
    deliveryAttempts: [],
    auditTrail: [],
    createdAt: '2026-07-30T12:00:00.000Z',
  });
  const passes = new InMemoryPassRepository();
  const credentials = new InMemoryCredentialRepository();
  const links = new InMemoryPublicPassLinkRepository();
  const tokens = new CredentialTokenService(
    [{ id: 'online-v1', secret: Buffer.alloc(32, 7), state: 'active' }],
    'online-v1',
  );
  const service = new PassIssuanceService(invitations, passes, credentials, links, tokens);
  return { credentials, invitations, links, passes, service, tokens };
}

describe('US4 Pass and QR Credential lifecycle', () => {
  it('issues a separate Pass, Credential, and public link without persisting raw secrets', () => {
    const { credentials, links, passes, service } = fixture();
    const result = service.issue({
      tenantId,
      invitationId,
      idempotencyKey: 'issue-pass-credential-001',
      actorId: 'approval-service',
      correlationId: 'correlation-us4-issue',
      now: new Date('2026-08-01T07:00:00.000Z'),
    });

    expect(result.pass.id).not.toBe(result.credential.id);
    expect(result.pass.status).toBe('not-yet-valid');
    expect(result.credential.status).toBe('active');
    expect(result.credentialPresentation).toMatch(/^[A-Za-z0-9_-]{43}$/u);
    expect(result.publicLinkToken).toMatch(/^[A-Za-z0-9_-]{43}$/u);
    expect(result.credential.lookupDigest).not.toContain(result.credentialPresentation);
    expect(result.publicLink.lookupDigest).not.toContain(result.publicLinkToken);
    expect(JSON.stringify(passes.list(tenantId))).not.toContain(result.credentialPresentation);
    expect(JSON.stringify(credentials.list(tenantId))).not.toContain(result.credentialPresentation);
    expect(JSON.stringify(links.list(tenantId))).not.toContain(result.publicLinkToken);
  });

  it('resolves keyed digests, rotates credentials, preserves lineage, and revokes the Pass', () => {
    const { credentials, service, tokens } = fixture();
    const issued = service.issue({
      tenantId,
      invitationId,
      idempotencyKey: 'issue-pass-credential-002',
      actorId: 'approval-service',
      correlationId: 'correlation-us4-issue',
      now: new Date('2026-08-01T09:00:00.000Z'),
    });
    expect(
      tokens.resolve(
        tenantId,
        issued.credentialPresentation,
        credentials,
        new Date('2026-08-01T09:00:00.000Z'),
      ).id,
    ).toBe(issued.credential.id);

    const replacement = service.replaceCredential({
      tenantId,
      passId: issued.pass.id,
      idempotencyKey: 'replace-credential-001',
      actorId: 'pass-manager',
      correlationId: 'correlation-us4-replace',
      now: new Date('2026-08-01T09:15:00.000Z'),
    });
    expect(credentials.get(tenantId, issued.credential.id)).toMatchObject({
      status: 'replaced',
      replacedByCredentialId: replacement.credential.id,
    });
    expect(replacement.credential.replacesCredentialId).toBe(issued.credential.id);
    expect(() =>
      tokens.resolve(
        tenantId,
        issued.credentialPresentation,
        credentials,
        new Date('2026-08-01T09:20:00.000Z'),
      ),
    ).toThrowError('CREDENTIAL_NOT_AVAILABLE');

    service.revokePass({
      tenantId,
      passId: issued.pass.id,
      idempotencyKey: 'revoke-pass-001',
      actorId: 'pass-manager',
      correlationId: 'correlation-us4-revoke',
      reason: 'Host cancelled access',
      now: new Date('2026-08-01T09:30:00.000Z'),
    });
    expect(() =>
      tokens.resolve(
        tenantId,
        replacement.credentialPresentation,
        credentials,
        new Date('2026-08-01T09:35:00.000Z'),
      ),
    ).toThrowError('CREDENTIAL_NOT_AVAILABLE');
  });

  it('expires independently and exposes minimum public data with acknowledgment evidence', () => {
    const { service } = fixture();
    const issued = service.issue({
      tenantId,
      invitationId,
      idempotencyKey: 'issue-pass-credential-003',
      actorId: 'approval-service',
      correlationId: 'correlation-us4-issue',
      now: new Date('2026-08-01T09:00:00.000Z'),
    });
    const opened = service.openPublicPass({
      linkToken: issued.publicLinkToken,
      clientKey: '198.51.100.0/24',
      locale: 'ar',
      now: new Date('2026-08-01T09:05:00.000Z'),
    });
    expect(opened).toMatchObject({
      passId: issued.pass.id,
      status: 'active',
      locale: 'ar',
      qrUsable: true,
    });
    expect(JSON.stringify(opened)).not.toContain('visitorIdentityId');
    expect(JSON.stringify(opened)).not.toContain('privateEmail');

    const acknowledgment = service.acknowledge({
      linkToken: issued.publicLinkToken,
      acknowledgmentVersion: 'visitor-instructions-v1',
      locale: 'ar',
      now: new Date('2026-08-01T09:06:00.000Z'),
    });
    expect(acknowledgment).toMatchObject({
      passId: issued.pass.id,
      acknowledgmentVersion: 'visitor-instructions-v1',
      locale: 'ar',
    });
    expect(
      service.openPublicPass({
        linkToken: issued.publicLinkToken,
        clientKey: '198.51.100.0/24',
        locale: 'en',
        now: new Date('2026-08-01T13:00:00.000Z'),
      }),
    ).toMatchObject({ status: 'expired', qrUsable: false });
    expect(service.get(tenantId, issued.pass.id).status).toBe('expired');
  });

  it('creates duplicate-safe bilingual delivery intents and applies bounded retries', async () => {
    const { service } = fixture();
    const issued = service.issue({
      tenantId,
      invitationId,
      idempotencyKey: 'issue-pass-credential-004',
      actorId: 'approval-service',
      correlationId: 'correlation-us4-delivery',
      now: new Date('2026-08-01T09:00:00.000Z'),
    });
    const repository = new InMemoryNotificationRepository();
    const vault = new InMemoryDeliverySecretVault();
    const notifications = new PassNotificationService(repository, vault);
    const input = {
      tenantId,
      passId: issued.pass.id,
      recipientReference: 'visitor-identity-reference',
      locale: 'ar' as const,
      channel: 'email' as const,
      publicLinkToken: issued.publicLinkToken,
      credentialPresentation: issued.credentialPresentation,
      idempotencyKey: 'pass-delivery-intent-001',
      correlationId: 'correlation-us4-delivery',
      now: new Date('2026-08-01T09:00:00.000Z'),
    };
    const intent = notifications.createIntent(input);
    expect(notifications.createIntent(input)).toBe(intent);
    expect(JSON.stringify(intent)).not.toContain(issued.publicLinkToken);
    expect(JSON.stringify(intent)).not.toContain(issued.credentialPresentation);
    expect(repository.outboxEvents(tenantId)).toHaveLength(1);
    expect(JSON.stringify(repository.outboxEvents(tenantId))).not.toContain(issued.publicLinkToken);

    const worker = new PassDeliveryWorker(
      repository,
      vault,
      { send: async () => Promise.reject(new Error('provider down')) },
      'https://pass.example.test',
    );
    let current = intent;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      current = await worker.process(
        current,
        new Date(`2026-08-01T09:0${String(attempt)}:00.000Z`),
      );
    }
    expect(current.status).toBe('dead-letter');
    expect(repository.attempts(tenantId, intent.id)).toHaveLength(3);
  });
});

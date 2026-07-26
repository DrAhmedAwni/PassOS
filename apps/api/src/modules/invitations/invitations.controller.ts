import { Body, Controller, Get, Headers, Inject, Param, Post } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import {
  PostgresInvitationService,
  type InvitationAuthority,
} from '../../adapters/postgresql/invitation.service.js';
import { PostgresPassService } from '../../adapters/postgresql/pass.service.js';
import { CredentialTokenProvider } from '../../adapters/credentials/credential-token.provider.js';
import { PostgresApprovalService } from '../../adapters/postgresql/approval.service.js';

@Controller('invitations')
export class InvitationsController {
  constructor(
    @Inject(PostgresInvitationService)
    private readonly invitations: PostgresInvitationService,
    @Inject(PostgresPassService)
    private readonly passes: PostgresPassService,
    @Inject(CredentialTokenProvider)
    private readonly credentialTokens: CredentialTokenProvider,
    @Inject(PostgresApprovalService)
    private readonly approvals: PostgresApprovalService,
  ) {}

  @Get()
  async list(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-organization-id') organizationId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.invitations.list(
        authority(tenantId, actorId, permissions, organizationIds),
        organizationId,
      ),
      correlationId,
    );
  }

  @Post()
  async create(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-organization-id') organizationId: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      readonly hostIdentityId: string;
      readonly visitor: {
        readonly identityId?: string;
        readonly displayName?: string;
        readonly email?: string;
        readonly phone?: string;
      };
      readonly visitWindow: { readonly validFrom: string; readonly validUntil: string };
      readonly destination: { readonly siteId: string; readonly accessPointId?: string };
      readonly purpose: string;
      readonly details?: Readonly<Record<string, unknown>>;
    },
  ) {
    return createSuccessEnvelope(
      await this.invitations.createDraft(
        authority(tenantId, actorId, permissions, organizationIds),
        {
          organizationId: required(organizationId, 'ORGANIZATION_CONTEXT_REQUIRED'),
          hostIdentityId: body.hostIdentityId,
          visitor: body.visitor,
          siteId: body.destination.siteId,
          ...(body.destination.accessPointId === undefined
            ? {}
            : { accessPointId: body.destination.accessPointId }),
          validFrom: body.visitWindow.validFrom,
          validUntil: body.visitWindow.validUntil,
          purpose: body.purpose,
          details: body.details ?? {},
          idempotencyKey: requireIdempotency(idempotencyKey),
          correlationId,
        },
      ),
      correlationId,
    );
  }

  @Post(':invitationId/submit')
  async submit(
    @Param('invitationId') invitationId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('if-match') ifMatch: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const verifiedAuthority = authority(tenantId, actorId, permissions, organizationIds);
    const key = requireIdempotency(idempotencyKey);
    if (!verifiedAuthority.permissions.includes('*')) {
      const approval = await this.approvals.requestApproval(
        {
          tenantId: verifiedAuthority.tenantId,
          actorId: verifiedAuthority.actorId,
          permissions: verifiedAuthority.permissions,
          organizationIds: verifiedAuthority.organizationIds,
        },
        {
          invitationId,
          expectedVersion: parseVersion(ifMatch),
          idempotencyKey: key,
          correlationId,
        },
      );
      return createSuccessEnvelope({ approval }, correlationId);
    }
    const invitation = await this.invitations.submit(verifiedAuthority, {
      invitationId,
      expectedVersion: parseVersion(ifMatch),
      idempotencyKey: key,
      correlationId,
    });
    const issued = await this.passes.issue(this.credentialTokens, {
      tenantId: verifiedAuthority.tenantId,
      invitationId,
      idempotencyKey: `${key}:pass`,
      actorId,
      correlationId,
    });
    return createSuccessEnvelope(
      {
        invitation,
        pass: issued.pass,
        notificationIntent: issued.notificationIntent,
        activationMaterial: {
          publicLinkToken: issued.publicLinkToken,
          credentialPresentation: issued.credentialPresentation,
        },
      },
      correlationId,
    );
  }
}

function authority(
  tenantId: string | undefined,
  actorId: string,
  permissions: string,
  organizationIds: string,
): InvitationAuthority {
  return {
    tenantId: required(tenantId, 'TENANT_CONTEXT_REQUIRED'),
    actorId: required(actorId, 'ACTOR_CONTEXT_REQUIRED'),
    permissions: list(permissions),
    organizationIds: list(organizationIds),
  };
}

function list(value: string | undefined): string[] {
  return (
    value
      ?.split(',')
      .map((item) => item.trim())
      .filter(Boolean) ?? []
  );
}

function parseVersion(value?: string): number {
  const normalized = Number(value?.replaceAll('"', ''));
  if (!Number.isSafeInteger(normalized) || normalized < 1) {
    throw new Error('IF_MATCH_REQUIRED');
  }
  return normalized;
}

function requireIdempotency(value?: string): string {
  const normalized = value?.trim();
  if (
    normalized === undefined ||
    normalized.length < 16 ||
    normalized.length > 128 ||
    !/^[A-Za-z0-9._:-]+$/u.test(normalized)
  ) {
    throw new Error('IDEMPOTENCY_KEY_REQUIRED');
  }
  return normalized;
}

function required(value: string | undefined, code: string): string {
  if (value === undefined || value.trim().length === 0) throw new Error(code);
  return value.trim();
}

import { Body, Controller, Get, Headers, Inject, Param, Post } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { PostgresPassService, type PassAuthority } from '../../adapters/postgresql/pass.service.js';
import { CredentialTokenProvider } from '../../adapters/credentials/credential-token.provider.js';

@Controller('passes')
export class PassesController {
  constructor(
    @Inject(PostgresPassService)
    private readonly passes: PostgresPassService,
    @Inject(CredentialTokenProvider)
    private readonly credentialTokens: CredentialTokenProvider,
  ) {}

  @Get()
  async list(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.passes.list(authority(tenantId, actorId, permissions, organizationIds)),
      correlationId,
    );
  }

  @Get(':passId')
  async get(
    @Param('passId') passId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.passes.get(authority(tenantId, actorId, permissions, organizationIds), passId),
      correlationId,
    );
  }

  @Get(':passId/history')
  async history(
    @Param('passId') passId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.passes.history(authority(tenantId, actorId, permissions, organizationIds), passId),
      correlationId,
    );
  }

  @Post(':passId/revoke')
  async revoke(
    @Param('passId') passId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: { readonly reason: string; readonly expectedVersion: number },
  ) {
    return createSuccessEnvelope(
      await this.passes.revoke(authority(tenantId, actorId, permissions, organizationIds), {
        passId,
        expectedVersion: body.expectedVersion,
        reason: body.reason,
        idempotencyKey: required(idempotencyKey, 'IDEMPOTENCY_KEY_REQUIRED'),
        correlationId,
      }),
      correlationId,
    );
  }

  @Post(':passId/reschedule')
  async reschedule(
    @Param('passId') passId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      readonly validFrom: string;
      readonly validUntil: string;
      readonly siteId: string;
      readonly accessPointId?: string;
      readonly expectedVersion: number;
      readonly reason: string;
    },
  ) {
    return createSuccessEnvelope(
      await this.passes.reschedule(authority(tenantId, actorId, permissions, organizationIds), {
        passId,
        ...body,
        idempotencyKey: required(idempotencyKey, 'IDEMPOTENCY_KEY_REQUIRED'),
        correlationId,
      }),
      correlationId,
    );
  }

  @Post(':passId/credentials')
  async replaceCredential(
    @Param('passId') passId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const issued = await this.passes.replaceCredential(
      this.credentialTokens,
      authority(tenantId, actorId, permissions, organizationIds),
      {
        passId,
        idempotencyKey: required(idempotencyKey, 'IDEMPOTENCY_KEY_REQUIRED'),
        correlationId,
      },
    );
    return createSuccessEnvelope(
      {
        pass: issued.pass,
        credential: issued.credential,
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
): PassAuthority {
  return {
    tenantId: required(tenantId, 'TENANT_CONTEXT_REQUIRED'),
    actorId: required(actorId, 'ACTOR_CONTEXT_REQUIRED'),
    permissions: split(permissions),
    organizationIds: split(organizationIds),
  };
}

function split(value: string | undefined): string[] {
  return (
    value
      ?.split(',')
      .map((item) => item.trim())
      .filter(Boolean) ?? []
  );
}

function required(value: string | undefined, code: string): string {
  if (value === undefined || value.trim().length === 0) throw new Error(code);
  return value.trim();
}

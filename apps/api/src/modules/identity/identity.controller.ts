import { Body, Controller, Get, Headers, Inject, Param, Post, Query } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { PostgresDirectoryService } from '../../adapters/postgresql/directory.service.js';

@Controller('identities')
export class IdentityController {
  constructor(
    @Inject(PostgresDirectoryService)
    private readonly directory: PostgresDirectoryService,
  ) {}

  @Get()
  async search(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Query('search') search = '',
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.directory.identities(requireTenant(tenantId), search),
      correlationId,
    );
  }

  @Post()
  captureAccountless(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Body()
    body: {
      readonly displayName: string;
      readonly contact: { readonly email?: string; readonly phone?: string };
      readonly purpose?: string;
    },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return this.directory
      .captureIdentity(authority(tenantId, actorId, permissions, organizationIds), body)
      .then((result) => createSuccessEnvelope(result, correlationId));
  }

  @Get(':identityId/relationships')
  listRelationships(
    @Param('identityId') identityId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const verifiedTenant = requireTenant(tenantId);
    return this.directory
      .relationships(verifiedTenant, identityId)
      .then((result) => createSuccessEnvelope(result, correlationId));
  }

  @Post(':identityId/relationships')
  createRelationship(
    @Param('identityId') identityId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Body()
    body: {
      readonly organizationId: string;
      readonly siteIds: readonly string[];
      readonly unitId?: string;
      readonly validFrom: string;
      readonly validUntil?: string;
      readonly permissionGranted?: boolean;
      readonly entitlementActive?: boolean;
      readonly unrestricted?: boolean;
      readonly invitationLimit?: number;
    },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return this.directory
      .createHostRelationship(
        authority(tenantId, actorId, permissions, organizationIds),
        identityId,
        {
          organizationId: body.organizationId,
          siteIds: body.siteIds,
          validFrom: body.validFrom,
          ...(body.validUntil === undefined ? {} : { validUntil: body.validUntil }),
          invitationLimit: body.invitationLimit ?? 10,
        },
      )
      .then((result) => createSuccessEnvelope(result, correlationId));
  }
}

function authority(
  tenantId: string | undefined,
  actorId: string,
  permissions: string,
  organizationIds: string,
) {
  return {
    tenantId: requireTenant(tenantId),
    actorId,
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

function requireTenant(value?: string): string {
  if (value === undefined || value.trim().length === 0) throw new Error('TENANT_CONTEXT_REQUIRED');
  return value;
}

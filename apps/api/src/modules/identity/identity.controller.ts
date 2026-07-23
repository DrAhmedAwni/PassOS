import { Body, Controller, Get, Headers, Inject, Param, Post, Query } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { Us2ApplicationService } from '../us2-application.service.js';

@Controller('identities')
export class IdentityController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

  @Get()
  search(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Query('search') search = '',
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.identities.search(requireTenant(tenantId), search),
      correlationId,
    );
  }

  @Post()
  captureAccountless(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Body()
    body: {
      readonly displayName: string;
      readonly contact: { readonly email?: string; readonly phone?: string };
      readonly purpose?: string;
    },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.identities.captureAccountless({
        tenantId: requireTenant(tenantId),
        displayName: body.displayName,
        contact: body.contact,
        purpose: body.purpose ?? 'visitor-invitation',
      }),
      correlationId,
    );
  }

  @Get(':identityId/relationships')
  listRelationships(
    @Param('identityId') identityId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const verifiedTenant = requireTenant(tenantId);
    this.application.identities.get(verifiedTenant, identityId);
    return createSuccessEnvelope(
      this.application.relationships.list(verifiedTenant, identityId),
      correlationId,
    );
  }

  @Post(':identityId/relationships')
  createRelationship(
    @Param('identityId') identityId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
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
    const verifiedTenant = requireTenant(tenantId);
    this.application.identities.get(verifiedTenant, identityId);
    const relationship = this.application.relationships.createHostRelationship({
      tenantId: verifiedTenant,
      organizationId: body.organizationId,
      identityId,
      siteIds: body.siteIds,
      ...(body.unitId === undefined ? {} : { unitId: body.unitId }),
      validFrom: body.validFrom,
      ...(body.validUntil === undefined ? {} : { validUntil: body.validUntil }),
      permissionGranted: body.permissionGranted ?? true,
      entitlementActive: body.entitlementActive ?? true,
      unrestricted: body.unrestricted ?? true,
    });
    this.application.allowances.configure(verifiedTenant, identityId, body.invitationLimit ?? 10);
    return createSuccessEnvelope(relationship, correlationId);
  }
}

function requireTenant(value?: string): string {
  if (value === undefined || value.trim().length === 0) throw new Error('TENANT_CONTEXT_REQUIRED');
  return value;
}

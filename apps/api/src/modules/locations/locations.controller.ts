import { Body, Controller, Get, Headers, Inject, Param, Post, Query } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { Us1ApplicationService } from '../us1-application.service.js';

@Controller()
export class LocationsController {
  constructor(@Inject(Us1ApplicationService) private readonly application: Us1ApplicationService) {}

  @Get('sites')
  listSites(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Query('organizationId') organizationId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.locations.listSites(requireTenant(tenantId), organizationId),
      correlationId,
    );
  }

  @Post('sites')
  createSite(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Body()
    body: {
      readonly organizationId: string;
      readonly reference: string;
      readonly name: string;
      readonly timezone: string;
    },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const verifiedTenant = requireTenant(tenantId);
    this.application.tenants.getOrganization(body.organizationId, verifiedTenant);
    return createSuccessEnvelope(
      this.application.locations.createSite({
        tenantId: verifiedTenant,
        ...body,
      }),
      correlationId,
    );
  }

  @Get('sites/:siteId/access-points')
  listAccessPoints(
    @Param('siteId') siteId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.locations.listAccessPoints(requireTenant(tenantId), siteId),
      correlationId,
    );
  }

  @Post('sites/:siteId/access-points')
  createAccessPoint(
    @Param('siteId') siteId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Body()
    body: {
      readonly reference: string;
      readonly name: string;
      readonly zoneId?: string;
      readonly directions: readonly ('entry' | 'exit')[];
    },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.locations.createAccessPoint({
        tenantId: requireTenant(tenantId),
        siteId,
        ...body,
      }),
      correlationId,
    );
  }
}

function requireTenant(value?: string): string {
  if (value === undefined || value.trim().length === 0) throw new Error('TENANT_CONTEXT_REQUIRED');
  return value;
}

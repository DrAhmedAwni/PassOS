import { Body, Controller, Get, Headers, Inject, Param, Post, Query } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { PostgresDirectoryService } from '../../adapters/postgresql/directory.service.js';

@Controller()
export class LocationsController {
  constructor(
    @Inject(PostgresDirectoryService)
    private readonly directory: PostgresDirectoryService,
  ) {}

  @Get('sites')
  async listSites(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Query('organizationId') organizationId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.directory.sites(requireTenant(tenantId), organizationId),
      correlationId,
    );
  }

  @Post('sites')
  createSite(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Body()
    body: {
      readonly organizationId: string;
      readonly reference: string;
      readonly name: string;
      readonly timezone: string;
    },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return this.directory
      .createSite(authority(tenantId, actorId, permissions, organizationIds), body)
      .then((result) => createSuccessEnvelope(result, correlationId));
  }

  @Get('sites/:siteId/access-points')
  async listAccessPoints(
    @Param('siteId') siteId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.directory.accessPoints(requireTenant(tenantId), siteId),
      correlationId,
    );
  }

  @Post('sites/:siteId/access-points')
  createAccessPoint(
    @Param('siteId') siteId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Body()
    body: {
      readonly reference: string;
      readonly name: string;
      readonly zoneId?: string;
      readonly directions: readonly ('entry' | 'exit')[];
    },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return this.directory
      .createAccessPoint(authority(tenantId, actorId, permissions, organizationIds), {
        siteId,
        reference: body.reference,
        name: body.name,
        directions: body.directions,
      })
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

import { Body, Controller, Get, Headers, Inject, Param, Post } from '@nestjs/common';
import type { ReadinessInput } from '@passos/application';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { PostgresDirectoryService } from '../../adapters/postgresql/directory.service.js';
import { PostgresTenancyService } from '../../adapters/postgresql/tenancy.service.js';

@Controller('organizations')
export class OrganizationsController {
  constructor(
    @Inject(PostgresDirectoryService)
    private readonly directory: PostgresDirectoryService,
    @Inject(PostgresTenancyService)
    private readonly tenancy: PostgresTenancyService,
  ) {}

  @Get()
  async list(
    @Headers('x-tenant-id') tenantId?: string,
    @Headers('x-authorized-organization-ids') organizationIds?: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.directory.organizations(requireTenant(tenantId), split(organizationIds)),
      correlationId,
    );
  }

  @Post()
  create(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Body()
    body: {
      readonly reference: string;
      readonly name: string;
      readonly timezone: string;
      readonly languages: readonly ('ar' | 'en')[];
    },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return this.directory
      .createOrganization(directoryAuthority(tenantId, actorId, permissions, organizationIds), body)
      .then((result) => createSuccessEnvelope(result, correlationId));
  }

  @Post('setup')
  setup(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      clientReference: string;
      clientName: string;
      siteReference: string;
      siteName: string;
      gateReference: string;
      gateName: string;
      hostName: string;
      hostEmail: string;
      timezone: string;
    },
  ) {
    return this.directory
      .setupClient(directoryAuthority(tenantId, actorId, permissions, organizationIds), body)
      .then((result) => createSuccessEnvelope(result, correlationId));
  }

  @Get(':organizationId/readiness')
  async readiness(
    @Param('organizationId') organizationId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.tenancy.getReadiness(
        directoryAuthority(tenantId, actorId, permissions, organizationIds),
        organizationId,
      ),
      correlationId,
    );
  }

  @Post(':organizationId/readiness')
  async requestGoLive(
    @Param('organizationId') organizationId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Body() body: Pick<ReadinessInput, 'satisfied'>,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.tenancy.requestGoLive(
        directoryAuthority(tenantId, actorId, permissions, organizationIds),
        organizationId,
        body.satisfied,
      ),
      correlationId,
    );
  }
}

function split(value?: string): string[] {
  return (
    value
      ?.split(',')
      .map((item) => item.trim())
      .filter(Boolean) ?? []
  );
}

function directoryAuthority(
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

function requireTenant(value?: string): string {
  if (value === undefined || value.trim().length === 0) throw new Error('TENANT_CONTEXT_REQUIRED');
  return value;
}

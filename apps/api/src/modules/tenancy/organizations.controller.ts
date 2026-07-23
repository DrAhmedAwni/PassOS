import { Body, Controller, Get, Headers, Inject, Param, Post } from '@nestjs/common';
import { assessOrganizationReadiness, type ReadinessInput } from '@passos/application';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { Us1ApplicationService } from '../us1-application.service.js';

@Controller('organizations')
export class OrganizationsController {
  constructor(@Inject(Us1ApplicationService) private readonly application: Us1ApplicationService) {}

  @Get()
  list(
    @Headers('x-tenant-id') tenantId?: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.tenants.listOrganizations(requireTenant(tenantId)),
      correlationId,
    );
  }

  @Post()
  create(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Body()
    body: {
      readonly reference: string;
      readonly name: string;
      readonly timezone: string;
      readonly languages: readonly ('ar' | 'en')[];
    },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.tenants.createOrganization({
        tenantId: requireTenant(tenantId),
        ...body,
      }),
      correlationId,
    );
  }

  @Get(':organizationId/readiness')
  readiness(
    @Param('organizationId') organizationId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const verifiedTenant = requireTenant(tenantId);
    this.application.tenants.getOrganization(organizationId, verifiedTenant);
    return createSuccessEnvelope(
      assessOrganizationReadiness({
        tenantId: verifiedTenant,
        organizationId,
        satisfied: [],
      }),
      correlationId,
    );
  }

  @Post(':organizationId/readiness')
  requestGoLive(
    @Param('organizationId') organizationId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Body() body: Pick<ReadinessInput, 'satisfied'>,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const verifiedTenant = requireTenant(tenantId);
    this.application.tenants.getOrganization(organizationId, verifiedTenant);
    return createSuccessEnvelope(
      assessOrganizationReadiness({
        tenantId: verifiedTenant,
        organizationId,
        satisfied: body.satisfied,
      }),
      correlationId,
    );
  }
}

function requireTenant(value?: string): string {
  if (value === undefined || value.trim().length === 0) throw new Error('TENANT_CONTEXT_REQUIRED');
  return value;
}

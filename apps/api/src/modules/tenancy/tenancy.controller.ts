import { Body, Controller, Get, Headers, Inject, Param, Patch, Post } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import {
  PostgresTenancyService,
  type ProvisionTenantInput,
} from '../../adapters/postgresql/tenancy.service.js';
import { PlatformRoute } from '../../platform/authentication/authentication.decorators.js';

@Controller('tenants')
@PlatformRoute()
export class TenancyController {
  constructor(
    @Inject(PostgresTenancyService)
    private readonly tenancy: PostgresTenancyService,
  ) {}

  @Get()
  async list(
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.tenancy.listTenants(authority(actorId, permissions)),
      correlationId,
    );
  }

  @Post()
  async create(
    @Body() body: ProvisionTenantInput,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.tenancy.provisionTenant(authority(actorId, permissions), body),
      correlationId,
    );
  }

  @Get(':tenantId')
  async get(
    @Param('tenantId') id: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.tenancy.getTenant(authority(actorId, permissions), id),
      correlationId,
    );
  }

  @Patch(':tenantId')
  async update(
    @Param('tenantId') id: string,
    @Body()
    body: { readonly lifecycle: 'active' | 'limited' | 'suspended'; readonly version: number },
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.tenancy.updateTenantLifecycle(
        authority(actorId, permissions),
        id,
        body.version,
        body.lifecycle,
      ),
      correlationId,
    );
  }
}

function authority(actorId: string, permissions: string) {
  return {
    actorId,
    permissions: permissions
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  };
}

import { Body, Controller, Get, Headers, Inject, Param, Patch, Post } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { Us1ApplicationService } from '../us1-application.service.js';

interface ProvisionTenantBody {
  readonly reference: string;
  readonly name: string;
}

@Controller('tenants')
export class TenancyController {
  constructor(@Inject(Us1ApplicationService) private readonly application: Us1ApplicationService) {}

  @Get()
  list(@Headers('x-correlation-id') correlationId = 'server-generated') {
    return createSuccessEnvelope(this.application.tenants.listTenants(), correlationId);
  }

  @Post()
  create(
    @Body() body: ProvisionTenantBody,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.tenants.provisionTenant(body.reference, body.name),
      correlationId,
    );
  }

  @Get(':tenantId')
  get(
    @Param('tenantId') id: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(this.application.tenants.getTenant(id), correlationId);
  }

  @Patch(':tenantId')
  update(
    @Param('tenantId') id: string,
    @Body()
    body: { readonly lifecycle: 'active' | 'limited' | 'suspended'; readonly version: number },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.tenants.updateTenantLifecycle(id, body.version, body.lifecycle),
      correlationId,
    );
  }
}

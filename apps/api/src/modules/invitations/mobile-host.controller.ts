import { Controller, Get, Headers, Inject } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { PostgresMobileHostService } from '../../adapters/postgresql/mobile-host.service.js';

@Controller('mobile/host-context')
export class MobileHostController {
  constructor(
    @Inject(PostgresMobileHostService)
    private readonly hosts: PostgresMobileHostService,
  ) {}

  @Get()
  async context(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.hosts.context({
        tenantId: required(tenantId, 'TENANT_CONTEXT_REQUIRED'),
        actorId: required(actorId, 'ACTOR_CONTEXT_REQUIRED'),
        permissions: list(permissions),
        organizationIds: list(organizationIds),
      }),
      correlationId,
    );
  }
}

function list(value: string | undefined): string[] {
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

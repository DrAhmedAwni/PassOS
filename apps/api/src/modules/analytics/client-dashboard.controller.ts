import { Controller, Get, Headers, Inject } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { PostgresClientDashboardService } from '../../adapters/postgresql/client-dashboard.service.js';

@Controller('client/dashboard')
export class ClientDashboardController {
  constructor(
    @Inject(PostgresClientDashboardService)
    private readonly dashboard: PostgresClientDashboardService,
  ) {}

  @Get()
  async overview(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.dashboard.overview({
        tenantId,
        permissions: split(permissions),
        organizationIds: split(organizationIds),
      }),
      correlationId,
    );
  }
}

function split(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

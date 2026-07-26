import { BadRequestException, Controller, Get, Headers, Inject, Query } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { PostgresOperationalReadService } from '../../adapters/postgresql/operational-read.service.js';

@Controller('movements')
export class MovementsController {
  constructor(
    @Inject(PostgresOperationalReadService)
    private readonly operations: PostgresOperationalReadService,
  ) {}

  @Get()
  async list(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-tenant-permissions') permissions: string | undefined,
    @Headers('x-authorized-organization-ids') organizationIds: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Query('cursor') cursor?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const verifiedTenant = tenantId?.trim();
    if (verifiedTenant === undefined || verifiedTenant.length === 0) {
      throw new BadRequestException();
    }
    return createSuccessEnvelope(
      await this.operations.movements(
        {
          tenantId: verifiedTenant,
          permissions: split(permissions),
          organizationIds: split(organizationIds),
        },
        {
          ...(cursor === undefined ? {} : { cursor }),
          ...(from === undefined ? {} : { from }),
          ...(to === undefined ? {} : { to }),
        },
      ),
      correlationId,
    );
  }
}

function split(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

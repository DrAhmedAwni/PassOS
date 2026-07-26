import { Controller, Get, Headers, Inject, Query } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { PostgresOperationalReadService } from '../../adapters/postgresql/operational-read.service.js';

@Controller('audit-events')
export class AuditController {
  constructor(
    @Inject(PostgresOperationalReadService)
    private readonly operations: PostgresOperationalReadService,
  ) {}

  @Get()
  async list(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-tenant-permissions') permissions: string | undefined,
    @Headers('x-authorized-organization-ids') organizationIds: string | undefined,
    @Headers('x-correlation-id') responseCorrelationId = 'server-generated',
    @Query('siteId') siteId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('cursor') cursor?: string,
    @Query('correlationId') correlationId?: string,
  ) {
    return createSuccessEnvelope(
      await this.operations.audit(
        {
          tenantId,
          permissions: split(permissions),
          organizationIds: split(organizationIds),
        },
        {
          ...(siteId === undefined ? {} : { siteId }),
          ...(from === undefined ? {} : { from }),
          ...(to === undefined ? {} : { to }),
          ...(cursor === undefined ? {} : { cursor }),
          ...(correlationId === undefined ? {} : { correlationId }),
        },
      ),
      responseCorrelationId,
    );
  }
}

function split(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

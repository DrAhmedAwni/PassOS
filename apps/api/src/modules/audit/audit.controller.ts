import { Controller, Get, Headers, Inject, Query } from '@nestjs/common';
import { Us2ApplicationService } from '../us2-application.service.js';
import { authority } from '../reporting/reporting.controller.js';
@Controller('audit-events')
export class AuditController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}
  @Get()
  list(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-authorized-site-ids') sites: string,
    @Headers('x-sensitive-field-permissions') fields: string | undefined,
    @Query('siteId') siteId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('correlationId') correlationId?: string,
  ) {
    return this.application.reporting.audit(
      {
        ...authority(tenantId, actorId, sites, ['audit:view']),
        sensitiveFields: fields?.split(',') ?? [],
      },
      { siteIds: [siteId], from, to, timezone: 'UTC', ...(correlationId ? { correlationId } : {}) },
    );
  }
}

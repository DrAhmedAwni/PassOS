import { Controller, Get, Headers, Inject, Param, Post, Query } from '@nestjs/common';
import { Us2ApplicationService } from '../us2-application.service.js';
@Controller()
export class ReportingController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}
  @Get('reports/:reportType')
  report(
    @Param('reportType') _type: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-authorized-site-ids') sites: string,
    @Query('siteId') siteId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('timezone') timezone = 'UTC',
    @Query('cursor') cursor?: string,
  ) {
    return this.application.reporting.query(authority(tenantId, actorId, sites, ['reports:view']), {
      siteIds: [siteId],
      from,
      to,
      timezone,
      ...(cursor ? { cursor } : {}),
    });
  }
  @Post('report-exports')
  export(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-authorized-site-ids') sites: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Query('siteId') siteId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('timezone') timezone = 'UTC',
  ) {
    return this.application.reporting.requestExport(
      { ...authority(tenantId, actorId, sites, ['reports:export']), stepUpAt },
      { siteIds: [siteId], from, to, timezone },
      new Date().toISOString(),
    );
  }
}
export function authority(
  tenantId: string,
  actorId: string,
  sites: string,
  permissions: readonly string[],
) {
  return {
    tenantId,
    actorId,
    permissions,
    siteIds: sites.split(',').map((v) => v.trim()),
    sensitiveFields: [],
  };
}

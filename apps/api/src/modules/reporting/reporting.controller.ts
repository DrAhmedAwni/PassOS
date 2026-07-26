import { Controller, Get, Headers, Inject, Param, Post, Query } from '@nestjs/common';

import { PostgresReportingService } from '../../adapters/postgresql/reporting.service.js';

@Controller()
export class ReportingController {
  constructor(
    @Inject(PostgresReportingService)
    private readonly reporting: PostgresReportingService,
  ) {}

  @Get('reports/:reportType')
  async report(
    @Param('reportType') reportType: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Query('siteId') siteId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('timezone') timezone = 'UTC',
    @Query('cursor') cursor?: string,
  ) {
    return this.reporting.report(reportAuthority(tenantId, actorId, permissions, organizationIds), {
      reportType,
      siteIds: [siteId],
      from,
      to,
      timezone,
      ...(cursor ? { cursor } : {}),
    });
  }

  @Post('report-exports')
  async export(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Query('siteId') siteId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Query('timezone') timezone = 'UTC',
    @Query('reportType') reportType = 'access-operations',
  ) {
    return this.reporting.requestExport(
      {
        ...reportAuthority(tenantId, actorId, permissions, organizationIds),
        stepUpAt,
      },
      { reportType, siteIds: [siteId], from, to, timezone, correlationId },
    );
  }
}

function reportAuthority(
  tenantId: string,
  actorId: string,
  permissions: string,
  organizationIds: string,
) {
  return {
    tenantId,
    actorId,
    permissions: split(permissions),
    organizationIds: split(organizationIds),
  };
}

function split(value: string): string[] {
  return value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

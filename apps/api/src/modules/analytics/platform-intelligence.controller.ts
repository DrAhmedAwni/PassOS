import { Body, Controller, Get, Headers, Inject, Param, Post } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { PostgresPlatformIntelligenceService } from '../../adapters/postgresql/platform-intelligence.service.js';
import type { PlatformAnalyticsAuthority } from '../../adapters/postgresql/platform-analytics.service.js';
import { PlatformRoute } from '../../platform/authentication/authentication.decorators.js';

@Controller('platform/intelligence')
@PlatformRoute()
export class PlatformIntelligenceController {
  constructor(
    @Inject(PostgresPlatformIntelligenceService)
    private readonly intelligence: PostgresPlatformIntelligenceService,
  ) {}

  @Get('overview')
  async overview(
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.intelligence.overview(authority(actorId, permissions)),
      correlationId,
    );
  }

  @Post('billing/tenants/:tenantId/profile')
  async billingProfile(
    @Param('tenantId') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      currency: string;
      billingCycle: 'monthly' | 'annual';
      basePriceMinor: number;
      passUnitPriceMinor: number;
      scanUnitPriceMinor: number;
      taxBasisPoints: number;
    },
  ) {
    return createSuccessEnvelope(
      await this.intelligence.configureBilling(authority(actorId, permissions), tenantId, body),
      correlationId,
    );
  }

  @Post('billing/tenants/:tenantId/invoices')
  async invoice(
    @Param('tenantId') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: { periodStart: string; periodEnd: string; issue: boolean },
  ) {
    return createSuccessEnvelope(
      await this.intelligence.createInvoice(authority(actorId, permissions), tenantId, body),
      correlationId,
    );
  }

  @Post('analytics-schedules')
  async schedule(
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      name: string;
      tenantId?: string;
      cadence: 'daily' | 'weekly' | 'monthly';
      format: 'csv' | 'json';
      recipients: string[];
    },
  ) {
    return createSuccessEnvelope(
      await this.intelligence.createSchedule(authority(actorId, permissions), body),
      correlationId,
    );
  }

  @Post('analytics-schedules/:scheduleId/:status')
  async scheduleStatus(
    @Param('scheduleId') scheduleId: string,
    @Param('status') status: 'active' | 'paused',
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.intelligence.setScheduleStatus(
        authority(actorId, permissions),
        scheduleId,
        status,
      ),
      correlationId,
    );
  }

  @Post('analytics-exports')
  async runExport(
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: { tenantId?: string; format: 'csv' | 'json' },
  ) {
    return createSuccessEnvelope(
      await this.intelligence.runExport(authority(actorId, permissions), body),
      correlationId,
    );
  }

  @Get('analytics-exports/:exportId')
  async exportContent(
    @Param('exportId') exportId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.intelligence.exportContent(authority(actorId, permissions), exportId),
      correlationId,
    );
  }
}

function authority(actorId: string, permissions: string): PlatformAnalyticsAuthority {
  return {
    actorId,
    permissions: permissions
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  };
}

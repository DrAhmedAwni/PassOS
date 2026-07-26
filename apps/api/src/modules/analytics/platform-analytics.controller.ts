import { Controller, Get, Headers, Inject, Query } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import {
  PostgresPlatformAnalyticsService,
  type PlatformAnalyticsAuthority,
} from '../../adapters/postgresql/platform-analytics.service.js';
import { PlatformRoute } from '../../platform/authentication/authentication.decorators.js';

@Controller('platform/analytics')
@PlatformRoute()
export class PlatformAnalyticsController {
  constructor(
    @Inject(PostgresPlatformAnalyticsService)
    private readonly analytics: PostgresPlatformAnalyticsService,
  ) {}

  @Get('overview')
  async overview(
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Query('from') from = startOfLastThirtyDays(),
    @Query('to') to = new Date().toISOString(),
    @Query('tenantId') tenantId?: string,
  ) {
    return createSuccessEnvelope(
      await this.analytics.overview(authority(actorId, permissions), {
        from,
        to,
        ...(tenantId === undefined ? {} : { tenantId }),
      }),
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

function startOfLastThirtyDays(): string {
  return new Date(Date.now() - 30 * 24 * 60 * 60_000).toISOString();
}

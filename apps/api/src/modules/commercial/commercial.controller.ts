import { Body, Controller, Get, Headers, Inject, Param, Post, Query } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import {
  PostgresCommercialService,
  type CommercialAuthority,
} from '../../adapters/postgresql/commercial.service.js';
import { PlatformRoute } from '../../platform/authentication/authentication.decorators.js';

@Controller('platform/commercial')
@PlatformRoute()
export class CommercialController {
  constructor(
    @Inject(PostgresCommercialService)
    private readonly commercial: PostgresCommercialService,
  ) {}

  @Post('tenants/:tenantId/provision')
  async provision(
    @Param('tenantId') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      supportTier: 'standard' | 'priority' | 'enterprise';
      packageLines: { capability: string; quantity: number }[];
      providerReference?: string;
    },
  ) {
    return createSuccessEnvelope(
      await this.commercial.provision(authority(actorId, permissions), tenantId, body),
      correlationId,
    );
  }

  @Get('tenants/:tenantId/summary')
  async summary(
    @Param('tenantId') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.commercial.summary(authority(actorId, permissions), tenantId),
      correlationId,
    );
  }

  @Get('tenants/:tenantId/entitlements')
  async entitlements(
    @Param('tenantId') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Query('at') at = new Date().toISOString(),
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.commercial.resolve(authority(actorId, permissions), tenantId, at),
      correlationId,
    );
  }

  @Post('tenants/:tenantId/usage')
  async usage(
    @Param('tenantId') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('idempotency-key') idempotencyKey: string,
    @Body()
    body: { capability: string; quantity: number; correctsEventId?: string },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.commercial.meter(authority(actorId, permissions), tenantId, {
        ...body,
        idempotencyKey,
      }),
      correlationId,
    );
  }

  @Post('tenants/:tenantId/impact-preview')
  async preview(
    @Param('tenantId') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      state: 'provisioning' | 'active' | 'limited' | 'suspended' | 'offboarding' | 'ended';
    },
  ) {
    return createSuccessEnvelope(
      await this.commercial.impactPreview(authority(actorId, permissions), tenantId, body.state),
      correlationId,
    );
  }

  @Post('tenants/:tenantId/provider-state')
  async providerState(
    @Param('tenantId') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      status: 'active' | 'grace' | 'limited' | 'suspended' | 'ended';
      providerReference?: string;
      graceUntil?: string;
    },
  ) {
    return createSuccessEnvelope(
      await this.commercial.recordProviderState(authority(actorId, permissions), tenantId, body),
      correlationId,
    );
  }

  @Post('tenants/:tenantId/lifecycle/:state')
  async lifecycle(
    @Param('tenantId') tenantId: string,
    @Param('state')
    state: 'provisioning' | 'active' | 'limited' | 'suspended' | 'offboarding' | 'ended',
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Body() body: { reasonCode: string },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.commercial.transition(authority(actorId, permissions), tenantId, {
        state,
        reasonCode: body.reasonCode,
      }),
      correlationId,
    );
  }

  @Get('audit')
  async audit(
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Query('tenantId') tenantId?: string,
  ) {
    return createSuccessEnvelope(
      await this.commercial.platformAudit(authority(actorId, permissions), tenantId),
      correlationId,
    );
  }
}

function authority(actorId: string, raw: string): CommercialAuthority {
  return {
    actorId,
    permissions: raw
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  };
}

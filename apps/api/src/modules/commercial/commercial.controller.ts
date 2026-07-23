import { Body, Controller, Get, Headers, Param, Post, Query } from '@nestjs/common';
import { CommercialGovernanceService, InMemoryCommercialRepository } from '@passos/application';

const commercial = new CommercialGovernanceService(new InMemoryCommercialRepository());

@Controller('platform/commercial')
export class CommercialController {
  @Post('tenants/:tenantId/provision')
  provision(
    @Param('tenantId') tenantId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Body()
    body: {
      supportTier: 'standard' | 'priority' | 'enterprise';
      packageLines: { capability: string; quantity: number }[];
      providerReference?: string;
    },
  ) {
    requirePermission(permissions, 'commercial:manage');
    return commercial.provision({ tenantId, ...body, now: new Date().toISOString() });
  }

  @Get('tenants/:tenantId/entitlements')
  entitlements(
    @Param('tenantId') tenantId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Query('at') at = new Date().toISOString(),
  ) {
    requirePermission(permissions, 'commercial:view');
    return commercial.resolve(tenantId, at);
  }

  @Post('tenants/:tenantId/usage')
  usage(
    @Param('tenantId') tenantId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('idempotency-key') idempotencyKey: string,
    @Body()
    body: { capability: string; quantity: number; correctsEventId?: string },
  ) {
    requirePermission(permissions, 'commercial:meter');
    return commercial.meter(
      tenantId,
      body.capability,
      body.quantity,
      idempotencyKey,
      new Date().toISOString(),
      body.correctsEventId,
    );
  }

  @Post('tenants/:tenantId/lifecycle/:state')
  lifecycle(
    @Param('tenantId') tenantId: string,
    @Param('state')
    state: 'provisioning' | 'active' | 'limited' | 'suspended' | 'offboarding' | 'ended',
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-actor-id') actorId: string,
    @Body() body: { reasonCode: string },
  ) {
    requirePermission(permissions, 'commercial:manage');
    return commercial.transition(
      tenantId,
      state,
      body.reasonCode,
      actorId,
      new Date().toISOString(),
    );
  }
}

function requirePermission(raw: string, expected: string) {
  if (!raw?.split(',').includes(expected))
    throw new Error('PLATFORM_COMMERCIAL_PERMISSION_REQUIRED');
}

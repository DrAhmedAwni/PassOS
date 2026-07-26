import { Body, Controller, Get, Headers, Inject, Param, Post, Query } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import {
  PostgresSupportService,
  type SupportAuthority,
  type TenantSupportAuthority,
} from '../../adapters/postgresql/support.service.js';
import { PlatformRoute } from '../../platform/authentication/authentication.decorators.js';

@Controller('platform/support-sessions')
@PlatformRoute()
export class SupportController {
  constructor(
    @Inject(PostgresSupportService)
    private readonly support: PostgresSupportService,
  ) {}

  @Post()
  async request(
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-step-up-at') stepUpAt: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      tenantId: string;
      purpose: string;
      scope: string[];
      allowedActions: string[];
      durationMinutes: number;
    },
  ) {
    return createSuccessEnvelope(
      await this.support.request(authority(actorId, permissions, stepUpAt), body),
      correlationId,
    );
  }

  @Post(':sessionId/enforce')
  async enforce(
    @Param('sessionId') sessionId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-step-up-at') stepUpAt: string | undefined,
    @Body() body: { tenantId: string; scope: string; action: string },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.support.enforce(authority(actorId, permissions, stepUpAt), sessionId, body),
      correlationId,
    );
  }

  @Post(':sessionId/revoke')
  async revoke(
    @Param('sessionId') sessionId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.support.close(authority(actorId, permissions), sessionId, 'revoked'),
      correlationId,
    );
  }

  @Post(':sessionId/end')
  async end(
    @Param('sessionId') sessionId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.support.close(authority(actorId, permissions), sessionId, 'ended'),
      correlationId,
    );
  }

  @Post(':sessionId/extend')
  async extend(
    @Param('sessionId') sessionId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-step-up-at') stepUpAt: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: { durationMinutes: number },
  ) {
    return createSuccessEnvelope(
      await this.support.extend(
        authority(actorId, permissions, stepUpAt),
        sessionId,
        body.durationMinutes,
      ),
      correlationId,
    );
  }

  @Get()
  async list(
    @Query('tenantId') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.support.list(authority(actorId, permissions), tenantId),
      correlationId,
    );
  }

  @Get('audit')
  async audit(
    @Query('tenantId') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.support.audit(authority(actorId, permissions), tenantId),
      correlationId,
    );
  }
}

@Controller('tenant/support-sessions')
export class TenantSupportController {
  constructor(
    @Inject(PostgresSupportService)
    private readonly support: PostgresSupportService,
  ) {}

  @Get()
  async list(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.support.list(tenantAuthority(actorId, permissions, tenantId), tenantId),
      correlationId,
    );
  }

  @Post(':sessionId/approve')
  async approve(
    @Param('sessionId') sessionId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.support.approve(tenantAuthority(actorId, permissions, tenantId), sessionId),
      correlationId,
    );
  }

  @Post(':sessionId/reject')
  async reject(
    @Param('sessionId') sessionId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.support.reject(tenantAuthority(actorId, permissions, tenantId), sessionId),
      correlationId,
    );
  }

  @Post(':sessionId/revoke')
  async revoke(
    @Param('sessionId') sessionId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.support.revokeByTenant(tenantAuthority(actorId, permissions, tenantId), sessionId),
      correlationId,
    );
  }
}

function authority(actorId: string, rawPermissions: string, stepUpAt?: string): SupportAuthority {
  return {
    actorId,
    permissions: rawPermissions
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
    ...(stepUpAt === undefined ? {} : { stepUpAt }),
  };
}

function tenantAuthority(
  actorId: string,
  rawPermissions: string,
  tenantId: string,
): TenantSupportAuthority {
  return { ...authority(actorId, rawPermissions), tenantId };
}

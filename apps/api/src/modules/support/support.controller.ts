import { Body, Controller, Get, Headers, Param, Post, Query } from '@nestjs/common';
import { InMemorySupportSessionRepository, SupportSessionService } from '@passos/application';

const support = new SupportSessionService(new InMemorySupportSessionRepository());

@Controller('platform/support-sessions')
export class SupportController {
  @Post()
  request(
    @Headers('x-actor-id') platformActorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Body()
    body: {
      tenantId: string;
      purpose: string;
      scope: string[];
      allowedActions: string[];
      durationMinutes: number;
    },
  ) {
    return support.request(authority(platformActorId, permissions, stepUpAt), body, now());
  }

  @Post(':sessionId/approve')
  approve(
    @Param('sessionId') sessionId: string,
    @Headers('x-tenant-actor-id') tenantActorId: string,
    @Headers('x-tenant-permissions') permissions: string,
  ) {
    return support.approve(sessionId, tenantActorId, split(permissions), now());
  }

  @Post(':sessionId/enforce')
  enforce(
    @Param('sessionId') sessionId: string,
    @Headers('x-actor-id') platformActorId: string,
    @Headers('x-platform-permissions') permissions: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Body() body: { tenantId: string; scope: string; action: string },
  ) {
    return support.enforce(
      sessionId,
      authority(platformActorId, permissions, stepUpAt),
      body.tenantId,
      body.scope,
      body.action,
      now(),
    );
  }

  @Post(':sessionId/revoke')
  revoke(@Param('sessionId') sessionId: string, @Headers('x-tenant-actor-id') actorId: string) {
    return support.revoke(sessionId, actorId, now());
  }

  @Post(':sessionId/end')
  end(@Param('sessionId') sessionId: string, @Headers('x-actor-id') actorId: string) {
    return support.end(sessionId, actorId, now());
  }

  @Get()
  visible(
    @Query('tenantId') tenantId: string,
    @Headers('x-tenant-permissions') permissions: string,
  ) {
    if (!split(permissions).includes('support:view'))
      throw new Error('TENANT_SUPPORT_VIEW_REQUIRED');
    return support.visible(tenantId, now());
  }
}

function authority(platformActorId: string, rawPermissions: string, stepUpAt: string) {
  return { platformActorId, platformPermissions: split(rawPermissions), stepUpAt };
}
function split(value: string) {
  return value?.split(',').map((item) => item.trim()) ?? [];
}
function now() {
  return new Date().toISOString();
}

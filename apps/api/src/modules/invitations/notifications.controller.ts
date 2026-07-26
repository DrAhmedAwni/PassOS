import { Controller, Get, Headers, Inject, Param, Post, Query } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import {
  PostgresNotificationService,
  type NotificationAuthority,
} from '../../adapters/postgresql/notification.service.js';

@Controller('notifications')
export class NotificationsController {
  constructor(
    @Inject(PostgresNotificationService)
    private readonly notifications: PostgresNotificationService,
  ) {}

  @Get()
  async list(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Query('passId') passId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.notifications.list(authority(tenantId, actorId, permissions), passId),
      correlationId,
    );
  }

  @Post(':notificationId/retry')
  async retry(
    @Param('notificationId') notificationId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.notifications.retry(authority(tenantId, actorId, permissions), {
        notificationId,
        idempotencyKey: required(idempotencyKey, 'IDEMPOTENCY_KEY_REQUIRED'),
        correlationId,
      }),
      correlationId,
    );
  }
}

function authority(
  tenantId: string | undefined,
  actorId: string,
  permissions: string,
): NotificationAuthority {
  return {
    tenantId: required(tenantId, 'TENANT_CONTEXT_REQUIRED'),
    actorId: required(actorId, 'ACTOR_CONTEXT_REQUIRED'),
    permissions: permissions
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
  };
}

function required(value: string | undefined, code: string): string {
  if (value === undefined || value.trim().length < 8) throw new Error(code);
  return value.trim();
}

import { Controller, Headers, Inject, Param, Post } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { Us2ApplicationService } from '../us2-application.service.js';

@Controller('notifications')
export class NotificationsController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

  @Post(':notificationId/retry')
  retry(
    @Param('notificationId') notificationId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-actor-id') actorId = 'authenticated-host',
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    if (tenantId === undefined || tenantId.trim().length === 0) {
      throw new Error('TENANT_CONTEXT_REQUIRED');
    }
    if (idempotencyKey === undefined || idempotencyKey.trim().length < 8) {
      throw new Error('IDEMPOTENCY_KEY_REQUIRED');
    }
    return createSuccessEnvelope(
      this.application.invitations.retryDelivery(
        tenantId,
        notificationId,
        idempotencyKey,
        actorId,
        correlationId,
      ),
      correlationId,
    );
  }
}

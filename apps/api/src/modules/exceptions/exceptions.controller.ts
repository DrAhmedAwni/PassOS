import { Body, Controller, Headers, Inject, Param, Post } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import {
  PostgresExceptionService,
  type IncidentInput,
} from '../../adapters/postgresql/exception.service.js';

@Controller()
export class ExceptionsController {
  constructor(
    @Inject(PostgresExceptionService)
    private readonly exceptions: PostgresExceptionService,
  ) {}

  @Post('reviews/:reviewId/outcomes')
  async decide(
    @Param('reviewId') reviewCaseId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: { action: 'allow-once' | 'deny'; reason: string; approverId?: string },
  ) {
    return createSuccessEnvelope(
      await this.exceptions.decideReview(
        authority(tenantId, actorId, permissions, organizationIds, stepUpAt),
        { reviewCaseId, ...body, correlationId },
      ),
      correlationId,
    );
  }

  @Post('incidents')
  async incident(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: Omit<IncidentInput, 'correlationId'>,
  ) {
    return createSuccessEnvelope(
      await this.exceptions.captureIncident(
        authority(tenantId, actorId, permissions, organizationIds),
        { ...body, correlationId },
      ),
      correlationId,
    );
  }
}

function authority(
  tenantId: string,
  actorId: string,
  permissions: string,
  organizationIds: string,
  stepUpAt?: string,
) {
  return {
    tenantId,
    actorId,
    permissions: list(permissions),
    organizationIds: list(organizationIds),
    ...(stepUpAt === undefined ? {} : { stepUpAt }),
  };
}

function list(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

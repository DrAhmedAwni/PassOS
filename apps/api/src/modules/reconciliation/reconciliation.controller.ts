import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import type { CorrectionAction } from '@passos/domain';
import { createSuccessEnvelope } from '@passos/api-contracts';

import {
  PostgresReconciliationService,
  type ReconciliationAuthority,
} from '../../adapters/postgresql/reconciliation.service.js';

@Controller('reconciliation-cases')
export class ReconciliationController {
  constructor(
    @Inject(PostgresReconciliationService)
    private readonly reconciliation: PostgresReconciliationService,
  ) {}

  @Get()
  async list(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Query('siteId') siteId: string,
    @Query('cursor') cursor?: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.reconciliation.list(
        authority(tenantId, actorId, permissions, organizationIds, stepUpAt),
        {
          siteId: required(siteId),
          ...(cursor === undefined ? {} : { cursor }),
        },
      ),
      correlationId,
    );
  }

  @Post(':caseId/corrections')
  async correct(
    @Param('caseId') caseId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Headers('idempotency-key') idempotencyKey: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      action: CorrectionAction;
      reasonCode: string;
      rationale: string;
      previewVersion: number;
      occurredAt: string;
    },
  ) {
    return createSuccessEnvelope(
      await this.reconciliation.correct(
        authority(tenantId, actorId, permissions, organizationIds, stepUpAt),
        {
          caseId,
          action: body.action,
          reasonCode: required(body.reasonCode),
          rationale: required(body.rationale),
          previewVersion: body.previewVersion,
          idempotencyKey: required(idempotencyKey),
          occurredAt: body.occurredAt,
          correlationId,
        },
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
  stepUpAt: string,
): ReconciliationAuthority {
  return {
    tenantId: required(tenantId),
    actorId: required(actorId),
    permissions: required(permissions)
      .split(',')
      .map((item) => item.trim()),
    organizationIds: required(organizationIds)
      .split(',')
      .map((item) => item.trim()),
    stepUpAt: required(stepUpAt),
  };
}

function required(value: string | undefined): string {
  const normalized = value?.trim();
  if (normalized === undefined || normalized.length === 0) throw new BadRequestException();
  return normalized;
}

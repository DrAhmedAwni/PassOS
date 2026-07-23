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

import { Us2ApplicationService } from '../us2-application.service.js';

@Controller('reconciliation-cases')
export class ReconciliationController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

  @Get()
  list(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-authorized-site-ids') sites: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Query('siteId') siteId: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.application.reconciliation.list(authority(tenantId, actorId, sites, stepUpAt), {
      siteId: required(siteId),
      ...(cursor === undefined ? {} : { cursor }),
    });
  }

  @Post(':caseId/corrections')
  correct(
    @Param('caseId') caseId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-authorized-site-ids') sites: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Headers('idempotency-key') idempotencyKey: string,
    @Body()
    body: {
      action: CorrectionAction;
      reasonCode: string;
      rationale: string;
      previewVersion: number;
      occurredAt: string;
    },
  ) {
    return this.application.reconciliation.correct(authority(tenantId, actorId, sites, stepUpAt), {
      caseId,
      action: body.action,
      reasonCode: required(body.reasonCode),
      rationale: required(body.rationale),
      previewVersion: body.previewVersion,
      idempotencyKey: required(idempotencyKey),
      occurredAt: body.occurredAt,
      now: new Date().toISOString(),
    });
  }
}

function authority(tenantId: string, actorId: string, sites: string, stepUpAt: string) {
  return {
    tenantId: required(tenantId),
    actorId: required(actorId),
    siteIds: required(sites)
      .split(',')
      .map((item) => item.trim()),
    permissions: ['reconciliation:correct'],
    stepUpAt: required(stepUpAt),
  };
}

function required(value: string | undefined): string {
  const normalized = value?.trim();
  if (normalized === undefined || normalized.length === 0) throw new BadRequestException();
  return normalized;
}

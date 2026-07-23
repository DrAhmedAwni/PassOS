import { Body, Controller, Headers, Inject, Param, Post } from '@nestjs/common';
import { Us2ApplicationService } from '../us2-application.service.js';

@Controller()
export class ExceptionsController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

  @Post('reviews/:reviewId/outcomes')
  decide(
    @Param('reviewId') reviewCaseId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-authorized-site-ids') sites: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Body() body: { action: 'allow-once' | 'deny'; reason: string; approverId?: string },
  ) {
    return this.application.exceptions.decideReview(
      authority(tenantId, actorId, sites, stepUpAt, ['reviews:decide']),
      { reviewCaseId, ...body, now: new Date().toISOString() },
    );
  }

  @Post('incidents')
  incident(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-authorized-site-ids') sites: string,
    @Body() body: Parameters<Us2ApplicationService['exceptions']['captureIncident']>[1],
  ) {
    return this.application.exceptions.captureIncident(
      authority(tenantId, actorId, sites, undefined, ['incidents:create']),
      { ...body, now: new Date().toISOString() },
    );
  }
}

function authority(
  tenantId: string,
  actorId: string,
  sites: string,
  stepUpAt: string | undefined,
  permissions: readonly string[],
) {
  return {
    tenantId,
    actorId,
    siteIds: sites.split(',').map((item) => item.trim()),
    permissions,
    ...(stepUpAt === undefined ? {} : { stepUpAt }),
  };
}

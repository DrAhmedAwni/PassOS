import { Body, Controller, Headers, Inject, Param, Post } from '@nestjs/common';
import type { DeviceAssignment } from '@passos/domain';

import { Us2ApplicationService } from '../us2-application.service.js';

@Controller('scanner-devices')
export class ScannerDevicesController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

  @Post('enrollments')
  issue(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-authorized-site-ids') siteIds: string,
    @Headers('x-step-up-at') stepUpAt: string,
  ) {
    return this.application.deviceEnrollments.issue(
      authority(tenantId, actorId, siteIds, stepUpAt),
      { now: new Date().toISOString() },
    );
  }

  @Post('enrollments/:enrollmentId/decision')
  decide(
    @Param('enrollmentId') enrollmentId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-authorized-site-ids') siteIds: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Body()
    body: {
      decision: 'approve' | 'reject';
      reason: string;
      assignment: DeviceAssignment;
      minimumAppVersion: string;
      offlineEligible: boolean;
    },
  ) {
    return this.application.deviceEnrollments.decide(
      authority(tenantId, actorId, siteIds, stepUpAt),
      { enrollmentId, ...body, now: new Date().toISOString() },
    );
  }

  @Post(':deviceId/revoke')
  revoke(
    @Param('deviceId') deviceId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-authorized-site-ids') siteIds: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Body() body: { reason: string },
  ) {
    return this.application.deviceEnrollments.revoke(
      authority(tenantId, actorId, siteIds, stepUpAt),
      { deviceId, reason: body.reason, now: new Date().toISOString() },
    );
  }
}

function authority(tenantId: string, actorId: string, sites: string, stepUpAt: string) {
  return {
    tenantId,
    actorId,
    permissions: ['scanner-devices:manage'],
    siteIds: sites.split(',').map((item) => item.trim()),
    stepUpAt,
  };
}

import { Body, Controller, Headers, Inject, Param, Post } from '@nestjs/common';
import type { ShiftContext } from '@passos/domain';

import { Us2ApplicationService } from '../us2-application.service.js';

@Controller('operator-shifts')
export class OperatorShiftsController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

  @Post()
  start(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-operator-id') operatorId: string,
    @Headers('x-operator-authenticated-at') authenticatedAt: string,
    @Headers('x-operator-session-expires-at') expiresAt: string,
    @Body()
    body: {
      assignmentId: string;
      deviceId: string;
      context: ShiftContext;
      deviceApproved: boolean;
      deviceUpdateBlocked: boolean;
      bundleValid: boolean;
      unresolvedQueueReferences?: readonly string[];
      unresolvedIncidentReferences?: readonly string[];
    },
  ) {
    return this.application.operatorShifts.start({
      session: operatorSession(tenantId, operatorId, authenticatedAt, expiresAt),
      ...body,
      now: new Date().toISOString(),
    });
  }

  @Post(':shiftId/handoff')
  handoff(
    @Param('shiftId') shiftId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-receiving-operator-id') operatorId: string,
    @Headers('x-operator-authenticated-at') authenticatedAt: string,
    @Headers('x-operator-session-expires-at') expiresAt: string,
    @Body() body: { receivingAssignmentId: string },
  ) {
    return this.application.operatorShifts.handoff({
      tenantId,
      shiftId,
      receivingSession: operatorSession(tenantId, operatorId, authenticatedAt, expiresAt),
      receivingAssignmentId: body.receivingAssignmentId,
      now: new Date().toISOString(),
    });
  }

  @Post(':shiftId/end')
  end(
    @Param('shiftId') shiftId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Body()
    body: {
      force: boolean;
      reason: string;
      scanCount: number;
      movementCount: number;
    },
  ) {
    return this.application.operatorShifts.end({
      tenantId,
      shiftId,
      actorId,
      permissions: permissions.split(',').map((item) => item.trim()),
      ...body,
      now: new Date().toISOString(),
    });
  }
}

function operatorSession(
  tenantId: string,
  operatorId: string,
  authenticatedAt: string,
  expiresAt: string,
) {
  return {
    tenantId,
    operatorId,
    authenticatedAt,
    expiresAt,
    permissions: ['scanner:operate'],
  };
}

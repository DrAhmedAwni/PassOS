import { Body, Controller, Get, Headers, Inject, Param, Post } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';
import type { ScannerOperatorAssignment, ShiftContext } from '@passos/domain';

import { PostgresOperatorShiftService } from '../../adapters/postgresql/operator-shift.service.js';
import { PostgresScannerDeviceService } from '../../adapters/postgresql/scanner-device.service.js';
import { verifyDeviceProof } from '../scanner-devices/device-proof.js';

@Controller('operator-shifts')
export class OperatorShiftsController {
  constructor(
    @Inject(PostgresOperatorShiftService)
    private readonly shifts: PostgresOperatorShiftService,
    @Inject(PostgresScannerDeviceService)
    private readonly devices: PostgresScannerDeviceService,
  ) {}

  @Get('assignments')
  async listAssignments(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-site-ids') siteIds: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const assignments = await this.shifts.listAssignments({
      tenantId,
      actorId,
      permissions: list(permissions),
      siteIds: list(siteIds),
      stepUpAt,
    });
    return createSuccessEnvelope(assignments, correlationId);
  }

  @Post('assignments')
  createAssignment(
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-site-ids') siteIds: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Body()
    body: Omit<ScannerOperatorAssignment, 'id' | 'tenantId' | 'status'>,
  ) {
    return this.shifts
      .createAssignment(
        {
          tenantId,
          actorId,
          permissions: list(permissions),
          siteIds: list(siteIds),
          stepUpAt,
        },
        body,
      )
      .then((result) => createSuccessEnvelope(result, correlationId));
  }

  @Post()
  async start(
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-operator-id') operatorId: string,
    @Headers('x-operator-authenticated-at') authenticatedAt: string,
    @Headers('x-operator-session-expires-at') expiresAt: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-device-proof') deviceProof: string,
    @Body()
    body: {
      assignmentId: string;
      deviceId: string;
      context: ShiftContext;
      unresolvedQueueReferences?: readonly string[];
      unresolvedIncidentReferences?: readonly string[];
    },
  ) {
    const now = new Date().toISOString();
    await verifyDeviceProof(this.devices, {
      encodedProof: deviceProof,
      tenantId,
      deviceId: body.deviceId,
      accessPointId: body.context.accessPointId,
      direction: body.context.direction,
      now,
    });
    const shift = await this.shifts.start({
      session: operatorSession(tenantId, operatorId, authenticatedAt, expiresAt, list(permissions)),
      ...body,
      now,
    });
    return createSuccessEnvelope(shift, correlationId);
  }

  @Post(':shiftId/handoff')
  async handoff(
    @Param('shiftId') shiftId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-receiving-operator-id') operatorId: string,
    @Headers('x-operator-authenticated-at') authenticatedAt: string,
    @Headers('x-operator-session-expires-at') expiresAt: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-device-proof') deviceProof: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      receivingAssignmentId: string;
      deviceId: string;
      context: ShiftContext;
    },
  ) {
    const now = new Date().toISOString();
    await verifyDeviceProof(this.devices, {
      encodedProof: deviceProof,
      tenantId,
      deviceId: body.deviceId,
      accessPointId: body.context.accessPointId,
      direction: body.context.direction,
      now,
    });
    return createSuccessEnvelope(
      await this.shifts.handoff({
        session: operatorSession(
          tenantId,
          operatorId,
          authenticatedAt,
          expiresAt,
          list(permissions),
        ),
        outgoingShiftId: shiftId,
        ...body,
        now,
      }),
      correlationId,
    );
  }

  @Post(':shiftId/end')
  async end(
    @Headers('x-correlation-id') correlationId = 'server-generated',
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
    const shift = await this.shifts.end({
      tenantId,
      shiftId,
      actorId,
      permissions: permissions.split(',').map((item) => item.trim()),
      ...body,
      now: new Date().toISOString(),
    });
    return createSuccessEnvelope(shift, correlationId);
  }
}

function operatorSession(
  tenantId: string,
  operatorId: string,
  authenticatedAt: string,
  expiresAt: string,
  permissions: readonly string[] = ['scanner:operate'],
) {
  return {
    tenantId,
    operatorId,
    authenticatedAt,
    expiresAt,
    permissions,
  };
}

function list(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

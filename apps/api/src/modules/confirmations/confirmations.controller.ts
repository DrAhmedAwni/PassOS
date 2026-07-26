import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  GoneException,
  Headers,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';
import type { ConfirmationAction } from '@passos/domain';

import { verifyDeviceProof } from '../scanner-devices/device-proof.js';
import { PostgresScannerDeviceService } from '../../adapters/postgresql/scanner-device.service.js';
import { PostgresOperatorShiftService } from '../../adapters/postgresql/operator-shift.service.js';
import { PostgresScanConfirmationService } from '../../adapters/postgresql/scan-confirmation.service.js';

interface ConfirmationBody {
  readonly action: ConfirmationAction;
  readonly clientConfirmationId: string;
  readonly accessPointId: string;
  readonly operatorShiftId: string;
  readonly direction: 'entry' | 'exit';
  readonly confirmedAt?: string;
}

@Controller('scans')
export class ConfirmationsController {
  constructor(
    @Inject(PostgresScannerDeviceService)
    private readonly devices: PostgresScannerDeviceService,
    @Inject(PostgresOperatorShiftService)
    private readonly shifts: PostgresOperatorShiftService,
    @Inject(PostgresScanConfirmationService)
    private readonly scans: PostgresScanConfirmationService,
  ) {}

  @Post(':decisionId/confirmations')
  async confirm(
    @Param('decisionId') decisionId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-device-proof') deviceProof: string | undefined,
    @Headers('x-device-id') deviceId: string | undefined,
    @Headers('x-operator-id') operatorId: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: ConfirmationBody,
  ) {
    const verifiedIdempotency = requireValue(idempotencyKey, 16, 128);
    if (verifiedIdempotency !== body.clientConfirmationId) throw new BadRequestException();
    if (!['ENTRY', 'EXIT', 'DID_NOT_ENTER', 'CANCEL'].includes(body.action)) {
      throw new BadRequestException();
    }
    try {
      const receivedAt = new Date().toISOString();
      const confirmedAt = body.confirmedAt ?? receivedAt;
      const verifiedTenant = requireValue(tenantId, 1, 128);
      const verifiedProof = requireValue(deviceProof, 180, 512);
      const verifiedDeviceId = requireValue(deviceId, 1, 128);
      const verifiedOperatorId = requireValue(operatorId, 1, 128);
      const accessPointId = requireValue(body.accessPointId, 1, 128);
      const operatorShiftId = requireValue(body.operatorShiftId, 1, 128);
      const device = await verifyDeviceProof(this.devices, {
        encodedProof: verifiedProof,
        tenantId: verifiedTenant,
        deviceId: verifiedDeviceId,
        accessPointId,
        direction: body.direction,
        now: receivedAt,
      });
      const shift = await this.shifts.assertActiveContext({
        tenantId: verifiedTenant,
        shiftId: operatorShiftId,
        deviceId: verifiedDeviceId,
        operatorId: verifiedOperatorId,
        accessPointId,
        direction: body.direction,
        now: receivedAt,
      });
      return createSuccessEnvelope(
        await this.scans.confirm(
          {
            tenantId: verifiedTenant,
            organizationId: shift.context.organizationId,
            siteId: shift.context.siteId,
            accessPointId,
            direction: body.direction,
            deviceId: device.id,
            operatorId: verifiedOperatorId,
            operatorShiftId: shift.id,
          },
          {
            decisionId: requireValue(decisionId, 1, 128),
            action: body.action,
            clientConfirmationId: verifiedIdempotency,
            confirmedAt,
            correlationId,
          },
        ),
        correlationId,
      );
    } catch (error) {
      if (error instanceof Error && error.message === 'CONFIRMATION_OPPORTUNITY_EXPIRED') {
        throw new GoneException(error.message);
      }
      if (
        error instanceof Error &&
        [
          'CONFIRMATION_OPPORTUNITY_NOT_AVAILABLE',
          'CONFIRMATION_DIRECTION_MISMATCH',
          'IDEMPOTENCY_KEY_REUSED',
        ].includes(error.message)
      ) {
        throw new ConflictException(error.message);
      }
      throw error;
    }
  }
}

function requireValue(value: string | undefined, minimum: number, maximum: number): string {
  const normalized = value?.trim();
  if (normalized === undefined || normalized.length < minimum || normalized.length > maximum) {
    throw new BadRequestException();
  }
  return normalized;
}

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
import { ConfirmationConflictError } from '@passos/application';
import type { ConfirmationAction } from '@passos/domain';

import { Us2ApplicationService } from '../us2-application.service.js';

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
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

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
      const confirmedAt = body.confirmedAt ?? new Date().toISOString();
      const verifiedTenant = requireValue(tenantId, 1, 128);
      this.application.operatorShifts.assertActiveContext({
        tenantId: verifiedTenant,
        shiftId: requireValue(body.operatorShiftId, 1, 128),
        deviceId: requireValue(deviceId, 1, 128),
        operatorId: requireValue(operatorId, 1, 128),
        accessPointId: requireValue(body.accessPointId, 1, 128),
        direction: body.direction,
        now: confirmedAt,
      });
      return await this.application.confirmations.confirm({
        tenantId: verifiedTenant,
        decisionId: requireValue(decisionId, 1, 128),
        action: body.action,
        clientConfirmationId: verifiedIdempotency,
        deviceProof: requireValue(deviceProof, 16, 512),
        accessPointId: requireValue(body.accessPointId, 1, 128),
        operatorShiftId: requireValue(body.operatorShiftId, 1, 128),
        direction: body.direction,
        confirmedAt,
        correlationId,
      });
    } catch (error) {
      if (error instanceof ConfirmationConflictError) {
        if (error.code === 'CONFIRMATION_OPPORTUNITY_EXPIRED') {
          throw new GoneException(error.code);
        }
        throw new ConflictException(error.code);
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

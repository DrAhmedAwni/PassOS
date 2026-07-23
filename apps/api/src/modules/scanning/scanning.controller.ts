import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Inject,
  PayloadTooLargeException,
  Post,
} from '@nestjs/common';

import { Us2ApplicationService } from '../us2-application.service.js';

const maximumRequestBytes = 2_048;
export const scanValidationTimeoutMs = 5_000;

interface ScanValidationBody {
  readonly presentation: string;
  readonly accessPointId: string;
  readonly operatorShiftId: string;
  readonly clientAttemptId: string;
  readonly direction: 'entry' | 'exit';
  readonly capturedAt?: string;
}

@Controller('scans')
export class ScanningController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

  @Post('validate')
  async validate(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-device-proof') deviceProof: string | undefined,
    @Headers('x-device-id') deviceId: string | undefined,
    @Headers('x-operator-id') operatorId: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: ScanValidationBody,
  ) {
    enforceRequestLimit(body);
    const verifiedTenant = requireValue(tenantId, 1, 128);
    const verifiedProof = requireValue(deviceProof, 16, 512);
    const verifiedIdempotency = requireValue(idempotencyKey, 16, 128);
    if (verifiedIdempotency !== body.clientAttemptId) throw new BadRequestException();
    if (body.direction !== 'entry' && body.direction !== 'exit') {
      throw new BadRequestException();
    }

    const capturedAt = body.capturedAt ?? new Date().toISOString();
    this.application.operatorShifts.assertActiveContext({
      tenantId: verifiedTenant,
      shiftId: requireValue(body.operatorShiftId, 1, 128),
      deviceId: requireValue(deviceId, 1, 128),
      operatorId: requireValue(operatorId, 1, 128),
      accessPointId: requireValue(body.accessPointId, 1, 128),
      direction: body.direction,
      now: capturedAt,
    });
    return this.application.scanning.validate({
      tenantId: verifiedTenant,
      presentation: requireValue(body.presentation, 1, 512),
      accessPointId: requireValue(body.accessPointId, 1, 128),
      operatorShiftId: requireValue(body.operatorShiftId, 1, 128),
      clientAttemptId: verifiedIdempotency,
      deviceProof: verifiedProof,
      direction: body.direction,
      capturedAt,
      correlationId,
    });
  }
}

function enforceRequestLimit(body: ScanValidationBody): void {
  if (Buffer.byteLength(JSON.stringify(body), 'utf8') > maximumRequestBytes) {
    throw new PayloadTooLargeException();
  }
}

function requireValue(value: string | undefined, minimum: number, maximum: number): string {
  const normalized = value?.trim();
  if (normalized === undefined || normalized.length < minimum || normalized.length > maximum) {
    throw new BadRequestException();
  }
  return normalized;
}

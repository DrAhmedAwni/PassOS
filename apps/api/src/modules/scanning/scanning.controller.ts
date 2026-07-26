import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Inject,
  PayloadTooLargeException,
  Post,
} from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { CredentialTokenProvider } from '../../adapters/credentials/credential-token.provider.js';
import { verifyDeviceProof } from '../scanner-devices/device-proof.js';
import { PostgresScannerDeviceService } from '../../adapters/postgresql/scanner-device.service.js';
import { PostgresOperatorShiftService } from '../../adapters/postgresql/operator-shift.service.js';
import { PostgresScanConfirmationService } from '../../adapters/postgresql/scan-confirmation.service.js';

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
  constructor(
    @Inject(CredentialTokenProvider)
    private readonly credentialTokens: CredentialTokenProvider,
    @Inject(PostgresScannerDeviceService)
    private readonly devices: PostgresScannerDeviceService,
    @Inject(PostgresOperatorShiftService)
    private readonly shifts: PostgresOperatorShiftService,
    @Inject(PostgresScanConfirmationService)
    private readonly scans: PostgresScanConfirmationService,
  ) {}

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
    const verifiedProof = requireValue(deviceProof, 180, 512);
    const verifiedIdempotency = requireValue(idempotencyKey, 16, 128);
    if (verifiedIdempotency !== body.clientAttemptId) throw new BadRequestException();
    if (body.direction !== 'entry' && body.direction !== 'exit') {
      throw new BadRequestException();
    }

    const receivedAt = new Date().toISOString();
    const capturedAt = body.capturedAt ?? receivedAt;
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
      await this.scans.validate(
        this.credentialTokens,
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
          presentation: requireValue(body.presentation, 1, 512),
          clientAttemptId: verifiedIdempotency,
          capturedAt,
          correlationId,
        },
      ),
      correlationId,
    );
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

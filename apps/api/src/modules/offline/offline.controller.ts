import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Headers,
  Inject,
  Post,
} from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';
import type { OfflineSyncEvent } from '@passos/domain';

import { PostgresOfflineService } from '../../adapters/postgresql/offline.service.js';
import { PostgresScannerDeviceService } from '../../adapters/postgresql/scanner-device.service.js';
import { verifyDeviceProof } from '../scanner-devices/device-proof.js';

interface OfflineSyncBody {
  readonly deviceId: string;
  readonly events: readonly OfflineSyncEvent[];
}

@Controller()
export class OfflineController {
  constructor(
    @Inject(PostgresOfflineService)
    private readonly offline: PostgresOfflineService,
    @Inject(PostgresScannerDeviceService)
    private readonly devices: PostgresScannerDeviceService,
  ) {}

  @Get('offline-bundles/current')
  async current(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string | undefined,
    @Headers('x-device-id') deviceId: string | undefined,
    @Headers('x-device-proof') deviceProof: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const verifiedTenant = requireValue(tenantId, 1, 128);
    const verifiedDevice = requireValue(deviceId, 1, 128);
    const bundle = await this.offline.current(
      verifiedTenant,
      requireValue(actorId, 1, 128),
      verifiedDevice,
    );
    await verifyDeviceProof(this.devices, {
      encodedProof: requireValue(deviceProof, 16, 2048),
      tenantId: verifiedTenant,
      deviceId: verifiedDevice,
      accessPointId: bundle.accessPointId,
      direction: bundle.direction,
      now: new Date().toISOString(),
    });
    return createSuccessEnvelope(bundle, correlationId);
  }

  @Post('offline-sync-batches')
  async sync(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string | undefined,
    @Headers('x-device-proof') deviceProof: string | undefined,
    @Headers('idempotency-key') batchId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: OfflineSyncBody,
  ) {
    const verifiedTenant = requireValue(tenantId, 1, 128);
    const verifiedActor = requireValue(actorId, 1, 128);
    const verifiedDevice = requireValue(body.deviceId, 1, 128);
    const bundleId = body.events[0]?.bundleId;
    if (bundleId === undefined) throw new BadRequestException();
    const context = await this.offline.bundleContext(
      verifiedTenant,
      verifiedActor,
      verifiedDevice,
      bundleId,
    );
    await verifyDeviceProof(this.devices, {
      encodedProof: requireValue(deviceProof, 16, 2048),
      tenantId: verifiedTenant,
      deviceId: verifiedDevice,
      accessPointId: context.accessPointId,
      direction: context.direction,
      now: new Date().toISOString(),
    });
    const result = await this.offline.sync({
      tenantId: verifiedTenant,
      actorId: verifiedActor,
      deviceId: verifiedDevice,
      batchId: requireValue(batchId, 16, 128),
      events: body.events,
      correlationId,
    });
    if (result.conflicts.length > 0) {
      throw new ConflictException({
        code: 'OFFLINE_SYNC_CONFLICT',
        session: result.session,
        receipts: result.receipts,
        conflicts: result.conflicts,
      });
    }
    return createSuccessEnvelope(result, correlationId);
  }
}

function requireValue(value: string | undefined, minimum: number, maximum: number): string {
  const normalized = value?.trim();
  if (normalized === undefined || normalized.length < minimum || normalized.length > maximum) {
    throw new BadRequestException();
  }
  return normalized;
}

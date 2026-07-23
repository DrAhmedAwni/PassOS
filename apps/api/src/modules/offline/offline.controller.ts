import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Headers,
  Inject,
  NotFoundException,
  Post,
} from '@nestjs/common';
import type { OfflineSyncEvent } from '@passos/domain';

import { Us2ApplicationService } from '../us2-application.service.js';

interface OfflineSyncBody {
  readonly deviceId: string;
  readonly events: readonly OfflineSyncEvent[];
}

@Controller()
export class OfflineController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

  @Get('offline-bundles/current')
  current(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-device-id') deviceId: string | undefined,
    @Headers('x-device-proof') deviceProof: string | undefined,
  ) {
    requireValue(deviceProof, 16, 512);
    const bundle = this.application.offlineRepository.current(
      requireValue(tenantId, 1, 128),
      requireValue(deviceId, 1, 128),
    );
    if (bundle === undefined) throw new NotFoundException('OFFLINE_BUNDLE_NOT_AVAILABLE');
    return bundle;
  }

  @Post('offline-sync-batches')
  sync(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-device-proof') deviceProof: string | undefined,
    @Headers('idempotency-key') batchId: string | undefined,
    @Body() body: OfflineSyncBody,
  ) {
    requireValue(deviceProof, 16, 512);
    const result = this.application.offlineSync.submit({
      tenantId: requireValue(tenantId, 1, 128),
      deviceId: requireValue(body.deviceId, 1, 128),
      batchId: requireValue(batchId, 16, 128),
      events: body.events,
      receivedAt: new Date().toISOString(),
      serverConflicts: new Set(),
    });
    if (result.conflicts.length > 0) {
      throw new ConflictException({
        code: 'OFFLINE_SYNC_CONFLICT',
        session: result.session,
        receipts: result.receipts,
        conflicts: result.conflicts,
      });
    }
    return result;
  }
}

function requireValue(value: string | undefined, minimum: number, maximum: number): string {
  const normalized = value?.trim();
  if (normalized === undefined || normalized.length < minimum || normalized.length > maximum) {
    throw new BadRequestException();
  }
  return normalized;
}

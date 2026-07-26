import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Headers,
  Inject,
  Param,
  PayloadTooLargeException,
  Post,
} from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';
import type { DeviceAssignment } from '@passos/domain';

import { PublicRoute } from '../../platform/authentication/authentication.decorators.js';
import { PostgresScannerDeviceService } from '../../adapters/postgresql/scanner-device.service.js';

const maximumEnrollmentRequestBytes = 2_048;

@Controller('scanner-devices')
export class ScannerDevicesController {
  constructor(
    @Inject(PostgresScannerDeviceService)
    private readonly devices: PostgresScannerDeviceService,
  ) {}

  @Get('enrollments')
  async listEnrollments(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    requireManagementPermission(permissions);
    const enrollments = await this.devices.listEnrollments(tenantId);
    return createSuccessEnvelope(
      enrollments.map((enrollment) => ({
        id: enrollment.id,
        status: enrollment.status,
        requestedAppVersion: enrollment.requestedAppVersion,
        issuedAt: enrollment.issuedAt,
        expiresAt: enrollment.expiresAt,
        submittedAt: enrollment.submittedAt,
        decidedAt: enrollment.decidedAt,
        decisionReason: enrollment.decisionReason,
        deviceId: enrollment.deviceId,
      })),
      correlationId,
    );
  }

  @Get()
  async listDevices(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    requireManagementPermission(permissions);
    const devices = await this.devices.listDevices(tenantId);
    return createSuccessEnvelope(
      devices.map((device) => ({
        id: device.id,
        lifecycle: device.lifecycle,
        integrityState: device.integrityState,
        managedState: device.managedState,
        healthState: device.healthState,
        appVersion: device.appVersion,
        minimumAppVersion: device.minimumAppVersion,
        assignment: device.assignment,
        offlineEligible: device.offlineEligible,
        lastSeenAt: device.lastSeenAt,
        approvedAt: device.approvedAt,
      })),
      correlationId,
    );
  }

  @PublicRoute()
  @Post('enrollments/submit')
  async submit(
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      code: string;
      hardwareId: string;
      publicKeyPem: string;
      encryptionPublicKey: string;
      appVersion: string;
      proofSignature: string;
    },
  ) {
    enforceEnrollmentRequestLimit(body);
    try {
      const enrollment = await this.devices.submit({
        code: enrollmentCode(body.code),
        hardwareId: hardwareId(body.hardwareId),
        publicKeyPem: publicKey(body.publicKeyPem),
        encryptionPublicKey: encryptionPublicKey(body.encryptionPublicKey),
        appVersion: appVersion(body.appVersion),
        proofSignature: proofSignature(body.proofSignature),
        now: new Date().toISOString(),
      });
      return createSuccessEnvelope(
        { enrollmentId: enrollment.id, status: enrollment.status },
        correlationId,
      );
    } catch {
      throw new BadRequestException('DEVICE_ENROLLMENT_REJECTED');
    }
  }

  @PublicRoute()
  @Post('enrollments/status')
  async status(
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: { code: string; hardwareId: string },
  ) {
    enforceEnrollmentRequestLimit(body);
    try {
      const result = await this.devices.status({
        code: enrollmentCode(body.code),
        hardwareId: hardwareId(body.hardwareId),
      });
      return createSuccessEnvelope(
        {
          enrollmentId: result.enrollmentId,
          status: result.status,
          ...(result.device === undefined
            ? {}
            : {
                device: {
                  id: result.device.id,
                  lifecycle: result.device.lifecycle,
                  assignment: result.device.assignment,
                  offlineEligible: result.device.offlineEligible,
                  minimumAppVersion: result.device.minimumAppVersion,
                },
              }),
        },
        correlationId,
      );
    } catch {
      throw new BadRequestException('DEVICE_ENROLLMENT_NOT_AVAILABLE');
    }
  }

  @Post('enrollments')
  async issue(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-site-ids') siteIds: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const result = await this.devices.issue(
      authority(tenantId, actorId, permissions, siteIds, stepUpAt),
      {
        now: new Date().toISOString(),
      },
    );
    return createSuccessEnvelope(result, correlationId);
  }

  @Post('enrollments/:enrollmentId/decision')
  async decide(
    @Param('enrollmentId') enrollmentId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-site-ids') siteIds: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      decision: 'approve' | 'reject';
      reason: string;
      assignment: DeviceAssignment;
      minimumAppVersion: string;
      offlineEligible: boolean;
    },
  ) {
    const result = await this.devices.decide(
      authority(tenantId, actorId, permissions, siteIds, stepUpAt),
      {
        enrollmentId,
        ...body,
        now: new Date().toISOString(),
      },
    );
    return createSuccessEnvelope(result, correlationId);
  }

  @Post(':deviceId/revoke')
  async revoke(
    @Param('deviceId') deviceId: string,
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-site-ids') siteIds: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: { reason: string },
  ) {
    const result = await this.devices.revoke(
      authority(tenantId, actorId, permissions, siteIds, stepUpAt),
      {
        deviceId,
        reason: body.reason,
        now: new Date().toISOString(),
      },
    );
    return createSuccessEnvelope(result, correlationId);
  }
}

function enforceEnrollmentRequestLimit(body: unknown): void {
  if (Buffer.byteLength(JSON.stringify(body), 'utf8') > maximumEnrollmentRequestBytes) {
    throw new PayloadTooLargeException();
  }
}

function enrollmentCode(value: string): string {
  return bounded(value, /^[A-Za-z0-9_-]{32}$/u);
}

function hardwareId(value: string): string {
  return bounded(value, /^[A-Za-z0-9_-]{43}$/u);
}

function proofSignature(value: string): string {
  return bounded(value, /^[A-Za-z0-9_-]{86}$/u);
}

function appVersion(value: string): string {
  return bounded(value, /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/u);
}

function publicKey(value: string): string {
  const normalized = value?.trim();
  if (
    typeof normalized !== 'string' ||
    normalized.length > 256 ||
    !/^-----BEGIN PUBLIC KEY-----\n[A-Za-z0-9+/=\n]{56,80}\n-----END PUBLIC KEY-----$/u.test(
      normalized,
    )
  ) {
    throw new BadRequestException('DEVICE_ENROLLMENT_REJECTED');
  }
  return normalized;
}

function encryptionPublicKey(value: string): string {
  return bounded(value, /^[A-Za-z0-9_-]{43}$/u);
}

function bounded(value: string, pattern: RegExp): string {
  const normalized = value?.trim();
  if (typeof normalized !== 'string' || !pattern.test(normalized)) {
    throw new BadRequestException('DEVICE_ENROLLMENT_REJECTED');
  }
  return normalized;
}

function authority(
  tenantId: string,
  actorId: string,
  permissions: string,
  sites: string,
  stepUpAt: string,
) {
  return {
    tenantId,
    actorId,
    permissions: permissions.split(',').map((item) => item.trim()),
    siteIds: sites.split(',').map((item) => item.trim()),
    stepUpAt,
  };
}

function requireManagementPermission(value: string): void {
  const permissions = value.split(',').map((item) => item.trim());
  if (!permissions.includes('*') && !permissions.includes('scanner-devices:manage')) {
    throw new ForbiddenException('DEVICE_ADMIN_AUTHORITY_REQUIRED');
  }
}

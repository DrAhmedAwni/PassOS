import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { Us2ApplicationService } from '../us2-application.service.js';

@Controller('passes')
export class PassesController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

  @Get()
  list(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.passes.list(requireTenant(tenantId)),
      correlationId,
    );
  }

  @Get(':passId')
  get(
    @Param('passId') passId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.passes.get(requireTenant(tenantId), passId),
      correlationId,
    );
  }

  @Post(':passId/revoke')
  revoke(
    @Param('passId') passId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-actor-id') actorId = 'authenticated-pass-manager',
    @Headers('x-pass-manager-role') role: 'host' | 'administrator' | undefined,
    @Headers('x-host-identity-id') hostIdentityId: string | undefined,
    @Headers('x-authorized-organization-ids') organizations: string | undefined,
    @Headers('x-step-up-at') stepUpAt: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      readonly reason: string;
      readonly expectedVersion: number;
      readonly riskTier?: 'low' | 'high';
    },
  ) {
    return createSuccessEnvelope(
      this.application.passChanges.revoke(
        passChangeAuthority(
          requireTenant(tenantId),
          actorId,
          role,
          hostIdentityId,
          organizations,
          stepUpAt,
        ),
        {
          passId,
          expectedVersion: body.expectedVersion,
          idempotencyKey: requireIdempotency(idempotencyKey),
          correlationId,
          reason: body.reason,
          now: new Date().toISOString(),
          riskTier: body.riskTier ?? 'low',
        },
      ),
      correlationId,
    );
  }

  @Post(':passId/reschedule')
  reschedule(
    @Param('passId') passId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-actor-id') actorId = 'authenticated-pass-manager',
    @Headers('x-pass-manager-role') role: 'host' | 'administrator' | undefined,
    @Headers('x-host-identity-id') hostIdentityId: string | undefined,
    @Headers('x-authorized-organization-ids') organizations: string | undefined,
    @Headers('x-step-up-at') stepUpAt: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      readonly validFrom: string;
      readonly validUntil: string;
      readonly siteId: string;
      readonly accessPointId?: string;
      readonly riskTier: 'low' | 'high';
      readonly expectedVersion: number;
      readonly reason: string;
    },
  ) {
    const verifiedTenant = requireTenant(tenantId);
    return createSuccessEnvelope(
      this.application.passChanges.reschedule(
        passChangeAuthority(verifiedTenant, actorId, role, hostIdentityId, organizations, stepUpAt),
        {
          passId,
          ...body,
          idempotencyKey: requireIdempotency(idempotencyKey),
          correlationId,
          now: new Date().toISOString(),
        },
      ),
      correlationId,
    );
  }

  @Post(':passId/credentials')
  replaceCredential(
    @Param('passId') passId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-actor-id') actorId = 'authenticated-pass-manager',
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: { readonly locale?: 'ar' | 'en' },
  ) {
    const verifiedTenant = requireTenant(tenantId);
    const key = requireIdempotency(idempotencyKey);
    const material = this.application.passes.replaceCredential({
      tenantId: verifiedTenant,
      passId,
      idempotencyKey: key,
      actorId,
      correlationId,
    });
    const pass = this.application.passRepository.get(verifiedTenant, passId);
    const intent = this.application.notifications.createIntent({
      tenantId: verifiedTenant,
      passId,
      recipientReference: pass.visitorIdentityId,
      locale: body.locale ?? 'en',
      channel: 'email',
      publicLinkToken: material.publicLinkToken,
      credentialPresentation: material.credentialPresentation,
      idempotencyKey: `${key}:delivery`,
      correlationId,
    });
    return createSuccessEnvelope(
      {
        pass: material.pass,
        credential: {
          id: material.credential.id,
          status: material.credential.status,
          credentialVersion: material.credential.credentialVersion,
        },
        notificationIntent: intent,
      },
      correlationId,
    );
  }
}

function requireTenant(value?: string): string {
  if (value === undefined || value.trim().length === 0) throw new BadRequestException();
  return value.trim();
}

function requireIdempotency(value?: string): string {
  if (value === undefined || value.trim().length < 8) throw new BadRequestException();
  return value.trim();
}

function passChangeAuthority(
  tenantId: string,
  actorId: string,
  role: 'host' | 'administrator' | undefined,
  hostIdentityId: string | undefined,
  organizations: string | undefined,
  stepUpAt: string | undefined,
) {
  if (role !== 'host' && role !== 'administrator') throw new BadRequestException();
  return {
    tenantId,
    actorId,
    role,
    ...(hostIdentityId === undefined ? {} : { hostIdentityId }),
    organizationIds:
      organizations
        ?.split(',')
        .map((item) => item.trim())
        .filter(Boolean) ?? [],
    ...(stepUpAt === undefined ? {} : { stepUpAt }),
  };
}

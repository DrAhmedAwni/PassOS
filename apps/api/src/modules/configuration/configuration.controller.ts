import { Body, Controller, Get, Headers, Inject, Param, Post } from '@nestjs/common';
import type { ConfigurationScope, ConfigurationVersion } from '@passos/domain';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { Us1ApplicationService } from '../us1-application.service.js';

const authority = 'configuration.publish';

@Controller('configuration-versions')
export class ConfigurationController {
  constructor(@Inject(Us1ApplicationService) private readonly application: Us1ApplicationService) {}

  @Get()
  list(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.configurations.list(requireTenant(tenantId)),
      correlationId,
    );
  }

  @Post()
  create(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Body()
    body: {
      readonly scope: ConfigurationScope;
      readonly schemaId: string;
      readonly schemaVersion: number;
      readonly payload: Readonly<Record<string, unknown>>;
      readonly expectedParentVersion?: number;
    },
    @Headers('x-actor-id') actorId = 'authenticated-actor',
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.configurations.createDraft({
        tenantId: requireTenant(tenantId),
        ...body,
        expectedParentVersion: body.expectedParentVersion ?? 0,
        actorId,
        effectiveAuthority: authority,
        correlationId,
      }),
      correlationId,
    );
  }

  @Post(':configurationVersionId/simulate')
  simulate(
    @Param('configurationVersionId') id: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.configurations.simulate(id, requireTenant(tenantId)),
      correlationId,
    );
  }

  @Post(':configurationVersionId/publish')
  publish(
    @Param('configurationVersionId') id: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId = 'authenticated-actor',
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const verifiedTenant = requireTenant(tenantId);
    const actor = { actorId, effectiveAuthority: authority, correlationId };
    let version: ConfigurationVersion = this.application.configurations.get(id, verifiedTenant);
    if (version.status === 'draft') {
      version = this.application.configurations.validate(id, verifiedTenant, actor);
    }
    if (version.validationBlockers.length > 0) throw new Error('CONFIGURATION_BLOCKED');
    if (version.status === 'validated') {
      version = this.application.configurations.submitForReview(version, actor);
    }
    if (version.status === 'review') {
      version = this.application.configurations.approve(version, actor);
    }
    return createSuccessEnvelope(
      version.status === 'published'
        ? version
        : this.application.configurations.publish(version.id, verifiedTenant, actor),
      correlationId,
    );
  }
}

function requireTenant(value?: string): string {
  if (value === undefined || value.trim().length === 0) throw new Error('TENANT_CONTEXT_REQUIRED');
  return value;
}

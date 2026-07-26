import { Body, Controller, Get, Headers, Inject, Param, Post } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';
import type { ConfigurationScope } from '@passos/domain';

import {
  PostgresConfigurationService,
  type ConfigurationAuthority,
} from '../../adapters/postgresql/configuration.service.js';

@Controller('configuration-versions')
export class ConfigurationController {
  constructor(
    @Inject(PostgresConfigurationService)
    private readonly configurations: PostgresConfigurationService,
  ) {}

  @Get()
  async list(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.configurations.list(authority(tenantId, actorId, permissions, organizationIds)),
      correlationId,
    );
  }

  @Post()
  async create(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      scope: ConfigurationScope;
      schemaId: string;
      schemaVersion: number;
      payload: Readonly<Record<string, unknown>>;
      expectedParentVersion?: number;
    },
  ) {
    return createSuccessEnvelope(
      await this.configurations.createDraft(
        authority(tenantId, actorId, permissions, organizationIds),
        {
          ...body,
          expectedParentVersion: body.expectedParentVersion ?? 0,
          correlationId,
        },
      ),
      correlationId,
    );
  }

  @Post(':configurationVersionId/simulate')
  async simulate(
    @Param('configurationVersionId') id: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.configurations.simulate(
        authority(tenantId, actorId, permissions, organizationIds),
        id,
      ),
      correlationId,
    );
  }

  @Post(':configurationVersionId/publish')
  async publish(
    @Param('configurationVersionId') id: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-tenant-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.configurations.publish(
        authority(tenantId, actorId, permissions, organizationIds),
        id,
        correlationId,
      ),
      correlationId,
    );
  }
}

function authority(
  tenantId: string | undefined,
  actorId: string,
  permissions: string,
  organizationIds: string,
): ConfigurationAuthority {
  if (tenantId === undefined || tenantId.trim().length === 0) {
    throw new Error('TENANT_CONTEXT_REQUIRED');
  }
  return {
    tenantId: tenantId.trim(),
    actorId,
    permissions: split(permissions),
    organizationIds: split(organizationIds),
  };
}

function split(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

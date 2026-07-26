import { Body, Controller, Get, Headers, Inject, Post } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import {
  PostgresAccessAdministrationService,
  rolePermissionCatalog,
} from '../../adapters/postgresql/access-administration.service.js';

@Controller('access-admin')
export class AccessAdministrationController {
  constructor(
    @Inject(PostgresAccessAdministrationService)
    private readonly access: PostgresAccessAdministrationService,
  ) {}

  @Get('roles')
  async roles(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const roles = await this.access.listRoles(authority(tenantId, actorId, permissions, ''));
    return createSuccessEnvelope(
      { roles, permissionCatalog: rolePermissionCatalog },
      correlationId,
    );
  }

  @Post('roles')
  async createRole(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      code: string;
      nameEn: string;
      nameAr: string;
      permissions: readonly string[];
    },
  ) {
    const role = await this.access.createRole(
      authority(tenantId, actorId, permissions, stepUpAt),
      body,
    );
    return createSuccessEnvelope(role, correlationId);
  }

  @Get('accounts')
  async accounts(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.access.listAccounts(authority(tenantId, actorId, permissions, '')),
      correlationId,
    );
  }

  @Post('accounts')
  async provision(
    @Headers('x-tenant-id') tenantId: string,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-step-up-at') stepUpAt: string,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body()
    body: {
      oidcSubject: string;
      displayName: string;
      email: string;
      phone?: string;
      accountType: 'user' | 'staff';
      organizationId: string;
      siteIds: readonly string[];
      invitationLimit?: number;
      reason: string;
    },
  ) {
    return createSuccessEnvelope(
      await this.access.provisionAccount(authority(tenantId, actorId, permissions, stepUpAt), body),
      correlationId,
    );
  }
}

function authority(tenantId: string, actorId: string, permissions: string, stepUpAt: string) {
  return {
    tenantId,
    actorId,
    permissions: permissions.split(',').map((value) => value.trim()),
    stepUpAt,
  };
}

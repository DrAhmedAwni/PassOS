import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  GoneException,
  Headers,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';
import type { ApprovalOutcome } from '@passos/domain';

import {
  PostgresApprovalService,
  type ApprovalAuthority,
} from '../../adapters/postgresql/approval.service.js';
import { CredentialTokenProvider } from '../../adapters/credentials/credential-token.provider.js';
import { PostgresPassService } from '../../adapters/postgresql/pass.service.js';

@Controller('approvals')
export class ApprovalsController {
  constructor(
    @Inject(PostgresApprovalService)
    private readonly approvals: PostgresApprovalService,
    @Inject(PostgresPassService)
    private readonly passes: PostgresPassService,
    @Inject(CredentialTokenProvider)
    private readonly credentialTokens: CredentialTokenProvider,
  ) {}

  @Get()
  async list(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-organization-id') organizationId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-step-up-at') stepUpAt: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      await this.approvals.queue(
        authority(tenantId, organizationId, actorId, permissions, organizationIds, stepUpAt),
      ),
      correlationId,
    );
  }

  @Post(':approvalId/decisions')
  async decide(
    @Param('approvalId') approvalId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-organization-id') organizationId: string | undefined,
    @Headers('x-actor-id') actorId: string,
    @Headers('x-permissions') permissions: string,
    @Headers('x-authorized-organization-ids') organizationIds: string,
    @Headers('x-step-up-at') stepUpAt: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() body: { readonly outcome: ApprovalOutcome; readonly reason: string },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    try {
      const verifiedAuthority = authority(
        tenantId,
        organizationId,
        actorId,
        permissions,
        organizationIds,
        stepUpAt,
      );
      const key = requireIdempotency(idempotencyKey);
      const decision = await this.approvals.decide(verifiedAuthority, {
        approvalRequestId: approvalId,
        expectedVersion: parseVersion(ifMatch),
        idempotencyKey: key,
        outcome: body.outcome,
        reason: body.reason,
        correlationId,
      });
      const issued =
        decision.outcome === 'approve'
          ? await this.passes.issue(this.credentialTokens, {
              tenantId: decision.tenantId,
              invitationId: decision.invitationId,
              idempotencyKey: `${key}:pass`,
              actorId: decision.approverId,
              correlationId,
            })
          : undefined;
      return createSuccessEnvelope(
        {
          decision,
          ...(issued === undefined
            ? {}
            : {
                pass: issued.pass,
                notificationIntent: issued.notificationIntent,
                activationMaterial: {
                  publicLinkToken: issued.publicLinkToken,
                  credentialPresentation: issued.credentialPresentation,
                },
              }),
        },
        correlationId,
      );
    } catch (error) {
      mapApprovalError(error);
    }
  }
}

function authority(
  tenantId: string | undefined,
  organizationId: string | undefined,
  actorId: string,
  permissions: string,
  organizationIds: string,
  stepUpAt?: string,
): ApprovalAuthority {
  return {
    tenantId: required(tenantId, 'TENANT_CONTEXT_REQUIRED'),
    ...(organizationId === undefined ? {} : { organizationId }),
    actorId: required(actorId, 'ACTOR_CONTEXT_REQUIRED'),
    permissions: split(permissions),
    organizationIds: split(organizationIds),
    ...(stepUpAt === undefined ? {} : { stepUpAt }),
  };
}

function split(value: string | undefined): string[] {
  return (
    value
      ?.split(',')
      .map((item) => item.trim())
      .filter(Boolean) ?? []
  );
}

function parseVersion(value?: string): number {
  const version = Number(value?.replaceAll('"', ''));
  if (!Number.isSafeInteger(version) || version < 1) throw new BadRequestException();
  return version;
}

function requireIdempotency(value?: string): string {
  if (value === undefined || value.trim().length < 8) throw new BadRequestException();
  return value.trim();
}

function required(value: string | undefined, code: string): string {
  if (value === undefined || value.trim().length === 0) throw new Error(code);
  return value.trim();
}

function mapApprovalError(error: unknown): never {
  const code = error instanceof Error ? error.message : 'UNKNOWN';
  if (code === 'APPROVAL_NOT_AVAILABLE') throw new ForbiddenException();
  if (code === 'APPROVAL_WINDOW_EXPIRED') throw new GoneException();
  if (code === 'VERSION_CONFLICT' || code === 'APPROVAL_ALREADY_DECIDED') {
    throw new ConflictException();
  }
  if (
    code === 'STEP_UP_REQUIRED' ||
    code === 'APPROVAL_REASON_REQUIRED' ||
    code === 'APPROVAL_OUTCOME_NOT_ALLOWED'
  ) {
    throw new BadRequestException();
  }
  throw error;
}

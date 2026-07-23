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
import type { ApproverContext } from '@passos/application';
import type { ApprovalOutcome } from '@passos/domain';

import { Us2ApplicationService } from '../us2-application.service.js';

@Controller('approvals')
export class ApprovalsController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

  @Get()
  list(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-organization-id') organizationId: string | undefined,
    @Headers('x-site-ids') siteIds: string | undefined,
    @Headers('x-actor-id') approverId: string | undefined,
    @Headers() headers: Readonly<Record<string, string | string[] | undefined>>,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const context = approverContext(tenantId, organizationId, siteIds, approverId, headers);
    return createSuccessEnvelope(this.application.approvals.queue(context), correlationId);
  }

  @Post(':approvalId/decisions')
  decide(
    @Param('approvalId') approvalId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-organization-id') organizationId: string | undefined,
    @Headers('x-site-ids') siteIds: string | undefined,
    @Headers('x-actor-id') approverId: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('if-match') ifMatch: string | undefined,
    @Headers() headers: Readonly<Record<string, string | string[] | undefined>>,
    @Body() body: { readonly outcome: ApprovalOutcome; readonly reason: string },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    try {
      const decision = this.application.approvals.decide({
        context: approverContext(tenantId, organizationId, siteIds, approverId, headers),
        approvalRequestId: approvalId,
        expectedVersion: parseVersion(ifMatch),
        idempotencyKey: requireIdempotency(idempotencyKey),
        outcome: body.outcome,
        reason: body.reason,
        correlationId,
      });
      if (decision.outcome === 'approve') {
        this.application.issueAndQueueDelivery({
          tenantId: decision.tenantId,
          invitationId: decision.invitationId,
          idempotencyKey: `${requireIdempotency(idempotencyKey)}:pass`,
          actorId: decision.approverId,
          correlationId,
        });
      }
      return createSuccessEnvelope(decision, correlationId);
    } catch (error) {
      mapApprovalError(error);
    }
  }
}

function approverContext(
  tenantId: string | undefined,
  organizationId: string | undefined,
  siteIds: string | undefined,
  approverId: string | undefined,
  headers: Readonly<Record<string, string | string[] | undefined>>,
): ApproverContext {
  return {
    tenantId: required(tenantId, 'TENANT_CONTEXT_REQUIRED'),
    organizationId: required(organizationId, 'ORGANIZATION_CONTEXT_REQUIRED'),
    siteIds: required(siteIds, 'SITE_CONTEXT_REQUIRED')
      .split(',')
      .map((siteId) => siteId.trim())
      .filter(Boolean),
    approverId: required(approverId, 'ACTOR_CONTEXT_REQUIRED'),
    sessionActive: headerBoolean(headers, 'x-session-active'),
    permissionGranted: headerBoolean(headers, 'x-approval-permission'),
    authorityActive: headerBoolean(headers, 'x-authority-active'),
    entitlementActive: headerBoolean(headers, 'x-entitlement-active'),
    stepUpSatisfied: headerBoolean(headers, 'x-step-up-satisfied'),
    ...(headerValue(headers, 'x-step-up-method') === undefined
      ? {}
      : { stepUpMethod: headerValue(headers, 'x-step-up-method') }),
  };
}

function headerBoolean(
  headers: Readonly<Record<string, string | string[] | undefined>>,
  name: string,
): boolean {
  return headerValue(headers, name) === 'true';
}

function headerValue(
  headers: Readonly<Record<string, string | string[] | undefined>>,
  name: string,
): string | undefined {
  const value = headers[name];
  return Array.isArray(value) ? value[0] : value;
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

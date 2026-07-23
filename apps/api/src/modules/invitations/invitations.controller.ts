import { Body, Controller, Get, Headers, Inject, Param, Post } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { Us2ApplicationService } from '../us2-application.service.js';

@Controller('invitations')
export class InvitationsController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

  @Get()
  list(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-organization-id') organizationId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    return createSuccessEnvelope(
      this.application.invitationRepository.list(requireTenant(tenantId), organizationId),
      correlationId,
    );
  }

  @Post()
  create(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-organization-id') organizationId: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body()
    body: {
      readonly hostIdentityId: string;
      readonly visitor: {
        readonly identityId?: string;
        readonly displayName?: string;
        readonly email?: string;
        readonly phone?: string;
      };
      readonly visitWindow: { readonly validFrom: string; readonly validUntil: string };
      readonly destination: { readonly siteId: string; readonly accessPointId?: string };
      readonly purpose: string;
      readonly details?: Readonly<Record<string, unknown>>;
    },
    @Headers('x-actor-id') actorId = 'authenticated-host',
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const verifiedTenant = requireTenant(tenantId);
    const verifiedOrganization = requireOrganization(organizationId);
    const visitor =
      body.visitor.identityId === undefined
        ? this.application.identities.captureAccountless({
            tenantId: verifiedTenant,
            displayName: body.visitor.displayName ?? '',
            contact: {
              ...(body.visitor.email === undefined ? {} : { email: body.visitor.email }),
              ...(body.visitor.phone === undefined ? {} : { phone: body.visitor.phone }),
            },
            purpose: 'visitor-invitation',
          })
        : this.application.identities.get(verifiedTenant, body.visitor.identityId);
    return createSuccessEnvelope(
      this.application.invitations.createDraft({
        tenantId: verifiedTenant,
        organizationId: verifiedOrganization,
        hostIdentityId: body.hostIdentityId,
        visitorIdentityId: visitor.id,
        siteId: body.destination.siteId,
        ...(body.destination.accessPointId === undefined
          ? {}
          : { accessPointId: body.destination.accessPointId }),
        validFrom: body.visitWindow.validFrom,
        validUntil: body.visitWindow.validUntil,
        purpose: body.purpose,
        details: body.details ?? {},
        idempotencyKey: requireIdempotency(idempotencyKey),
        actorId,
        correlationId,
      }),
      correlationId,
    );
  }

  @Post(':invitationId/submit')
  submit(
    @Param('invitationId') invitationId: string,
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('if-match') ifMatch: string | undefined,
    @Body() body: { readonly requiresApproval?: boolean },
    @Headers('x-actor-id') actorId = 'authenticated-host',
    @Headers('x-approval-approver-id') approvalApproverId = 'organization-approver',
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const verifiedTenant = requireTenant(tenantId);
    const invitation = this.application.invitationRepository.get(verifiedTenant, invitationId);
    const grant = this.application.relationships.hostEligibility(
      verifiedTenant,
      invitation.organizationId,
      invitation.hostIdentityId,
      invitation.siteId,
    );
    const submitted = this.application.invitations.submit({
      tenantId: verifiedTenant,
      invitationId,
      expectedVersion: parseVersion(ifMatch),
      idempotencyKey: requireIdempotency(idempotencyKey),
      eligibility: {
        tenantActive: true,
        organizationActive: true,
        ...grant,
        allowanceAvailable: this.application.allowances.available(
          verifiedTenant,
          invitation.hostIdentityId,
        ),
      },
      requiresApproval: body.requiresApproval ?? true,
      actorId,
      correlationId,
    });
    const result =
      submitted.status === 'authorized'
        ? this.application.invitations.recordDeliveryFailure(
            verifiedTenant,
            submitted.id,
            'provider-disabled',
            `${requireIdempotency(idempotencyKey)}:delivery`,
          )
        : submitted;
    if (submitted.status === 'pending-approval') {
      this.application.approvals.assign({
        tenantId: verifiedTenant,
        invitationId: submitted.id,
        assignedApproverIds: [approvalApproverId],
        risk: body.requiresApproval === true ? 'standard' : undefined,
      });
    } else if (submitted.status === 'authorized') {
      this.application.issueAndQueueDelivery({
        tenantId: verifiedTenant,
        invitationId: submitted.id,
        idempotencyKey: `${requireIdempotency(idempotencyKey)}:pass`,
        actorId,
        correlationId,
      });
    }
    return createSuccessEnvelope(result, correlationId);
  }
}

function parseVersion(value?: string): number {
  const normalized = Number(value?.replaceAll('"', ''));
  if (!Number.isSafeInteger(normalized) || normalized < 1) throw new Error('IF_MATCH_REQUIRED');
  return normalized;
}

function requireTenant(value?: string): string {
  if (value === undefined || value.trim().length === 0) throw new Error('TENANT_CONTEXT_REQUIRED');
  return value;
}

function requireOrganization(value?: string): string {
  if (value === undefined || value.trim().length === 0) {
    throw new Error('ORGANIZATION_CONTEXT_REQUIRED');
  }
  return value;
}

function requireIdempotency(value?: string): string {
  if (value === undefined || value.trim().length < 8) throw new Error('IDEMPOTENCY_KEY_REQUIRED');
  return value.trim();
}

import { Body, Controller, ForbiddenException, Get, Headers, Post, Req } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import type { AuthenticatedRequest } from '../../platform/authentication/authenticated-request.js';
import { SessionRoute } from '../../platform/authentication/authentication.decorators.js';

@Controller('auth')
@SessionRoute()
export class AuthenticationController {
  @Get('session')
  session(
    @Req() request: AuthenticatedRequest,
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const session = requireSession(request);
    return createSuccessEnvelope(
      {
        subject: session.claims.subject,
        expiresAt: new Date(session.claims.expiresAt * 1000).toISOString(),
        assurance: session.claims.assurance,
        memberships: session.memberships
          .filter((membership) => membership.active && membership.tenantActive)
          .map((membership) => ({
            accountId: membership.accountId,
            tenantId: membership.tenantId,
            organizationIds: membership.organizationIds,
            roleCode: membership.roleCode,
            permissions: membership.permissions,
            authority: {
              active: true,
              organizationIds: membership.organizationIds,
              permissions: membership.permissions,
            },
            entitlements: [
              {
                capability: 'scans:decide',
                active: true,
                source: 'access-truth',
              },
            ],
            staffContexts: membership.staffContexts,
          })),
      },
      correlationId,
    );
  }

  @Post('step-up')
  stepUp(
    @Req() request: AuthenticatedRequest,
    @Body() body: { requiredAssurance?: unknown },
    @Headers('x-correlation-id') correlationId = 'server-generated',
  ) {
    const session = requireSession(request);
    const requiredAssurance =
      typeof body.requiredAssurance === 'string' ? body.requiredAssurance.trim() : '';
    if (
      requiredAssurance.length === 0 ||
      requiredAssurance.length > 64 ||
      !/^[A-Za-z0-9:_-]+$/u.test(requiredAssurance)
    ) {
      throw new ForbiddenException('STEP_UP_REQUIREMENT_INVALID');
    }
    const satisfied = session.claims.assurance.includes(requiredAssurance);
    if (!satisfied) throw new ForbiddenException('STEP_UP_REQUIRED');
    return createSuccessEnvelope({ requiredAssurance, satisfied: true }, correlationId);
  }
}

function requireSession(request: AuthenticatedRequest) {
  if (request.verifiedSession === undefined) {
    throw new ForbiddenException('AUTHENTICATION_REQUIRED');
  }
  return request.verifiedSession;
}

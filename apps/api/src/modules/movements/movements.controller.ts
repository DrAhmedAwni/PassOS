import { BadRequestException, Controller, Get, Headers, Inject, Query } from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';

import { Us2ApplicationService } from '../us2-application.service.js';

@Controller('movements')
export class MovementsController {
  constructor(@Inject(Us2ApplicationService) private readonly application: Us2ApplicationService) {}

  @Get()
  list(
    @Headers('x-tenant-id') tenantId: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Query('cursor') cursor?: string,
  ) {
    const verifiedTenant = tenantId?.trim();
    if (verifiedTenant === undefined || verifiedTenant.length === 0) {
      throw new BadRequestException();
    }
    const all = this.application.confirmationRepository.movements(verifiedTenant);
    const start = cursor === undefined ? 0 : Math.max(0, Number.parseInt(cursor, 10));
    const page = all.slice(start, start + 100);
    const next = start + page.length < all.length ? String(start + page.length) : undefined;
    return createSuccessEnvelope(
      { items: page, ...(next === undefined ? {} : { nextCursor: next }) },
      correlationId,
    );
  }
}

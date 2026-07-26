import { Controller, Get, Headers, HttpCode, Inject } from '@nestjs/common';
import { createSuccessEnvelope, negotiateLanguage } from '@passos/api-contracts';

import { HealthService } from '../telemetry/health.service.js';
import { PublicRoute } from '../authentication/authentication.decorators.js';

@Controller()
@PublicRoute()
export class PlatformController {
  constructor(@Inject(HealthService) private readonly health: HealthService) {}

  @Get()
  getPlatform(
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Headers('accept-language') acceptLanguage?: string,
  ) {
    return createSuccessEnvelope(
      {
        service: 'passos-api',
        version: 'v1',
        language: negotiateLanguage(acceptLanguage),
      },
      correlationId,
    );
  }

  @Get('health/live')
  @HttpCode(200)
  live(@Headers('x-correlation-id') correlationId = 'server-generated') {
    return createSuccessEnvelope({ status: 'live' }, correlationId);
  }

  @Get('health/ready')
  async ready(@Headers('x-correlation-id') correlationId = 'server-generated') {
    return createSuccessEnvelope(await this.health.snapshot(), correlationId);
  }
}

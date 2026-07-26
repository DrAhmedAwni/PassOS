import {
  Body,
  Controller,
  Get,
  Headers,
  HttpException,
  Inject,
  NotFoundException,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import { createSuccessEnvelope } from '@passos/api-contracts';
import type { FastifyReply } from 'fastify';

import { PublicRoute } from '../../platform/authentication/authentication.decorators.js';
import { PostgresPassService } from '../../adapters/postgresql/pass.service.js';

@Controller('public/pass-links')
@PublicRoute()
export class PublicPassController {
  constructor(
    @Inject(PostgresPassService)
    private readonly passes: PostgresPassService,
  ) {}

  @Get(':linkToken')
  async open(
    @Param('linkToken') linkToken: string,
    @Headers('accept-language') acceptLanguage: string | undefined,
    @Headers('x-forwarded-for') forwardedFor: string | undefined,
    @Headers('user-agent') userAgent: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    noStore(reply);
    try {
      return createSuccessEnvelope(
        await this.passes.openPublicPass({
          linkToken,
          clientKey: `${forwardedFor ?? 'unknown'}:${userAgent?.slice(0, 64) ?? 'unknown'}`,
          locale: localeFrom(acceptLanguage),
        }),
        correlationId,
      );
    } catch (error) {
      if (error instanceof Error && error.message === 'PUBLIC_PASS_RATE_LIMITED') {
        throw new HttpException('Rate limit exceeded', 429);
      }
      throw new NotFoundException();
    }
  }

  @Post(':linkToken/acknowledgments')
  async acknowledge(
    @Param('linkToken') linkToken: string,
    @Headers('accept-language') acceptLanguage: string | undefined,
    @Headers('x-correlation-id') correlationId = 'server-generated',
    @Body() body: { readonly acknowledgmentVersion: string },
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    noStore(reply);
    try {
      return createSuccessEnvelope(
        await this.passes.acknowledge({
          linkToken,
          acknowledgmentVersion: body.acknowledgmentVersion,
          locale: localeFrom(acceptLanguage),
        }),
        correlationId,
      );
    } catch {
      throw new NotFoundException();
    }
  }
}

function localeFrom(value: string | undefined): 'ar' | 'en' {
  return value?.toLowerCase().startsWith('ar') === true ? 'ar' : 'en';
}

function noStore(reply: FastifyReply): void {
  void reply.header('cache-control', 'no-store, private, max-age=0');
  void reply.header('pragma', 'no-cache');
  void reply.header('referrer-policy', 'no-referrer');
  void reply.header('x-content-type-options', 'nosniff');
}

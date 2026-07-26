import { ArgumentsHost, Catch, HttpException, type ExceptionFilter, Logger } from '@nestjs/common';
import { createErrorEnvelope } from '@passos/api-contracts';
import type { FastifyReply, FastifyRequest } from 'fastify';

@Catch()
export class PlatformExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PlatformExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<FastifyRequest>();
    const reply = context.getResponse<FastifyReply>();
    const correlationId =
      (request.headers['x-correlation-id'] as string | undefined) ?? 'server-generated';
    const domainCode = safeErrorCode(exception);
    const status: number =
      exception instanceof HttpException
        ? exception.getStatus()
        : domainCode === undefined
          ? 500
          : domainStatus(domainCode);
    const code = domainCode ?? (status === 500 ? 'INTERNAL_ERROR' : `HTTP_${String(status)}`);
    const message =
      status === 500 ? 'The request could not be completed.' : 'The request was rejected.';
    if (status === 500) {
      this.logger.error(
        exception instanceof Error ? (exception.stack ?? exception.message) : 'Unknown API error',
      );
    }
    void reply.status(status).send(createErrorEnvelope(code, message, correlationId));
  }
}

function safeErrorCode(exception: unknown): string | undefined {
  const candidate =
    exception instanceof HttpException
      ? httpExceptionMessage(exception)
      : exception instanceof Error
        ? exception.message
        : undefined;
  return candidate !== undefined && /^[A-Z][A-Z0-9_]{2,95}$/u.test(candidate)
    ? candidate
    : undefined;
}

function httpExceptionMessage(exception: HttpException): string | undefined {
  const response: unknown = exception.getResponse();
  if (typeof response === 'string') return response;
  if (typeof response === 'object' && response !== null && 'message' in response) {
    const message = response.message;
    return typeof message === 'string' ? message : undefined;
  }
  return undefined;
}

function domainStatus(code: string): number {
  if (code.endsWith('_NOT_FOUND')) return 404;
  if (
    code.includes('_FORBIDDEN') ||
    code.includes('_DENIED') ||
    code.endsWith('_PERMISSION_REQUIRED') ||
    code.endsWith('_AUTHORITY_REQUIRED') ||
    code.endsWith('_ACTOR_MISMATCH') ||
    code.endsWith('_SCOPE_DENIED')
  ) {
    return 403;
  }
  if (
    code.endsWith('_CONFLICT') ||
    code.includes('_NOT_APPROVABLE') ||
    code.includes('_NOT_REJECTABLE') ||
    code.includes('_NOT_EXTENDABLE') ||
    code.endsWith('_INACTIVE')
  ) {
    return 409;
  }
  return 400;
}

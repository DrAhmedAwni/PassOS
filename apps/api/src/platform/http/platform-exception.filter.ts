import { ArgumentsHost, Catch, HttpException, type ExceptionFilter } from '@nestjs/common';
import { createErrorEnvelope } from '@passos/api-contracts';
import type { FastifyReply, FastifyRequest } from 'fastify';

@Catch()
export class PlatformExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<FastifyRequest>();
    const reply = context.getResponse<FastifyReply>();
    const correlationId =
      (request.headers['x-correlation-id'] as string | undefined) ?? 'server-generated';
    const status: number = exception instanceof HttpException ? exception.getStatus() : 500;
    const code = status === 500 ? 'INTERNAL_ERROR' : `HTTP_${String(status)}`;
    const message =
      status === 500 ? 'The request could not be completed.' : 'The request was rejected.';
    void reply.status(status).send(createErrorEnvelope(code, message, correlationId));
  }
}

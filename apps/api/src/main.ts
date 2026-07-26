import 'reflect-metadata';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { randomUUID } from 'node:crypto';
import type { IncomingMessage } from 'node:http';

import { AppModule } from './app.module.js';
import { PlatformExceptionFilter } from './platform/http/platform-exception.filter.js';

async function bootstrap(): Promise<void> {
  const adapter = new FastifyAdapter({
    bodyLimit: 1_048_576,
    connectionTimeout: 10_000,
    requestTimeout: 15_000,
    genReqId: (request: IncomingMessage) => {
      const supplied = request.headers['x-correlation-id'];
      return typeof supplied === 'string' && supplied.length <= 128 ? supplied : randomUUID();
    },
  });
  adapter.getInstance().addHook('onRequest', (request, reply, done) => {
    request.headers['x-correlation-id'] = request.id;
    void reply.header('x-correlation-id', request.id);
    done();
  });
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter);
  const port = Number(process.env.PASSOS_API_PORT ?? 3000);

  app.enableCors({
    origin: allowedOrigins(requiredEnvironment('PASSOS_CORS_ALLOWED_ORIGINS')),
    credentials: false,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'accept',
      'accept-language',
      'authorization',
      'content-type',
      'idempotency-key',
      'x-correlation-id',
      'x-device-id',
      'x-device-proof',
      'x-organization-id',
      'x-tenant-id',
    ],
    exposedHeaders: ['x-correlation-id'],
    maxAge: 600,
  });
  app.setGlobalPrefix('v1');
  app.useGlobalFilters(new PlatformExceptionFilter());
  await app.listen(port, '0.0.0.0');
  Logger.log(`PassOS API listening on ${port}`, 'Bootstrap');
}

void bootstrap();

function requiredEnvironment(name: string): string {
  const value = process.env[name]?.trim();
  if (value === undefined || value.length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function allowedOrigins(value: string): string[] {
  const origins = [...new Set(value.split(',').map((item) => item.trim()))];
  if (
    origins.length === 0 ||
    origins.length > 10 ||
    origins.some((origin) => {
      try {
        const url = new URL(origin);
        return (
          url.origin !== origin ||
          url.username !== '' ||
          url.password !== '' ||
          !['https:', 'http:'].includes(url.protocol)
        );
      } catch {
        return true;
      }
    })
  ) {
    throw new Error('PASSOS_CORS_ALLOWED_ORIGINS_INVALID');
  }
  return origins;
}

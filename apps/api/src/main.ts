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

  app.setGlobalPrefix('v1');
  app.useGlobalFilters(new PlatformExceptionFilter());
  await app.listen(port, '0.0.0.0');
  Logger.log(`PassOS API listening on ${port}`, 'Bootstrap');
}

void bootstrap();

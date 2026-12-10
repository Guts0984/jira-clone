import { Module } from '@nestjs/common';
import type { Request } from 'express';
import { LoggerModule } from 'nestjs-pino';
import { stdTimeFunctions, type DestinationStream } from 'pino';
import { API_PREFIX } from '../api-prefix.js';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';
import { requestContext } from '../http/request-context.js';

export const LOG_DESTINATION = Symbol('LOG_DESTINATION');

export const REDACTED_PATHS = [
  'password',
  '*.password',
  'token',
  '*.token',
  'accessToken',
  '*.accessToken',
  'refreshToken',
  '*.refreshToken',
  'authorization',
  '*.authorization',
  '*.headers.authorization',
  'cookie',
  '*.cookie',
  '*.headers.cookie',
  '*["set-cookie"]',
  '*.headers["set-cookie"]',
];

@Module({
  imports: [
    LoggerModule.forRootAsync({
      providers: [{ provide: LOG_DESTINATION, useValue: process.stdout }],
      inject: [ENV, LOG_DESTINATION],
      useFactory: (env: Env, destination: DestinationStream) => ({
        pinoHttp: [
          {
            level: env.LOG_LEVEL,
            timestamp: stdTimeFunctions.isoTime,
            redact: { paths: REDACTED_PATHS, censor: '[REDACTED]' },
            genReqId: (req) => (req as Request).requestId,
            customProps: () => {
              const context = requestContext.current();
              return { requestId: context?.requestId, userId: context?.actorId };
            },
            serializers: {
              req: (req: { method: string; url: string }) => ({
                method: req.method,
                path: req.url.split('?')[0],
              }),
              res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
            },
            autoLogging: {
              ignore: (req) => req.url?.startsWith(`/${API_PREFIX}/health/`) ?? false,
            },
          },
          destination,
        ],
      }),
    }),
  ],
})
export class LoggingModule {}

import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { stdTimeFunctions } from 'pino';
import type { Env } from '../config/env.js';
import { ENV } from '../constants.js';

@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [ENV],
      useFactory: (env: Env) => ({
        pinoHttp: {
          level: env.LOG_LEVEL,
          timestamp: stdTimeFunctions.isoTime,
          base: { service: 'worker' },
          redact: {
            paths: ['password', '*.password', 'token', '*.token', 'cookie', '*.cookie'],
            censor: '[REDACTED]',
          },
        },
      }),
    }),
  ],
})
export class LoggingModule {}

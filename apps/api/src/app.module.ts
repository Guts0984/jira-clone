import { Module } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ConfigModule } from './config/config.module.js';
import { HealthController } from './health/health.controller.js';
import { ApiErrorFilter } from './http/api-error.filter.js';
import { createValidationPipe } from './http/validation.js';
import { LoggingModule } from './logging/logging.module.js';

@Module({
  imports: [ConfigModule, LoggingModule],
  controllers: [HealthController],
  providers: [
    { provide: APP_PIPE, useFactory: createValidationPipe },
    { provide: APP_FILTER, useClass: ApiErrorFilter },
  ],
})
export class AppModule {}

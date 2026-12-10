import { Global, Module } from '@nestjs/common';
import { ENV } from '../constants.js';
import { loadEnv } from './env.js';

@Global()
@Module({
  providers: [{ provide: ENV, useFactory: () => loadEnv() }],
  exports: [ENV],
})
export class ConfigModule {}

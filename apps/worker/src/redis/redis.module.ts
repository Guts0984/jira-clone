import {
  Global,
  Inject,
  Logger,
  Module,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { Redis } from 'ioredis';
import type { Env } from '../config/env.js';
import { ENV, REDIS, REDIS_PRODUCER } from '../constants.js';
import { readMaxmemoryPolicy } from './redis-policy.js';

/** Two connections: consumers (BullMQ requires `maxRetriesPerRequest: null`) and producers (fail fast, BullMQ docs). */
@Global()
@Module({
  providers: [
    {
      provide: REDIS,
      inject: [ENV],
      useFactory: (env: Env) => new Redis(env.REDIS_URL, { maxRetriesPerRequest: null }),
    },
    {
      provide: REDIS_PRODUCER,
      inject: [ENV],
      useFactory: (env: Env) =>
        new Redis(env.REDIS_URL, { enableOfflineQueue: false, maxRetriesPerRequest: 1 }),
    },
  ],
  exports: [REDIS, REDIS_PRODUCER],
})
export class RedisModule implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger('Redis');

  constructor(
    @Inject(REDIS) private readonly redis: Redis,
    @Inject(REDIS_PRODUCER) private readonly producer: Redis,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const policy = await readMaxmemoryPolicy(this.redis);
    if (policy !== 'noeviction') {
      this.logger.warn(`maxmemory-policy is "${policy}", BullMQ needs "noeviction"`);
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await Promise.all([this.redis.quit(), this.producer.quit()]);
    new Logger('Shutdown').log('redis connections closed');
  }
}

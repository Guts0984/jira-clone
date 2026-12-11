import type { Redis } from 'ioredis';

/** BullMQ needs `noeviction`: any other policy may silently delete queue keys under memory pressure. */
export async function readMaxmemoryPolicy(redis: Redis): Promise<string> {
  const reply = await redis.config('GET', 'maxmemory-policy');
  return reply[1] ?? 'unknown';
}

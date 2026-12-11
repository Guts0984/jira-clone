export const ENV = Symbol('ENV');
export const DATA_SOURCE = Symbol('DATA_SOURCE');
/** For BullMQ Workers (consumers): `maxRetriesPerRequest: null`. */
export const REDIS = Symbol('REDIS');
/** For BullMQ Queues (adding jobs): fail fast while Redis is down instead of buffering. */
export const REDIS_PRODUCER = Symbol('REDIS_PRODUCER');

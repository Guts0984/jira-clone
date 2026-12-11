import { type BeforeApplicationShutdown, Inject, Logger, Module } from '@nestjs/common';
import {
  BullMqConsumer,
  CsvParseReader,
  FsFileStorage,
  IMPORT_FAILURE,
  ProcessImport,
  ProcessMessage,
  SystemClock,
  TypeOrmImportRepository,
  TypeOrmOutboxStore,
  TypeOrmProjectAccess,
  TypeOrmTaskRepository,
  type TypeOrmUnitOfWork,
  UNIT_OF_WORK,
} from '@app/backend-core';
import type { Redis } from 'ioredis';
import type { Env } from '../config/env.js';
import { ENV, REDIS } from '../constants.js';

const IMPORTS_CONSUMER = Symbol('IMPORTS_CONSUMER');

@Module({
  providers: [
    {
      provide: ProcessImport,
      inject: [UNIT_OF_WORK, ENV],
      useFactory: (unitOfWork: TypeOrmUnitOfWork, env: Env) =>
        new ProcessImport({
          unitOfWork,
          imports: new TypeOrmImportRepository(unitOfWork),
          tasks: new TypeOrmTaskRepository(unitOfWork),
          access: new TypeOrmProjectAccess(unitOfWork),
          storage: new FsFileStorage(env.UPLOADS_DIR),
          csv: new CsvParseReader(),
          clock: new SystemClock(),
        }),
    },
    {
      provide: IMPORTS_CONSUMER,
      inject: [UNIT_OF_WORK, REDIS, ProcessImport],
      useFactory: (
        unitOfWork: TypeOrmUnitOfWork,
        connection: Redis,
        processImport: ProcessImport,
      ) => {
        const logger = new Logger('Imports');
        const processMessage = new ProcessMessage(unitOfWork, new TypeOrmOutboxStore(unitOfWork), {
          ImportRequested: async (payload) => {
            const importId = String(payload.aggregateId);
            await processImport.execute(importId);
            logger.log({ importId }, 'import processed');
          },
        });
        const consumer = new BullMqConsumer('imports', connection, (message) =>
          processMessage.execute(message),
        );
        consumer.onFailed((type, error) =>
          logger.warn({ type, err: error }, 'import job failed, will retry'),
        );
        consumer.onRetriesExhausted((message, error) => {
          const importId = String(message.payload.aggregateId);
          logger.error({ importId, err: error }, 'import job failed for good');
          processImport
            .fail(importId, IMPORT_FAILURE.retriesExhausted)
            .catch((failError: unknown) =>
              logger.error({ importId, err: failError }, 'could not mark the import failed'),
            );
        });
        return consumer;
      },
    },
  ],
})
export class ImportsModule implements BeforeApplicationShutdown {
  private readonly logger = new Logger('Shutdown');

  constructor(@Inject(IMPORTS_CONSUMER) private readonly consumer: BullMqConsumer) {}

  async beforeApplicationShutdown(): Promise<void> {
    await this.consumer.close();
    this.logger.log('imports consumer stopped');
  }
}

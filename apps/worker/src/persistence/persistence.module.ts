import { Global, Inject, Logger, Module, type OnApplicationShutdown } from '@nestjs/common';
import { createDataSource, TypeOrmUnitOfWork, UNIT_OF_WORK } from '@app/backend-core';
import type { Env } from '../config/env.js';
import { DATA_SOURCE, ENV } from '../constants.js';

type DataSource = ReturnType<typeof createDataSource>;

@Global()
@Module({
  providers: [
    {
      provide: DATA_SOURCE,
      inject: [ENV],
      useFactory: (env: Env): Promise<DataSource> =>
        createDataSource({
          url: env.DATABASE_URL,
          poolSize: env.DB_POOL_SIZE,
          applicationName: 'worker',
        }).initialize(),
    },
    {
      provide: UNIT_OF_WORK,
      inject: [DATA_SOURCE],
      useFactory: (dataSource: DataSource) => new TypeOrmUnitOfWork(dataSource),
    },
  ],
  exports: [DATA_SOURCE, UNIT_OF_WORK],
})
export class PersistenceModule implements OnApplicationShutdown {
  private readonly logger = new Logger('Shutdown');

  constructor(@Inject(DATA_SOURCE) private readonly dataSource: DataSource) {}

  async onApplicationShutdown(): Promise<void> {
    if (this.dataSource.isInitialized) {
      await this.dataSource.destroy();
      this.logger.log('database pool closed');
    }
  }
}

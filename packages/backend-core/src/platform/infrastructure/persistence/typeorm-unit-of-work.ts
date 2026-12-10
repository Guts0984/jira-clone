import { AsyncLocalStorage } from 'node:async_hooks';
import type { DataSource, EntityManager } from 'typeorm';
import type { UnitOfWork } from '../../application/unit-of-work.js';

export class TypeOrmUnitOfWork implements UnitOfWork {
  private readonly transaction = new AsyncLocalStorage<EntityManager>();

  constructor(private readonly dataSource: DataSource) {}

  run<T>(work: () => Promise<T>): Promise<T> {
    if (this.transaction.getStore() !== undefined) {
      return work();
    }
    return this.dataSource.transaction('READ COMMITTED', (manager) =>
      this.transaction.run(manager, work),
    );
  }

  manager(): EntityManager {
    const manager = this.transaction.getStore();
    if (manager === undefined) {
      throw new Error('No open unit of work: call this inside unitOfWork.run()');
    }
    return manager;
  }
}

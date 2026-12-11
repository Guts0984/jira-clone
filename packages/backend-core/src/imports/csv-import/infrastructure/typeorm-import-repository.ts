import { TypeOrmRepository } from '../../../platform/infrastructure/persistence/typeorm-repository.js';
import type { TypeOrmUnitOfWork } from '../../../platform/infrastructure/persistence/typeorm-unit-of-work.js';
import type { ImportRepository } from '../application/ports/out/import-repository.js';
import type { Import } from '../domain/import.js';

export class TypeOrmImportRepository extends TypeOrmRepository implements ImportRepository {
  constructor(unitOfWork: TypeOrmUnitOfWork) {
    super(unitOfWork);
  }

  async add(created: Import): Promise<void> {
    await this.saveAggregate(created, async (manager) => {
      await manager.query(
        `INSERT INTO imports (id, project_id, requester_id, status, file_name, storage_key, total_rows, version)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          created.id,
          created.projectId,
          created.requesterId,
          created.status,
          created.fileName,
          created.storageKey,
          created.totalRows,
          created.version,
        ],
      );
    });
  }
}

import type { Clock } from '../../../../platform/application/clock.js';
import type { FileStorage } from '../../../../platform/application/file-storage.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import type { ProjectAccess } from '../../../../project-management/tasks/application/index.js';
import type { CsvReader } from '../ports/out/csv-reader.js';
import type { ImportQueries } from '../ports/out/import-queries.js';
import type { ImportRepository } from '../ports/out/import-repository.js';

export type ImportDeps = {
  unitOfWork: UnitOfWork;
  imports: ImportRepository;
  queries: ImportQueries;
  access: ProjectAccess;
  storage: FileStorage;
  csv: CsvReader;
  clock: Clock;
};

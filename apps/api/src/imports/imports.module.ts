import { Module } from '@nestjs/common';
import {
  CLOCK,
  type Clock,
  CsvParseReader,
  FsFileStorage,
  GetImportProgress,
  type ImportDeps,
  RequestImport,
  SystemClock,
  TypeOrmImportQueries,
  TypeOrmImportRepository,
  TypeOrmProjectAccess,
  type TypeOrmUnitOfWork,
  UNIT_OF_WORK,
} from '@app/backend-core';
import type { Env } from '../config/env.js';
import { ENV } from '../constants.js';
import { ImportsController } from './presentation/http/imports.controller.js';

const IMPORT_DEPS = Symbol('IMPORT_DEPS');

@Module({
  controllers: [ImportsController],
  providers: [
    { provide: CLOCK, useClass: SystemClock },
    {
      provide: IMPORT_DEPS,
      inject: [UNIT_OF_WORK, CLOCK, ENV],
      useFactory: (unitOfWork: TypeOrmUnitOfWork, clock: Clock, env: Env): ImportDeps => ({
        unitOfWork,
        imports: new TypeOrmImportRepository(unitOfWork),
        queries: new TypeOrmImportQueries(unitOfWork),
        access: new TypeOrmProjectAccess(unitOfWork),
        storage: new FsFileStorage(env.UPLOADS_DIR),
        csv: new CsvParseReader(),
        clock,
      }),
    },
    ...[RequestImport, GetImportProgress].map((UseCase) => ({
      provide: UseCase,
      inject: [IMPORT_DEPS],
      useFactory: (deps: ImportDeps) => new UseCase(deps),
    })),
  ],
})
export class ImportsModule {}

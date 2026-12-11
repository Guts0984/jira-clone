import { randomUUID } from 'node:crypto';
import { authorize } from '../../../../project-management/tasks/application/index.js';
import { Import, type ImportStatus } from '../../domain/import.js';
import { countImportRows } from '../../domain/import-file.js';
import type { ImportDeps } from './import-deps.js';

export type RequestImportCommand = {
  actorId: string;
  projectId: string;
  fileName: string;
  content: Uint8Array;
};

export class RequestImport {
  constructor(private readonly deps: ImportDeps) {}

  async execute(
    command: RequestImportCommand,
  ): Promise<{ importId: string; status: ImportStatus }> {
    const { unitOfWork, access, imports, storage, csv, clock } = this.deps;
    const totalRows = countImportRows(command.fileName, csv.read(command.content));
    await unitOfWork.run(() => authorize(access, command.projectId, command.actorId, 'import'));
    const storageKey = await storage.put(command.content);
    try {
      return await unitOfWork.run(async () => {
        await authorize(access, command.projectId, command.actorId, 'import');
        const requested = Import.request({
          id: randomUUID(),
          projectId: command.projectId,
          requesterId: command.actorId,
          fileName: command.fileName,
          storageKey,
          totalRows,
          now: clock.now(),
        });
        await imports.add(requested);
        return { importId: requested.id, status: requested.status };
      });
    } catch (error) {
      await storage.delete(storageKey);
      throw error;
    }
  }
}

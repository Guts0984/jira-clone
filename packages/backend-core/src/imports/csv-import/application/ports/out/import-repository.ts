import type { Import } from '../../../domain/import.js';

export type ImportRowRecord = { rowNumber: number; taskId: string | null; error: string | null };

export interface ImportRepository {
  add(created: Import): Promise<void>;
  findForUpdate(importId: string): Promise<Import | null>;
  save(changed: Import): Promise<void>;
  recordRows(importId: string, rows: ImportRowRecord[]): Promise<number[]>;
}

export const IMPORT_REPOSITORY = Symbol('IMPORT_REPOSITORY');

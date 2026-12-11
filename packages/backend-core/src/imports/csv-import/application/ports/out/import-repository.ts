import type { Import } from '../../../domain/import.js';

export interface ImportRepository {
  add(created: Import): Promise<void>;
}

export const IMPORT_REPOSITORY = Symbol('IMPORT_REPOSITORY');

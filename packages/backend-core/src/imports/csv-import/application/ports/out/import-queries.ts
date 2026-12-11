import type { Page, PageRequest } from '../../../../../platform/application/page.js';
import type { ImportStatus } from '../../../domain/import.js';

export type ImportReportRow = { rowNumber: number; reason: string };

export type ImportProgressView = {
  id: string;
  status: ImportStatus;
  fileName: string;
  total: number;
  processed: number;
  succeeded: number;
  failed: number;
  failureReason: string | null;
  report: Page<ImportReportRow>;
  createdAt: Date;
  startedAt: Date | null;
  finishedAt: Date | null;
};

export interface ImportQueries {
  progress(
    projectId: string,
    importId: string,
    report: PageRequest,
  ): Promise<ImportProgressView | null>;
}

export const IMPORT_QUERIES = Symbol('IMPORT_QUERIES');

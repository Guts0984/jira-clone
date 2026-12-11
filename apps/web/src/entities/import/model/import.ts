import type { components } from '@app/contracts';

export type ImportProgress = components['schemas']['ImportProgressDto'];
export type ImportStatus = ImportProgress['status'];

export const IMPORT_STATUS_LABELS: Record<ImportStatus, string> = {
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  COMPLETED: 'Completed',
  COMPLETED_WITH_ERRORS: 'Completed with errors',
  FAILED: 'Failed',
};

export const isFinished = (status: ImportStatus | undefined) =>
  status === 'COMPLETED' || status === 'COMPLETED_WITH_ERRORS' || status === 'FAILED';

export const IMPORT_POLL_MS = 1500;
export const IMPORT_REPORT_PAGE_SIZE = 10;

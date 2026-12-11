import { ImportFileInvalid, ImportRowInvalid } from './errors.js';

export const IMPORT_HEADER = ['title', 'description', 'priority'] as const;
export const IMPORT_MAX_ROWS = 10_000;
export const IMPORT_MAX_BYTES = 10 * 1024 * 1024;
export const IMPORT_BATCH_SIZE = 500;

export function countImportRows(fileName: string, records: string[][]): number {
  if (!fileName.toLowerCase().endsWith('.csv')) {
    throw new ImportFileInvalid('the file must be a .csv file');
  }
  const [header, ...rows] = records;
  if (header?.join(',') !== IMPORT_HEADER.join(',')) {
    throw new ImportFileInvalid(`the header must be exactly ${IMPORT_HEADER.join(',')}`);
  }
  if (rows.length === 0) {
    throw new ImportFileInvalid('the file has no rows');
  }
  if (rows.length > IMPORT_MAX_ROWS) {
    throw new ImportFileInvalid(`the file has more than ${IMPORT_MAX_ROWS} rows`);
  }
  return rows.length;
}

export type ImportRowFields = { title: string; description: string; priority: string };

export function readImportRow(cells: string[]): ImportRowFields {
  if (cells.length !== IMPORT_HEADER.length) {
    throw new ImportRowInvalid(`expected ${IMPORT_HEADER.length} columns, found ${cells.length}`);
  }
  const [title = '', description = '', priority = ''] = cells;
  return { title, description, priority };
}

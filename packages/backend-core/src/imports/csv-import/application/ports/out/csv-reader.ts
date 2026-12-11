export interface CsvReader {
  read(content: Uint8Array): string[][];
}

export const CSV_READER = Symbol('CSV_READER');

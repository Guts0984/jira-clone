import { parse } from 'csv-parse/sync';
import type { CsvReader } from '../application/ports/out/csv-reader.js';
import { ImportFileInvalid } from '../domain/errors.js';

export class CsvParseReader implements CsvReader {
  read(content: Uint8Array): string[][] {
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(content);
    } catch {
      throw new ImportFileInvalid('the file is not UTF-8');
    }
    try {
      return parse(text.replace(/^\uFEFF/, ''), {
        skip_empty_lines: true,
        relax_column_count: true,
      });
    } catch {
      throw new ImportFileInvalid('the file is not valid CSV');
    }
  }
}

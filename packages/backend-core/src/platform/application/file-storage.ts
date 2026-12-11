import type { Readable } from 'node:stream';

export interface FileStorage {
  put(content: Uint8Array): Promise<string>;
  get(key: string): Readable;
  delete(key: string): Promise<void>;
}

export const FILE_STORAGE = Symbol('FILE_STORAGE');

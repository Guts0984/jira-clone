import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import type { FileStorage } from '../../application/file-storage.js';

const KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export class FsFileStorage implements FileStorage {
  constructor(private readonly directory: string) {}

  async put(content: Uint8Array): Promise<string> {
    const key = randomUUID();
    await writeFile(this.path(key), content, { flag: 'wx' });
    return key;
  }

  get(key: string): Readable {
    return createReadStream(this.path(key));
  }

  async delete(key: string): Promise<void> {
    await rm(this.path(key), { force: true });
  }

  private path(key: string): string {
    if (!KEY.test(key)) {
      throw new Error('Invalid storage key');
    }
    return join(this.directory, key);
  }
}

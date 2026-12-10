import 'reflect-metadata';
import { writeFile } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import { API_PREFIX } from '../api-prefix.js';
import { AppModule } from '../app.module.js';
import { buildOpenApiDocument } from './openapi.js';

const output = process.argv[2];
if (output === undefined) {
  throw new Error('Usage: node dist/openapi/write-openapi.js <output.json>');
}

const app = await NestFactory.create(AppModule, { preview: true, logger: false });
app.setGlobalPrefix(API_PREFIX);
await writeFile(output, `${JSON.stringify(buildOpenApiDocument(app), null, 2)}\n`);
await app.close();

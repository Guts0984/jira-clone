import { createDataSource } from '@app/backend-core';
import request, { type Response } from 'supertest';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it, inject } from 'vitest';
import { createTestApp, type TestApp } from '../testing/create-test-app.js';

const ORIGIN = 'http://localhost:8080';
const PDF = Buffer.from('%PDF-1.7\n%test\n');
const EXE = Buffer.from('MZ\x90\x00\x03\x00\x00\x00fake program');

type Session = Record<string, string>;

function cookiesOf(response: Response): Session {
  const header = response.headers['set-cookie'] as unknown as string[] | undefined;
  return Object.fromEntries(
    (header ?? []).map((cookie) => {
      const [pair = ''] = cookie.split(';');
      const index = pair.indexOf('=');
      return [pair.slice(0, index), decodeURIComponent(pair.slice(index + 1))];
    }),
  );
}

describe('attachments over HTTP (AC09)', () => {
  let dataSource: DataSource;
  let testApp: TestApp;
  const sessions: Record<string, Session> = {};
  let base = '';

  const call = (method: 'get' | 'post' | 'delete', who: string, path: string) => {
    const session = sessions[who] ?? {};
    const cookie = Object.entries(session)
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
    return request(testApp.app.getHttpServer())
      [method](`/api/v1${path}`)
      .set('Origin', ORIGIN)
      .set('Cookie', cookie)
      .set('X-CSRF-Token', session['csrf_token'] ?? '');
  };

  const upload = (content: Buffer, fileName: string) =>
    call('post', 'ann', `${base}/attachments`).attach('file', content, fileName);

  beforeAll(async () => {
    dataSource = await createDataSource({
      url: inject('databaseUrl'),
      poolSize: 4,
      applicationName: 'tests',
    }).initialize();
    testApp = await createTestApp({ dataSource });
    for (const name of ['ann', 'out']) {
      const response = await request(testApp.app.getHttpServer())
        .post('/api/v1/auth/register')
        .set('Origin', ORIGIN)
        .send({
          email: `${name}-attachments-http@example.com`,
          password: 'correct horse battery staple',
          displayName: name,
        });
      expect(response.status).toBe(201);
      sessions[name] = cookiesOf(response);
    }
    const project = await call('post', 'ann', '/projects').send({ name: 'Files' });
    const projectId = (project.body as { id: string }).id;
    const task = await call('post', 'ann', `/projects/${projectId}/tasks`).send({ title: 'Docs' });
    base = `/projects/${projectId}/tasks/${(task.body as { id: string }).id}`;
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  it('stores a PDF and serves it back as a download', async () => {
    const uploaded = await upload(PDF, 'spec.pdf');
    expect(uploaded.status).toBe(201);
    expect(uploaded.body).toMatchObject({ fileName: 'spec.pdf', contentType: 'application/pdf' });

    const download = await call(
      'get',
      'ann',
      `${base}/attachments/${(uploaded.body as { id: string }).id}/download`,
    ).buffer(true);
    expect(download.status).toBe(200);
    expect(download.headers['content-disposition']).toMatch(/^attachment; filename="spec.pdf"/);
    expect(download.headers['x-content-type-options']).toBe('nosniff');
    expect(Buffer.compare(download.body as Buffer, PDF)).toBe(0);
  });

  it('rejects a forbidden file type', async () => {
    const response = await upload(EXE, 'setup.exe');
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'FILE_TYPE_NOT_ALLOWED' });
  });

  it('rejects an .exe renamed to .pdf by its content', async () => {
    const response = await upload(EXE, 'invoice.pdf');
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'FILE_TYPE_NOT_ALLOWED' });
  });

  it('rejects a file over 10 MiB', async () => {
    const big = Buffer.concat([PDF, Buffer.alloc(10 * 1024 * 1024)]);
    const response = await upload(big, 'big.pdf');
    expect(response.status).toBe(413);
  });

  it('hides a download from a user outside the project', async () => {
    const uploaded = await upload(PDF, 'private.pdf');
    const response = await call(
      'get',
      'out',
      `${base}/attachments/${(uploaded.body as { id: string }).id}/download`,
    );
    expect(response.status).toBe(404);
  });
});

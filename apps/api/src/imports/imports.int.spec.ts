import { createDataSource } from '@app/backend-core';
import request, { type Response } from 'supertest';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it, inject } from 'vitest';
import { createTestApp, type TestApp } from '../testing/create-test-app.js';

const ORIGIN = 'http://localhost:8080';
const CSV = Buffer.from('title,description,priority\nFirst,,HIGH\n\nSecond,"multi\nline",\n');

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

describe('import requests over HTTP (B14)', () => {
  let dataSource: DataSource;
  let testApp: TestApp;
  const sessions: Record<string, Session> = {};
  let projectId = '';

  const call = (method: 'get' | 'post', who: string, path: string) => {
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

  const requestImport = (who: string, content: Buffer, fileName = 'tasks.csv') =>
    call('post', who, `/projects/${projectId}/imports`).attach('file', content, fileName);

  beforeAll(async () => {
    dataSource = await createDataSource({
      url: inject('databaseUrl'),
      poolSize: 4,
      applicationName: 'tests',
    }).initialize();
    testApp = await createTestApp({ dataSource });
    for (const name of ['ann', 'mem', 'out']) {
      const response = await request(testApp.app.getHttpServer())
        .post('/api/v1/auth/register')
        .set('Origin', ORIGIN)
        .send({
          email: `${name}-imports-http@example.com`,
          password: 'correct horse battery staple',
          displayName: name,
        });
      expect(response.status).toBe(201);
      sessions[name] = cookiesOf(response);
    }
    projectId = (
      (await call('post', 'ann', '/projects').send({ name: 'Imports' })).body as { id: string }
    ).id;
    await call('post', 'ann', `/projects/${projectId}/members`).send({
      email: 'mem-imports-http@example.com',
      role: 'MEMBER',
    });
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  it('answers 202 with an outbox row although no Redis exists in this test', async () => {
    const response = await requestImport('ann', CSV);
    expect(response.status).toBe(202);
    const { importId } = response.body as { importId: string };
    expect(response.body).toMatchObject({ status: 'PENDING' });
    expect(response.headers['location']).toBe(`/api/v1/projects/${projectId}/imports/${importId}`);

    const outbox = await dataSource.query<{ type: string }[]>(
      `SELECT type FROM outbox_messages WHERE payload->>'aggregateId' = $1`,
      [importId],
    );
    expect(outbox).toEqual([{ type: 'ImportRequested' }]);

    const progress = await call('get', 'ann', `/projects/${projectId}/imports/${importId}`);
    expect(progress.status).toBe(200);
    expect(progress.body).toMatchObject({ status: 'PENDING', total: 2, processed: 0 });
  });

  it('rejects a wrong header before creating an import', async () => {
    const response = await requestImport('ann', Buffer.from('name,priority\nx,HIGH\n'));
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'IMPORT_FILE_INVALID' });
  });

  it('forbids a Member and hides the project from an outsider', async () => {
    expect((await requestImport('mem', CSV)).status).toBe(403);
    expect((await requestImport('out', CSV)).status).toBe(404);
  });
});

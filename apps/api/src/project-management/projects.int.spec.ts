import { randomUUID } from 'node:crypto';
import { createDataSource } from '@app/backend-core';
import request, { type Response } from 'supertest';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it, inject } from 'vitest';
import { createTestApp, type TestApp } from '../testing/create-test-app.js';

const ORIGIN = 'http://localhost:8080';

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

describe('projects & members (AC02, AC15)', () => {
  let dataSource: DataSource;
  let testApp: TestApp;
  const sessions: Record<string, Session> = {};
  const ids: Record<string, string> = {};

  const call = (method: 'get' | 'post' | 'patch' | 'delete', who: string, path: string) => {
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

  beforeAll(async () => {
    dataSource = await createDataSource({
      url: inject('databaseUrl'),
      poolSize: 4,
      applicationName: 'tests',
    }).initialize();
    testApp = await createTestApp({ dataSource });
    for (const name of ['ann', 'ben', 'cat', 'dan']) {
      const response = await request(testApp.app.getHttpServer())
        .post('/api/v1/auth/register')
        .set('Origin', ORIGIN)
        .send({
          email: `${name}-projects@example.com`,
          password: 'correct horse battery staple',
          displayName: name,
        });
      expect(response.status).toBe(201);
      sessions[name] = cookiesOf(response);
      ids[name] = (response.body as { id: string }).id;
    }
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  it('keeps outsiders out, enforces roles, records activity, and freezes an archived project', async () => {
    const created = await call('post', 'ann', '/projects').send({ name: ' Website ' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ name: 'Website', myRole: 'OWNER', version: 1 });
    const projectId = (created.body as { id: string }).id;

    expect(
      (
        await call('post', 'ann', `/projects/${projectId}/members`).send({
          email: 'ben-projects@example.com',
          role: 'ADMIN',
        })
      ).status,
    ).toBe(201);
    expect(
      (
        await call('post', 'ann', `/projects/${projectId}/members`).send({
          email: 'cat-projects@example.com',
          role: 'VIEWER',
        })
      ).status,
    ).toBe(201);
    expect(
      (
        await call('post', 'ann', `/projects/${projectId}/members`).send({
          email: 'nobody@example.com',
          role: 'VIEWER',
        })
      ).body,
    ).toMatchObject({ code: 'USER_NOT_FOUND' });

    // AC02: an outsider gets 404, exactly like an unknown id.
    expect((await call('get', 'dan', `/projects/${projectId}`)).status).toBe(404);
    expect((await call('get', 'dan', `/projects/${randomUUID()}`)).status).toBe(404);
    expect((await call('get', 'dan', '/projects')).body).toMatchObject({ total: 0 });

    // AC02: a Viewer can read but not change; an Admin can't grant Admin.
    expect((await call('get', 'cat', `/projects/${projectId}/members`)).body).toMatchObject({
      total: 3,
    });
    expect(
      (await call('patch', 'cat', `/projects/${projectId}`).send({ version: 3, name: 'X' })).status,
    ).toBe(403);
    expect(
      (
        await call('post', 'ben', `/projects/${projectId}/members`).send({
          email: 'dan-projects@example.com',
          role: 'ADMIN',
        })
      ).status,
    ).toBe(403);
    expect(
      (await call('delete', 'ann', `/projects/${projectId}/members/${ids['ann']}`)).body,
    ).toMatchObject({ code: 'OWNER_PROTECTED' });

    expect(
      (await call('patch', 'ben', `/projects/${projectId}`).send({ version: 1, name: 'Old' })).body,
    ).toMatchObject({ code: 'VERSION_CONFLICT' });
    const renamed = await call('patch', 'ben', `/projects/${projectId}`).send({
      version: 3,
      name: 'Site',
    });
    expect(renamed.body).toMatchObject({ name: 'Site', version: 4, myRole: 'ADMIN' });

    expect(
      (await call('delete', 'ben', `/projects/${projectId}/members/${ids['cat']}`)).status,
    ).toBe(204);
    const outbox = await dataSource.query<{ type: string }[]>(
      `SELECT type FROM outbox_messages WHERE payload->>'projectId' = $1`,
      [projectId],
    );
    expect(outbox.map((row) => row.type)).toEqual(['MemberRemoved']);
    const activity = await dataSource.query<{ action: string }[]>(
      `SELECT action FROM activity_logs WHERE project_id = $1 ORDER BY occurred_at, action`,
      [projectId],
    );
    expect(activity.map((row) => row.action).sort()).toEqual(
      [
        'MemberAdded',
        'MemberAdded',
        'MemberRemoved',
        'ProjectCreated',
        'ProjectDetailsChanged',
      ].sort(),
    );

    // AC15: archived → every change is 409, reads still work.
    expect(
      (await call('patch', 'ben', `/projects/${projectId}`).send({ version: 5, archived: true }))
        .status,
    ).toBe(403);
    const archived = await call('patch', 'ann', `/projects/${projectId}`).send({
      version: 5,
      archived: true,
    });
    expect(archived.body).toMatchObject({ archived: true });
    expect(
      (await call('patch', 'ann', `/projects/${projectId}`).send({ version: 6, name: 'New' })).body,
    ).toMatchObject({ code: 'PROJECT_ARCHIVED' });
    expect(
      (
        await call('post', 'ann', `/projects/${projectId}/members`).send({
          email: 'dan-projects@example.com',
          role: 'VIEWER',
        })
      ).body,
    ).toMatchObject({ code: 'PROJECT_ARCHIVED' });
    expect((await call('get', 'ben', `/projects/${projectId}`)).status).toBe(200);
    expect((await call('get', 'ann', '/projects?archived=true')).body).toMatchObject({ total: 1 });
  });
});

import { createDataSource } from '@app/backend-core';
import request, { type Response } from 'supertest';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it, inject } from 'vitest';
import { createTestApp, type TestApp } from '../testing/create-test-app.js';

const ORIGIN = 'http://localhost:8080';

type Session = Record<string, string>;
type TaskBody = { id: string; title: string; status: string; version: number };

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

describe('tasks over HTTP (AC02, AC03, AC04, AC06, AC15)', () => {
  let dataSource: DataSource;
  let testApp: TestApp;
  const sessions: Record<string, Session> = {};
  const ids: Record<string, string> = {};
  let projectId = '';
  let otherProjectId = '';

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

  const createTask = async (fields: Record<string, unknown>): Promise<TaskBody> => {
    const response = await call('post', 'ann', `/projects/${projectId}/tasks`).send(fields);
    expect(response.status).toBe(201);
    return response.body as TaskBody;
  };

  beforeAll(async () => {
    dataSource = await createDataSource({
      url: inject('databaseUrl'),
      poolSize: 4,
      applicationName: 'tests',
    }).initialize();
    testApp = await createTestApp({ dataSource });
    for (const name of ['ann', 'vic', 'out']) {
      const response = await request(testApp.app.getHttpServer())
        .post('/api/v1/auth/register')
        .set('Origin', ORIGIN)
        .send({
          email: `${name}-tasks-http@example.com`,
          password: 'correct horse battery staple',
          displayName: name,
        });
      expect(response.status).toBe(201);
      sessions[name] = cookiesOf(response);
      ids[name] = (response.body as { id: string }).id;
    }
    projectId = (
      (await call('post', 'ann', '/projects').send({ name: 'Tasks' })).body as { id: string }
    ).id;
    otherProjectId = (
      (await call('post', 'out', '/projects').send({ name: 'Elsewhere' })).body as { id: string }
    ).id;
    expect(
      (
        await call('post', 'ann', `/projects/${projectId}/members`).send({
          email: 'vic-tasks-http@example.com',
          role: 'VIEWER',
        })
      ).status,
    ).toBe(201);
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  it('AC02: a Viewer can read tasks but not change them', async () => {
    const task = await createTask({ title: 'Read only' });
    expect((await call('get', 'vic', `/projects/${projectId}/tasks/${task.id}`)).status).toBe(200);
    expect(
      (await call('post', 'vic', `/projects/${projectId}/tasks`).send({ title: 'x' })).status,
    ).toBe(403);
    expect(
      (
        await call('patch', 'vic', `/projects/${projectId}/tasks/${task.id}/status`).send({
          status: 'IN_PROGRESS',
          version: 1,
        })
      ).status,
    ).toBe(403);
  });

  it('AC03: a forbidden transition is 409 and leaves the task unchanged', async () => {
    const task = await createTask({ title: 'Jump' });
    const response = await call(
      'patch',
      'ann',
      `/projects/${projectId}/tasks/${task.id}/status`,
    ).send({
      status: 'DONE',
      version: 1,
    });
    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ code: 'TASK_INVALID_TRANSITION' });
    const after = await call('get', 'ann', `/projects/${projectId}/tasks/${task.id}`);
    expect(after.body).toMatchObject({ status: 'TODO', version: 1 });
  });

  it('AC04: two updates of the same version → one 200, one 409 VERSION_CONFLICT', async () => {
    const task = await createTask({ title: 'Race' });
    const move = () =>
      call('patch', 'ann', `/projects/${projectId}/tasks/${task.id}/status`).send({
        status: 'IN_PROGRESS',
        version: 1,
      });
    const statuses = (await Promise.all([move(), move()]))
      .map((response) => response.status)
      .sort();
    expect(statuses).toEqual([200, 409]);
  });

  it('AC06: an assignee from another project is rejected', async () => {
    const response = await call('post', 'ann', `/projects/${projectId}/tasks`).send({
      title: 'Outsourced',
      assigneeId: ids['out'],
    });
    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({ code: 'ASSIGNEE_NOT_MEMBER' });
  });

  it('AC15: nested routes check membership and that the task belongs to the project', async () => {
    const task = await createTask({ title: 'Mine' });
    expect((await call('get', 'out', `/projects/${projectId}/tasks/${task.id}`)).status).toBe(404);
    expect((await call('get', 'out', `/projects/${otherProjectId}/tasks/${task.id}`)).status).toBe(
      404,
    );
    expect(
      (await call('delete', 'out', `/projects/${otherProjectId}/tasks/${task.id}?version=1`))
        .status,
    ).toBe(404);
    expect((await call('get', 'ann', `/projects/${projectId}/tasks/${task.id}`)).status).toBe(200);
  });

  it('lists with filters, search and a stable sort', async () => {
    const list = async (query: string) =>
      (await call('get', 'ann', `/projects/${projectId}/tasks?${query}`)).body as {
        items: TaskBody[];
        total: number;
      };
    await createTask({ title: 'Sort zeta', priority: 'LOW' });
    await createTask({ title: 'Sort alpha', priority: 'URGENT', description: 'needle 100%' });
    await createTask({ title: 'Sort beta', priority: 'URGENT' });

    const byPriority = await list('q=Sort&sort=-priority');
    expect(byPriority.total).toBe(3);
    expect(byPriority.items.map((task) => task.title)).toEqual(
      expect.arrayContaining(['Sort alpha', 'Sort beta']),
    );
    expect(byPriority.items[2]!.title).toBe('Sort zeta');

    expect((await list('q=needle%20100%25')).items.map((task) => task.title)).toEqual([
      'Sort alpha',
    ]);
    expect(
      (await list('q=Sort&sort=title&limit=2&page=2')).items.map((task) => task.title),
    ).toEqual(['Sort zeta']);
    expect((await list('status=DONE')).total).toBe(0);
    expect((await call('get', 'ann', `/projects/${projectId}/tasks?sort=bogus`)).status).toBe(400);
  });
});

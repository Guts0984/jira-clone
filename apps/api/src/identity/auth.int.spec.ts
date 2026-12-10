import { Controller, Post } from '@nestjs/common';
import { createDataSource } from '@app/backend-core';
import request, { type Response } from 'supertest';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it, inject } from 'vitest';
import type { ApiErrorDto } from '../http/api-error.dto.js';
import { createTestApp, type TestApp } from '../testing/create-test-app.js';

const ORIGIN = 'http://localhost:8080';
const PASSWORD = 'correct horse battery staple';

@Controller('probe')
class ProtectedProbeController {
  @Post()
  change(): { ok: true } {
    return { ok: true };
  }
}

/** name → value of every Set-Cookie of a response. */
function cookiesOf(response: Response): Record<string, string> {
  const header = response.headers['set-cookie'] as unknown as string[] | undefined;
  return Object.fromEntries(
    (header ?? []).map((cookie) => {
      const [pair = ''] = cookie.split(';');
      const index = pair.indexOf('=');
      return [pair.slice(0, index), decodeURIComponent(pair.slice(index + 1))];
    }),
  );
}

const cookieHeader = (cookies: Record<string, string>) =>
  Object.entries(cookies)
    .filter(([, value]) => value !== '')
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');

describe('auth (AC01)', () => {
  let dataSource: DataSource;
  let testApp: TestApp;
  const http = () => request(testApp.app.getHttpServer());
  const post = (path: string, cookies: Record<string, string> = {}) =>
    http().post(`/api/v1${path}`).set('Origin', ORIGIN).set('Cookie', cookieHeader(cookies));

  beforeAll(async () => {
    dataSource = await createDataSource({
      url: inject('databaseUrl'),
      poolSize: 4,
      applicationName: 'tests',
    }).initialize();
    testApp = await createTestApp({ dataSource, controllers: [ProtectedProbeController] });
  });

  afterAll(async () => {
    await testApp.app.close(); // also closes the DataSource (PersistenceModule)
  });

  it('registers, refreshes, rejects the old refresh, logs out, and never logs secrets', async () => {
    const registered = await post('/auth/register').send({
      email: 'Ann@Example.com',
      password: PASSWORD,
      displayName: 'Ann',
    });
    expect(registered.status).toBe(201);
    expect(registered.body).toMatchObject({ email: 'ann@example.com', displayName: 'Ann' });
    const first = cookiesOf(registered);
    expect(Object.keys(first).sort()).toEqual(['access_token', 'csrf_token', 'refresh_token']);

    const me = await http().get('/api/v1/auth/me').set('Cookie', cookieHeader(first));
    expect(me.status).toBe(200);
    expect(me.body).toMatchObject({ email: 'ann@example.com' });

    const withoutCsrf = await post('/probe', first);
    expect(withoutCsrf.status).toBe(403);
    expect((withoutCsrf.body as ApiErrorDto).code).toBe('CSRF_INVALID');
    const withCsrf = await post('/probe', first).set('X-CSRF-Token', first['csrf_token'] ?? '');
    expect(withCsrf.status).toBe(201);

    const refreshed = await post('/auth/refresh', first);
    expect(refreshed.status).toBe(204);
    const second = cookiesOf(refreshed);
    expect(second['refresh_token']).not.toBe(first['refresh_token']);

    const reused = await post('/auth/refresh', first);
    expect(reused.status).toBe(401);
    expect((reused.body as ApiErrorDto).code).toBe('SESSION_EXPIRED');
    // Reuse ended all of Ann's sessions, including the one just created.
    expect((await post('/auth/refresh', second)).status).toBe(401);

    const wrong = await post('/auth/login').send({ email: 'ann@example.com', password: 'x' });
    expect(wrong.status).toBe(401);
    expect((wrong.body as ApiErrorDto).code).toBe('INVALID_CREDENTIALS');

    const loggedIn = await post('/auth/login').send({
      email: 'ann@example.com',
      password: PASSWORD,
    });
    expect(loggedIn.status).toBe(200);
    const third = cookiesOf(loggedIn);

    expect((await post('/auth/logout', third)).status).toBe(204);
    expect((await post('/auth/refresh', third)).status).toBe(401);

    const logs = JSON.stringify(testApp.logs());
    for (const secret of [PASSWORD, ...Object.values(first), ...Object.values(third)]) {
      expect(logs).not.toContain(secret);
    }
  });

  it('rejects an unsafe request from another origin', async () => {
    const response = await http()
      .post('/api/v1/auth/login')
      .set('Origin', 'https://evil.example')
      .send({ email: 'ann@example.com', password: PASSWORD });
    expect(response.status).toBe(403);
    expect((response.body as ApiErrorDto).code).toBe('CSRF_INVALID');
  });
});

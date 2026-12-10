import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, type TestApp } from '../testing/create-test-app.js';

describe('health endpoints', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp();
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  it.each(['/api/v1/health/live', '/api/v1/health/ready'])('%s answers 200 ok', async (path) => {
    const response = await request(testApp.app.getHttpServer()).get(path);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('answers ready 503 unavailable when the database is unreachable', async () => {
    const down = await createTestApp({ databaseUp: false });

    const response = await request(down.app.getHttpServer()).get('/api/v1/health/ready');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'unavailable' });
    await down.app.close();
  });

  it('does not write a request log line for health probes', async () => {
    await request(testApp.app.getHttpServer()).get('/api/v1/health/live');

    expect(testApp.logs().filter((line) => line.msg === 'request completed')).toEqual([]);
  });
});

import type { OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp } from '../testing/create-test-app.js';

describe('OpenAPI document', () => {
  it('is served with Swagger UI outside production', async () => {
    const { app } = await createTestApp({ env: { NODE_ENV: 'development' } });

    const json = await request(app.getHttpServer()).get('/api/v1/openapi.json');
    const ui = await request(app.getHttpServer()).get('/api/v1/docs');

    expect(json.status).toBe(200);
    const document = json.body as OpenAPIObject;
    expect(document.paths).toHaveProperty('/api/v1/health/live');
    expect(document.components?.schemas).toHaveProperty('ApiErrorDto');
    expect(ui.status).toBe(200);
    await app.close();
  });

  it('is not served in production', async () => {
    const { app } = await createTestApp({ env: { NODE_ENV: 'production' } });

    const json = await request(app.getHttpServer()).get('/api/v1/openapi.json');
    const ui = await request(app.getHttpServer()).get('/api/v1/docs');

    expect(json.status).toBe(404);
    expect(json.body).toMatchObject({ code: 'NOT_FOUND' });
    expect(ui.status).toBe(404);
    await app.close();
  });
});

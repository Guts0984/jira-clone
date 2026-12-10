import 'reflect-metadata';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Request, Response } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../app.module.js';
import { configureApp } from '../configure-app.js';

describe('request id and client IP', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    app.use('/probe', (req: Request, res: Response) => {
      res.json({ ip: req.ip, requestId: req.requestId });
    });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const probe = () => request(app.getHttpServer()).get('/probe');

  it('keeps a safe X-Request-Id from Nginx and returns it', async () => {
    const response = await probe().set('X-Request-Id', '0f3c9a2b7d4e4b1c8a6f5e2d1c0b9a87');

    expect(response.body).toMatchObject({ requestId: '0f3c9a2b7d4e4b1c8a6f5e2d1c0b9a87' });
    expect(response.headers['x-request-id']).toBe('0f3c9a2b7d4e4b1c8a6f5e2d1c0b9a87');
  });

  it('generates an id when the header is missing', async () => {
    const response = await probe();

    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('replaces an unsafe id instead of logging it', async () => {
    const response = await probe().set('X-Request-Id', 'abc"} injected log line');

    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('uses the address set by the one trusted proxy as req.ip', async () => {
    const response = await probe().set('X-Forwarded-For', '203.0.113.7');

    expect(response.body).toMatchObject({ ip: '203.0.113.7' });
  });

  it('ignores addresses a client prepended before the proxy hop', async () => {
    const response = await probe().set('X-Forwarded-For', '1.2.3.4, 203.0.113.7');

    expect(response.body).toMatchObject({ ip: '203.0.113.7' });
  });
});

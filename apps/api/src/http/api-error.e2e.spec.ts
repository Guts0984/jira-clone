import { Body, Controller, Get, Logger, Post } from '@nestjs/common';
import { DomainError } from '@app/backend-core';
import { IsString, MaxLength } from 'class-validator';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Public } from '../identity/presentation/http/auth.guard.js';
import { createTestApp, type TestApp } from '../testing/create-test-app.js';
import type { ApiErrorDto } from './api-error.dto.js';

class ProbeDto {
  @IsString()
  @MaxLength(5)
  title!: string;
}

class ProbeArchived extends DomainError {
  readonly code = 'PROJECT_ARCHIVED';
  readonly kind = 'conflict';

  constructor() {
    super('The project is archived.');
  }
}

@Public()
@Controller('probe')
class ProbeController {
  private readonly logger = new Logger(ProbeController.name);

  @Post()
  create(@Body() dto: ProbeDto): ProbeDto {
    return dto;
  }

  @Get('domain-error')
  domainError(): never {
    throw new ProbeArchived();
  }

  @Get('crash')
  crash(): never {
    throw new Error('db password=hunter2 leaked in a driver message');
  }

  @Post('log-secrets')
  logSecrets(@Body() body: { password: string }): { ok: true } {
    this.logger.log({ user: { password: body.password }, token: 'tok-123' }, 'logging an object');
    return { ok: true };
  }
}

describe('error envelope and request logging', () => {
  let testApp: TestApp;
  const http = () => request(testApp.app.getHttpServer());
  const post = (path: string) => http().post(path).set('Origin', 'http://localhost:8080');

  beforeAll(async () => {
    testApp = await createTestApp({ controllers: [ProbeController] });
  });

  afterAll(async () => {
    await testApp.app.close();
  });

  it('answers an unknown field with 400 VALIDATION_FAILED and the request id of the header', async () => {
    const response = await post('/api/v1/probe')
      .set('X-Request-Id', 'req-unknown-field')
      .send({ title: 'ok', priority: 'HIGH' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'VALIDATION_FAILED',
      message: 'The request is invalid.',
      requestId: 'req-unknown-field',
      details: [{ field: 'priority', message: 'property priority should not exist' }],
    });
    expect(response.headers['x-request-id']).toBe((response.body as ApiErrorDto).requestId);
  });

  it('lists every invalid field without echoing the value', async () => {
    const response = await post('/api/v1/probe').send({ title: 'far too long' });

    expect(response.status).toBe(400);
    expect((response.body as ApiErrorDto).details).toEqual([
      { field: 'title', message: 'title must be shorter than or equal to 5 characters' },
    ]);
    expect(JSON.stringify(response.body)).not.toContain('far too long');
  });

  it('answers malformed JSON with 400 VALIDATION_FAILED', async () => {
    const response = await post('/api/v1/probe')
      .set('Content-Type', 'application/json')
      .send('{"title":');

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'VALIDATION_FAILED' });
    expect((response.body as ApiErrorDto).requestId).toBe(response.headers['x-request-id']);
  });

  it('answers an unknown route with the 404 NOT_FOUND envelope', async () => {
    const response = await http().get('/api/v1/nothing-here').set('X-Request-Id', 'req-404');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      code: 'NOT_FOUND',
      message: 'Not found.',
      requestId: 'req-404',
    });
  });

  it('maps a domain error by its kind and keeps its code and message', async () => {
    const response = await http().get('/api/v1/probe/domain-error');

    expect(response.status).toBe(409);
    expect(response.body).toMatchObject({
      code: 'PROJECT_ARCHIVED',
      message: 'The project is archived.',
    });
  });

  it('hides an unexpected error behind 500 INTERNAL_ERROR and logs it with the request id', async () => {
    const response = await http().get('/api/v1/probe/crash').set('X-Request-Id', 'req-crash');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong. Quote the request id.',
      requestId: 'req-crash',
    });
    expect(JSON.stringify(response.body)).not.toContain('hunter2');

    const errorLog = testApp
      .logs()
      .find((line) => line.level === 50 && line.requestId === 'req-crash');
    expect(errorLog).toBeDefined();
    expect(JSON.stringify(errorLog)).toContain('ProbeController');
  });

  it('writes a JSON request log with requestId, method, path and status', async () => {
    await post('/api/v1/probe?search=x').set('X-Request-Id', 'req-log').send({ title: 'ok' });

    const completed = testApp
      .logs()
      .find((line) => line.msg === 'request completed' && line.requestId === 'req-log');
    expect(completed).toMatchObject({
      requestId: 'req-log',
      req: { method: 'POST', path: '/api/v1/probe' },
      res: { statusCode: 201 },
    });
    expect(typeof completed?.time).toBe('string');
  });

  it('never writes cookie, authorization or password values to the logs', async () => {
    await post('/api/v1/probe/log-secrets')
      .set('Cookie', 'access_token=cookie-secret-value; csrf_token=csrf-secret-value')
      .set('Authorization', 'Bearer bearer-secret-value')
      .send({ password: 'password-secret-value' });

    const written = JSON.stringify(testApp.logs());
    expect(written).toContain('logging an object');
    for (const secret of [
      'cookie-secret-value',
      'csrf-secret-value',
      'bearer-secret-value',
      'password-secret-value',
      'tok-123',
    ]) {
      expect(written).not.toContain(secret);
    }
  });
});

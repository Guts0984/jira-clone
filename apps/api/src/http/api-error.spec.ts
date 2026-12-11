import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  NotFoundException,
  PayloadTooLargeException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { DomainError, type DomainErrorKind } from '@app/backend-core';
import { describe, expect, it } from 'vitest';
import { toApiError } from './api-error.js';
import { RequestValidationError } from './validation.js';

function domainError(kind: DomainErrorKind, details?: Record<string, unknown>): DomainError {
  return new (class extends DomainError {
    readonly code = 'SOME_RULE';
    readonly kind = kind;
  })('A business rule was broken.', details);
}

describe('toApiError', () => {
  it.each([
    ['invalid', 400],
    ['not-found', 404],
    ['forbidden', 403],
    ['conflict', 409],
  ] as const)('maps a %s domain error to %i', (kind, status) => {
    expect(toApiError(domainError(kind))).toEqual({
      status,
      body: { code: 'SOME_RULE', message: 'A business rule was broken.' },
    });
  });

  it('passes domain error details through', () => {
    expect(toApiError(domainError('invalid', { reason: 'NOT_UTF8' })).body.details).toEqual({
      reason: 'NOT_UTF8',
    });
  });

  it('answers domain field errors like request validation errors', () => {
    const details = toApiError(
      domainError('invalid', { fields: [{ field: 'name', reason: 'must be 1-100 characters' }] }),
    ).body.details;
    expect(details).toEqual([{ field: 'name', message: 'name must be 1-100 characters' }]);
  });

  it('lists invalid fields for a validation error', () => {
    const error = new RequestValidationError([{ field: 'title', message: 'title is required' }]);

    expect(toApiError(error)).toEqual({
      status: 400,
      body: {
        code: 'VALIDATION_FAILED',
        message: 'The request is invalid.',
        details: [{ field: 'title', message: 'title is required' }],
      },
    });
  });

  it.each([
    [new UnauthorizedException(), 401, 'UNAUTHENTICATED'],
    [new ForbiddenException(), 403, 'FORBIDDEN'],
    [new NotFoundException('Cannot GET /x'), 404, 'NOT_FOUND'],
    [new PayloadTooLargeException(), 413, 'PAYLOAD_TOO_LARGE'],
    [new HttpException('teapot', HttpStatus.I_AM_A_TEAPOT), 418, 'REQUEST_FAILED'],
  ])('maps %o to %i %s with a fixed message', (exception, status, code) => {
    const result = toApiError(exception);

    expect(result.status).toBe(status);
    expect(result.body.code).toBe(code);
    expect(result.body.message).not.toContain('/x');
  });

  it.each([new Error('boom'), new ServiceUnavailableException(), 'a thrown string'])(
    'hides %o behind 500 INTERNAL_ERROR',
    (exception) => {
      expect(toApiError(exception)).toEqual({
        status: 500,
        body: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Quote the request id.' },
      });
    },
  );
});

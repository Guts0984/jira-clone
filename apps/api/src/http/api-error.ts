import { HttpException, HttpStatus } from '@nestjs/common';
import { DomainError, type DomainErrorKind } from '@app/backend-core';
import type { ApiErrorDto } from './api-error.dto.js';
import { RequestValidationError } from './validation.js';

export type ApiErrorResponse = {
  status: number;
  body: Omit<ApiErrorDto, 'requestId'>;
};

const STATUS_BY_KIND: Record<DomainErrorKind, HttpStatus> = {
  invalid: HttpStatus.BAD_REQUEST,
  unauthenticated: HttpStatus.UNAUTHORIZED,
  forbidden: HttpStatus.FORBIDDEN,
  'not-found': HttpStatus.NOT_FOUND,
  conflict: HttpStatus.CONFLICT,
  'rate-limited': HttpStatus.TOO_MANY_REQUESTS,
};

const CODE_BY_HTTP_STATUS: Partial<Record<number, { code: string; message: string }>> = {
  [HttpStatus.BAD_REQUEST]: { code: 'VALIDATION_FAILED', message: 'The request is invalid.' },
  [HttpStatus.UNAUTHORIZED]: { code: 'UNAUTHENTICATED', message: 'Log in to continue.' },
  [HttpStatus.FORBIDDEN]: { code: 'FORBIDDEN', message: 'You are not allowed to do this.' },
  [HttpStatus.NOT_FOUND]: { code: 'NOT_FOUND', message: 'Not found.' },
  [HttpStatus.PAYLOAD_TOO_LARGE]: {
    code: 'PAYLOAD_TOO_LARGE',
    message: 'The request is too large.',
  },
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: {
    code: 'UNSUPPORTED_MEDIA_TYPE',
    message: 'This content type is not supported here.',
  },
  [HttpStatus.TOO_MANY_REQUESTS]: { code: 'RATE_LIMITED', message: 'Too many requests.' },
};

const INTERNAL: ApiErrorResponse = {
  status: HttpStatus.INTERNAL_SERVER_ERROR,
  body: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Quote the request id.' },
};

export function toApiError(exception: unknown): ApiErrorResponse {
  if (exception instanceof DomainError) {
    return {
      status: STATUS_BY_KIND[exception.kind],
      body: {
        code: exception.code,
        message: exception.message,
        ...(exception.details === undefined ? {} : { details: domainDetails(exception.details) }),
      },
    };
  }

  if (exception instanceof RequestValidationError) {
    return {
      status: HttpStatus.BAD_REQUEST,
      body: { code: 'VALIDATION_FAILED', message: exception.message, details: exception.fields },
    };
  }

  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    if (status >= 500) {
      return INTERNAL;
    }
    return {
      status,
      body: CODE_BY_HTTP_STATUS[status] ?? {
        code: 'REQUEST_FAILED',
        message: 'The request failed.',
      },
    };
  }

  return INTERNAL;
}

type DomainFieldError = { field: string; reason: string };

/** Domain validation errors carry `{ fields }`; the API answers them like DTO validation: `[{ field, message }]`. */
function domainDetails(
  details: Readonly<Record<string, unknown>>,
): NonNullable<ApiErrorDto['details']> {
  const fields = details['fields'] as DomainFieldError[] | undefined;
  if (Array.isArray(fields)) {
    return fields.map(({ field, reason }) => ({ field, message: `${field} ${reason}` }));
  }
  return { ...details };
}

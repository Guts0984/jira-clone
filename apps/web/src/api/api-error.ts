import type { ApiError as ApiErrorBody } from '@app/contracts';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId: string | undefined;
  readonly details: ApiErrorBody['details'];

  constructor(status: number, body: Partial<ApiErrorBody> | undefined) {
    super(body?.message ?? 'Something went wrong. Please try again.');
    this.name = 'ApiError';
    this.status = status;
    this.code = body?.code ?? 'UNKNOWN_ERROR';
    this.requestId = body?.requestId;
    this.details = body?.details;
  }
}

export function unwrap<T>(result: { data?: T; error?: unknown; response: Response }): T {
  if (result.response.ok) {
    return result.data as T;
  }
  throw new ApiError(result.response.status, result.error as Partial<ApiErrorBody> | undefined);
}

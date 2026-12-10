import { Catch, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Request, Response } from 'express';
import type { ApiErrorDto } from './api-error.dto.js';
import { toApiError } from './api-error.js';

@Catch()
export class ApiErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const { status, body } = toApiError(exception);

    if (status >= 500) {
      this.logger.error(exception);
    }

    const envelope: ApiErrorDto = { ...body, requestId: request.requestId };
    response.status(status).json(envelope);
  }
}

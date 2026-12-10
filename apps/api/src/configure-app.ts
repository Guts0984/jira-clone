import type { NestExpressApplication } from '@nestjs/platform-express';
import { requestId } from './http/request-id.js';

//everything that changes how we handle http globally

export const API_PREFIX = 'api/v1';

export function configureApp(app: NestExpressApplication): void {
  app.set('trust proxy', 1);
  app.use(requestId());
  app.setGlobalPrefix(API_PREFIX);
}

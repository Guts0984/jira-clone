import type { NestExpressApplication } from '@nestjs/platform-express';
import { API_PREFIX } from './api-prefix.js';
import type { Env } from './config/env.js';
import { requestId } from './http/request-id.js';
import { serveOpenApi } from './openapi/openapi.js';

export function configureApp(app: NestExpressApplication, env: Pick<Env, 'NODE_ENV'>): void {
  app.set('trust proxy', 1);
  app.use(requestId());
  app.setGlobalPrefix(API_PREFIX);
  if (env.NODE_ENV !== 'production') {
    serveOpenApi(app);
  }
}

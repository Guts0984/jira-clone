import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { API_PREFIX } from './constants.js';
import type { Env } from './config/env.js';
import { requestId } from './http/request-id.js';
import { serveOpenApi } from './openapi/openapi.js';

export function configureApp(app: NestExpressApplication, env: Pick<Env, 'NODE_ENV'>): void {
  app.set('trust proxy', 1);
  app.use(requestId());
  app.use(cookieParser());
  app.setGlobalPrefix(API_PREFIX);
  if (env.NODE_ENV !== 'production') {
    serveOpenApi(app);
  }
}

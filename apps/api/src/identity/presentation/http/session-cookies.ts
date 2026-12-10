import type { IssuedSession } from '@app/backend-core';
import type { CookieOptions, Response } from 'express';
import { API_PREFIX } from '../../../constants.js';
import type { Env } from '../../../config/env.js';
import { createCsrfToken } from './csrf-token.js';

export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';
export const CSRF_COOKIE = 'csrf_token';
export const CSRF_HEADER = 'x-csrf-token';

const REFRESH_PATH = `/${API_PREFIX}/auth`;

type CookieEnv = Pick<Env, 'NODE_ENV' | 'CSRF_SECRET' | 'ACCESS_TOKEN_TTL_SECONDS'>;

function base(env: CookieEnv): CookieOptions {
  return { sameSite: 'lax', secure: env.NODE_ENV === 'production' };
}

export function setSessionCookies(
  response: Response,
  env: CookieEnv,
  session: IssuedSession,
): void {
  const sessionMaxAge = session.refreshExpiresAt.getTime() - Date.now();
  response.cookie(ACCESS_COOKIE, session.accessToken, {
    ...base(env),
    httpOnly: true,
    path: '/',
    maxAge: env.ACCESS_TOKEN_TTL_SECONDS * 1000,
  });
  response.cookie(REFRESH_COOKIE, session.refreshSecret, {
    ...base(env),
    httpOnly: true,
    path: REFRESH_PATH,
    maxAge: sessionMaxAge,
  });
  response.cookie(CSRF_COOKIE, createCsrfToken(env.CSRF_SECRET, session.sessionId), {
    ...base(env),
    httpOnly: false,
    path: '/',
    maxAge: sessionMaxAge,
  });
}

export function clearSessionCookies(response: Response, env: CookieEnv): void {
  response.clearCookie(ACCESS_COOKIE, { ...base(env), httpOnly: true, path: '/' });
  response.clearCookie(REFRESH_COOKIE, { ...base(env), httpOnly: true, path: REFRESH_PATH });
  response.clearCookie(CSRF_COOKIE, { ...base(env), path: '/' });
}

import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TOKEN_ISSUER, type AccessClaims, type TokenIssuer } from '@app/backend-core';
import type { Request } from 'express';
import { ENV } from '../../../constants.js';
import type { Env } from '../../../config/env.js';
import { requestContext } from '../../../http/request-context.js';
import { CsrfInvalid, Unauthenticated } from './auth-errors.js';
import { isValidCsrfToken } from './csrf-token.js';
import { ACCESS_COOKIE, CSRF_COOKIE, CSRF_HEADER } from './session-cookies.js';

const PUBLIC = 'isPublic';
/** No access token needed (register, login, refresh, logout, health). Origin is still checked. */
export const Public = () => SetMetadata(PUBLIC, true);

export type AuthenticatedRequest = Request & { auth: AccessClaims };

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Global guard, in this order:
 * 1. unsafe method → exact Origin match and no `Sec-Fetch-Site: cross-site` (#69), else 403 CSRF_INVALID;
 * 2. @Public() → done;
 * 3. valid access_token cookie, else 401 UNAUTHENTICATED;
 * 4. unsafe method → X-CSRF-Token equals the csrf_token cookie and is signed for this Session, else 403.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(TOKEN_ISSUER) private readonly tokens: TokenIssuer,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const unsafe = !SAFE_METHODS.has(request.method);

    if (unsafe && !this.isSameOrigin(request)) {
      throw new CsrfInvalid();
    }
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic === true) {
      return true;
    }

    const cookies = request.cookies as Record<string, string | undefined>;
    const claims = await this.tokens.verifyAccessToken(cookies[ACCESS_COOKIE] ?? '');
    if (claims === null) {
      throw new Unauthenticated();
    }
    if (unsafe && !this.hasValidCsrfToken(request, cookies[CSRF_COOKIE], claims.sessionId)) {
      throw new CsrfInvalid();
    }

    request.auth = claims;
    requestContext.setActor(claims.userId);
    return true;
  }

  private isSameOrigin(request: Request): boolean {
    return (
      request.headers.origin === this.env.APP_ORIGIN &&
      request.headers['sec-fetch-site'] !== 'cross-site'
    );
  }

  private hasValidCsrfToken(
    request: Request,
    cookie: string | undefined,
    sessionId: string,
  ): boolean {
    const header = request.headers[CSRF_HEADER];
    return (
      typeof header === 'string' &&
      header === cookie &&
      isValidCsrfToken(this.env.CSRF_SECRET, sessionId, header)
    );
  }
}

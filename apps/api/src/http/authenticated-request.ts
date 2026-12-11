import type { AccessClaims } from '@app/backend-core';
import type { Request } from 'express';

/** A request that passed the AuthGuard: `auth.userId` is the logged-in User. */
export type AuthenticatedRequest = Request & { auth: AccessClaims };

import type { AccessClaims } from '@app/backend-core';
import type { Request } from 'express';

export type AuthenticatedRequest = Request & { auth: AccessClaims };

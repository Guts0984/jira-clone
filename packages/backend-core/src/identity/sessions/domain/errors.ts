import { DomainError } from '../../../platform/domain/domain-error.js';

export class InvalidCredentials extends DomainError {
  readonly code = 'INVALID_CREDENTIALS';
  readonly kind = 'unauthenticated';

  constructor() {
    super('Email or password is wrong');
  }
}

export class LoginTemporarilyLocked extends DomainError {
  readonly code = 'LOGIN_TEMPORARILY_LOCKED';
  readonly kind = 'rate-limited';

  constructor() {
    super('Too many failed logins; try again in a minute');
  }
}

export class SessionExpired extends DomainError {
  readonly code = 'SESSION_EXPIRED';
  readonly kind = 'unauthenticated';

  constructor() {
    super('Your session has ended; log in again');
  }
}

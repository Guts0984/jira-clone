import { DomainError } from '@app/backend-core';

export class Unauthenticated extends DomainError {
  readonly code = 'UNAUTHENTICATED';
  readonly kind = 'unauthenticated';

  constructor() {
    super('Log in to continue.');
  }
}

export class CsrfInvalid extends DomainError {
  readonly code = 'CSRF_INVALID';
  readonly kind = 'forbidden';

  constructor() {
    super('The request did not pass the CSRF check.');
  }
}

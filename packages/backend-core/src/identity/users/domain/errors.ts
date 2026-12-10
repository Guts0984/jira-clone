import { DomainError } from '../../../platform/domain/domain-error.js';

export class InvalidUserInput extends DomainError {
  readonly code = 'VALIDATION_FAILED';
  readonly kind = 'invalid';

  constructor(field: 'email' | 'displayName' | 'password', reason: string) {
    super(`Invalid ${field}: ${reason}`, { fields: [{ field, reason }] });
  }
}

export class EmailTaken extends DomainError {
  readonly code = 'EMAIL_TAKEN';
  readonly kind = 'conflict';

  constructor() {
    super('This email is already registered');
  }
}

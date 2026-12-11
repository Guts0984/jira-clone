import { DomainError } from '../../../platform/domain/domain-error.js';

export class ImportFileInvalid extends DomainError {
  readonly code = 'IMPORT_FILE_INVALID';
  readonly kind = 'invalid';

  constructor(reason: string) {
    super(`The import file is invalid: ${reason}`, { reason });
  }
}

export class ImportNotFound extends DomainError {
  readonly code = 'NOT_FOUND';
  readonly kind = 'not-found';

  constructor() {
    super('Import not found');
  }
}

export class ImportRowInvalid extends DomainError {
  readonly code = 'VALIDATION_FAILED';
  readonly kind = 'invalid';
}

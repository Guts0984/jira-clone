import { DomainError } from './domain-error.js';

export class VersionConflict extends DomainError {
  readonly code = 'VERSION_CONFLICT';
  readonly kind = 'conflict';

  constructor() {
    super('Someone saved a newer version first; reload and try again');
  }
}

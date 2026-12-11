import { DomainError } from '../../../platform/domain/domain-error.js';

export class FileTypeNotAllowed extends DomainError {
  readonly code = 'FILE_TYPE_NOT_ALLOWED';
  readonly kind = 'invalid';

  constructor() {
    super('Only PDF, PNG and JPEG files are allowed, and the extension must match the content');
  }
}

export class FileTooLarge extends DomainError {
  readonly code = 'FILE_TOO_LARGE';
  readonly kind = 'invalid';

  constructor(maxBytes: number) {
    super(`A file must be between 1 byte and ${maxBytes} bytes`, { maxBytes });
  }
}

export class InvalidFileName extends DomainError {
  readonly code = 'VALIDATION_FAILED';
  readonly kind = 'invalid';

  constructor() {
    super('Invalid fileName: must not be empty', {
      fields: [{ field: 'fileName', reason: 'must not be empty' }],
    });
  }
}

export class AttachmentNotFound extends DomainError {
  readonly code = 'NOT_FOUND';
  readonly kind = 'not-found';

  constructor() {
    super('Attachment not found');
  }
}

export class AttachmentDeleteNotAllowed extends DomainError {
  readonly code = 'FORBIDDEN';
  readonly kind = 'forbidden';

  constructor() {
    super('Only the uploader, an Owner or an Admin can delete this attachment');
  }
}

import { DomainError } from '../../../platform/domain/domain-error.js';

export class InvalidProjectInput extends DomainError {
  readonly code = 'VALIDATION_FAILED';
  readonly kind = 'invalid';

  constructor(field: 'name' | 'description' | 'archived', reason: string) {
    super(`Invalid ${field}: ${reason}`, { fields: [{ field, reason }] });
  }
}

export class ProjectNotFound extends DomainError {
  readonly code = 'NOT_FOUND';
  readonly kind = 'not-found';

  constructor() {
    super('Project not found');
  }
}

export class MemberNotFound extends DomainError {
  readonly code = 'NOT_FOUND';
  readonly kind = 'not-found';

  constructor() {
    super('Member not found');
  }
}

export class ProjectIsArchived extends DomainError {
  readonly code = 'PROJECT_ARCHIVED';
  readonly kind = 'conflict';

  constructor() {
    super('The project is archived');
  }
}

export class RoleNotAllowed extends DomainError {
  readonly code = 'FORBIDDEN';
  readonly kind = 'forbidden';

  constructor() {
    super('Your role in this project does not allow this');
  }
}

export class OwnerProtected extends DomainError {
  readonly code = 'OWNER_PROTECTED';
  readonly kind = 'conflict';

  constructor() {
    super('A project always has exactly one Owner');
  }
}

export class AlreadyMember extends DomainError {
  readonly code = 'ALREADY_MEMBER';
  readonly kind = 'conflict';

  constructor() {
    super('This User is already a member of the project');
  }
}

export class UserNotFound extends DomainError {
  readonly code = 'USER_NOT_FOUND';
  readonly kind = 'not-found';

  constructor() {
    super('Nobody registered this email');
  }
}

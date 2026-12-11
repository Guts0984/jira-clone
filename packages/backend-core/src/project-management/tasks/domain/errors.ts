import { DomainError } from '../../../platform/domain/domain-error.js';

export type TaskField = 'title' | 'description' | 'dueDate' | 'priority';

export class InvalidTaskInput extends DomainError {
  readonly code = 'VALIDATION_FAILED';
  readonly kind = 'invalid';

  constructor(field: TaskField, reason: string) {
    super(`Invalid ${field}: ${reason}`, { fields: [{ field, reason }] });
  }
}

export class TaskNotFound extends DomainError {
  readonly code = 'NOT_FOUND';
  readonly kind = 'not-found';

  constructor() {
    super('Task not found');
  }
}

export class TaskInvalidTransition extends DomainError {
  readonly code = 'TASK_INVALID_TRANSITION';
  readonly kind = 'conflict';

  constructor(from: string, to: string) {
    super(`A task can't move from ${from} to ${to}`, { from, to });
  }
}

export class AssigneeNotMember extends DomainError {
  readonly code = 'ASSIGNEE_NOT_MEMBER';
  readonly kind = 'conflict';

  constructor() {
    super('The assignee must be a member of this project');
  }
}

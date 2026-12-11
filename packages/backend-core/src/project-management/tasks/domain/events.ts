import { DomainEvent } from '../../../platform/domain/domain-event.js';

abstract class TaskEvent extends DomainEvent {
  readonly entityType = 'Task';

  constructor(
    ids: { taskId: string; projectId: string },
    actorId: string | null,
    occurredAt: Date,
    metadata: Record<string, unknown> = {},
  ) {
    super({ aggregateId: ids.taskId, actorId, projectId: ids.projectId, occurredAt }, metadata);
  }
}

export class TaskCreated extends TaskEvent {
  readonly name = 'TaskCreated';
}

export class TaskEdited extends TaskEvent {
  readonly name = 'TaskEdited';
}

export class TaskStatusChanged extends TaskEvent {
  readonly name = 'TaskStatusChanged';
}

export class TaskAssigned extends TaskEvent {
  readonly name = 'TaskAssigned';
}

export class TaskUnassigned extends TaskEvent {
  readonly name = 'TaskUnassigned';
}

export class TaskDeleted extends TaskEvent {
  readonly name = 'TaskDeleted';
}

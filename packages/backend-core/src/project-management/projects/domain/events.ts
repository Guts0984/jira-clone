import { DomainEvent } from '../../../platform/domain/domain-event.js';
import type { Role } from './role.js';

abstract class ProjectEvent extends DomainEvent {
  readonly entityType = 'Project';

  constructor(
    projectId: string,
    actorId: string,
    occurredAt: Date,
    metadata: Record<string, unknown> = {},
  ) {
    super({ aggregateId: projectId, actorId, projectId, occurredAt }, metadata);
  }
}

export class ProjectCreated extends ProjectEvent {
  readonly name = 'ProjectCreated';
}

export class ProjectDetailsChanged extends ProjectEvent {
  readonly name = 'ProjectDetailsChanged';
}

export class ProjectArchived extends ProjectEvent {
  readonly name = 'ProjectArchived';
}

export class MemberAdded extends ProjectEvent {
  readonly name = 'MemberAdded';

  constructor(projectId: string, actorId: string, occurredAt: Date, userId: string, role: Role) {
    super(projectId, actorId, occurredAt, { userId, role });
  }
}

export class MemberRoleChanged extends ProjectEvent {
  readonly name = 'MemberRoleChanged';

  constructor(
    projectId: string,
    actorId: string,
    occurredAt: Date,
    userId: string,
    from: Role,
    to: Role,
  ) {
    super(projectId, actorId, occurredAt, { userId, from, to });
  }
}

export class MemberRemoved extends ProjectEvent {
  readonly name = 'MemberRemoved';
  override readonly isPublic = true;

  constructor(projectId: string, actorId: string, occurredAt: Date, userId: string) {
    super(projectId, actorId, occurredAt, { userId });
  }
}

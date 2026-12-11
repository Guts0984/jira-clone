import { DomainEvent } from '../../../platform/domain/domain-event.js';

abstract class ImportEvent extends DomainEvent {
  readonly entityType = 'Import';

  constructor(
    ids: { importId: string; projectId: string },
    actorId: string,
    occurredAt: Date,
    metadata: Record<string, unknown> = {},
  ) {
    super({ aggregateId: ids.importId, actorId, projectId: ids.projectId, occurredAt }, metadata);
  }
}

export class ImportRequested extends ImportEvent {
  readonly name = 'ImportRequested';
  override readonly isPublic = true;
}

export class ImportBatchProcessed extends ImportEvent {
  readonly name = 'ImportBatchProcessed';
}

export class ImportCompleted extends ImportEvent {
  readonly name = 'ImportCompleted';
}

export class ImportFailed extends ImportEvent {
  readonly name = 'ImportFailed';
}

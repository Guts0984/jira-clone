import { DomainEvent } from '../../../platform/domain/domain-event.js';

abstract class AttachmentEvent extends DomainEvent {
  readonly entityType = 'Attachment';

  constructor(
    ids: { attachmentId: string; projectId: string },
    actorId: string,
    occurredAt: Date,
    metadata: Record<string, unknown>,
  ) {
    super(
      { aggregateId: ids.attachmentId, actorId, projectId: ids.projectId, occurredAt },
      metadata,
    );
  }
}

export class AttachmentUploaded extends AttachmentEvent {
  readonly name = 'AttachmentUploaded';
}

export class AttachmentDeleted extends AttachmentEvent {
  readonly name = 'AttachmentDeleted';
}

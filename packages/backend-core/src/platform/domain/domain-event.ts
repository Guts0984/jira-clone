export type DomainEventProps = {
  aggregateId: string;
  actorId: string | null;
  projectId?: string;
  occurredAt: Date;
};

export abstract class DomainEvent {
  abstract readonly name: string;
  abstract readonly entityType: string;
  readonly isPublic: boolean = false;

  readonly aggregateId: string;
  readonly actorId: string | null;
  readonly projectId: string | undefined;
  readonly occurredAt: Date;

  protected constructor(
    props: DomainEventProps,
    readonly metadata: Readonly<Record<string, unknown>> = {},
  ) {
    this.aggregateId = props.aggregateId;
    this.actorId = props.actorId;
    this.projectId = props.projectId;
    this.occurredAt = props.occurredAt;
  }
}

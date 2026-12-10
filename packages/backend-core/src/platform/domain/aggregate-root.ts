import type { DomainEvent } from './domain-event.js';

export abstract class AggregateRoot {
  private recordedEvents: DomainEvent[] = [];

  protected constructor(
    readonly id: string,
    private currentVersion: number,
  ) {}

  get version(): number {
    return this.currentVersion;
  }

  protected recordEvent(event: DomainEvent): void {
    this.recordedEvents.push(event);
  }

  pullEvents(): DomainEvent[] {
    const events = this.recordedEvents;
    this.recordedEvents = [];
    return events;
  }

  markSaved(): void {
    this.currentVersion += 1;
  }
}

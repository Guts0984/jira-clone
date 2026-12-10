import { describe, expect, it } from 'vitest';
import { AggregateRoot } from '../../../src/platform/domain/aggregate-root.js';
import { DomainEvent } from '../../../src/platform/domain/domain-event.js';
import { ValueObject } from '../../../src/platform/domain/value-object.js';

class CounterIncremented extends DomainEvent {
  readonly name = 'CounterIncremented';
  readonly entityType = 'Counter';

  constructor(aggregateId: string, by: number) {
    super(
      { aggregateId, actorId: 'user-1', projectId: 'project-1', occurredAt: new Date(0) },
      { by },
    );
  }
}

class Counter extends AggregateRoot {
  constructor(id: string, version: number) {
    super(id, version);
  }

  increment(by: number): void {
    this.recordEvent(new CounterIncremented(this.id, by));
  }
}

class Money extends ValueObject<{ amount: number; currency: string }> {
  constructor(amount: number, currency: string) {
    super({ amount, currency });
  }
}

describe('AggregateRoot', () => {
  it('hands its recorded events over once', () => {
    const counter = new Counter('counter-1', 1);
    counter.increment(2);
    counter.increment(3);

    const events = counter.pullEvents();

    expect(events.map((event) => event.metadata)).toEqual([{ by: 2 }, { by: 3 }]);
    expect(events[0]).toMatchObject({
      name: 'CounterIncremented',
      aggregateId: 'counter-1',
      projectId: 'project-1',
      isPublic: false,
    });
    expect(counter.pullEvents()).toEqual([]);
  });
});

describe('ValueObject', () => {
  it('is equal to another value object of the same type with the same values', () => {
    expect(new Money(5, 'EUR').equals(new Money(5, 'EUR'))).toBe(true);
    expect(new Money(5, 'EUR').equals(new Money(6, 'EUR'))).toBe(false);
  });
});

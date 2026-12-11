import { ValueObject } from '../../../platform/domain/value-object.js';
import { InvalidTaskInput } from './errors.js';

/** A plain calendar day, `YYYY-MM-DD`. May be in the past (#43). */
export class DueDate extends ValueObject<{ value: string }> {
  static from(raw: string): DueDate {
    const day = new Date(`${raw}T00:00:00Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(raw) ||
      Number.isNaN(day.getTime()) ||
      day.toISOString().slice(0, 10) !== raw
    ) {
      throw new InvalidTaskInput('dueDate', 'must be a date like 2026-12-31');
    }
    return new DueDate({ value: raw });
  }

  get value(): string {
    return this.props.value;
  }
}

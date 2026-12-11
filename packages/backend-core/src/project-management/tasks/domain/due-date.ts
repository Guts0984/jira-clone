import { ValueObject } from '../../../platform/domain/value-object.js';
import { InvalidTaskInput } from './errors.js';

export const DUE_DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

export class DueDate extends ValueObject<{ value: string }> {
  static from(raw: string): DueDate {
    const day = new Date(`${raw}T00:00:00Z`);
    if (
      !DUE_DATE_FORMAT.test(raw) ||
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

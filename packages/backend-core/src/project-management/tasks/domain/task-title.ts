import { ValueObject } from '../../../platform/domain/value-object.js';
import { InvalidTaskInput } from './errors.js';

const MAX_LENGTH = 150;

export class TaskTitle extends ValueObject<{ value: string }> {
  static from(raw: string): TaskTitle {
    const value = raw.trim();
    if (value.length === 0 || value.length > MAX_LENGTH) {
      throw new InvalidTaskInput('title', `must be 1-${MAX_LENGTH} characters`);
    }
    return new TaskTitle({ value });
  }

  get value(): string {
    return this.props.value;
  }
}

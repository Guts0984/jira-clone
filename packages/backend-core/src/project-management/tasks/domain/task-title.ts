import { ValueObject } from '../../../platform/domain/value-object.js';
import { InvalidTaskInput } from './errors.js';

export const TASK_TITLE_MAX_LENGTH = 150;

export class TaskTitle extends ValueObject<{ value: string }> {
  static from(raw: string): TaskTitle {
    const value = raw.trim();
    if (value.length === 0 || value.length > TASK_TITLE_MAX_LENGTH) {
      throw new InvalidTaskInput('title', `must be 1-${TASK_TITLE_MAX_LENGTH} characters`);
    }
    return new TaskTitle({ value });
  }

  get value(): string {
    return this.props.value;
  }
}

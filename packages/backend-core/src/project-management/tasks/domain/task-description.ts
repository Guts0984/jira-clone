import { ValueObject } from '../../../platform/domain/value-object.js';
import { InvalidTaskInput } from './errors.js';

export const TASK_DESCRIPTION_MAX_LENGTH = 5000;

export class TaskDescription extends ValueObject<{ value: string }> {
  static from(raw: string): TaskDescription {
    if (raw.length > TASK_DESCRIPTION_MAX_LENGTH) {
      throw new InvalidTaskInput(
        'description',
        `must be at most ${TASK_DESCRIPTION_MAX_LENGTH} characters`,
      );
    }
    return new TaskDescription({ value: raw });
  }

  get value(): string {
    return this.props.value;
  }
}

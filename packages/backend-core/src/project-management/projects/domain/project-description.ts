import { ValueObject } from '../../../platform/domain/value-object.js';
import { InvalidProjectInput } from './errors.js';

export const PROJECT_DESCRIPTION_MAX_LENGTH = 5000;

export class ProjectDescription extends ValueObject<{ value: string }> {
  static from(raw: string): ProjectDescription {
    if (raw.length > PROJECT_DESCRIPTION_MAX_LENGTH) {
      throw new InvalidProjectInput(
        'description',
        `must be at most ${PROJECT_DESCRIPTION_MAX_LENGTH} characters`,
      );
    }
    return new ProjectDescription({ value: raw });
  }

  get value(): string {
    return this.props.value;
  }
}

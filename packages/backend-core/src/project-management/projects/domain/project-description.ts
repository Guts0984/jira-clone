import { ValueObject } from '../../../platform/domain/value-object.js';
import { InvalidProjectInput } from './errors.js';

const MAX_LENGTH = 5000;

export class ProjectDescription extends ValueObject<{ value: string }> {
  static from(raw: string): ProjectDescription {
    if (raw.length > MAX_LENGTH) {
      throw new InvalidProjectInput('description', `must be at most ${MAX_LENGTH} characters`);
    }
    return new ProjectDescription({ value: raw });
  }

  get value(): string {
    return this.props.value;
  }
}

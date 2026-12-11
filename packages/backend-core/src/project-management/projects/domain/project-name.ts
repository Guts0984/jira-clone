import { ValueObject } from '../../../platform/domain/value-object.js';
import { InvalidProjectInput } from './errors.js';

const MAX_LENGTH = 100;

export class ProjectName extends ValueObject<{ value: string }> {
  static from(raw: string): ProjectName {
    const value = raw.trim();
    if (value.length === 0 || value.length > MAX_LENGTH) {
      throw new InvalidProjectInput('name', `must be 1-${MAX_LENGTH} characters`);
    }
    return new ProjectName({ value });
  }

  get value(): string {
    return this.props.value;
  }
}

import { ValueObject } from '../../../platform/domain/value-object.js';
import { InvalidProjectInput } from './errors.js';

export const PROJECT_NAME_MAX_LENGTH = 100;

export class ProjectName extends ValueObject<{ value: string }> {
  static from(raw: string): ProjectName {
    const value = raw.trim();
    if (value.length === 0 || value.length > PROJECT_NAME_MAX_LENGTH) {
      throw new InvalidProjectInput('name', `must be 1-${PROJECT_NAME_MAX_LENGTH} characters`);
    }
    return new ProjectName({ value });
  }

  get value(): string {
    return this.props.value;
  }
}

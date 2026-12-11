import { ValueObject } from '../../../platform/domain/value-object.js';
import { InvalidUserInput } from './errors.js';

export const DISPLAY_NAME_MAX_LENGTH = 100;

export class DisplayName extends ValueObject<{ value: string }> {
  static from(raw: string): DisplayName {
    const value = raw.trim();
    if (value.length === 0 || value.length > DISPLAY_NAME_MAX_LENGTH) {
      throw new InvalidUserInput('displayName', `must be 1-${DISPLAY_NAME_MAX_LENGTH} characters`);
    }
    return new DisplayName({ value });
  }

  get value(): string {
    return this.props.value;
  }
}

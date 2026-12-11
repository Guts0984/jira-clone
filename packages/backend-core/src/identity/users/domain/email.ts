import { ValueObject } from '../../../platform/domain/value-object.js';
import { InvalidUserInput } from './errors.js';

export const EMAIL_MAX_LENGTH = 254;
const FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class Email extends ValueObject<{ value: string }> {
  static from(raw: string): Email {
    const value = raw.trim().toLowerCase();
    if (value.length > EMAIL_MAX_LENGTH || !FORMAT.test(value)) {
      throw new InvalidUserInput('email', 'not a valid email address');
    }
    return new Email({ value });
  }

  get value(): string {
    return this.props.value;
  }
}

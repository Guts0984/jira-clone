import { InvalidUserInput } from './errors.js';

export const PasswordPolicy = {
  minLength: 15,
  maxLength: 128,

  check(plain: string): void {
    const length = [...plain].length;
    if (length < this.minLength || length > this.maxLength) {
      throw new InvalidUserInput(
        'password',
        `must be ${this.minLength}-${this.maxLength} characters`,
      );
    }
  },
};

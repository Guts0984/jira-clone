import { describe, expect, it } from 'vitest';
import { Email } from '../../../../src/identity/users/domain/email.js';
import { InvalidUserInput } from '../../../../src/identity/users/domain/errors.js';

describe('Email', () => {
  it('is compared without case or surrounding spaces', () => {
    expect(Email.from(' Ann@Example.com ').equals(Email.from('ann@example.com'))).toBe(true);
    expect(Email.from(' Ann@Example.com ').value).toBe('ann@example.com');
  });

  it('rejects text that is not an email address', () => {
    expect(() => Email.from('ann.example.com')).toThrow(InvalidUserInput);
  });
});

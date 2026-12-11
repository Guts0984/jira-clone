import { Email } from '../domain/email.js';
import { InvalidUserInput } from '../domain/errors.js';
import type { UserRepository } from './ports/out/user-repository.js';

export type DirectoryUser = { userId: string; email: string; displayName: string };

/** Identity's open-host service (#51): what other contexts may ask about Users. */
export class UserDirectory {
  constructor(private readonly users: UserRepository) {}

  async findByEmail(rawEmail: string): Promise<DirectoryUser | null> {
    let email: Email;
    try {
      email = Email.from(rawEmail);
    } catch (error) {
      if (error instanceof InvalidUserInput) {
        return null;
      }
      throw error;
    }
    const user = await this.users.findByEmail(email);
    return user === null
      ? null
      : { userId: user.id, email: user.email.value, displayName: user.displayName.value };
  }
}

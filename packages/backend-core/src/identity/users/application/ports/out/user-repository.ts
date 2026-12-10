import type { Email } from '../../../domain/email.js';
import type { User } from '../../../domain/user.js';

export interface UserRepository {
  /** Throws EmailTaken when the email is already registered. */
  add(user: User): Promise<void>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: Email): Promise<User | null>;
}

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

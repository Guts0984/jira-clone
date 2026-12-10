import type { User } from '../domain/user.js';

export type CurrentUser = { id: string; email: string; displayName: string };

export function toCurrentUser(user: User): CurrentUser {
  return { id: user.id, email: user.email.value, displayName: user.displayName.value };
}

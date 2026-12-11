import type { Role } from './role.js';

export class Member {
  constructor(
    readonly userId: string,
    public role: Role,
    readonly joinedAt: Date,
  ) {}
}

import { AggregateRoot } from '../../../platform/domain/aggregate-root.js';
import type { DisplayName } from './display-name.js';
import type { Email } from './email.js';

type UserProps = {
  id: string;
  email: Email;
  displayName: DisplayName;
  passwordHash: string;
};

export class User extends AggregateRoot {
  readonly email: Email;
  readonly displayName: DisplayName;
  readonly passwordHash: string;

  private constructor(props: UserProps, version: number) {
    super(props.id, version);
    this.email = props.email;
    this.displayName = props.displayName;
    this.passwordHash = props.passwordHash;
  }

  static register(props: UserProps): User {
    return new User(props, 1);
  }

  static restore(props: UserProps, version: number): User {
    return new User(props, version);
  }
}

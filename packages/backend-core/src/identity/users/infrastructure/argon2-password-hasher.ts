import { hash, verify } from '@node-rs/argon2';
import type { PasswordHasher } from '../application/ports/out/password-hasher.js';

const OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export class Argon2PasswordHasher implements PasswordHasher {
  hash(plain: string): Promise<string> {
    return hash(plain, OPTIONS);
  }

  verify(passwordHash: string, plain: string): Promise<boolean> {
    return verify(passwordHash, plain);
  }
}

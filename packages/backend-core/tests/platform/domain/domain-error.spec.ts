import { describe, expect, it } from 'vitest';
import { DomainError } from '../../../src/platform/domain/domain-error.js';

class ProjectArchived extends DomainError {
  readonly code = 'PROJECT_ARCHIVED';
  readonly kind = 'conflict';

  constructor() {
    super('The project is archived.');
  }
}

describe('DomainError', () => {
  it('carries a stable code, a kind and a safe message', () => {
    const error = new ProjectArchived();

    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(Error);
    expect(error).toMatchObject({
      code: 'PROJECT_ARCHIVED',
      kind: 'conflict',
      message: 'The project is archived.',
      name: 'ProjectArchived',
    });
  });
});

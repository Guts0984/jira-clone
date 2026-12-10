import type { ProjectMembership } from '../../projects/application/index.js';
import { Task } from '../domain/task.js';

export function assign(membership: ProjectMembership): Task {
  return new Task();
}

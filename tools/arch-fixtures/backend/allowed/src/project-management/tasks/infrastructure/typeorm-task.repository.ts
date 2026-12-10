import { Task } from '../domain/task.js';

export class TypeOrmTaskRepository {
  load(): Task {
    return new Task();
  }
}

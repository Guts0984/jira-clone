import { Task } from '../domain/task.js';

export class TasksController {
  show(): Task {
    return new Task();
  }
}

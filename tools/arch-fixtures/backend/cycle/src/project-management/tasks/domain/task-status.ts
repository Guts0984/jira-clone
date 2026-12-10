import { Task } from './task.js';

export class TaskStatus {
  static initial(): TaskStatus {
    return new TaskStatus();
  }
  owner?: Task;
}

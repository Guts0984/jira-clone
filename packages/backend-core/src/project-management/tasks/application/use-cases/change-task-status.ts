import type { TaskStatus } from '../../domain/task-status.js';
import type { TaskView } from '../ports/out/task-queries.js';
import { changeTask, type TaskDeps, type TaskRef } from './task-use-case.js';

export type ChangeTaskStatusCommand = TaskRef & { status: TaskStatus };

export class ChangeTaskStatus {
  constructor(private readonly deps: TaskDeps) {}

  async execute(command: ChangeTaskStatusCommand): Promise<TaskView> {
    return (await changeTask(this.deps, command, (task, now) => {
      task.changeStatus(command.status, command.actorId, now);
    }))!;
  }
}

import { changeTask, type TaskDeps, type TaskRef } from './task-use-case.js';

/** Soft delete (#32); any O/A/M may delete (#27). */
export class DeleteTask {
  constructor(private readonly deps: TaskDeps) {}

  async execute(command: TaskRef): Promise<void> {
    await changeTask(this.deps, command, (task, now) => {
      task.delete(command.actorId, now);
    });
  }
}

import { changeTask, type TaskDeps, type TaskRef } from './task-use-case.js';

export class DeleteTask {
  constructor(private readonly deps: TaskDeps) {}

  async execute(command: TaskRef): Promise<void> {
    await changeTask(this.deps, command, (task, now) => {
      task.delete(command.actorId, now);
    });
  }
}

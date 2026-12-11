import { AssigneeEligibility } from '../../domain/assignee-eligibility.js';
import { DueDate } from '../../domain/due-date.js';
import type { Priority } from '../../domain/priority.js';
import { TaskDescription } from '../../domain/task-description.js';
import { TaskTitle } from '../../domain/task-title.js';
import type { TaskView } from '../ports/out/task-queries.js';
import { changeTask, type TaskDeps, type TaskRef } from './task-use-case.js';

export type EditTaskCommand = TaskRef & {
  title?: string;
  description?: string;
  priority?: Priority;
  dueDate?: string | null;
  /** `null` unassigns. */
  assigneeId?: string | null;
};

/** PATCH /tasks/:id — details and assignee (assign / unassign) in one request. */
export class EditTask {
  constructor(private readonly deps: TaskDeps) {}

  async execute(command: EditTaskCommand): Promise<TaskView> {
    return (await changeTask(this.deps, command, async (task, now) => {
      task.edit(
        {
          ...(command.title === undefined ? {} : { title: TaskTitle.from(command.title) }),
          ...(command.description === undefined
            ? {}
            : { description: TaskDescription.from(command.description) }),
          ...(command.priority === undefined ? {} : { priority: command.priority }),
          ...(command.dueDate === undefined
            ? {}
            : { dueDate: command.dueDate === null ? null : DueDate.from(command.dueDate) }),
        },
        command.actorId,
        now,
      );
      if (command.assigneeId === null) {
        task.unassign(command.actorId, now);
      } else if (command.assigneeId !== undefined && command.assigneeId !== task.assigneeId) {
        await new AssigneeEligibility(this.deps.access).assertEligible(
          command.projectId,
          command.assigneeId,
        );
        task.assign(command.assigneeId, command.actorId, now);
      }
    }))!;
  }
}

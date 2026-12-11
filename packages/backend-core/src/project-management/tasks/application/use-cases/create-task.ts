import { randomUUID } from 'node:crypto';
import { AssigneeEligibility } from '../../domain/assignee-eligibility.js';
import { DueDate } from '../../domain/due-date.js';
import type { Priority } from '../../domain/priority.js';
import { Task } from '../../domain/task.js';
import { TaskDescription } from '../../domain/task-description.js';
import { TaskTitle } from '../../domain/task-title.js';
import type { TaskView } from '../ports/out/task-queries.js';
import { authorize } from './authorize.js';
import type { TaskDeps } from './task-use-case.js';

export type CreateTaskCommand = {
  actorId: string;
  projectId: string;
  title: string;
  description?: string;
  priority?: Priority;
  assigneeId?: string;
  dueDate?: string;
};

export class CreateTask {
  constructor(private readonly deps: TaskDeps) {}

  execute(command: CreateTaskCommand): Promise<TaskView> {
    const { unitOfWork, access, tasks, queries, clock } = this.deps;
    return unitOfWork.run(async () => {
      await authorize(access, command.projectId, command.actorId, 'work-on-tasks');
      if (command.assigneeId !== undefined) {
        await new AssigneeEligibility(access).assertEligible(command.projectId, command.assigneeId);
      }
      const task = Task.create({
        id: randomUUID(),
        projectId: command.projectId,
        title: TaskTitle.from(command.title),
        description: TaskDescription.from(command.description ?? ''),
        ...(command.priority === undefined ? {} : { priority: command.priority }),
        assigneeId: command.assigneeId ?? null,
        dueDate: command.dueDate === undefined ? null : DueDate.from(command.dueDate),
        actorId: command.actorId,
        now: clock.now(),
      });
      await tasks.add(task);
      return (await queries.findById(command.projectId, task.id))!;
    });
  }
}

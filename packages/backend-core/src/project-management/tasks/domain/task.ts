import { AggregateRoot } from '../../../platform/domain/aggregate-root.js';
import type { DueDate } from './due-date.js';
import { TaskInvalidTransition, TaskNotFound } from './errors.js';
import {
  TaskAssigned,
  TaskCreated,
  TaskDeleted,
  TaskEdited,
  TaskStatusChanged,
  TaskUnassigned,
} from './events.js';
import { DEFAULT_PRIORITY, type Priority } from './priority.js';
import type { TaskDescription } from './task-description.js';
import { canTransition, type TaskStatus } from './task-status.js';
import type { TaskTitle } from './task-title.js';

type TaskState = {
  id: string;
  projectId: string;
  title: TaskTitle;
  description: TaskDescription;
  status: TaskStatus;
  priority: Priority;
  assigneeId: string | null;
  dueDate: DueDate | null;
  importId: string | null;
  deletedAt: Date | null;
};

export type TaskChanges = {
  title?: TaskTitle;
  description?: TaskDescription;
  priority?: Priority;
  dueDate?: DueDate | null;
};

export class Task extends AggregateRoot {
  private state: TaskState;

  private constructor(state: TaskState, version: number) {
    super(state.id, version);
    this.state = state;
  }

  static create(props: {
    id: string;
    projectId: string;
    title: TaskTitle;
    description: TaskDescription;
    priority?: Priority;
    assigneeId?: string | null;
    dueDate?: DueDate | null;
    importId?: string;
    actorId: string;
    now: Date;
  }): Task {
    const task = new Task(
      {
        id: props.id,
        projectId: props.projectId,
        title: props.title,
        description: props.description,
        status: 'TODO',
        priority: props.priority ?? DEFAULT_PRIORITY,
        assigneeId: props.assigneeId ?? null,
        dueDate: props.dueDate ?? null,
        importId: props.importId ?? null,
        deletedAt: null,
      },
      1,
    );
    task.recordEvent(
      new TaskCreated(task.ids, props.actorId, props.now, {
        title: props.title.value,
        ...(props.importId === undefined ? {} : { importId: props.importId }),
      }),
    );
    if (task.state.assigneeId) {
      task.recordEvent(
        new TaskAssigned(task.ids, props.actorId, props.now, { assigneeId: task.state.assigneeId }),
      );
    }
    return task;
  }

  static restore(state: TaskState, version: number): Task {
    return new Task(state, version);
  }

  get projectId(): string {
    return this.state.projectId;
  }
  get title(): TaskTitle {
    return this.state.title;
  }
  get description(): TaskDescription {
    return this.state.description;
  }
  get status(): TaskStatus {
    return this.state.status;
  }
  get priority(): Priority {
    return this.state.priority;
  }
  get assigneeId(): string | null {
    return this.state.assigneeId;
  }
  get dueDate(): DueDate | null {
    return this.state.dueDate;
  }
  get importId(): string | null {
    return this.state.importId;
  }
  get deletedAt(): Date | null {
    return this.state.deletedAt;
  }

  edit(changes: TaskChanges, actorId: string, now: Date): void {
    this.assertNotDeleted();
    const changed: string[] = [];
    if (changes.title && !changes.title.equals(this.state.title)) {
      this.state.title = changes.title;
      changed.push('title');
    }
    if (changes.description && !changes.description.equals(this.state.description)) {
      this.state.description = changes.description;
      changed.push('description');
    }
    if (changes.priority && changes.priority !== this.state.priority) {
      this.state.priority = changes.priority;
      changed.push('priority');
    }
    if (changes.dueDate !== undefined && changes.dueDate?.value !== this.state.dueDate?.value) {
      this.state.dueDate = changes.dueDate;
      changed.push('dueDate');
    }
    if (changed.length > 0) {
      this.recordEvent(new TaskEdited(this.ids, actorId, now, { fields: changed }));
    }
  }

  changeStatus(to: TaskStatus, actorId: string, now: Date): void {
    this.assertNotDeleted();
    const from = this.state.status;
    if (!canTransition(from, to)) {
      throw new TaskInvalidTransition(from, to);
    }
    this.state.status = to;
    this.recordEvent(new TaskStatusChanged(this.ids, actorId, now, { from, to }));
  }

  assign(assigneeId: string, actorId: string, now: Date): void {
    this.assertNotDeleted();
    if (this.state.assigneeId === assigneeId) {
      return;
    }
    this.state.assigneeId = assigneeId;
    this.recordEvent(new TaskAssigned(this.ids, actorId, now, { assigneeId }));
  }

  unassign(actorId: string | null, now: Date): void {
    this.assertNotDeleted();
    if (this.state.assigneeId === null) {
      return;
    }
    const assigneeId = this.state.assigneeId;
    this.state.assigneeId = null;
    this.recordEvent(new TaskUnassigned(this.ids, actorId, now, { assigneeId }));
  }

  delete(actorId: string, now: Date): void {
    this.assertNotDeleted();
    this.state.deletedAt = now;
    this.recordEvent(new TaskDeleted(this.ids, actorId, now));
  }

  private get ids(): { taskId: string; projectId: string } {
    return { taskId: this.id, projectId: this.state.projectId };
  }

  private assertNotDeleted(): void {
    if (this.state.deletedAt) {
      throw new TaskNotFound();
    }
  }
}

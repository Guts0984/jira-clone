import { InvalidTaskInput } from '../domain/errors.js';
import { DEFAULT_PRIORITY, PRIORITIES, type Priority } from '../domain/priority.js';
import { Task } from '../domain/task.js';
import { TaskDescription } from '../domain/task-description.js';
import { TaskTitle } from '../domain/task-title.js';
import type { TaskRepository } from './ports/out/task-repository.js';

export type ImportedTask = { title: TaskTitle; description: TaskDescription; priority: Priority };

export function readImportedTask(row: {
  title: string;
  description: string;
  priority: string;
}): ImportedTask {
  const { title, description, priority } = row;
  const wanted = priority.trim().toUpperCase();
  if (wanted !== '' && !PRIORITIES.includes(wanted as Priority)) {
    throw new InvalidTaskInput('priority', `must be one of ${PRIORITIES.join(', ')}`);
  }
  return {
    title: TaskTitle.from(title),
    description: TaskDescription.from(description),
    priority: wanted === '' ? DEFAULT_PRIORITY : (wanted as Priority),
  };
}

export async function addImportedTask(
  tasks: TaskRepository,
  props: {
    id: string;
    projectId: string;
    importId: string;
    actorId: string;
    task: ImportedTask;
    now: Date;
  },
): Promise<void> {
  await tasks.add(
    Task.create({
      id: props.id,
      projectId: props.projectId,
      importId: props.importId,
      actorId: props.actorId,
      now: props.now,
      ...props.task,
    }),
  );
}

import { describe, expect, it } from 'vitest';
import { AssigneeEligibility } from '../../../../src/project-management/tasks/domain/assignee-eligibility.js';
import { DueDate } from '../../../../src/project-management/tasks/domain/due-date.js';
import {
  AssigneeNotMember,
  InvalidTaskInput,
  TaskInvalidTransition,
  TaskNotFound,
} from '../../../../src/project-management/tasks/domain/errors.js';
import { Task } from '../../../../src/project-management/tasks/domain/task.js';
import { TaskDescription } from '../../../../src/project-management/tasks/domain/task-description.js';
import {
  TASK_STATUSES,
  type TaskStatus,
} from '../../../../src/project-management/tasks/domain/task-status.js';
import { TaskTitle } from '../../../../src/project-management/tasks/domain/task-title.js';

const now = new Date('2026-12-11T10:00:00Z');

function taskIn(status: TaskStatus): Task {
  return Task.restore(
    {
      id: 't1',
      projectId: 'p1',
      title: TaskTitle.from('Write tests'),
      description: TaskDescription.from(''),
      status,
      priority: 'MEDIUM',
      assigneeId: null,
      dueDate: null,
      importId: null,
      deletedAt: null,
    },
    3,
  );
}

const ALLOWED = new Set([
  'TODO>IN_PROGRESS',
  'IN_PROGRESS>IN_REVIEW',
  'IN_REVIEW>DONE',
  'IN_REVIEW>IN_PROGRESS',
  'DONE>TODO',
]);
const ALL_PAIRS = TASK_STATUSES.flatMap((from) => TASK_STATUSES.map((to) => [from, to] as const));

describe('Task status transitions', () => {
  it.each(ALL_PAIRS)('%s -> %s', (from, to) => {
    const task = taskIn(from);
    if (ALLOWED.has(`${from}>${to}`)) {
      task.changeStatus(to, 'u1', now);
      expect(task.status).toBe(to);
      expect(task.pullEvents().map((e) => [e.name, e.metadata])).toEqual([
        ['TaskStatusChanged', { from, to }],
      ]);
    } else {
      expect(() => task.changeStatus(to, 'u1', now)).toThrow(TaskInvalidTransition);
      expect(task.status).toBe(from);
      expect(task.pullEvents()).toEqual([]);
    }
  });
});

describe('Task value limits', () => {
  it.each([
    ['', false],
    ['   ', false],
    ['a', true],
    ['a'.repeat(150), true],
    ['a'.repeat(151), false],
  ])('title of %j characters valid: %s', (raw, valid) => {
    if (valid) expect(TaskTitle.from(raw).value).toBe(raw);
    else expect(() => TaskTitle.from(raw)).toThrow(InvalidTaskInput);
  });

  it('description up to 5000 characters', () => {
    expect(TaskDescription.from('a'.repeat(5000)).value).toHaveLength(5000);
    expect(() => TaskDescription.from('a'.repeat(5001))).toThrow(InvalidTaskInput);
  });

  it('due date is a real calendar day, past allowed', () => {
    expect(DueDate.from('2020-01-31').value).toBe('2020-01-31');
    expect(() => DueDate.from('2026-02-30')).toThrow(InvalidTaskInput);
    expect(() => DueDate.from('31.12.2026')).toThrow(InvalidTaskInput);
  });
});

describe('Task commands', () => {
  it('a new task is To Do, Medium, version 1, and records TaskCreated + TaskAssigned', () => {
    const task = Task.create({
      id: 't1',
      projectId: 'p1',
      title: TaskTitle.from(' Plan '),
      description: TaskDescription.from(''),
      assigneeId: 'u2',
      actorId: 'u1',
      now,
    });
    expect([task.status, task.priority, task.version, task.title.value]).toEqual([
      'TODO',
      'MEDIUM',
      1,
      'Plan',
    ]);
    expect(task.pullEvents().map((e) => e.name)).toEqual(['TaskCreated', 'TaskAssigned']);
  });

  it('edit records only the changed fields; no change records nothing', () => {
    const task = taskIn('TODO');
    task.edit(
      {
        title: TaskTitle.from('Write tests'),
        priority: 'HIGH',
        dueDate: DueDate.from('2026-12-31'),
      },
      'u1',
      now,
    );
    expect(task.pullEvents().map((e) => e.metadata)).toEqual([{ fields: ['priority', 'dueDate'] }]);
    task.edit({ priority: 'HIGH' }, 'u1', now);
    expect(task.pullEvents()).toEqual([]);
  });

  it('assign / unassign record events, and repeating them does nothing', () => {
    const task = taskIn('TODO');
    task.assign('u2', 'u1', now);
    task.assign('u2', 'u1', now);
    task.unassign(null, now);
    task.unassign(null, now);
    expect(task.pullEvents().map((e) => [e.name, e.actorId])).toEqual([
      ['TaskAssigned', 'u1'],
      ['TaskUnassigned', null],
    ]);
  });

  it('a deleted task behaves as not found', () => {
    const task = taskIn('TODO');
    task.delete('u1', now);
    expect(task.pullEvents().map((e) => e.name)).toEqual(['TaskDeleted']);
    expect(() => task.changeStatus('IN_PROGRESS', 'u1', now)).toThrow(TaskNotFound);
    expect(() => task.delete('u1', now)).toThrow(TaskNotFound);
  });

  it('an assignee must be a member of the project', async () => {
    const eligibility = new AssigneeEligibility({
      isMember: (_p, userId) => Promise.resolve(userId === 'bob'),
    });
    await expect(eligibility.assertEligible('p1', 'bob')).resolves.toBeUndefined();
    await expect(eligibility.assertEligible('p1', 'carol')).rejects.toThrow(AssigneeNotMember);
  });
});

import { PRIORITIES, type Priority, STATUSES, type TaskStatus } from './task';

export const TASK_SORTS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: '-updatedAt', label: 'Recently updated' },
  { value: 'dueDate', label: 'Due date' },
  { value: '-priority', label: 'Priority' },
  { value: 'title', label: 'Title A–Z' },
] as const;

export type TaskSort = (typeof TASK_SORTS)[number]['value'];
export type TaskView = 'board' | 'list';

export type TaskFilter = {
  view: TaskView;
  q: string;
  priority: Priority[];
  status: TaskStatus[];
  assignee: string;
  sort: TaskSort;
  page: number;
};

export const TASK_PAGE_SIZE = 20;
export const BOARD_COLUMN_SIZE = 50;

const ASSIGNEE = /^(none|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

function pick<T extends string>(raw: string | null, allowed: readonly T[]): T[] {
  return (raw ?? '').split(',').filter((value): value is T => allowed.includes(value as T));
}

export function parseTaskFilter(get: (key: string) => string | null): TaskFilter {
  const sort = get('sort');
  const page = Number(get('page'));
  const assignee = get('assignee') ?? '';
  return {
    view: get('view') === 'list' ? 'list' : 'board',
    q: (get('q') ?? '').trim().slice(0, 100),
    priority: pick(get('priority'), PRIORITIES),
    status: pick(get('status'), STATUSES),
    assignee: ASSIGNEE.test(assignee) ? assignee.toLowerCase() : '',
    sort: TASK_SORTS.some((option) => option.value === sort) ? (sort as TaskSort) : '-createdAt',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

export function toSearchParams(filter: TaskFilter): URLSearchParams {
  const params = new URLSearchParams();
  if (filter.view === 'list') params.set('view', 'list');
  if (filter.q) params.set('q', filter.q);
  if (filter.priority.length) params.set('priority', filter.priority.join(','));
  if (filter.view === 'list' && filter.status.length) params.set('status', filter.status.join(','));
  if (filter.assignee) params.set('assignee', filter.assignee);
  if (filter.sort !== '-createdAt') params.set('sort', filter.sort);
  if (filter.view === 'list' && filter.page > 1) params.set('page', String(filter.page));
  return params;
}

export type TaskListQuery = {
  q?: string;
  priority?: Priority[];
  status?: TaskStatus[];
  assigneeId?: string;
  sort: TaskSort;
  page: number;
  limit: number;
};

export function toListQuery(filter: TaskFilter, column?: TaskStatus): TaskListQuery {
  const status = column ? [column] : filter.status;
  return {
    ...(filter.q ? { q: filter.q } : {}),
    ...(filter.priority.length ? { priority: filter.priority } : {}),
    ...(status.length ? { status } : {}),
    ...(filter.assignee ? { assigneeId: filter.assignee } : {}),
    sort: filter.sort,
    page: column ? 1 : filter.page,
    limit: column ? BOARD_COLUMN_SIZE : TASK_PAGE_SIZE,
  };
}

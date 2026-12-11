'use client';

import { useQuery } from '@tanstack/react-query';
import { Columns3, List, RotateCcw } from 'lucide-react';
import { useCallback } from 'react';
import { membersQueryOptions } from '@/entities/member/api/member-queries';
import {
  PRIORITIES,
  PRIORITY_LABELS,
  type Priority,
  STATUSES,
  STATUS_LABELS,
  type TaskStatus,
} from '@/entities/task/model/task';
import { TASK_SORTS, type TaskFilter, type TaskSort } from '@/entities/task/model/task-filter';
import { CreateTaskDialog } from '@/features/create-task/ui/create-task-dialog';
import { Button } from '@/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/ui/tabs';
import { ALL, FilterSelect } from './filter-select';
import { TaskSearch } from './task-search';

export function TaskToolbar({
  projectId,
  filter,
  update,
  canEdit,
}: {
  projectId: string;
  filter: TaskFilter;
  update: (change: Partial<TaskFilter>) => void;
  canEdit: boolean;
}) {
  const { data: members } = useQuery(membersQueryOptions(projectId));
  const onSearch = useCallback((q: string) => update({ q }), [update]);
  const filtered =
    filter.q !== '' ||
    filter.priority.length > 0 ||
    filter.status.length > 0 ||
    filter.assignee !== '';

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <TaskSearch value={filter.q} onChange={onSearch} />
        <div className="flex items-center gap-2 sm:ml-auto">
          <FilterSelect
            label="Sort"
            value={filter.sort}
            onChange={(value) => update({ sort: value as TaskSort })}
            options={TASK_SORTS.map((option) => ({ ...option }))}
            className="w-full sm:w-44"
          />
          <Tabs
            value={filter.view}
            onValueChange={(view) => update({ view: view as TaskFilter['view'] })}
          >
            <TabsList aria-label="View">
              <TabsTrigger value="board">
                <Columns3 aria-hidden />
                Board
              </TabsTrigger>
              <TabsTrigger value="list">
                <List aria-hidden />
                List
              </TabsTrigger>
            </TabsList>
          </Tabs>
          {canEdit && <CreateTaskDialog projectId={projectId} />}
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        {filter.view === 'list' && (
          <FilterSelect
            label="Status"
            value={filter.status[0] ?? ALL}
            onChange={(value) => update({ status: value === ALL ? [] : [value as TaskStatus] })}
            options={[
              { value: ALL, label: 'All statuses' },
              ...STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
            ]}
          />
        )}
        <FilterSelect
          label="Priority"
          value={filter.priority[0] ?? ALL}
          onChange={(value) => update({ priority: value === ALL ? [] : [value as Priority] })}
          options={[
            { value: ALL, label: 'All priorities' },
            ...PRIORITIES.map((priority) => ({
              value: priority,
              label: PRIORITY_LABELS[priority],
            })),
          ]}
        />
        <FilterSelect
          label="Assignee"
          value={filter.assignee || ALL}
          onChange={(value) => update({ assignee: value === ALL ? '' : value })}
          options={[
            { value: ALL, label: 'Anyone' },
            { value: 'none', label: 'Unassigned' },
            ...(members?.items ?? []).map((member) => ({
              value: member.userId,
              label: member.displayName,
            })),
          ]}
        />
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => update({ q: '', priority: [], status: [], assignee: '' })}
          >
            <RotateCcw aria-hidden />
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}

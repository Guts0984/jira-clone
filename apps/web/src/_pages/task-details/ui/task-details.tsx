'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { routes } from '@/config/routes';
import { projectQueryOptions } from '@/entities/project/api/project-queries';
import { canWorkOnTasks } from '@/entities/project/model/project';
import { ProjectError } from '@/entities/project/ui/project-error';
import { taskQueryOptions } from '@/entities/task/api/task-queries';
import { DueDate } from '@/entities/task/ui/due-date';
import { PriorityBadge } from '@/entities/task/ui/priority-badge';
import { TaskAssignee } from '@/entities/task/ui/task-assignee';
import { TaskStatusSelect } from '@/features/change-task-status/ui/task-status-select';
import { Button } from '@/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/ui/card';
import { Skeleton } from '@/ui/skeleton';
import { DeleteTaskButton } from './delete-task-button';
import { DetailItem } from './detail-item';
import { EditTaskDialog } from './edit-task-dialog';
import { TaskError } from './task-error';

const dateTime = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

export function TaskDetails({ projectId, taskId }: { projectId: string; taskId: string }) {
  const project = useQuery(projectQueryOptions(projectId));
  const task = useQuery(taskQueryOptions(projectId, taskId));

  if (project.error) {
    return <ProjectError error={project.error} />;
  }
  if (task.error) {
    return <TaskError projectId={projectId} error={task.error} />;
  }
  if (project.isPending || task.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-9 w-96 max-w-full" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  const canEdit = canWorkOnTasks(project.data);
  const current = task.data;
  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
        <Link href={routes.project(projectId)}>
          <ArrowLeft aria-hidden />
          Back to tasks
        </Link>
      </Button>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">
          {current.title}
        </h1>
        {canEdit && (
          <div className="flex gap-2">
            <EditTaskDialog projectId={projectId} task={current} />
            <DeleteTaskButton projectId={projectId} task={current} />
          </div>
        )}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="self-start">
          <CardHeader>
            <CardTitle>Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-line text-muted-foreground">
              {current.description || 'No description yet.'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-5">
              <DetailItem label="Status">
                <TaskStatusSelect projectId={projectId} task={current} disabled={!canEdit} />
              </DetailItem>
              <DetailItem label="Priority">
                <PriorityBadge priority={current.priority} />
              </DetailItem>
              <DetailItem label="Assignee">
                <TaskAssignee assignee={current.assignee} showName />
              </DetailItem>
              <DetailItem label="Due date">
                {current.dueDate ? (
                  <DueDate dueDate={current.dueDate} status={current.status} />
                ) : (
                  <span className="text-xs text-muted-foreground">No due date</span>
                )}
              </DetailItem>
              <DetailItem label="Created">
                <span className="text-xs text-muted-foreground">
                  {dateTime.format(new Date(current.createdAt))}
                </span>
              </DetailItem>
              <DetailItem label="Updated">
                <span className="text-xs text-muted-foreground">
                  {dateTime.format(new Date(current.updatedAt))}
                </span>
              </DetailItem>
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

'use client';

import { useQuery } from '@tanstack/react-query';
import { projectQueryOptions } from '@/entities/project/api/project-queries';
import { Skeleton } from '@/ui/skeleton';
import { ProjectError } from './project-error';
import { ProjectOverview } from './project-overview';
import { ProjectSidebar } from './project-sidebar';

export function ProjectDetails({ projectId }: { projectId: string }) {
  const { data: project, error, isPending } = useQuery(projectQueryOptions(projectId));

  return (
    <div className="flex gap-10">
      <ProjectSidebar currentId={projectId} />
      <div className="min-w-0 flex-1">
        {isPending ? (
          <div className="space-y-4">
            <Skeleton className="h-9 w-64" />
            <Skeleton className="h-5 w-96 max-w-full" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        ) : error ? (
          <ProjectError error={error} />
        ) : (
          <ProjectOverview project={project} />
        )}
      </div>
    </div>
  );
}

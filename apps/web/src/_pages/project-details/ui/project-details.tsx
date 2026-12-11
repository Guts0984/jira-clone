'use client';

import { useQuery } from '@tanstack/react-query';
import { projectQueryOptions } from '@/entities/project/api/project-queries';
import { Skeleton } from '@/ui/skeleton';
import { ProjectError } from '@/entities/project/ui/project-error';
import { ProjectOverview } from './project-overview';

export function ProjectDetails({ projectId }: { projectId: string }) {
  const { data: project, error, isPending } = useQuery(projectQueryOptions(projectId));

  if (isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-96 max-w-full" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }
  if (error) {
    return <ProjectError error={error} />;
  }
  return <ProjectOverview project={project} />;
}

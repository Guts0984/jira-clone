import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import { getQueryClient } from '@/api/query-client';
import { getServerApiClient } from '@/api/server-client';
import { projectQueryOptions } from '@/entities/project/api/project-queries';
import { ProjectDetails } from './project-details';

export const metadata: Metadata = { title: 'Project' };

export async function ProjectDetailsPage({ params }: PageProps<'/projects/[projectId]'>) {
  const { projectId } = await params;
  const queryClient = getQueryClient();
  await queryClient
    .query(projectQueryOptions(projectId, await getServerApiClient()))
    .catch(() => undefined);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProjectDetails projectId={projectId} />
    </HydrationBoundary>
  );
}

import type { Metadata } from 'next';
import { ProjectDetails } from './project-details';

export const metadata: Metadata = { title: 'Project' };

export async function ProjectDetailsPage({ params }: PageProps<'/projects/[projectId]'>) {
  const { projectId } = await params;
  return <ProjectDetails projectId={projectId} />;
}

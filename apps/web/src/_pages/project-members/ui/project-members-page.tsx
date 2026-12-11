import type { Metadata } from 'next';
import { ProjectMembers } from './project-members';

export const metadata: Metadata = { title: 'Members' };

export async function ProjectMembersPage({ params }: PageProps<'/projects/[projectId]/members'>) {
  const { projectId } = await params;
  return <ProjectMembers projectId={projectId} />;
}

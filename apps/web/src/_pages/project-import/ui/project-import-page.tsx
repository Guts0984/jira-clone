import type { Metadata } from 'next';
import { ProjectImport } from './project-import';

export const metadata: Metadata = { title: 'Import' };

export async function ProjectImportPage({ params }: PageProps<'/projects/[projectId]/import'>) {
  const { projectId } = await params;
  return <ProjectImport projectId={projectId} />;
}

import type { ReactNode } from 'react';
import { ProjectShell } from '@/widgets/project-shell/ui/project-shell';

export async function ProjectLayout({
  params,
  children,
}: {
  params: Promise<{ projectId: string }>;
  children: ReactNode;
}) {
  const { projectId } = await params;
  return <ProjectShell projectId={projectId}>{children}</ProjectShell>;
}

import type { ReactNode } from 'react';
import { ProjectSidebar } from './project-sidebar';
import { ProjectTabs } from './project-tabs';

export function ProjectShell({ projectId, children }: { projectId: string; children: ReactNode }) {
  return (
    <div className="flex gap-10">
      <ProjectSidebar currentId={projectId} />
      <div className="min-w-0 flex-1 space-y-6">
        <ProjectTabs projectId={projectId} />
        {children}
      </div>
    </div>
  );
}
